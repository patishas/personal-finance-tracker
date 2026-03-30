import { test, expect } from '@playwright/test';
import { uniqueEmail, registerUser, loginUser } from './helpers';

test('register → login → dashboard visible', async ({ page }) => {
  const email = uniqueEmail();
  await registerUser(page, email);
  await expect(page).toHaveURL('/');
  await expect(page.locator('text=Total Income')).toBeVisible();
});

test('add transaction → verify on dashboard', async ({ page }) => {
  const email = uniqueEmail();
  await registerUser(page, email);

  await page.click('text=Transactions');
  await page.click('text=+ Add Transaction');

  // Select Salary (income) category
  await page.selectOption('select', { label: 'Salary' });
  await page.fill('input[type="number"]', '3000');
  await page.click('button:has-text("Save")');

  await page.click('text=Dashboard');
  await expect(page.locator('text=$3000.00')).toBeVisible();
});

test('logout → protected routes redirect to login', async ({ page }) => {
  const email = uniqueEmail();
  await registerUser(page, email);

  await page.click('button:has-text("Logout")');
  await page.waitForURL('/login');

  await page.goto('/');
  await expect(page).toHaveURL('/login');

  await page.goto('/transactions');
  await expect(page).toHaveURL('/login');
});
