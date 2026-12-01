/** Board columns observed in the demo app. */
export const TASK_STATUSES = ['To Do', 'In Progress', 'Review', 'Done'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export interface TaskScenario {
  id: string;
  project: string;
  task: string;
  status: TaskStatus;
  tags: string[];
}

const SCENARIO_KEYS = ['id', 'project', 'task', 'status', 'tags'] as const;

/** Non-empty and no leading/trailing whitespace (the UI renders trimmed text). */
function isCleanString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value === value.trim();
}

function isTaskStatus(value: unknown): value is TaskStatus {
  return (TASK_STATUSES as readonly unknown[]).includes(value);
}

/** Returns a list of problems with one scenario entry (empty list = valid). */
function findProblems(entry: unknown, label: string): string[] {
  if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) {
    return [`${label}: must be an object`];
  }
  const record = entry as Record<string, unknown>;
  const problems: string[] = [];

  for (const key of Object.keys(record)) {
    if (!(SCENARIO_KEYS as readonly string[]).includes(key)) {
      problems.push(`${label}: unknown field "${key}"`);
    }
  }
  for (const key of ['id', 'project', 'task'] as const) {
    if (!isCleanString(record[key])) {
      problems.push(`${label}: "${key}" must be a non-empty string with no leading/trailing spaces`);
    }
  }
  if (!isTaskStatus(record.status)) {
    problems.push(
      `${label}: "status" must be one of ${TASK_STATUSES.join(', ')} (got ${JSON.stringify(record.status)})`,
    );
  }

  const tags = record.tags;
  if (!Array.isArray(tags) || tags.length === 0) {
    problems.push(`${label}: "tags" must be a non-empty array of strings`);
  } else if (!tags.every(isCleanString)) {
    problems.push(`${label}: every tag must be a non-empty string with no leading/trailing spaces`);
  } else if (new Set(tags).size !== tags.length) {
    problems.push(`${label}: "tags" contains duplicates`);
  }
  return problems;
}

/**
 * Validates raw (untyped) scenario data and returns it typed.
 * Collects every problem before throwing so a bad data file is fixed in one pass.
 */
export function validateScenarios(input: unknown): TaskScenario[] {
  if (!Array.isArray(input) || input.length === 0) {
    throw new Error('Invalid test data: expected a non-empty array of scenarios');
  }

  const problems = input.flatMap((entry, index) => {
    const id = (entry as { id?: unknown } | null)?.id;
    return findProblems(entry, isCleanString(id) ? id : `scenario[${index}]`);
  });

  const seen = new Set<string>();
  for (const entry of input as Array<{ id?: unknown }>) {
    if (!isCleanString(entry?.id)) continue;
    if (seen.has(entry.id)) problems.push(`${entry.id}: duplicate scenario id`);
    seen.add(entry.id);
  }

  if (problems.length > 0) {
    throw new Error(`Invalid test data:\n  - ${problems.join('\n  - ')}`);
  }
  return input as TaskScenario[];
}
