import { readFileSync } from "node:fs";

const queue = JSON.parse(readFileSync("tasks/queue.json", "utf8"));
const allowedPriorities = new Set(["P0", "P1", "P2", "P3"]);
const allowedStatuses = new Set(["pending", "in_progress", "blocked", "review", "done", "cancelled"]);
const errors = [];

if (queue.schema_version !== 1) errors.push("schema_version must be 1");
if (!Number.isInteger(queue.max_active_tasks) || queue.max_active_tasks < 1) {
  errors.push("max_active_tasks must be a positive integer");
}
if (!Array.isArray(queue.tasks)) errors.push("tasks must be an array");

const ids = new Set();
let active = 0;
for (const [index, task] of (queue.tasks ?? []).entries()) {
  const prefix = `tasks[${index}]`;
  if (!task.id || typeof task.id !== "string") errors.push(`${prefix}.id is required`);
  else if (ids.has(task.id)) errors.push(`duplicate task id: ${task.id}`);
  else ids.add(task.id);
  if (!task.title || typeof task.title !== "string") errors.push(`${prefix}.title is required`);
  if (!allowedPriorities.has(task.priority)) errors.push(`${prefix}.priority is invalid`);
  if (!allowedStatuses.has(task.status)) errors.push(`${prefix}.status is invalid`);
  if (!Array.isArray(task.acceptance_criteria) || task.acceptance_criteria.length === 0) {
    errors.push(`${prefix}.acceptance_criteria must be a non-empty array`);
  }
  if (["in_progress", "review"].includes(task.status)) active += 1;
}
if (active > queue.max_active_tasks) {
  errors.push(`active task limit exceeded: ${active}/${queue.max_active_tasks}`);
}

if (errors.length) {
  console.error("Queue validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}
console.log(`Queue valid: ${queue.tasks.length} tasks; active ${active}/${queue.max_active_tasks}.`);
