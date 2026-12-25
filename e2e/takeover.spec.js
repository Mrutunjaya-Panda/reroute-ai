const {test,expect,login,fits}=require('./fixture');
test('timed polling, focus and overdue worker after manual takeover',async({page,context,request},info)=>{
  test.setTimeout(60000);
  await request.post('/fixture/tick');
  await page.goto('/chat');await page.getByText('Refused the parcel').click();
  const field=page.getByLabel('Your message');await field.fill('Please help here');await field.press('Enter');
  await expect(page.getByText('Please help here')).toBeVisible();
  const ops=await context.newPage();await ops.setViewportSize({width:1440,height:900});await login(ops);
  await ops.getByLabel('reason').selectOption('CUSTOMER_REFUSED');
  await expect(ops.locator('.case:enabled').first()).toContainText('Refused the parcel');
  for(const item of await ops.locator('.case:enabled').all()) {
    await item.click();await expect(ops.getByRole('log')).toBeVisible();
    if(await ops.getByText('Please help here').count())break;
  }
  await expect(ops.getByText('Please help here')).toBeVisible();
  async function capture(stage){
    for(const width of [360,1440])for(const [name,tab] of [['chat',page],['ops',ops]]) {
      await tab.setViewportSize({width,height:850});await fits(tab);
      await tab.screenshot({path:info.outputPath(`${name}-${stage}-${width}.png`),fullPage:true});
    }
  }
  await capture('before');
  const poll=async(tab,path)=>tab.waitForResponse(r=>r.request().method()==='GET'&&r.url().includes(path));
  async function timed(tab,path,send,render,budget){
    await poll(tab,path);await tab.waitForTimeout(800);
    const t=Date.now();await send();await render.waitFor({state:'visible'});
    const elapsed=Date.now()-t;console.log('render ms',budget,elapsed);expect(elapsed).toBeLessThanOrEqual(budget);
  }
  await field.focus();
  await timed(page,'/chat/messages',()=>ops.getByText('Take over',{exact:true}).click(),page.getByText(/Human handoff/),3000);
  await expect(field).toBeFocused();
  const reply=ops.getByLabel('Operator reply');await reply.fill('Checking now');
  await timed(page,'/chat/messages',()=>reply.press('Enter'),page.getByText('Checking now'),3000);
  await field.fill('Much appreciated');
  await timed(ops,'/ops/conversations/',()=>field.press('Enter'),ops.getByText('Much appreciated'),3000);
  const n=await page.locator('article').count();
  await request.post('/fixture/tick');await request.post('/fixture/tick');await page.reload();
  await expect(page.getByText('Checking now')).toBeVisible();await expect(page.locator('article')).toHaveCount(n);
  await capture('after');
  for(const name of ['Queue','Metrics']) {
    const path='/ops/'+name.toLowerCase();const first=poll(ops,path);
    await ops.getByText(name,{exact:true}).click();await first;
    const stamp=name==='Queue'?ops.locator('.list'):ops.getByText(/invalid timestamps/);
    await ops.waitForTimeout(1500);const old=await stamp.innerText();const t=Date.now();
    if(name==='Queue') {
      await page.getByText('Start over').click();await page.getByText('Address needs a check').click();
      await expect(field).toBeEditable();
    } else await request.post('/fixture/tick');
    await expect.poll(()=>stamp.innerText(),{timeout:10000,intervals:[100]}).not.toBe(old);
    const ms=Date.now()-t;console.log(name,'refresh ms',ms);expect(ms).toBeLessThanOrEqual(10000);
  }
});
