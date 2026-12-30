// Published differential benchmark (measured 2026-12-21). One source for
// the home chart and the benchmarks table.
export const benchRows = [
  ["Aither (Java SDK)", "146", "4,643", "70.6", "207.8", "14,388", "418", "51.4/52.0/52.5", "418", "67.2"],
  ["Spring AI 2.1.1", "825", "3,299", "181.5", "353.2", "18,008", "1,841", "50.8/51.0/51.3", "233", "1,288"],
  ["LangChain4j 1.25.0", "407", "3,959", "121.0", "295.6", "18,311", "1,116", "50.8/51.0/51.0", "314", "51.4"],
  ["LangChain (Python)", "86", "11,086", "105.8", "151.4", "4,781", "n/a", "51.7/52.4/52.6", "793", "99.8"],
];

// `column` indexes into benchRows.
export const homeMetrics = [
  { id: "heap", column: 6, label: "Heap per resident", unit: "B", better: "Lower is better.", note: "Java heap. LangChain Python has no comparable figure." },
  { id: "rss", column: 4, label: "Memory at 10,000", unit: "MiB", better: "Lower is better.", note: "Process RSS. LangChain Python is lowest, on a different stack." },
  { id: "init", column: 1, label: "Init time", unit: "ms", better: "Lower is better.", note: "LangChain Python starts faster than Aither." },
  { id: "rps", column: 8, label: "Throughput", unit: "req/s", better: "Higher is better.", note: "Concurrency 64, default configurations. LangChain Python is highest." },
  { id: "create", column: 2, label: "Creating 10,000", unit: "ms", better: "Lower is better.", note: "Aither loses this to both JVM contenders." },
];
