const {test,expect,login,fits}=require('./fixture');
test('protected measured evaluation, narrow layout',async({page})=>{
  expect((await page.request.get('/api/ops/evaluation')).status()).toBe(401);
  await page.setViewportSize({width:360,height:800});await login(page);await page.getByText('Evaluation').click();
  const report=page.locator('article').filter({hasText:'Public synthetic · deterministic'});
  await expect(report.getByText(/\d+ \/ \d+ outcomes matched/)).toBeVisible();
  await expect(page.getByText(/Provenance: OFFLINE_.*Cohort: PUBLIC_/)).toBeVisible();
  await expect(report.getByText(/Actual free-tier charge: ₹0/)).toBeVisible();
  await expect(report.getByText(/ACTUAL_DELIVERY_RESCUE · unobserved/)).toBeVisible();
  await expect(page.locator('article').filter({hasText:'Official deterministic'})).toContainText(/N\/A · no approved aggregate|outcomes matched/);
  await expect(page.locator('article').filter({hasText:'Public hybrid'})).toContainText(/N\/A · no model run|outcomes matched/);
  await fits(page);
});
