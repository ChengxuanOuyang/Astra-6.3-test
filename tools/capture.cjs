const {chromium}=require('playwright'),{pathToFileURL}=require('url'),path=require('path'),fs=require('fs');
(async()=>{let b=await chromium.launch({channel:'chrome'});try{
const p=await b.newPage({viewport:{width:1600,height:900}});p.setDefaultTimeout(4000);
p.on('pageerror',console.error);
const act=v=>p.locator('[data-do="'+v+'"]').first().click();
const shot=async(name,delay=320)=>{await p.waitForTimeout(delay);await p.screenshot({path:'work/shots/'+name+'.jpg',quality:94})};
await p.goto(pathToFileURL(path.resolve('F1_workshop/index.html'))+'?film');
await shot('intro',720);await shot('cover',1300);
await act('movie');await shot('scene0');for(let i=1;i<4;i++){await p.evaluate(i=>{const c=document.querySelector('#cinema');c.scrollTop=(c.scrollHeight-c.clientHeight)*i*.31},i);await shot('scene'+i,850)}
await act('endMovie');await p.evaluate(()=>scrollTo(0,410));await shot('cash');await act('plan');await shot('plan',550);await act('close');await act('safe');await act('demo');
await act('nav1');await shot('stock');await act('buys');await shot('receipt',600);await act('close');
await act('nav2');await shot('orders');await p.locator('td .link').last().click();await p.evaluate(()=>document.querySelector('#panel').scrollTo(0,440));await shot('bill',670);await act('close');
await act('nav3');await shot('ads');await act('nav4');await p.evaluate(()=>scrollTo(0,330));await shot('pnl');
await act('nav5');await p.evaluate(()=>scrollTo(0,435));await shot('market');
await act('nav6');await p.evaluate(()=>scrollTo(0,465));await shot('cards');await act('safe');await act('safe');await shot('backup',600);await act('close');
console.log('shots ready');
}finally{await b.close()}})()
