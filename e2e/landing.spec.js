const {test,expect,fits}=require('./fixture');
for(const width of [360,1440]) test('landing, keyboard and deep links '+width,async({page},info)=>{
  await page.setViewportSize({width,height:850});await page.goto('/');
  await expect(page.getByRole('heading',{name:'Resolve a missed delivery'})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Judge quick-start'})).toBeVisible();
  await expect(page.locator('.quick-start li')).toHaveText([/Customer Chat/,/\/ops.*demo credentials/,/Take over.*Evaluation/]);
  await expect(page.getByText(/Synthetic data only.*does not measure pilot performance/)).toBeVisible();
  await fits(page);await page.screenshot({path:info.outputPath('landing.png'),fullPage:true});
  await page.keyboard.press('Tab');await page.keyboard.press('Tab');
  await expect(page.getByRole('link',{name:'Try Customer Chat'})).toBeFocused();
  await page.keyboard.press('Enter');await expect(page.getByText('What happened?')).toBeVisible();
  await page.goto('/ops');await expect(page.getByLabel('Username')).toBeVisible();await fits(page);
  const bad=await page.request.get('/api/not-a-route');expect(bad.status()).toBe(404);
  expect(bad.headers()['content-type']).not.toContain('html');
});
