// Syntax colors drawn from the site palette.
export const codeTheme = {
  name: "aither",
  type: "dark" as const,
  colors: { "editor.background": "#0d0d0d", "editor.foreground": "#f5f5f5" },
  tokenColors: [
    { scope: ["comment"], settings: { foreground: "#808080", fontStyle: "italic" } },
    { scope: ["keyword", "storage"], settings: { foreground: "#f59e0b" } },
    { scope: ["string"], settings: { foreground: "#fcd38d" } },
    { scope: ["punctuation", "keyword.operator"], settings: { foreground: "#a0a0a0" } },
  ],
};
