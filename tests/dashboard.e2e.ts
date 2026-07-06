import { test, expect } from '@playwright/test';

test.describe('Midas AI Hedge Fund Dashboard E2E', () => {
  test('landing page loads with correct title', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toContainText(/Midas|Hedge|Fund/i);
    await expect(page).toHaveTitle(/Midas AI Hedge Fund/);
  });

  test('login page renders auth form', async ({ page }) => {
    await page.goto('/login');
    await expect(page.locator('form')).toBeVisible();
  });

  test('command center route is accessible', async ({ page }) => {
    await page.goto('/command-center');
    await expect(page).toHaveURL(/\/command-center/);
  });

  test('dashboard layout has navigation sidebar', async ({ page }) => {
    await page.goto('/pipeline');
    await expect(page.locator('nav')).toBeVisible();
  });

  test('pipeline monitor page renders', async ({ page }) => {
    await page.goto('/pipeline');
    await expect(page.locator('body')).toBeVisible();
  });

  test('signals page loads', async ({ page }) => {
    await page.goto('/signals');
    await expect(page.locator('body')).toBeVisible();
  });

  test('risk monitor page loads', async ({ page }) => {
    await page.goto('/risk');
    await expect(page.locator('body')).toBeVisible();
  });

  test('agents page loads', async ({ page }) => {
    await page.goto('/agents');
    await expect(page.locator('body')).toBeVisible();
  });

  test('Midas Room feed route is accessible', async ({ page }) => {
    await page.goto('/midas-room/feed');
    await expect(page).toHaveURL(/\/midas-room\/feed/);
  });

  test('all dashboard pages return 200', async ({ page }) => {
    const pages = ['/pipeline', '/signals', '/orders', '/risk', '/agents', '/command-center'];
    for (const path of pages) {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
    }
  });

  test('Midas Room pages return 200', async ({ page }) => {
    const pages = ['/midas-room/feed', '/midas-room/history', '/midas-room/account'];
    for (const path of pages) {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
    }
  });
});
