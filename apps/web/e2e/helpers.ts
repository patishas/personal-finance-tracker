import { Page } from '@playwright/test';

let counter = 0;

export function uniqueEmail() {
  return `test-${Date.now()}-${++counter}@e2e.com`;
}

export async function registerUser(page: Page, email: string, password = 'password123') {
  await page.goto('/register');
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', password);
  await page.click('button[type="submit"]');
  await page.waitForURL('/');
}

export async function loginUser(page: Page, email: string, password = 'password123') {
  await page.goto('/login');
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', password);
  await page.click('button[type="submit"]');
  await page.waitForURL('/');
}
