const {test,expect,login,fits}=require('./fixture');
for(const width of [360,1440]) test('keyboard, reduced motion and reporting '+width,async({page},info)=>{
  await page.setViewportSize({width,height:850});await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/chat');const choice=page.locator('.choices button').first();
  await choice.focus();await expect(choice).toBeFocused();
  expect((await choice.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await fits(page);await page.screenshot({path:info.outputPath('choices.png'),fullPage:true});
  await page.evaluate(()=>document.body.style.zoom='200%');
  await page.setViewportSize({width:1440,height:900});await fits(page);
  await page.setViewportSize({width,height:850});await login(page);
  for(const tab of ['Metrics','Evaluation']) {
    await page.getByText(tab,{exact:true}).focus();await page.keyboard.press('Enter');
    await expect(page.getByText(tab==='Metrics'?/invalid timestamps/:/outcomes matched/).first()).toBeVisible();
    if(tab==='Evaluation') expect(await page.locator('.evaluation').evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
    await fits(page);await page.screenshot({path:info.outputPath(tab+'.png'),fullPage:true});
  }
});
