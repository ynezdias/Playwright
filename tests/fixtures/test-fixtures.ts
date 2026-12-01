import { test as base } from '@playwright/test';
import { BoardPage } from '../../src/pages/BoardPage';
import { LoginPage } from '../../src/pages/LoginPage';
import { ProjectsPage } from '../../src/pages/ProjectsPage';

interface PageObjects {
  loginPage: LoginPage;
  projectsPage: ProjectsPage;
  boardPage: BoardPage;
}

/** Playwright `test` with page objects injected. Each test still gets its own isolated browser context. */
export const test = base.extend<PageObjects>({
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  projectsPage: async ({ page }, use) => use(new ProjectsPage(page)),
  boardPage: async ({ page }, use) => use(new BoardPage(page)),
});

export { expect } from '@playwright/test';
