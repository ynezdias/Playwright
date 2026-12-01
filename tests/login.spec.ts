import { expect, test } from './fixtures/test-fixtures';

test.describe('Login', () => {
  test('rejects invalid credentials and stays on the login form', async ({ loginPage }) => {
    await loginPage.goto();
    await loginPage.submit({ username: 'invalid-user', password: 'invalid-password' });

    await expect(loginPage.errorMessage).toBeVisible();
    await expect(loginPage.signInButton).toBeVisible();
    await expect(loginPage.logoutButton).toBeHidden();
  });
});
