import { expect, test, type Locator, type Page } from '@playwright/test';
import type { Credentials } from '../utils/env';

export class LoginPage {
  readonly heading: Locator;
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly signInButton: Locator;
  readonly errorMessage: Locator;
  readonly logoutButton: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole('heading', { level: 1, name: 'Project Board Login' });
    this.usernameInput = page.getByLabel('Username');
    this.passwordInput = page.getByLabel('Password');
    this.signInButton = page.getByRole('button', { name: 'Sign in' });
    this.errorMessage = page.getByText('Invalid username or password');
    this.logoutButton = page.getByRole('button', { name: 'Logout' });
  }

  async goto(): Promise<void> {
    await this.page.goto('/');
    await expect(this.heading, 'Login page should load').toBeVisible();
  }

  /** Fills and submits the form without asserting the outcome (used by negative tests). */
  async submit({ username, password }: Credentials): Promise<void> {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.signInButton.click();
  }

  /**
   * Full login. The app is a single-page app whose URL does not change after sign-in,
   * so success is confirmed by the authenticated UI (Logout button) replacing the form.
   */
  async login(credentials: Credentials): Promise<void> {
    await test.step(`Log in as "${credentials.username}"`, async () => {
      await this.goto();
      await this.submit(credentials);
      await expect(this.logoutButton, 'Login should succeed and show the Logout button').toBeVisible();
      await expect(this.signInButton, 'Login form should be gone after signing in').toBeHidden();
    });
  }
}
