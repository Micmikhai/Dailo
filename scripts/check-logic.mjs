import assert from "node:assert/strict";

import { isFallbackEligible } from "../lib/ai/fallback.ts";
import { getOpenRouterCandidates, OPENROUTER_FREE_MODELS } from "../lib/ai/providers.ts";
import { AiParseError, parseSubtaskSuggestions } from "../lib/ai/parse.ts";
import {
  extractEmptyContentFallback,
  extractMessageContent,
} from "../lib/ai/response.ts";
import {
  addDays,
  describeDay,
  formatDateWithYear,
  formatLongDate,
  isValidDayKey,
  parseDayKey,
  toDayKey,
} from "../lib/dates.ts";
import { formatMinutes } from "../lib/format.ts";
import {
  canMoveWithinPriority,
  nextOrderForDay,
  reorderTasksForDay,
  sortTasksForDay,
} from "../lib/tasks/ordering.ts";
import { summarizeTasks } from "../lib/tasks/summary.ts";

function makeTask(id, priority, order, date = "2026-12-27") {
  return {
    id,
    title: `Task ${id}`,
    date,
    priority,
    done: false,
    notes: "",
    order,
    subtasks: [],
  };
}

// Dates: local day keys, no UTC drift.
assert.equal(formatLongDate("2026-12-27"), "Sunday, 27 December");
assert.equal(formatDateWithYear("2026-12-27"), "27 December 2026");
assert.equal(isValidDayKey("2026-02-30"), false);
assert.equal(isValidDayKey("2026-12-27"), true);
assert.equal(parseDayKey("not-a-date"), null);
assert.equal(addDays("2026-12-31", 1), "2027-01-01");
assert.equal(addDays("2026-03-28", 2), "2026-03-30");
assert.equal(toDayKey(parseDayKey("2026-12-27")), "2026-12-27");
assert.equal(describeDay("2026-12-27", "2026-12-27"), "Today");
assert.equal(describeDay("2026-12-28", "2026-12-27"), "Tomorrow");
assert.equal(describeDay("2026-12-26", "2026-12-27"), "Yesterday");
assert.equal(describeDay("2027-01-05", "2026-12-27"), "A day ahead");

// Duration formatting.
assert.equal(formatMinutes(0), "0 min");
assert.equal(formatMinutes(45), "45 min");
assert.equal(formatMinutes(60), "1 hr");
assert.equal(formatMinutes(90), "1 hr 30 min");
assert.equal(formatMinutes(125), "2 hr 5 min");

// AI JSON parsing: strict schema, fences, prose, arrays, and malformed output.
assert.deepEqual(
  parseSubtaskSuggestions(
    '```json\n{"subtasks":[{"title":"Draft outline","estimateMinutes":15},{"title":"Write body","estimateMinutes":40}]}\n```',
  ),
  [
    { title: "Draft outline", estimateMinutes: 15 },
    { title: "Write body", estimateMinutes: 40 },
  ],
);
assert.deepEqual(
  parseSubtaskSuggestions('Here you go: {"subtasks":[{"title":"Step {one}","estimateMinutes":"20 minutes"}]} Done.'),
  [{ title: "Step {one}", estimateMinutes: 20 }],
);
assert.deepEqual(parseSubtaskSuggestions('[{"title":"Call the vendor","minutes":10}]'), [
  { title: "Call the vendor", estimateMinutes: 10 },
]);
assert.deepEqual(parseSubtaskSuggestions('{"tasks":["Plan", "Do", "Review"]}'), [
  { title: "Plan", estimateMinutes: null },
  { title: "Do", estimateMinutes: null },
  { title: "Review", estimateMinutes: null },
]);
assert.deepEqual(
  parseSubtaskSuggestions(
    '{"subtasks":[{"title":"Plan","estimateMinutes":5},{"title":"plan","estimateMinutes":6},{"title":"A","estimateMinutes":1},{"title":"B","estimateMinutes":1},{"title":"C","estimateMinutes":1},{"title":"D","estimateMinutes":1},{"title":"E","estimateMinutes":1},{"title":"F","estimateMinutes":1}]}',
  ).map((item) => item.title),
  ["Plan", "A", "B", "C", "D", "E", "F"],
);
assert.deepEqual(parseSubtaskSuggestions('{"subtasks":[{"title":"Long step","estimateMinutes":99999}]}'), [
  { title: "Long step", estimateMinutes: 1440 },
]);
assert.throws(() => parseSubtaskSuggestions("No JSON here."), AiParseError);
assert.throws(() => parseSubtaskSuggestions('{"subtasks": "not a list"}'), AiParseError);
assert.throws(() => parseSubtaskSuggestions('{"subtasks": []}'), AiParseError);

// Task ordering: priority first, then manual order, then id.
const sorted = sortTasksForDay(
  [
    makeTask("low-1", "low", 0),
    makeTask("high-b", "high", 2),
    makeTask("high-a", "high", 1),
    makeTask("medium-a", "medium", 0),
    makeTask("high-a2", "high", 1),
    makeTask("other-day", "high", 0, "2026-12-28"),
  ],
  "2026-12-27",
);
assert.deepEqual(
  sorted.map((task) => task.id),
  ["high-a", "high-a2", "high-b", "medium-a", "low-1"],
);
assert.equal(canMoveWithinPriority(sorted, 0, -1), false);
assert.equal(canMoveWithinPriority(sorted, 0, 1), true);
assert.equal(canMoveWithinPriority(sorted, 2, 1), false);

// Reorder only works within the same priority group.
const before = [
  makeTask("high-a", "high", 0),
  makeTask("high-b", "high", 1),
  makeTask("medium-a", "medium", 2),
  makeTask("medium-b", "medium", 3),
  makeTask("other-day", "high", 0, "2026-12-28"),
];
const swapped = reorderTasksForDay(before, "2026-12-27", "high-a", "high-b");
assert.ok(swapped);
assert.deepEqual(
  sortTasksForDay(swapped, "2026-12-27").map((task) => task.id),
  ["high-b", "high-a", "medium-a", "medium-b"],
);
assert.equal(swapped.find((task) => task.id === "other-day")?.order, 0);
assert.equal(reorderTasksForDay(before, "2026-12-27", "high-a", "medium-a"), null);
const mediumSwapped = reorderTasksForDay(before, "2026-12-27", "medium-a", "medium-b");
assert.ok(mediumSwapped);
assert.deepEqual(
  sortTasksForDay(mediumSwapped, "2026-12-27").map((task) => task.id),
  ["high-a", "high-b", "medium-b", "medium-a"],
);

// Moving a task to another day: one past the highest order used on the destination day.
const twoDays = [
  makeTask("source-a", "high", 0, "2026-12-27"),
  makeTask("source-b", "high", 1, "2026-12-27"),
  makeTask("dest-a", "low", 4, "2026-12-28"),
  makeTask("dest-b", "high", 9, "2026-12-28"),
  makeTask("dest-c", "medium", 2, "2026-12-28"),
];
assert.equal(nextOrderForDay(twoDays, "2026-12-28", "source-a"), 10);
assert.equal(nextOrderForDay(twoDays, "2026-12-29"), 0);
assert.equal(nextOrderForDay(twoDays, "2026-12-28", "dest-b"), 5);

// OpenRouter fallback is limited to errors another free model could plausibly fix.
for (const code of ["rate_limit", "model_unavailable", "server", "network", "empty"]) {
  assert.equal(isFallbackEligible({ code }, "openrouter"), true, `${code} should fall back`);
  assert.equal(isFallbackEligible({ code }, "openai"), false, `${code} must not fall back on OpenAI`);
}
for (const code of ["auth", "timeout", "missing_key", "parse", "aborted", "unknown"]) {
  assert.equal(isFallbackEligible({ code }, "openrouter"), false, `${code} must not fall back`);
}

// Response text extraction: visible content first, reasoning fields only for empty content.
function completion(message) {
  return { choices: [{ message }] };
}

assert.equal(extractMessageContent(completion({ content: "hello" })), "hello");
assert.equal(extractMessageContent(completion({ content: [{ text: "a" }, { text: "b" }] })), "ab");
assert.equal(extractMessageContent(completion({ content: null })), null);
assert.equal(extractMessageContent({ choices: [] }), null);

const jsonReply = '{"subtasks":[{"title":"Draft outline","estimateMinutes":15}]}';
assert.equal(extractEmptyContentFallback(completion({ content: "", reasoning: jsonReply })), jsonReply);
assert.equal(
  extractEmptyContentFallback(completion({ content: null, reasoning_content: `Thinking... ${jsonReply}` })),
  `Thinking... ${jsonReply}`,
);
assert.equal(
  extractEmptyContentFallback(
    completion({ content: "", reasoning_details: [{ type: "reasoning.text", text: jsonReply }] }),
  ),
  jsonReply,
);
assert.equal(extractEmptyContentFallback(completion({ content: "normal", reasoning: jsonReply })), null);
assert.equal(extractEmptyContentFallback(completion({ content: "", reasoning: "   " })), null);
assert.equal(extractEmptyContentFallback(completion({ content: null })), null);
assert.deepEqual(parseSubtaskSuggestions(extractEmptyContentFallback(completion({ content: "", reasoning: jsonReply }))), [
  { title: "Draft outline", estimateMinutes: 15 },
]);

// Summary totals.
const summary = summarizeTasks([
  {
    ...makeTask("one", "high", 0),
    done: true,
    subtasks: [
      { id: "s1", title: "A", estimateMinutes: 30, done: true },
      { id: "s2", title: "B", estimateMinutes: null, done: false },
    ],
  },
  {
    ...makeTask("two", "low", 1),
    subtasks: [{ id: "s3", title: "C", estimateMinutes: 45, done: false }],
  },
]);
assert.deepEqual(summary, { total: 2, done: 1, estimatedMinutes: 75 });

// OpenRouter presets: verified free ids plus selected model first, without duplicates.
for (const preset of OPENROUTER_FREE_MODELS) {
  assert.ok(preset.id.endsWith(":free"), `Preset ${preset.id} should end in :free`);
}
const customCandidates = getOpenRouterCandidates("custom/model:free");
assert.equal(customCandidates[0], "custom/model:free");
assert.equal(customCandidates.length, OPENROUTER_FREE_MODELS.length + 1);
const presetCandidates = getOpenRouterCandidates(OPENROUTER_FREE_MODELS[1].id);
assert.equal(presetCandidates[0], OPENROUTER_FREE_MODELS[1].id);
assert.equal(presetCandidates.length, OPENROUTER_FREE_MODELS.length);
assert.equal(new Set(presetCandidates).size, presetCandidates.length);

console.log("Logic checks passed.");
