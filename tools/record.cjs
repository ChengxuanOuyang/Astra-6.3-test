const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url')
;(async()=>{
const root=path.resolve('F1_workshop'),b=await chromium.launch({channel:'chrome'}), p=await b.newPage({viewport:{width:1600,height:900}})
await p.setContent(`<style>body{margin:0;background:linear-gradient(120deg,#0a1429,#102c48);color:#ebf6ff;font:22px sans-serif;padding:60px}b{letter-spacing:6px;color:#edd395}h1{margin:28px 0 45px;font-size:49px}main{display:grid;grid-template-columns:29% 71%;height:625px;overflow:hidden}pre{margin:0;font-size:18px;line-height:29px;color:#afe0ff;white-space:pre-wrap;word-break:break-all;background:#081327;padding:28px;border-top:2px solid #d7b878}aside{line-height:2;font-size:21px}img{width:100%}span{float:right;color:#8cd8fc}</style><span></span><b>✧ &nbsp; CAMELOT &nbsp; / &nbsp; BUILD LOG</b><h1></h1><main><aside></aside><section><pre></pre></section></main>`)
const u=await b.newPage({viewport:{width:1600,height:900}})
let idx=0,old='',start=Date.now(),name=''
while(!fs.existsSync('work/stop-capture')){
try{
let files=fs.readdirSync(root,{recursive:true}).filter(k=>!k.startsWith('.')&&!k.includes('node_modules')&&/\.(md|css|js|html|mjs|svg|json)$/.test(k)).map(k=>({k,t:fs.statSync(root+'/'+k).mtimeMs})).sort((a,b)=>b.t-a.t)
let step=fs.existsSync('work/status')?fs.readFileSync('work/status','utf8').trim():'01   /   读取批次预算与交易模型'
let src=files[0]?.k,code=src?fs.readFileSync(root+'/'+src,'utf8').split('\n').filter(x=>x.trim()).slice(-15).join('\n'):'F1 · LogoFractor · 预算参数准备中'
let stamp=new Date().toISOString()
if(old!=JSON.stringify(files)+step){old=JSON.stringify(files)+step;fs.appendFileSync('work/timeline.log',idx+' '+stamp+' '+step+' '+(src||'budget')+'\n');if(fs.existsSync(root+'/index.html')){await u.goto(pathToFileURL(root+'/index.html').href,{waitUntil:'domcontentloaded',timeout:3500});name='ready'}}
await p.evaluate(({files,code,step,stamp})=>{document.querySelector('h1').textContent=step;document.querySelector('span').textContent='●   REC   /   '+stamp.slice(11,19)+' UTC';document.querySelector('aside').innerText='F1_workshop\n\n'+(files.slice(0,12).map(({k})=>'  ↳  '+k).join('\n')||'  ↳  2026 LogoFractor\n  ↳  10 盒试运营');document.querySelector('pre').textContent=code},{files,code,step,stamp})
let target=name&&idx%10>5?u:p;await target.screenshot({path:'work/capture/'+String(idx++).padStart(6,'0')+'.jpg',quality:80,timeout:3500})
}catch(e){console.error(e.message.slice(0,120))}
await new Promise(res=>setTimeout(res,Math.max(200,start+idx*1000-Date.now())))
}
await b.close()})()
