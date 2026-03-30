import { test, expect } from '@playwright/test';
import { uniqueEmail, registerUser } from './helpers';

test('create budget → add transactions → verify utilization bar', async ({ page }) => {
  const email = uniqueEmail();
  await registerUser(page, email);

  // Create budget
  await page.click('text=Budgets');
  await page.click('text=+ Add Budget');
  await page.selectOption('select', { label: 'Groceries' });
  await page.fill('input[type="number"]', '300');
  await page.click('button:has-text("Save")');

  // Add a transaction
  await page.click('text=Transactions');
  await page.click('text=+ Add Transaction');
  await page.selectOption('select', { label: 'Groceries' });
  await page.fill('input[type="number"]', '150');
  await page.click('button:has-text("Save")');

  // Verify utilization on budgets page
  await page.click('text=Budgets');
  await expect(page.locator('text=50%')).toBeVisible();
});
