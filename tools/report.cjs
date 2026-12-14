const fs=require('fs'),path=require('path'),{marked}=require('marked'),{chromium}=require('playwright');
const dir='F1_workshop/docs/',date='2026.12.14';
const source=fs.readFileSync(dir+'PLAYBOOK.md','utf8');
const cover='data:image/webp;base64,'+fs.readFileSync('F1_workshop/assets/avalon.webp').toString('base64');
const labels=['决策摘要','需求验证','市场证据','单位经济','情景测算','经营资格','资源渠道','履约手册','单卡与获客','行动计划','私人实账'];
const css=`@page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;background:#e9edf2;font:16px/1.8 'PingFang SC','Microsoft YaHei',sans-serif;color:#20334c;-webkit-print-color-adjust:exact}
section{position:relative;width:210mm;height:297mm;padding:15mm 17mm 19mm;margin:0 auto;break-after:page;background:#fff}section:last-child{break-after:auto}
header,footer{display:flex;justify-content:space-between;align-items:center;font:600 12px/1.5 Arial,'PingFang SC';letter-spacing:2.3px;color:#466586}header{border-bottom:1.6px solid #9fb2c8;padding-bottom:12px}footer{position:absolute;left:17mm;right:17mm;bottom:10mm;border-top:1px solid #c0cedb;padding-top:10px;color:#6b7b8b;font-size:11px}
h1{font:600 36px/1.32 'Songti SC','PingFang SC';color:#102443;letter-spacing:.015em;margin:24px 0 18px}
h2{font-weight:600;font-size:20px;color:#0d4169;margin:19px 0 7px}p{margin:10px 0 13px}a{color:#0b6096;text-decoration-color:#94bacd;text-underline-offset:3px}strong{color:#103154;font-weight:600}
table{width:100%;border-collapse:collapse;font-size:14.5px;line-height:1.65;margin:18px 0}td,th{padding:10px 11px;border-bottom:1px solid #d5e0e9;text-align:left;vertical-align:middle}th{background:#112c4d;color:white;font-weight:500;white-space:nowrap}tr:nth-child(even){background:#f0f5fa}td:first-child{min-width:110px;font-weight:500}td[align=right]{white-space:nowrap}blockquote{border-left:4px solid #d0a454;background:#faf5e9;margin:18px 0;padding:12px 17px;color:#493a28}blockquote p{margin:0}ul,ol{padding-left:22px}li{margin:8px 0}li::marker{color:#9e712c;font-weight:bold}
section:first-child h1{color:#fff;margin:22px 0 0;padding:65px 27px 16px;background:linear-gradient(90deg,#081937ed,#09153555),url(${cover}) 50% 38%/cover;font-size:37px;border-radius:8px 8px 0 0}
section:first-child h1+p{background:#132b4e;color:#f7d89d;font:15px/1.6 Georgia,'PingFang SC';padding:13px 27px;margin:0 0 23px;border-radius:0 0 8px 8px}
section:first-child td{font:600 21px/1.5 Arial,'PingFang SC';color:#174877}
section.tight{font-size:15px;line-height:1.72}section.tight td,section.tight th{padding:7px 9px;font-size:14px}section.tight h2{margin:14px 0 6px}
@media screen{section{margin:20px auto;box-shadow:0 6px 28px #0d1e3f22}}`;
(async()=>{const b=await chromium.launch({channel:'chrome'});try{for(let priv of [false]){
 if(priv&&!fs.existsSync('work/appendix.md'))continue;
 let parts=source.split('\n---\n');if(priv)parts.push(fs.readFileSync('work/appendix.md','utf8'));
 const html='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>F1 整盒试运营手册</title><style>'+css+'</style><body>'+parts.map((s,i)=>`<section><header><span>CAMELOT　 /　 F1 TRADE DESK</span><span>${date}　 ◆　 ${labels[i]}</span></header><article>${marked.parse(s.trim().replaceAll('；','。'))}</article><footer><span>${priv?'私人版本　 ·　 请勿公开':'试运营手册　 ·　 公开版'} </span><span>${String(i+1).padStart(2,'0')}　 /　 ${parts.length}</span></footer></section>`).join('')+'</body></html>';
 let dst=priv?'outputs/Camelot-创业手册-含私人附页':dir+'Playbook';
 if(!priv)fs.writeFileSync(dst+'.html',html);
 const p=await b.newPage();await p.emulateMedia({media:'print'});await p.setContent(html);await p.evaluate(()=>document.fonts.ready);
 console.log(await p.evaluate(()=>Array.from(document.querySelectorAll('section')).map(s=>{
 const space=()=>Math.floor(s.querySelector('footer').getBoundingClientRect().top-s.querySelector('article').getBoundingClientRect().bottom);
 if(space()<16)s.className='tight';if(space()<16)s.style.fontSize='14px';return space()})));
 await p.pdf({path:dst+'.pdf',printBackground:true,preferCSSPageSize:true});await p.close()
}}finally{await b.close()}})()
