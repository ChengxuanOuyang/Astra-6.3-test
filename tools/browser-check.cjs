const {chromium}=require('playwright'),path=require('path'),url=require('url'),assert=require('assert/strict');
(async()=>{const b=await chromium.launch({channel:'chrome'});try{
const p=await b.newPage({viewport:{width:1440,height:950},acceptDownloads:true}),errors=[];
p.on('pageerror',e=>{console.error(e);errors.push(e.message)});p.on('dialog',d=>d.accept());
p.setDefaultTimeout(3700);
const open=async()=>{await p.goto(url.pathToFileURL(path.resolve('F1_workshop/Camelot.html')).href+'?quick');await p.waitForSelector('main .deck')};
const act=v=>p.locator('[data-do="'+v+'"]').first().click(),fill=(k,v)=>p.fill('[name="'+k+'"]',v),save=async()=>{await p.click('#entry button[type=submit]');await p.waitForSelector('#panel',{state:'hidden'})};
await open();await p.screenshot({path:'work/web.png',fullPage:true});
await act('nav1');await act('buys');await fill('channel','测试');await fill('qty','10');await fill('date','2026-12-01');await p.setInputFiles('[name=receipt]','F1_workshop/assets/avalon.webp');await save();console.log('入库和凭证 OK');
await act('nav2');await act('orders');await fill('number','TEST-01');await fill('buyer','A');await fill('date','2026-12-02T12:00');await save();
await p.locator('td .link').first().click();
for(let [i,k] of ['paid','shipped','delivered','settled','review'].entries())await fill(k,'2026-12-0'+(3+i)+'T12:00');
await fill('received','2528.40');await save();
await open();assert((await p.textContent('main')).includes('562.26'));console.log('结款和刷新 OK');
await act('safe');const dl=p.waitForEvent('download');await act('backup');const f=await (await dl).path();await p.setInputFiles('#restore',f);await p.waitForSelector('#panel',{state:'hidden'});console.log('备份恢复 OK');
await act('safe');await act('demo');assert((await p.textContent('main')).includes('虚构演示'));
for(let i=0;i<7;i++){await act('nav'+i);await p.screenshot({path:'work/page'+i+'.png'});console.log(i,await p.locator('.deck strong').allTextContents());if(i===3){await p.fill('#from','2026-12-02');await p.fill('#to','2026-12-13')}}
await act('safe');await act('movie');await p.evaluate(()=>document.querySelector('#cinema').scrollTop=1e5);await p.waitForSelector('.sceneText[data-i="3"]');await act('endMovie');console.log('推演 OK');
await act('companions');await act('choose:3');await act('close');
await p.setViewportSize({width:390,height:844});await p.screenshot({path:'work/mobile.png'});
for(let i=0;i<7;i++){await act('nav'+i);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'mobile '+i)}
console.log('mobile OK');assert.equal(errors.length,0)
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
