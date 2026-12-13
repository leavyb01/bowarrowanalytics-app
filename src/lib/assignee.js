export function normalizeAssignee(value) {
  return typeof value === "string" ? value.trim() : "";
}

export function assigneeLabel(value) {
  return normalizeAssignee(value) || "Unassigned";
}

export function databaseAssignee(value) {
  return normalizeAssignee(value) || null;
}
