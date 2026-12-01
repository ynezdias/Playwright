import { expect, test, type Locator, type Page } from '@playwright/test';
import type { TaskStatus } from '../utils/validation';

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Kanban board of the open project.
 *
 * DOM relationships (from inspecting the app):
 *   main
 *   └─ column  <div>   ← parent of  <h2>To Do <span>(2)</span></h2>
 *      └─ card <div>   ← parent of  <h3>Task title</h3>
 *         ├─ <p> description
 *         ├─ <div> <span>Tag</span> <span>Tag</span>      ← tags: card > div > span
 *         └─ <div> <div><svg/><span>Assignee</span></div> ...  (deeper, so not matched)
 */
export class BoardPage {
  private readonly board: Locator;

  constructor(page: Page) {
    this.board = page.getByRole('main');
  }

  /** Column headings include a live count, e.g. "In Progress (1)", so match the status name exactly plus the count. */
  private columnHeading(status: TaskStatus): Locator {
    return this.board.getByRole('heading', {
      level: 2,
      name: new RegExp(`^${escapeRegExp(status)} \\(\\d+\\)$`),
    });
  }

  private column(status: TaskStatus): Locator {
    return this.columnHeading(status).locator('..');
  }

  private taskTitles(scope: Locator, task: string): Locator {
    return scope.getByRole('heading', { level: 3, name: task, exact: true });
  }

  private taskCard(status: TaskStatus, task: string): Locator {
    return this.taskTitles(this.column(status), task).locator('..');
  }

  private tagsOf(card: Locator): Locator {
    return card.locator(':scope > div > span');
  }

  /**
   * Verifies, in order of scope:
   *   1. the status column exists,
   *   2. the task appears exactly once inside that column,
   *   3. the task appears exactly once on the whole board (no duplicate in another column),
   *   4. the card's tags are exactly the expected set (order-independent, no extras).
   */
  async verifyTask(task: string, status: TaskStatus, expectedTags: readonly string[]): Promise<void> {
    await test.step(`Verify "${task}" is in "${status}" with tags [${expectedTags.join(', ')}]`, async () => {
      await expect(this.columnHeading(status), `Column "${status}" should exist on the board`).toBeVisible();

      await expect(
        this.taskTitles(this.column(status), task),
        `Task "${task}" should appear exactly once in the "${status}" column`,
      ).toHaveCount(1);

      await expect(
        this.taskTitles(this.board, task),
        `Task "${task}" should appear exactly once on the board`,
      ).toHaveCount(1);

      const tags = this.tagsOf(this.taskCard(status, task));
      await expect
        .poll(async () => (await tags.allInnerTexts()).sort(), {
          message: `Tags on the "${task}" card should be exactly [${expectedTags.join(', ')}]`,
        })
        .toEqual([...expectedTags].sort());
    });
  }
}
