import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { codeTheme } from "./src/lib/code-theme";

export default defineConfig({
  site: "https://aither-site.pages.dev",
  integrations: [sitemap()],
  markdown: { shikiConfig: { theme: codeTheme } },
});
