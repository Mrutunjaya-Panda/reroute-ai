const {test,expect,login}=require('./fixture');
test('empty window never claims free recovery',async({page})=>{
  await login(page);await page.getByText('Metrics').click();
  await page.getByLabel('From').fill('2020-01-01');await page.getByLabel('Until (exclusive)').fill('2020-01-03');await page.getByText('Apply').click();
  await expect(page.getByText(/0 cases · 0 invalid/)).toBeVisible();await expect(page.getByText(/Paid equivalent: N\/A/)).toBeVisible();
});
