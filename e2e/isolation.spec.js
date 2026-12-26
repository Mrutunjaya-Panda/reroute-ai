const {test,expect,login}=require('./fixture');
test('cross-context denial and in-memory disclosure controls',async({page,context,request})=>{
  const violations=[];
  const scan=value=>{if(/Bearer synthetic|scrypt:|planted-probe|DEMO\d+/.test(value))violations.push(1);};
  scan('planted-probe');expect(violations.splice(0)).toHaveLength(1);
  await page.route('**/api/**',async route=>{
    const response=await route.fetch(),body=await response.text();
    scan(body);await route.fulfill({response,body});
  });
  page.on('console',m=>scan(m.text()));page.on('framenavigated',f=>scan(f.url()));
  await page.goto('/chat');await page.getByText('Cash not ready').click();
  const field=page.getByLabel('Your message');await field.fill('<b>only mine</b>');await field.press('Enter');
  await expect(page.locator('article b')).toHaveCount(0);
  expect([401,404]).toContain((await request.get('/api/chat/messages')).status());
  await login(page);
  for(const tab of ['Metrics','Evaluation']) {
    await page.getByText(tab,{exact:true}).click();
    await expect(page.getByText(tab==='Metrics'?/invalid timestamps/:/outcomes matched/).first()).toBeVisible();
    scan(await page.locator('body').innerText());
    scan(await page.evaluate(()=>JSON.stringify([localStorage,sessionStorage,history.state,document.cookie])));
  }
  await context.clearCookies();await page.reload();await expect(page.getByLabel('Username')).toBeVisible();
  expect(await page.evaluate(async()=> (await caches.keys()).length)).toBe(0);
  expect(violations).toHaveLength(0);
});
