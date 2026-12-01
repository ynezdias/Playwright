import { getCredentials } from '../src/utils/env';
import { taskScenarios } from '../src/utils/test-data';
import { test } from './fixtures/test-fixtures';

/**
 * One test per entry in src/data/task-scenarios.json.
 * Adding a scenario = adding a JSON entry; no code changes needed here.
 */
test.describe('Task board validation', () => {
  for (const scenario of taskScenarios) {
    test(`${scenario.id}: ${scenario.project} › "${scenario.task}" is in ${scenario.status}`, async ({
      loginPage,
      projectsPage,
      boardPage,
    }) => {
      await loginPage.login(getCredentials());
      await projectsPage.openProject(scenario.project);
      await boardPage.verifyTask(scenario.task, scenario.status, scenario.tags);
    });
  }
});
