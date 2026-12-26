const { test, expect, fits } = require('./fixture');

test('PIN correction writes once only after serviceability and confirmation', async ({ page, request }) => {
  const count = async () => {
    const response = await request.get('/fixture/count');
    expect(response.ok()).toBe(true);
    return Number(await response.text());
  };
  const click = name => page.getByRole('button', { name, exact: true }).click();
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/chat');
  await page.getByText('Address needs a check').click();
  const start = await count();

  await click('Sample PIN B');
  await expect(page.getByText('Sample PIN · UNSERVICEABLE', { exact: true })).toBeVisible();
  expect(await count()).toBe(start);

  await click('Sample PIN A');
  await expect(page.getByText('Sample PIN · SERVICEABLE', { exact: true })).toBeVisible();
  await expect(page.getByText(/Please confirm:.*Test City 560001/)).toBeVisible();
  expect(await count()).toBe(start);

  await click('Yes');
  await expect(page.getByText(/Carrier read-back verified/)).toBeVisible();
  expect(await count()).toBe(start + 1);
  await fits(page);
});
