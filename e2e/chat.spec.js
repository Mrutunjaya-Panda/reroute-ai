const {test,expect,fits}=require('./fixture');
test('native turns, keyboard, offline draft, restart and STOP',async({page,context},info)=>{
  await page.setViewportSize({width:360,height:800});await page.goto('/chat');await page.getByText('Missed the call').click();
  const composer=page.getByLabel('Your message');
  for(const [text,lang] of [['हिन्दी','hi'],['தமிழ்','ta']]) {
    await composer.fill(text);await composer.press('Enter');
    await expect(page.getByLabel('Conversation language')).toHaveValue(lang);
    await expect(page.getByRole('log')).toContainText(text);await fits(page);
    await page.screenshot({path:info.outputPath(lang+'.png')});
  }
  await page.setViewportSize({width:360,height:440});await expect(composer).toBeInViewport();
  await composer.fill('Can you help');await context.setOffline(true);await composer.press('Enter');
  await expect(page.getByRole('alert')).toBeVisible();await expect(composer).toHaveValue('Can you help');
  await context.setOffline(false);await page.setViewportSize({width:360,height:800});
  await page.getByText('Start over').click();await page.getByText('Keep this chat').click();await expect(composer).toHaveValue('Can you help');
  await page.getByText('Start over').click();await page.getByText('Address needs a check').click();
  await page.getByRole('button',{name:'Sample PIN A',exact:true}).click();
  await expect(page.getByText('Sample PIN · SERVICEABLE',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'STOP'}).click();await expect(page.getByText(/STOP received/)).toBeVisible();
});
