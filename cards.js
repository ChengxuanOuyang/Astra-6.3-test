'use strict';
// Historical records are never silently matched to inventory or credited to reconciled income.
let highOnly=false;
const highLimit=()=>db.highLimit??5000;
const highCard=r=>['单卡','单卡汇总'].includes(r.type)&&r.type==='单卡'&&Math.max(r.price||0,r.net||0)*(r.currency==='GBP'?db.plan.fx:1)>=highLimit();
const rareCard=r=>r.type==='单卡'&&/(^|[^0-9])1\s*\/\s*1(?![0-9])/.test(r.name);
const badges=r=>(highCard(r)?chip('大额','warn'):'')+(rareCard(r)?chip('1/1','rare'):'');
function currency(n,c){return n==null?'—':(n<0?'−':'')+(c==='GBP'?'£':'¥')+fmt(Math.abs(n))}
function records(){return (db.journal||[]).filter(r=>r.stage!=='已转明细')}
function historic(){
 const rows=records();if(!rows.length)return '';
 const groups=['卡盒采购','单卡汇总','整盒成交','整盒存量','单卡'];
 const convert=(x,key)=>x[key]*(x.currency==='GBP'?db.plan.fx:1);
 const out=F.sum(rows.filter(x=>x.type==='卡盒采购'),x=>convert(x,'cost'));
 const receipts=F.sum(rows.filter(x=>x.stage==='已结算'&&x.type!=='单卡'),x=>convert(x,'net'))+F.sum(rows.filter(x=>x.stage==='已结算'&&x.type==='单卡'&&x.basis==='拆盒分摊'),x=>convert(x,'net'));
 const important=rows.filter(highCard).map(r=>`<div class="priority">${badges(r)}<b>${esc(r.name)}</b><span>${currency(r.price??r.net,r.currency)} · ${r.stage==='已结算'?'已结算':r.stage==='已成交'?'待核到账':esc(r.stage)}</span>${edit('journal',r)}</div>`).join('');
 const recovery=out?`<div class="recovery"><span>参考汇率 ${db.plan.fx}　卡盒相关回款约 <b>${money(receipts)}</b>　未回收 <b>${money(out-receipts)}</b></span><strong>回收率 ${ratio(receipts/out)}</strong></div>`:'';
 return `<section class="panel historic">${title('实账速览 · 原币记录',btn('nav6','明细与单卡盈亏','arrow','plain'))}<div class="fxgrid">${groups.map(t=>{
 const group=rows.filter(r=>r.type===t);
 if(!group.length||(t==='单卡'&&!group.some(x=>x.stage==='已结算')))return '';
 const field=t==='卡盒采购'?'cost':'net';
 return `<div><small>${t==='单卡'?'逐张出卡净到账':t==='单卡汇总'?'单卡净到账':t==='整盒成交'?'整盒净到账':t} · ${[...new Set(group.map(r=>esc(r.channel)))].join(' / ')}</small><strong>${t==='整盒存量'?F.sum(group,r=>r.qty)+' 盒可售':['GBP','CNY'].filter(c=>group.some(x=>x.currency===c&&x[field]!=null&&(field==='cost'||x.stage==='已结算'))).map(c=>currency(F.sum(group.filter(x=>x.currency===c&&(field==='cost'||x.stage==='已结算')),x=>x[field]||0),c)).join(' + ')||'—'}</strong></div>`
 }).join('')}</div>${important}${recovery}<p class="fine">此处为独立原币账，未转明细的交易不进下方逐笔台账。回收率仅计整盒、单卡汇总和拆盒单卡净到账，未回收款含库存与自留收藏，不能当作亏损。</p></section>`
}
function singles(){
 const all=db.journal||[],rows=records(),stats=F.cards(rows);
 return `<section class="panel">${title('单卡盈亏',btn('newCard','收卡 / 出卡','add','primary'))}
 <p>按币种独立核算。每张卡登记一行，卖出时编辑原记录。历史汇总与逐张明细分开，避免重复统计。</p>
 ${table(['币种','持有张数','已售张数¹','单卡成交额','净到账','已核销成本','已核销利润','成本回报率','待核记录'],stats.map(x=>[x.c,x.held,x.sold,currency(x.gross,x.c),currency(x.net,x.c),currency(x.cogs,x.c),currency(x.profit,x.c),ratio(x.roi),x.pending]))}
 <p class="fine">¹ 已售张数仅统计逐张记录。金额含未转明细的单卡汇总。利润只统计已结算且已填成本、净到账和额外费用的记录，缺数时显示 —。</p></section>
 <section class="panel">${title('收卡与出卡明细',btn('journalCSV','导出原币账','download','plain'))}
 <div class="filters">${btn('onlyHigh',highOnly?'显示全部':'仅看大额','','compact')}${btn('limit','大额门槛 '+money(highLimit(),0),'adjust','plain')}</div>
 ${journalTable(all.filter(x=>(x.type==='单卡'||x.type==='单卡汇总')&&(!highOnly||highCard(x))))}
 <p class="fine">大额单卡按成交总额或净到账中较高者识别，英镑使用预算汇率。请留存卡号、正反面品相、交接证明与结算凭证。高价不等于高利润。</p></section>
 <section class="panel">${title('整盒历史与待分摊成本',btn('newBox','新增原币记录','add','plain'))}
 ${journalTable(all.filter(x=>x.type==='整盒成交'||x.type==='卡盒采购'||x.type==='整盒存量'))}
 <div class="fxgrid">${stats.map(x=>`<div><small>${x.c} · 卡盒采购池 / 已分摊至单卡</small><b>${currency(x.pool,x.c)} / ${currency(x.allocated,x.c)}</b></div>`).join('')}</div>
 <p class="fine">仅将已拆盒的可归属成本分给单卡。未拆库存和已售整盒的货值单独保留。采购池为历史控制总数，不直接计入单卡损益。拆分汇总时，先将原汇总标为“已转明细”，再录逐张记录。</p></section>
 <section class="panel">${title('核算方法')}<p>单卡利润 = 平台净到账 − 收卡成本或拆盒分摊 − 自付运费等额外费用。平台已经扣掉的佣金不要再填。按每盒所有卡的参考市值占比分摊整盒成本，保留未售卡的份额。同一批次不得既在整盒台账结转，又在单卡页重复扣成本。</p><p class="fine">跨币交易请按银行结汇记录统一成本与收入币种，再在备注中保留原币和汇率。每次转入正式台账前先备份。历史记录不影响常规订单的可售库存。</p></section>`
}
function journalTable(rows){
 return table(['项目 / 平台','收购或成交日期','状态','成本','成交总额','净到账','利润','操作'],rows.map(x=>{
 const m=n=>currency(n,x.currency);
 return [`<div class="cardtitle">${badges(x)} <b>${esc(x.name)}${x.type==='整盒存量'?' × '+x.qty:''}</b><small>${esc(x.channel)} · ${esc(x.type)}</small></div>`,dt(x.soldDate||x.date),chip(x.stage,x.stage==='已结算'?'good':'warn'),m(x.cost),m(x.price),m(x.net),m(F.cardProfit(x)),actions('journal',x)]
 }),'暂无记录。选择“收卡 / 出卡”登记第一张。')
}
function journalForm(id,box=false){
 const r=id?db.journal.find(x=>x.id===id):{type:box?'卡盒采购':'单卡',currency:'GBP',stage:box?'待补录':'持有中',basis:'收卡'};
 editing={k:'journal',id,r};
 const inp=(k,s,t='text',req=false)=>`<label>${s}${Array.isArray(t)?`<select name="${k}">${options(t,r[k])}</select>`:`<input name="${k}" type="${t}" value="${esc(r[k])}" ${req?'required':''} ${t==='number'?'step="0.01" min="0"':'maxlength="240"'}>`}</label>`;
 const num=(k,s)=>inp(k,s,'number');
 drawer(id?'编辑原币记录':'新增原币记录',`<form id="entry"><div class="formgrid">
 ${inp('type','记录类型',['单卡','单卡汇总','卡盒采购','整盒成交','整盒存量'])+inp('stage','进度',['待补录','持有中','已成交','已结算','已转明细'])+
 inp('name','卡名 / 编号 / 批次','text',true)+inp('channel','平台 / 供应方','text',true)+inp('currency','统一币种',['GBP','CNY'])+inp('basis','成本来源',['收卡','拆盒分摊','卡盒采购','待确认'])+
 inp('date','买入日期','date')+inp('soldDate','成交日期','date')+num('cost','收购或分摊成本')+num('price','成交总额')+num('net','平台净到账')+num('extra','另付费用（无填 0）')+num('qty','盒数（整盒存量必填）')+inp('note','备注 / 对应盒号')}
 <label class="full">原始凭证（图片或 PDF，8 MB 以内）<input name="receipt" type="file" accept="image/png,image/jpeg,image/webp,application/pdf"></label>${r.file?'<label class="full"><input type="checkbox" name="remove"> 移除原凭证</label>':''}
 </div><p class="fine">未确认的信息留空。卡盒采购只填成本，单卡收购后选“持有中”，出手后补成交额，收到钱再改“已结算”。</p>
 <div class="summary" id="calc"></div><p role="alert" class="error"></p><div class="bottom">${id?btn('delete','删除记录','','danger'):btn('close','取消')}<button class="primary" type="submit">保存原币记录</button></div></form>`);
 const form=$('#entry');
 const update=()=>{const x=readForm(form);$('#calc').textContent='本笔结算利润　'+currency(F.cardProfit(x),x.currency)};
 update();form.oninput=()=>{dirty=true;update()};
 form.onsubmit=async e=>{
   e.preventDefault();const x=readForm(form);x.id=id||crypto.randomUUID();
   try{
     const file=form.elements.receipt.files[0];
     if(r.file&&!form.elements.remove?.checked)x.file=r.file;
     if(file){if(file.size>8388608)throw Error('凭证超过 8 MB');x.file={name:file.name,data:await asData(file)}}
     const journal=id?db.journal.map(v=>v.id===id?x:v):[x,...db.journal];
     await commit({...db,journal},'保存原币记录');closePanel(true);layout();notify('原币记录已保存');
   }catch(err){$('.error').textContent=err.message}
 }
}
function exportJournal(){
 const arr=[['项目','平台','类型','币种','状态','来源','买入日期','成交日期','成本','成交','到账','其他费用','已核销利润','标签','盒数','备注'],...(db.journal||[]).map(x=>[x.name,x.channel,x.type,x.currency,x.stage,x.basis,x.date,x.soldDate,x.cost,x.price,x.net,x.extra,F.cardProfit(x),[highCard(x)?'大额':'',rareCard(x)?'1/1':''].filter(Boolean).join(' '),x.qty,x.note])];
 download('原币与单卡-'+today()+'.csv','\ufeff'+arr.map(r=>r.map(v=>'"'+(typeof v==='string'&&/^\s*[=+@-]/.test(v)?"'":'')+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n'),'text/csv')
}
