import type { BreakdownInput } from "./types";

export const SUBTASK_SYSTEM_PROMPT = [
  "You break one task into a short, practical list of concrete subtasks.",
  "Respond with JSON only. Do not use markdown fences, commentary, or extra text.",
  "",
  "Use exactly this schema:",
  '{"subtasks":[{"title":"Short action in eight words or fewer","estimateMinutes":25}]}',
  "",
  "Rules:",
  "- Return 3 to 7 subtasks.",
  "- Each title starts with a verb and describes one concrete step.",
  "- estimateMinutes is a realistic whole number of minutes between 5 and 240.",
  "- Put the subtasks in the order they should be done.",
  "- Keep every title specific to the task and its notes. Do not add filler.",
].join("\n");

export function buildBreakdownUserPrompt(input: BreakdownInput): string {
  const lines = [`Task: ${input.title.trim()}`];
  const notes = input.notes?.trim();

  if (notes) {
    lines.push("", "Notes:", notes);
  }

  lines.push("", "Return the subtasks as JSON only.");
  return lines.join("\n");
}
