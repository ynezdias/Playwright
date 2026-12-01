import rawScenarios from '../data/task-scenarios.json';
import { validateScenarios, type TaskScenario } from './validation';

/**
 * Validated acceptance scenarios. Validation runs when the spec file is loaded,
 * so malformed data fails test collection before any browser is launched.
 */
export const taskScenarios: readonly TaskScenario[] = validateScenarios(rawScenarios as unknown);
