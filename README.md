# Aither site

Static presentation and documentation site for
[Aither Runtime](https://github.com/watashi-00/Aither), the embeddable
AI agent runtime for Java and TypeScript.

Content is fetched from the main repository at build time (README docs
allowlist, releases, contributors, milestones) and baked into static
HTML. The deployed site makes no runtime calls to GitHub. If the API is
unavailable during a build, the committed snapshot in `src/data/` is
used instead.

```bash
npm install
npm run build   # fetch content, then astro build
npm run preview
```

A release in the main repository requires no manual edit here: the
daily scheduled rebuild refreshes changelog, contributors, and docs.
