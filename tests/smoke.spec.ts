import { expect, test } from '@playwright/test';

test('renders updated Rahul & Muskan (Bubu) game with countdown, no map/quests, and white sofa', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));

  await page.goto('/');
  await expect(page.locator('canvas')).toBeVisible();

  // Verify character names & countdown badge exist
  await expect(page.getByText('Rahul').first()).toBeVisible();
  await expect(page.getByText(/Muskan \(Bubu\)/i).first()).toBeVisible();
  await expect(page.getByLabel('New Year countdown')).toBeVisible();

  // Verify mini-map and activity/quest tracker are removed
  await expect(page.getByLabel('Island mini-map')).toHaveCount(0);
  await expect(page.getByText('Look at photos')).toHaveCount(0);

  // Open customizer and click White Sofa campfire view
  await page.getByRole('button', { name: /Customize/i }).click();
  await expect(page.getByText(/Songs on Repeat/i)).toBeVisible();
  await page.getByLabel('Game customizer').getByRole('button', { name: /White Sofa/i }).click();
  await expect(page.getByRole('button', { name: /Stand Up/i })).toBeVisible();

  expect(errors).toEqual([]);
});
