// Fetches everything the site shows from the main repository at build
// time and bakes it into static HTML. The only runtime call is the
// home page milestone status, refreshed in the browser with the baked
// values as fallback. If the API is unavailable, the committed
// snapshot in src/data/ is kept and the build still succeeds.
import { mkdir, writeFile, readFile, access } from "node:fs/promises";
import path from "node:path";

const REPO = "watashi-00/Aither";
const REF = process.env.AITHER_REF || "main";
const ROOT = path.resolve(import.meta.dirname, "..");

const DOCS = [
  ["quickstart", "examples/quickstart/README.md", "Runnable quickstarts"],
  ["java-sdk", "sdks/aither-java/README.md", "Java SDK"],
  ["js-sdk", "sdks/aither-js/README.md", "JavaScript / TypeScript SDK"],
  ["spring-boot", "sdks/aither-java/spring-boot-starter/README.md", "Spring Boot starter"],
  ["spring-ai", "sdks/aither-java/spring-ai/README.md", "Spring AI integration"],
  ["providers", "docs/providers.md", "Providers and resilience"],
  ["sdk-contract", "docs/sdk-contract.md", "SDK contract"],
  ["testing", "docs/testing.md", "Testing, fake provider and replay"],
  ["concurrency", "docs/concurrency.md", "Concurrency"],
  ["persistence", "docs/persistence.md", "Persistence and retrieval stores"],
  ["retrieval", "docs/retrieval.md", "Retrieval"],
  ["extensions", "docs/extensions.md", "Lua extensions"],
  ["service", "docs/service.md", "Service mode"],
  ["native-transport", "docs/native-transport.md", "Native transport"],
  ["performance", "docs/performance.md", "Performance"],
  ["fuzzing", "docs/fuzzing.md", "Fuzzing"],
  ["packages", "docs/packages-r2.md", "Package distribution (R2)"],
  ["building", "docs/BUILDING.md", "Building from source"],
];

const headers = {
  "user-agent": "aither-site-build",
  accept: "application/vnd.github+json",
  ...(process.env.GITHUB_TOKEN
    ? { authorization: `Bearer ${process.env.GITHUB_TOKEN}` }
    : {}),
};

async function getJson(url) {
  const response = await fetch(url, { headers });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return response.json();
}

async function getText(url) {
  const response = await fetch(url, { headers });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return response.text();
}

async function exists(file) {
  try {
    await access(file);
    return true;
  } catch {
    return false;
  }
}

function rewriteLinks(markdown, sourcePath) {
  const dir = path.posix.dirname(sourcePath);
  return markdown.replace(/\]\(([^)]+)\)/g, (match, target) => {
    if (/^(https?:|#|mailto:)/.test(target)) return match;
    const [file, anchor] = target.split("#");
    const resolved = path.posix.normalize(path.posix.join(dir, file));
    const doc = DOCS.find(([, source]) => source === resolved);
    if (doc) return `](/docs/${doc[0]}${anchor ? `#${anchor}` : ""})`;
    return `](https://github.com/${REPO}/blob/${REF}/${resolved}${anchor ? `#${anchor}` : ""})`;
  });
}

async function fetchDocs() {
  const outDir = path.join(ROOT, "src/content/docs");
  await mkdir(outDir, { recursive: true });
  for (const [slug, source, title] of DOCS) {
    const raw = await getText(
      `https://raw.githubusercontent.com/${REPO}/${REF}/${source}`,
    );
    const body = rewriteLinks(raw.replace(/^# .*\n/, ""), source);
    const frontmatter = [
      "---",
      `title: ${JSON.stringify(title)}`,
      `source: ${JSON.stringify(source)}`,
      "---",
      "",
    ].join("\n");
    await writeFile(path.join(outDir, `${slug}.md`), frontmatter + body);
  }
  console.log(`docs: ${DOCS.length} pages`);
}

async function fetchData() {
  const [releases, contributors, milestones] = await Promise.all([
    getJson(`https://api.github.com/repos/${REPO}/releases?per_page=30`),
    getJson(`https://api.github.com/repos/${REPO}/contributors?per_page=100`),
    getJson(
      `https://api.github.com/repos/${REPO}/milestones?state=open&per_page=20`,
    ),
  ]);

  const people = contributors
    .filter((person) => person.type === "User")
    .map((person) => ({
      login: person.login,
      url: person.html_url,
      avatar: `https://github.com/${person.login}.png?size=128`,
      contributions: person.contributions,
    }));

  const data = {
    fetchedAt: new Date().toISOString(),
    releases: releases.map((release) => ({
      tag: release.tag_name,
      name: release.name || release.tag_name,
      url: release.html_url,
      publishedAt: release.published_at,
      body: release.body || "",
      prerelease: release.prerelease,
    })),
    contributors: people,
    milestones: milestones.map((milestone) => ({
      title: milestone.title,
      description: milestone.description || "",
      url: milestone.html_url,
      openIssues: milestone.open_issues,
      closedIssues: milestone.closed_issues,
    })),
  };
  await writeFile(
    path.join(ROOT, "src/data/github.json"),
    JSON.stringify(data, null, 2) + "\n",
  );
  console.log(
    `data: ${data.releases.length} releases, ${people.length} contributors, ${data.milestones.length} milestones`,
  );
}

const snapshot = path.join(ROOT, "src/data/github.json");
try {
  await fetchDocs();
  await fetchData();
} catch (error) {
  if (await exists(snapshot)) {
    console.warn(`fetch failed (${error.message}); keeping committed snapshot`);
  } else {
    throw error;
  }
}
