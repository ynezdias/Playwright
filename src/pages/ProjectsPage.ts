import { expect, test, type Locator, type Page } from '@playwright/test';

/** Sidebar project navigation plus the header that shows the currently open project. */
export class ProjectsPage {
  private readonly sidebar: Locator;
  private readonly currentProjectHeading: Locator;

  constructor(private readonly page: Page) {
    this.sidebar = page.getByRole('navigation');
    this.currentProjectHeading = page.getByRole('banner').getByRole('heading', { level: 1 });
  }

  /** Each sidebar entry is a button containing the project name as an h2 (plus a description). */
  private projectButton(name: string): Locator {
    return this.sidebar
      .getByRole('button')
      .filter({ has: this.page.getByRole('heading', { level: 2, name, exact: true }) });
  }

  async openProject(name: string): Promise<void> {
    await test.step(`Open project "${name}"`, async () => {
      const button = this.projectButton(name);
      await expect(button, `Project "${name}" should be listed exactly once in the sidebar`).toHaveCount(1);
      await button.click();
      // A project is pre-selected on login, so confirm the header now shows the requested one.
      await expect(this.currentProjectHeading, `Board header should show "${name}"`).toHaveText(name);
    });
  }
}
