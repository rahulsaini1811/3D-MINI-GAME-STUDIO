import { expect, test } from '@playwright/test';

test('renders 3D New Year scene and interactive controls without errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));

  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Happy New Year 2027/i })).toBeVisible();

  const canvas = page.locator('canvas');
  await expect(canvas).toBeVisible();

  // Open customizer panel and update personalized recipient name
  await page.getByRole('button', { name: 'Customize' }).click();
  const input = page.getByLabel('Recipient Name');
  await input.fill('Aarav');
  await expect(page.getByText(/For Aarav/i)).toBeVisible();

  // Trigger a firework burst
  await page.getByRole('button', { name: 'Firework', exact: true }).click();

  expect(errors).toEqual([]);
});
