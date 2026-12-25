const {test,expect,login,fits}=require('./fixture');
test('two tabs: real scoped takeover, one reply and customer continuation',async({page,context},info)=>{
  await page.goto('/chat');await page.getByText('Need a later delivery').click();await expect(page.getByLabel('Your message')).toBeVisible();
  const ops=await context.newPage();await ops.setViewportSize({width:1440,height:900});await login(ops);
  await ops.getByLabel('reason').selectOption('FUTURE_DELIVERY_REQUESTED');
  await expect(ops.getByLabel('Operator reply')).not.toBeEditable();await fits(ops);
  await ops.screenshot({path:info.outputPath('before.png')});await ops.getByText('Take over',{exact:true}).click();
  await expect(page.getByText(/Human handoff/)).toBeVisible({timeout:8000});
  await ops.getByLabel('Operator reply').fill('I can help');await ops.getByLabel('Operator reply').press('Enter');
  await expect(page.getByText('I can help')).toHaveCount(1,{timeout:8000});
  await page.getByLabel('Your message').fill('Thank you');await page.getByLabel('Your message').press('Enter');
  await expect(ops.getByText('Thank you')).toBeVisible({timeout:8000});
  await ops.screenshot({path:info.outputPath('after.png')});await page.screenshot({path:info.outputPath('handoff.png')});
  await ops.setViewportSize({width:360,height:800});await ops.locator('.case').first().click();await fits(ops);
  await expect(ops.getByLabel('Operator reply')).toBeInViewport();await ops.getByText('← Back to list').click();await fits(ops);
});
