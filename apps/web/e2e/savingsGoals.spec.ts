import { test, expect } from '@playwright/test';
import { uniqueEmail, registerUser } from './helpers';

test('create savings goal → add deposit → verify progress', async ({ page }) => {
  const email = uniqueEmail();
  await registerUser(page, email);

  await page.click('text=Goals');
  await page.click('text=+ New Goal');
  await page.fill('input[placeholder*="Emergency"]', 'Vacation Fund');
  const amountInputs = page.locator('input[type="number"]');
  await amountInputs.nth(0).fill('1000'); // target
  await amountInputs.nth(1).fill('0');    // current
  await page.click('button:has-text("Save")');

  // Add a deposit
  await page.click('text=Add deposit');
  const amountInputs2 = page.locator('input[type="number"]');
  await amountInputs2.nth(1).fill('500'); // update current
  await page.click('button:has-text("Save")');

  await expect(page.locator('text=50%')).toBeVisible();
});
