# Aither site

Static presentation and documentation site for
[Aither Runtime](https://github.com/watashi-00/Aither), the embeddable
AI agent runtime for Java and TypeScript.

Content is fetched from the main repository at build time (README docs
allowlist, releases, contributors, milestones) and baked into static
HTML. If the API is unavailable during a build, the committed snapshot
in `src/data/` is used instead. The one exception is the milestone
status on the home page: the browser refreshes it from the public
GitHub API, cached for an hour per visitor, and falls back to the
baked values on any failure.

```bash
npm install
npm run build   # fetch content, then astro build
npm run preview
```

A release in the main repository requires no manual edit here: the
release workflow in the main repository pings the Pages deploy hook,
and the rebuild refreshes changelog, contributors, and docs.
