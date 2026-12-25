const {test,expect}=require('./fixture');
test('incognito five reasons, edit and confirm once against injected carrier',async({page,request})=>{
  const count=async()=>Number(await (await request.get('/fixture/count')).text());
  const before=await count();
  await page.goto('/chat');
  const ids=new Set();
  for(const label of ['Refused the parcel','Cash not ready','Address needs a check','Need a later delivery','Missed the call']) {
    if(ids.size) await page.getByText('Start over').click();
    const start=page.waitForResponse('**/api/chat/start');
    await page.getByText(label,{exact:true}).click();
    ids.add((await (await start).json()).conversationId);
    await expect(page.getByLabel('Your message')).toBeEditable();
  }
  expect(ids.size).toBe(5);
  const input=page.getByLabel('Your message');
  for(const slot of ['morning','evening']) {
    const day=new Date(Date.now()+19800000).getUTCDay()===6?'today':'tomorrow';
    await input.fill(`${day} ${slot}`);await input.press('Enter');
    const edit=page.getByText(/Edit \/ cancel/);await expect(edit).toBeVisible();
    if(slot==='morning'){await edit.click();await expect(edit).toBeHidden();}
  }
  expect(await count()).toBe(before);
  await page.getByRole('button',{name:'Yes',exact:true}).click();
  await expect(page.getByText(/Carrier read-back verified/)).toBeVisible();
  await page.reload();await expect(page.getByText(/Carrier read-back verified/)).toBeVisible();
  expect(await count()).toBe(before+1);
  expect((await request.post('/api/eval/conversations')).status()).toBe(404);
});
