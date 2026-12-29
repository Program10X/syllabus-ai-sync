function normalizeTitle(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function checkCoverage(inputTopics, overlayOutput) {
  const outputTopics = Array.isArray(overlayOutput?.topics) ? overlayOutput.topics : [];

  const normalizedInputs = inputTopics.map(normalizeTitle);
  const normalizedOutputs = outputTopics.map((t) => normalizeTitle(t?.original_title));

  const missingTopics = inputTopics.filter(
    (_, i) => !normalizedOutputs.includes(normalizedInputs[i])
  );

  const orderMismatches = [];
  const maxLen = Math.max(inputTopics.length, outputTopics.length);

  for (let i = 0; i < maxLen; i++) {
    const expectedIndex = i + 1;
    const actualIndex = outputTopics[i]?.index;
    const expectedTitle = inputTopics[i] ?? "(missing)";
    const actualTitle = outputTopics[i]?.original_title ?? "(missing)";

    if (
      actualIndex !== expectedIndex ||
      normalizedInputs[i] !== normalizedOutputs[i]
    ) {
      orderMismatches.push({
        position: expectedIndex,
        expectedTitle,
        actualTitle,
        actualIndex: actualIndex ?? null,
      });
    }
  }

  const passed =
    inputTopics.length === outputTopics.length &&
    missingTopics.length === 0 &&
    orderMismatches.length === 0;

  return {
    passed,
    inputCount: inputTopics.length,
    outputCount: outputTopics.length,
    missingTopics,
    orderMismatches,
  };
}

// Quick local test (run: node scripts/checkCoverage.mjs)
if (import.meta.url === `file://${process.argv[1]}`) {
  const sampleInput = [
    "FCFS Scheduling",
    "SJF and SRTF",
    "Round Robin",
    "Priority Scheduling & Starvation",
  ];

  const sampleOutput = {
    subject: "Operating Systems",
    unit: "Unit 2 - Process Scheduling",
    source_order_locked: true,
    coverage: { input_count: 4, output_count: 4, missing_titles: [] },
    topics: [
      { index: 1, original_title: "FCFS Scheduling" },
      { index: 2, original_title: "SJF and SRTF" },
      { index: 3, original_title: "Round Robin" },
      { index: 4, original_title: "Priority Scheduling & Starvation" },
    ],
  };

  console.log(JSON.stringify(checkCoverage(sampleInput, sampleOutput), null, 2));
}
