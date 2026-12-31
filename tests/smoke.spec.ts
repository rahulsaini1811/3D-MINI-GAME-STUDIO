import { expect, test } from '@playwright/test';

test('renders playable Rahul & Muskan (Bubu) 2027 3D island game without errors', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));

  await page.goto('/');
  await expect(page.locator('canvas')).toBeVisible();

  // Verify character names & Bubu nickname are rendered
  await expect(page.getByText('Rahul').first()).toBeVisible();
  await expect(page.getByText(/Muskan \(Bubu\)/i).first()).toBeVisible();

  // Verify quests & mini-map exist
  await expect(page.getByText('Look at photos')).toBeVisible();
  await expect(page.getByLabel('Island mini-map')).toBeVisible();

  // Open customizer and test Fairy Boat ride trigger
  await page.getByRole('button', { name: /Customize/i }).click();
  await expect(page.getByText('Rahul & Muskan (Bubu)')).toBeVisible();
  await page.getByLabel('Game customizer').getByRole('button', { name: /Fairy Boat/i }).click();
  await expect(page.getByRole('button', { name: /Return to Shore/i })).toBeVisible();

  expect(errors).toEqual([]);
});
