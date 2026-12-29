import fs from "node:fs";
import path from "node:path";
import { GoogleGenAI } from "@google/genai";
import { checkCoverage } from "./checkCoverage.mjs";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.error("Missing GEMINI_API_KEY in environment.");
  process.exit(1);
}

const ai = new GoogleGenAI({ apiKey });

const systemPrompt = fs.readFileSync(
  path.join(process.cwd(), "prompts/zeroSkipSystemPrompt.txt"),
  "utf8"
);

const sampleUnit = {
  subject: "Operating Systems",
  unit: "Unit 2 - Process Scheduling",
  topics: [
    "FCFS Scheduling",
    "SJF and SRTF",
    "Round Robin",
    "Priority Scheduling & Starvation",
  ],
};

// Keep responseSchema aligned with your strict schema fields (avoid Draft 2020-12 $schema/const if rejected).
const responseSchema = {
  type: "OBJECT",
  required: ["subject", "unit", "source_order_locked", "coverage", "topics"],
  properties: {
    subject: { type: "STRING" },
    unit: { type: "STRING" },
    source_order_locked: { type: "BOOLEAN" },
    coverage: {
      type: "OBJECT",
      required: ["input_count", "output_count", "missing_titles"],
      properties: {
        input_count: { type: "INTEGER" },
        output_count: { type: "INTEGER" },
        missing_titles: { type: "ARRAY", items: { type: "STRING" } },
      },
    },
    topics: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        required: [
          "index",
          "original_title",
          "core_summary",
          "ai_lens",
          "failure_mode",
          "micro_lab",
          "exam_bridge",
        ],
        properties: {
          index: { type: "INTEGER" },
          original_title: { type: "STRING" },
          core_summary: { type: "STRING" },
          ai_lens: { type: "STRING" },
          failure_mode: { type: "STRING" },
          micro_lab: { type: "STRING" },
          exam_bridge: { type: "STRING" },
        },
      },
    },
  },
};

let response;
for (let attempt = 1; attempt <= 4; attempt++) {
  try {
    response = await ai.models.generateContent({
  model: "gemini-3.5-flash-lite",
  contents: JSON.stringify(sampleUnit),
  config: {
    systemInstruction: systemPrompt,
    responseMimeType: "application/json",
    responseSchema,
  },
});
    break;
  } catch (err) {
    const msg = String(err?.message || err || "");
    const isTransient = err?.status === 503 || err?.status === 429 || msg.includes("503") || msg.includes("429") || msg.includes("UNAVAILABLE");
    if (attempt === 4 || !isTransient) throw err;
    const waitMs = attempt * 2000 + Math.floor(Math.random() * 400);
    console.warn(`Transient error (attempt ${attempt}/3), retrying in ${waitMs}ms...`);
    await sleep(waitMs);
  }
}

const overlayOutput = JSON.parse(response.text);
const coverageReport = checkCoverage(sampleUnit.topics, overlayOutput);

console.log("Coverage Report:", JSON.stringify(coverageReport, null, 2));

if (!coverageReport.passed) {
  console.error("Zero-skip check failed. Inspect missingTopics / orderMismatches.");
  process.exit(1);
}

fs.mkdirSync("outputs", { recursive: true });
fs.writeFileSync(
  "outputs/os-unit2-overlay.json",
  JSON.stringify(overlayOutput, null, 2)
);
console.log("Saved outputs/os-unit2-overlay.json");
