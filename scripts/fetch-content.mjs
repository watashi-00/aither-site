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
  ["quickstart", "examples/quickstart/README.md", "Runnable quickstarts",
    "Runnable Aither quickstarts: complete local AI workspace apps in Java and TypeScript using the embeddable LLM runtime, no Python required."],
  ["java-sdk", "sdks/aither-java/README.md", "Java SDK",
    "Aither Java SDK: an LLM SDK for Java without Python. Typed chat, streaming, embeddings, retrieval and resident agents embedded in your JVM process."],
  ["js-sdk", "sdks/aither-js/README.md", "JavaScript / TypeScript SDK",
    "Aither JavaScript and TypeScript SDK: embed an LLM agent runtime in Node.js with chat, streaming, embeddings, retrieval and Lua extensions."],
  ["spring-boot", "sdks/aither-java/spring-boot-starter/README.md", "Spring Boot starter",
    "Aither Spring Boot starter: auto-configuration for the embeddable LLM runtime in Spring Boot applications, Java 17 or newer."],
  ["spring-ai", "sdks/aither-java/spring-ai/README.md", "Spring AI integration",
    "Aither Spring AI integration: ChatModel and EmbeddingModel adapters, plus how Aither compares as a Spring AI alternative in measured benchmarks."],
  ["providers", "docs/providers.md", "Providers and resilience",
    "LLM providers in Aither: Ollama, OpenAI, OpenAI-compatible APIs and Anthropic, with retry, circuit breaker, rate limiting and fallback chains."],
  ["context-budget", "docs/context-budget.md", "Context budget",
    "Context budget in Aither: per-turn token limits, history compaction, memory and token counting for resident conversations."],
  ["observability", "docs/observability.md", "Observability, usage and cost",
    "Observability in Aither: structured span events for provider calls, tools, retrieval and agent runs, with usage and cost accounting."],
  ["sdk-contract", "docs/sdk-contract.md", "SDK contract",
    "Aither SDK contract: public API surfaces, compatibility policy for the 0.x stage and the guarantees intended from 1.0."],
  ["testing", "docs/testing.md", "Testing, fake provider and replay",
    "Deterministic testing for LLM apps and agents: scriptable fake provider, record and replay of real conversations, and an eval harness, offline."],
  ["concurrency", "docs/concurrency.md", "Concurrency",
    "Concurrency in the Aither embeddable LLM runtime: many resident conversations in one process, worker pools, cancellation and overload behavior."],
  ["persistence", "docs/persistence.md", "Persistence and retrieval stores",
    "Persistence for LLM agents in Aither: conversation sessions and vector documents in memory, PostgreSQL with pgvector, or Qdrant, with a built-in PostgreSQL client."],
  ["retrieval", "docs/retrieval.md", "Retrieval",
    "Retrieval augmented generation in Aither: embeddings, vector store contracts and indexing shared across the Java and JavaScript SDKs."],
  ["extensions", "docs/extensions.md", "Lua extensions",
    "Lua extensions for the Aither runtime: trusted packages that add tools and behavior to the embedded LLM agent runtime."],
  ["service", "docs/service.md", "Service mode",
    "Aither service mode: run the embeddable LLM runtime as a standalone HTTP service with the Docker image instead of embedding the SDK."],
  ["native-transport", "docs/native-transport.md", "Native transport",
    "Native transport in Aither: TCP and TLS, HTTP parsing and the in-process C shim behind the Java and TypeScript SDKs."],
  ["performance", "docs/performance.md", "Performance",
    "Aither performance measurements: memory per resident conversation, per-turn overhead and throughput, with conditions and limits stated."],
  ["fuzzing", "docs/fuzzing.md", "Fuzzing",
    "Fuzzing the Aither runtime: libFuzzer harnesses with AddressSanitizer and UndefinedBehaviorSanitizer over parsers that consume untrusted bytes."],
  ["devkits", "docs/devkits.md", "Pull request devkits",
    "Aither pull request devkits: download the exact native bundles a pull request produced, with checksum and metadata verification."],
  ["building", "docs/BUILDING.md", "Building from source",
    "Building Aither from source: the Lua runtime, native C transport and language bindings for contributors."],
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
    if (doc) return `](/docs/${doc[0]}/${anchor ? `#${anchor}` : ""})`;
    return `](https://github.com/${REPO}/blob/${REF}/${resolved}${anchor ? `#${anchor}` : ""})`;
  });
}

async function fetchDocs() {
  const outDir = path.join(ROOT, "src/content/docs");
  await mkdir(outDir, { recursive: true });
  // Fetch every page before writing any, so a failed fetch cannot
  // leave a half-updated content directory behind.
  const pages = [];
  for (const [slug, source, title, description] of DOCS) {
    const raw = await getText(
      `https://raw.githubusercontent.com/${REPO}/${REF}/${source}`,
    );
    const body = rewriteLinks(raw.replace(/^# .*\n/, ""), source);
    const frontmatter = [
      "---",
      `title: ${JSON.stringify(title)}`,
      `source: ${JSON.stringify(source)}`,
      `description: ${JSON.stringify(description)}`,
      "---",
      "",
    ].join("\n");
    pages.push([path.join(outDir, `${slug}.md`), frontmatter + body]);
  }
  for (const [file, content] of pages) await writeFile(file, content);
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

// Docs and data fall back independently: an API failure must not
// discard freshly fetched docs, and a docs failure must not block
// fresh release data. Either phase may keep the committed snapshot,
// so an offline build still succeeds from the committed files.
const snapshot = path.join(ROOT, "src/data/github.json");
let failures = 0;
for (const [label, run] of [["docs", fetchDocs], ["data", fetchData]]) {
  try {
    await run();
  } catch (error) {
    failures += 1;
    console.warn(
      `${label} fetch failed (${error.message}); keeping committed snapshot`,
    );
  }
}
if (failures === 2 && !(await exists(snapshot))) {
  throw new Error("fetch failed and no committed snapshot exists");
}
