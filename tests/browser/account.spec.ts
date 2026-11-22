import {test,expect} from './fixtures';import {mock,login,url,base,ids,user} from './cloud-fixture';
async function rail(page:any){const mobile=page.locator('.mobile-plans');if(await mobile.isVisible()&&await mobile.getAttribute('aria-expanded')==='false')await mobile.click();}
async function open(page:any){await page.locator('.account-layout').waitFor({state:'visible'});await rail(page);await page.getByRole('button',{name:'Open A private plan',exact:true}).click();await expect(page.locator('#cloud-plan-title')).toHaveText('A private plan');}
async function add(page:any,title:string,start='01:00',genre='House',end=''){await page.getByRole('button',{name:'+ Add track',exact:true}).click();await page.getByLabel('Track name',{exact:true}).fill(title);await page.getByLabel('Genre',{exact:true}).fill(genre);await page.getByLabel('Start time',{exact:true}).fill(start);if(end)await page.getByLabel('End time (optional)',{exact:true}).fill(end);await page.locator('.track-dialog').getByRole('button',{name:'Add track',exact:true}).click();await expect(page.locator('.track-dialog')).not.toBeVisible();}
test('email recovery verifies a code privately and updates only its account', async ({page, context}, info) => {
 const api = await mock(page);
 await page.goto(url(info.project.name));
 const begin = () => page.getByRole('button', {name:'Forgot password?'}).click();
 const send = () => page.getByRole('button', {name:'Send recovery code'}).click();
 const back = () => page.getByRole('button', {name:'Back to sign in'}).click();
 const email = page.getByLabel('Email address', {exact:true});
 const status = page.locator('.account-status');
 const alert = page.getByRole('alert');
 const newPassword = page.getByLabel('New password', {exact:true});
 const confirmation = page.getByLabel('Confirm new password', {exact:true});
 const changePassword = page.getByRole('button', {name:'Change password'});
 const verify = async (code:string) => {
   await page.getByLabel('Recovery code').fill(code);
   await page.getByRole('button', {name:'Verify code'}).click();
 };
 await begin();
 await email.fill('unknown@example.test');
 await send();
 await expect(status).toContainText('If the address can receive');
 const genericResponse = await status.textContent();
 await page.getByRole('button', {name:'Request a new code'}).click();
 await email.fill('a@example.test');
 await context.setOffline(true);
 await send();
 await expect(alert).toContainText('Connect to the internet');
 await context.setOffline(false);
 await send();
 await expect(status).toHaveText(genericResponse!);

 for (const invalid of ['000000','654321','777777']) {
   await verify(invalid);
   await expect(alert).toContainText('could not be verified');
   await expect(newPassword).toHaveCount(0);
 }
 await verify('999999');
 await expect(alert).toContainText('Too many attempts');
 await verify('111111');
 await expect(alert).toContainText('Could not connect');
 await verify('123456');
 await expect(newPassword).toBeVisible();
 await expect(page.getByRole('heading',{name:'My plans',exact:true})).toHaveCount(0);
 expect(await page.evaluate(() => Object.keys(localStorage).filter(key => /^party-map-(auth|recovery)-/.test(key)))).toEqual([]);
 await newPassword.fill('Short');
 await confirmation.fill('Short');
 await changePassword.click();
 expect(await newPassword.evaluate(input => (input as HTMLInputElement).validity.tooShort)).toBe(true);
 await newPassword.fill('Synthetic-password-new');
 await confirmation.fill('Different-password-123');
 await changePassword.click();
 await expect(alert).toContainText('must match');
 expect(api.updates).toEqual([]);
 await back();
 await login(page,'b@example.test');
 await rail(page);
 await expect(page.locator('.account-plans')).not.toContainText('A private plan');
 await page.getByRole('button', {name:'Sign out'}).click();

 await begin();
 await email.fill('a@example.test');
 await send();
 await verify('123456');
 await expect(newPassword).toBeVisible();
 await page.reload();
 await expect(newPassword).toHaveCount(0);
 await expect(page.getByRole('heading',{name:'My plans',exact:true})).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Forgot password?'})).toBeVisible();
 expect(api.updates).toEqual([]);

 await begin();
 await email.fill('a@example.test');
 // Simulate returning with a used code, even if a send is rate-limited.
 await page.route(base+'/auth/v1/recover',route=>route.request().method()==='OPTIONS'?route.fallback():route.fulfill({status:429,json:{code:'over_email_send_rate_limit'},headers:{'access-control-allow-origin':'*'}}));
 await send();
 await expect(status).toHaveText(genericResponse!);
 await verify('123456');
 await expect(alert).toContainText('could not be verified');
 await page.unroute(base+'/auth/v1/recover');
 await page.getByRole('button', {name:'Request a new code'}).click();
 await send();
 await verify('123456');
 await newPassword.fill('Synthetic-password-new');
 await confirmation.fill('Synthetic-password-new');
 await changePassword.click();
 await expect(status).toContainText('Password changed');
 expect(api.updates).toEqual([ids.a]);

 const signIn = page.getByRole('button', {name:'Sign in', exact:true});
 const password = page.getByLabel('Password', {exact:true});
 await password.fill('Synthetic-password-123');
 await signIn.click();
 await expect(alert).toContainText('incorrect');
 await password.fill('Synthetic-password-new');
 await signIn.click();
 await open(page);
});
test('email/password errors, empty launch, private plans, account switching and reload',async({page},info)=>{
 await mock(page);await page.goto(url(info.project.name));await page.getByLabel('Email address',{exact:true}).fill('a@example.test');await page.getByLabel('Password',{exact:true}).fill('wrong');await page.getByRole('button',{name:'Sign in',exact:true}).click();await expect(page.getByRole('alert')).toContainText('incorrect');await expect(page.getByLabel('Password',{exact:true})).toHaveValue('');
 await login(page,'a@example.test');await expect(page.locator('.overview')).toHaveCount(0);await expect(page.locator('.plan-empty')).toBeVisible();await open(page);await expect(page.locator('.overview')).toHaveCount(0);await page.reload();await expect(page.locator('.plan-empty')).toBeVisible();await page.getByRole('button',{name:'Sign out',exact:true}).click();await login(page,'b@example.test');await rail(page);await expect(page.locator('.account-plans')).not.toContainText('A private plan');
});
test('Now default, isolated modal, genre suggestions, derived sections, gap and automatic save/reload',async({page},info)=>{
 const api=await mock(page);await page.goto(url(info.project.name));await login(page,'a@example.test');await open(page);
 await page.getByRole('button',{name:'+ Add track',exact:true}).click();const clock=await page.evaluate(()=>{const d=new Date();return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');});await expect(page.getByLabel('Start time',{exact:true})).toHaveValue(clock);await expect(page.locator('.track-dialog')).toBeVisible();await page.getByLabel('Track name',{exact:true}).fill('First');await page.getByLabel('Genre',{exact:true}).fill('Hou');await expect(page.getByRole('option',{name:'House',exact:true})).toBeVisible();await page.getByRole('option',{name:'House',exact:true}).click();await page.getByLabel('Start time',{exact:true}).fill('01:00');await page.getByLabel('End time (optional)',{exact:true}).fill('01:07');await page.locator('.track-dialog').getByRole('button',{name:'Add track',exact:true}).click();await expect(page.locator('.plan-toolbar')).toContainText('Saved to account');
 await add(page,'Second','01:12','Hip hop');await expect(page.locator('.plan-toolbar')).toContainText('Saved to account');await page.getByRole('button',{name:'All tracks',exact:true}).click();await expect(page.locator('.track-dialog')).not.toBeVisible();await expect(page.locator('#tracks .title')).toHaveText(['First','Second']);await expect(page.locator('.section-buttons button')).toHaveCount(2);const doc=[...api.documents.values()][0].document;expect(doc.version).toBe(2);expect(doc.events[0].timing.end).toBe(67);
 await page.reload();await open(page);await page.getByRole('button',{name:'All tracks',exact:true}).click();await expect(page.locator('#tracks .title')).toHaveText(['First','Second']);await expect(page.locator('.minor-grid')).not.toHaveCount(0);
});
test('offline cache retains additions across reload and reconnect without a Save click',async({page,context},info)=>{
 const api=await mock(page);await page.goto(url(info.project.name));await login(page,'a@example.test');await open(page);await add(page,'Online track');await expect(page.locator('.plan-toolbar')).toContainText('Saved to account');await context.setOffline(true);await add(page,'Offline track','01:05');await expect(page.locator('.plan-toolbar')).toContainText('waiting for connection');if(info.project.name.startsWith('connected')){await page.reload();await open(page);}await page.getByRole('button',{name:'All tracks',exact:true}).click();await expect(page.locator('#tracks .title')).toHaveText(['Online track','Offline track']);await context.setOffline(false);await expect(page.locator('.plan-toolbar')).toContainText('Saved to account');expect([...api.documents.values()][0].document.events.filter((e:any)=>e.kind==='song')).toHaveLength(2);
});
test('failed autosave keeps a draft; retry and conflict copy are explicit',async({page},info)=>{
 const api=await mock(page);await page.goto(url(info.project.name));await login(page,'a@example.test');await open(page);api.failSave('network');await add(page,'Retry track');await expect(page.locator('.plan-toolbar')).toContainText('Save failed');await page.getByRole('button',{name:'Retry save',exact:true}).click();await expect(page.locator('.plan-toolbar')).toContainText('Saved to account');api.failSave('conflict');await add(page,'Conflict track','01:05');await expect(page.locator('.plan-toolbar')).toContainText('Changed elsewhere');await expect(page.getByRole('button',{name:'Save draft as a new plan'})).toBeVisible();
});
test('original party creates a real content document, all-plan backup restores under current account',async({page},info)=>{
 const api=await mock(page);await page.goto(url(info.project.name));await login(page,'a@example.test');await rail(page);await page.getByRole('button',{name:'Import original party'}).click();await expect(page.locator('dialog[open]')).toContainText('126 tracks');await page.getByRole('button',{name:'Import to account'}).click();await expect(page.locator('#cloud-plan-title')).toHaveText('Imported party — 12:30–4:00');expect([...api.documents.values()].some(d=>d.document.events.filter((e:any)=>e.kind==='song').length===126)).toBeTruthy();await expect(page.locator('.section-buttons button')).toHaveCount(26);
 await page.getByRole('button',{name:'My plans',exact:true}).click();await rail(page);const download=page.waitForEvent('download');await page.getByRole('button',{name:'Export all plans'}).click();const file=await download;expect(file.suggestedFilename()).toBe('party-map-backup.json');
});
test('storage denial preserves honest session-only edits and signup enforces minimum',async({page},info)=>{
 await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Blocked','SecurityError');}}));await mock(page);await page.goto(url(info.project.name));await page.getByRole('button',{name:'New here? Create account'}).click();await expect(page.getByLabel('Password',{exact:true})).toHaveAttribute('minlength','12');await page.getByRole('button',{name:'Already have an account? Sign in'}).click();await login(page,'a@example.test');await open(page);await add(page,'Session track');await expect(page.locator('.cloud-plan')).toContainText('Browser storage is unavailable');
});

test('signup without a session and blocked sign-out never claim completion',async({page},info)=>{
 await page.addInitScript(()=>{const original=Storage.prototype.removeItem;let blocked=false;window.addEventListener('block-logout',()=>blocked=true);window.addEventListener('allow-logout',()=>blocked=false);Storage.prototype.removeItem=function(key){if(blocked&&key.startsWith('party-map-auth-'))throw new DOMException('Blocked','SecurityError');return original.call(this,key);};});
 await mock(page);await page.goto(url(info.project.name));await page.getByRole('button',{name:'New here? Create account'}).click();await page.route(base+'/auth/v1/signup',r=>r.fulfill({json:user(ids.b,'b@example.test'),headers:{'access-control-allow-origin':'*'}}));await page.getByLabel('Email address',{exact:true}).fill('b@example.test');await page.getByLabel('Password',{exact:true}).fill('Synthetic-password-123');await page.getByRole('button',{name:'Create account',exact:true}).click();await expect(page.locator('.account-status')).toContainText('not signed in yet');await expect(page.getByLabel('Password',{exact:true})).toHaveValue('');await page.getByRole('button',{name:'Already have an account? Sign in'}).click();await login(page,'a@example.test');await page.evaluate(()=>window.dispatchEvent(new Event('block-logout')));await page.getByRole('button',{name:'Sign out'}).click();await expect(page.getByRole('alert')).toContainText('Sign-out could not clear');await expect(page.getByRole('heading',{name:'My plans',exact:true})).toBeVisible();await page.evaluate(()=>window.dispatchEvent(new Event('allow-logout')));await page.getByRole('button',{name:'Sign out'}).click();await page.reload();await expect(page.getByLabel('Email address',{exact:true})).toBeVisible();
});
test('timing edits, removal undo, plan switching and JSON restore preserve track identity',async({page},info)=>{
 const api=await mock(page);await page.goto(url(info.project.name));await login(page,'a@example.test');await open(page);await add(page,'Original name');await expect(page.locator('.plan-toolbar')).toContainText('Saved to account');const id=[...api.documents.values()][0].document.events[0].uid;
 await page.getByRole('button',{name:'Edit Original name',exact:true}).click();await page.getByLabel('Track name',{exact:true}).fill('כך זה офек & mix');await page.locator('.track-dialog').getByRole('button',{name:'Save track'}).click();await expect(page.locator('.plan-toolbar')).toContainText('Saved to account');expect([...api.documents.values()][0].document.events[0].uid).toBe(id);expect(new URL((await page.getByRole('link',{name:'Search Google for כך זה офек & mix download',exact:true}).getAttribute('href'))!).searchParams.get('q')).toBe('כך זה офек & mix download');await page.getByRole('button',{name:'Copy כך זה офек & mix',exact:true}).click();await expect(page.locator('.plan-toolbar')).toContainText(/copied|Copy unavailable/);
 await page.getByRole('button',{name:'Remove כך זה офек & mix',exact:true}).click();await page.getByRole('button',{name:'Undo track removal'}).click();await expect(page.locator('.plan-toolbar')).toContainText('Saved to account');
 await page.getByRole('button',{name:'My plans',exact:true}).click();await rail(page);await page.getByRole('button',{name:'Import notes / backup'}).click();await page.getByLabel('Original notes or JSON backup').fill(JSON.stringify({format:'party-map',version:1,plans:[{name:'Restored',owner_id:ids.b,document:[...api.documents.values()][0].document}]}));await page.getByRole('button',{name:'Preview import'}).click();await page.getByRole('button',{name:'Import to account'}).click();await expect(page.locator('#cloud-plan-title')).toHaveText('Restored');await expect(page.locator('#tracks .title')).toHaveText('כך זה офек & mix');await page.getByRole('button',{name:'My plans',exact:true}).click();await open(page);await expect(page.locator('#tracks .title')).toHaveText('כך זה офек & mix');
});

test('ambiguous imported clock is explicitly resolved before adding current-time tracks',async({page},info)=>{const api=await mock(page);await page.goto(url(info.project.name));await login(page,'a@example.test');await rail(page);await page.getByRole('button',{name:'Import original party'}).click();await page.getByRole('button',{name:'Import to account'}).click();await expect(page.locator('.plan-toolbar')).toContainText('Saved to account');await page.getByRole('button',{name:'+ Add track'}).click();await expect(page.getByRole('dialog',{name:'Match your note times'})).toBeVisible();await page.getByRole('button',{name:'00:30 · night / morning',exact:true}).click();await expect(page.locator('.track-dialog')).toBeVisible();await page.locator('.track-dialog').getByRole('button',{name:'Cancel',exact:true}).click();await expect(page.locator('.plan-toolbar')).toContainText('Saved to account');await expect(page.locator('.hour-label').first()).toHaveText('00:30');expect([...api.documents.values()].find(d=>d.document.events.some((e:any)=>e.originalValue))).toBeTruthy();});
