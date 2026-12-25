const {test,expect,login}=require('./fixture');
test('gate rejects bad sign-in and clears the workspace after logout',async({page})=>{
  await page.goto('/ops');await page.getByLabel('Username').fill('demo');await page.getByLabel('Password').fill('invalid');
  await page.getByRole('button',{name:'Sign in'}).click();await expect(page.getByRole('alert')).toBeVisible();
  await login(page);await page.getByText('Sign out').click();await expect(page.getByLabel('Password')).toBeVisible();
  await page.reload();await expect(page.getByLabel('Username')).toBeVisible();await expect(page.getByText('Queue')).toHaveCount(0);
});
test('session loss clears console on focus',async({page,context})=>{
  await login(page);await context.clearCookies();await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await expect(page.getByLabel('Username')).toBeVisible();
});
