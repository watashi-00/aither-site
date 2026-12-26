// Single reading order for the documentation, shared by the docs index
// and the per-page navigation. Pages not listed here still appear, after
// the listed ones, so a new fetched doc is never hidden by this list.
export const DOCS_ORDER = [
  "quickstart", "java-sdk", "js-sdk", "spring-boot", "spring-ai",
  "providers", "context-budget", "sdk-contract", "testing",
  "observability", "concurrency", "persistence", "retrieval",
  "extensions", "service", "native-transport", "performance",
  "fuzzing", "devkits", "building",
];

export function sortDocs<T extends { id: string }>(docs: T[]): T[] {
  const rank = (id: string) => {
    const index = DOCS_ORDER.indexOf(id);
    return index === -1 ? DOCS_ORDER.length : index;
  };
  return [...docs].sort(
    (a, b) => rank(a.id) - rank(b.id) || a.id.localeCompare(b.id),
  );
}
