import { expect, test } from '@playwright/test';
import { validateScenarios } from '../../src/utils/validation';

/** Browser-free checks that the test-data validator rejects bad scenario files. */

const validScenario = () => ({
  id: 'TC-100',
  project: 'Web Application',
  task: 'Some task',
  status: 'To Do',
  tags: ['Feature'],
});

test.describe('Scenario data validation', () => {
  test('accepts a well-formed scenario', () => {
    expect(validateScenarios([validScenario()])).toHaveLength(1);
  });

  const invalidCases: Array<[string, unknown, RegExp]> = [
    ['non-array input', { id: 'TC-1' }, /non-empty array/],
    ['empty array', [], /non-empty array/],
    ['duplicate ids', [validScenario(), validScenario()], /TC-100: duplicate scenario id/],
    ['missing id', [{ ...validScenario(), id: undefined }], /scenario\[0\]: "id" must be a non-empty string/],
    ['blank project', [{ ...validScenario(), project: '  ' }], /"project" must be a non-empty string/],
    ['padded task name', [{ ...validScenario(), task: ' Some task' }], /"task" must be a non-empty string with no leading\/trailing spaces/],
    ['missing task', [{ ...validScenario(), task: undefined }], /"task" must be a non-empty string/],
    ['unknown status', [{ ...validScenario(), status: 'Blocked' }], /"status" must be one of/],
    ['tags not an array', [{ ...validScenario(), tags: 'Feature' }], /"tags" must be a non-empty array/],
    ['empty tags', [{ ...validScenario(), tags: [] }], /"tags" must be a non-empty array/],
    ['non-string tag', [{ ...validScenario(), tags: ['Feature', 42] }], /every tag must be a non-empty string/],
    ['padded tag', [{ ...validScenario(), tags: ['Feature '] }], /every tag must be a non-empty string with no leading\/trailing spaces/],
    ['duplicate tag', [{ ...validScenario(), tags: ['Bug', 'Bug'] }], /"tags" contains duplicates/],
    ['unknown field (typo)', [{ ...validScenario(), staus: 'Done' }], /unknown field "staus"/],
  ];

  for (const [name, input, expectedError] of invalidCases) {
    test(`rejects ${name}`, () => {
      expect(() => validateScenarios(input)).toThrow(expectedError);
    });
  }
});
