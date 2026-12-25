const {test,expect,login,fits}=require('./fixture');
test('protected measured evaluation, narrow layout',async({page})=>{
  expect((await page.request.get('/api/ops/evaluation')).status()).toBe(401);
  await page.setViewportSize({width:360,height:800});await login(page);await page.getByText('Evaluation').click();
  await expect(page.getByText('2 / 2 outcomes matched')).toBeVisible();await fits(page);
});
