const { test: base, expect } = require('@playwright/test');
const test = base.extend({
  reset:[async ({request},use)=>{
    expect((await request.post('/fixture/reset')).ok()).toBe(true);
    await use();
  },{auto:true}],
  localOnly:[async ({context,baseURL},use)=>{
    const denied=[];
    await context.route('**/*',route=>{
      if(new URL(route.request().url()).origin===baseURL) return route.continue();
      denied.push('external');return route.abort();
    });
    await use();expect(denied).toEqual([]);
  },{auto:true}],
});
async function login(page) {
  await page.goto('/ops');
  await page.getByLabel('Username').fill('demo');
  await page.getByLabel('Password').fill('sample');
  await page.getByRole('button',{name:'Sign in'}).click();
  await expect(page.getByText('Sign out')).toBeVisible();
}
async function fits(page) {
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
}
module.exports={test,expect,login,fits};
