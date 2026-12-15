const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844}});
 const mock=require('fs').readFileSync(__dirname+'/mocksb.js','utf8');
 await ctx.route('**/vendor/supabase.js',r=>r.fulfill({body:mock,contentType:'text/javascript'}));
 await ctx.route('**/config.js',r=>r.fulfill({body:"window.R292_CONFIG={url:'https://x.supabase.co',key:'pk'}",contentType:'text/javascript'}));
 const errs=[];const mk=async()=>{const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});return p};
 // guest
 const g=await mk();await g.goto('http://localhost:8766/#catalogo');
 await g.fill('#gname','Caro');await g.press('#gname','Enter');await g.waitForTimeout(400);
 await g.click('.card');await g.waitForTimeout(300);await g.click('.req');await g.waitForTimeout(500);
 await g.keyboard.press('Escape');await g.goto('http://localhost:8766/#cola');await g.waitForTimeout(600);
 await g.screenshot({path:require('os').tmpdir()+'/pub_guest.png'});
 console.log('guest rows',await g.locator('.row').count(),'cancel btn',await g.locator('[data-cancel]').count());
 // admin page in new context-ish: set admin session
 const a=await mk();await a.goto('http://localhost:8766/#admin');await a.waitForTimeout(500);
 await a.screenshot({path:require('os').tmpdir()+'/pub_adminlogin.png'});
 await a.evaluate(()=>{sessionStorage.setItem('sess',JSON.stringify({user:{id:'adm1',email:'a@b.c'}}));localStorage.setItem('r292-name','Paula')});
 await a.goto('http://localhost:8766/#cola');await a.reload();await a.waitForTimeout(700);
 console.log('admin sono btns',await a.locator('[data-set="played"]').count());
 await a.click('[data-set="played"]');await a.waitForTimeout(500);
 await g.waitForTimeout(500);
 console.log('guest sees played pill',await g.locator('.pill.ok').count());
 await a.screenshot({path:require('os').tmpdir()+'/pub_admin.png'});
 // guest cannot write status
 const r=await g.evaluate(async()=>{const db=await R292.use('db');try{await db.doc('status/x').set({s:'played'});return 'wrote'}catch(e){return 'blocked'}});
 console.log('guest status write:',r);
 console.log('errors',errs);await b.close();
})();
