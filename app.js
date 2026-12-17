'use strict';
const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s)), F=Finance;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const fmt=(n,d=2)=>n==null?'—':n.toLocaleString('zh-CN',{minimumFractionDigits:d,maximumFractionDigits:d});
const money=(n,d=2)=>n==null?'—':(n<0?'−':'')+'¥'+fmt(Math.abs(n),d);
const ratio=n=>n==null?'—':fmt(n*100,1)+'%';
const times=n=>n==null?'—':fmt(n)+'×';
const now=()=>new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,16);
const today=()=>now().slice(0,10);
const dt=s=>esc(s?.replace('T',' ')||'—');
const paths={
 home:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 box:'M12 2 2.5 7v10l9.5 5 9.5-5V7L12 2ZM3 7l9 5 9-5M12 12v10M7 4.7l9.4 5.1',
 orders:'M5 2h14v20l-4-2-3 2-3-2-4 2zM9 7h6M9 11h6M9 15h4',
 trend:'M2 17 9 10l4 4 9-10m-6 0h6v6M3 21h18',
 costs:'M3 13V8h5l11-5v15L8 13ZM8 14l2 7H6l-2-7M22 9v3',
 report:'M3 3v18h19M8 17v-5m5 5V5m5 12V9',
 data:'M4 5a8 3 0 1 1 16 0 8 3 0 1 1-16 0v14a8 3 0 0 0 16 0V5M4 12a8 3 0 0 0 16 0',
 add:'M5 12h14M12 5v14',x:'M6 6l12 12m0-12L6 18',
 adjust:'M3 7h6m4 0h8M3 17h11m4 0h3M9 5h4v4H9zM14 15h4v4h-4z',
 play:'M9 7l8 5-8 5V7ZM2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0',
 wallet:'M3 7h17v14H3V5l14-3v5M21 12h-6v5h6z',
 coin:'M2 12a10 10 0 1 1 20 0 10 10 0 1 1-20 0M8 7l4 5 4-5m-8 5h8m-8 3h8m-4-3v6',
 target:'M21 12a9 9 0 1 1-9-9m5 9a5 5 0 1 1-5-5m0 5L22 2m-5 1v4h4',
 download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
 arrow:'M4 12h16m-6-6 6 6-6 6',spark:'M12 1 14 9 22 12 14 14 12 23 10 14 2 12 10 9z',
 moon:'M20 15a9 9 0 0 1-11-12 9.5 9.5 0 1 0 11 12ZM16 2v7m-3-3h6',
 bell:'M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 20q2 3 4 0',
};
const ic=k=>`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
const crest=`<svg class="crest" viewBox="0 0 52 52" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M4 15l8 22 14 11 14-11 8-22-13 9L26 5l-9 19zM8 19l14 14 4 12 4-12 14-14M14 34h24M12 30h28M26 11v22M3 10l14 7M49 10l-14 7"/><path fill="currentColor" d="M26 1l3 5-3 5-3-5zm0 14 5 9-5 7-5-7zM1 9l7 3-3 3zM51 9l-7 3 3 3z"/></svg>`;
const pages=[['home','经营总览','OVERVIEW'],['box','采购库存','INVENTORY'],['orders','订单履约','ORDERS'],['costs','渠道投放','ACQUISITION'],['report','财务报表','FINANCE'],['trend','整盒行情','MARKET'],['spark','单卡盈亏','SINGLES']];
const labels={orders:'销售订单',buys:'采购入库',costs:'费用支出',quotes:'行情样本',plan:'批次预算'};
const people=['阿尔托莉雅 · Saber','狮子王 · 阿尔托莉雅','狮心王 · 理查一世','Saber Lion','Q 版 Saber','远坂凛','Rider · 美杜莎','吉尔伽美什','Ruler · 贞德'];
const args=new URLSearchParams(location.search),film=args.has('film');
let page=0,live=false,demo=false,db=F.defaults(),saved,base,storage,readOnly=false,face=0,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let q='',filter='',start='',end='',marketFilter='',channel='',editing,toastId,dirty=false;
const btn=(a,t,k='',cls='')=>`<button type="button" data-do="${esc(a)}" class="${cls}" aria-label="${esc(t)}">${k?ic(k):''}${esc(t)}</button>`;
const avatar=(i=face)=>`<span class="avatar face${i}" role="img" aria-label="${esc(people[i])}"></span>`;
const title=(s,more='')=>`<div class="head"><h2>${ic('spark')}${s}</h2>${more}</div>`;
const chip=(s,cl='')=>`<span class="chip ${cl}">${esc(s)}</span>`;
const card=(s,n,r,k='',c='')=>`<div class="metric ${c}"><div>${s}${k?ic(k):''}</div><strong>${n}</strong><small>${r}</small></div>`;
const table=(heads,rows,empty='还没有记录')=>`<div class="scroller"><table><thead><tr>${heads.map(h=>'<th>'+h+'</th>').join('')}</tr></thead><tbody>${rows.length?rows.map(r=>'<tr>'+r.map(d=>'<td>'+d+'</td>').join('')+'</tr>').join(''):`<tr><td colspan="${heads.length}" class="empty">${empty}</td></tr>`}</tbody></table></div>`;
function notify(t){clearTimeout(toastId);$('#toast').textContent=t;$('#toast').classList.add('on');toastId=setTimeout(()=>$('#toast').classList.remove('on'),3800)}
function layout(){
  const p=db.plan,b=F.budget(p,db),a=F.report(db);
  document.body.classList.toggle('film',film);document.body.classList.toggle('still',reduced);
  $('header').innerHTML=`<div class="wrap bar"><button class="brand" data-do="nav0">${crest}<span>CAMELOT<small>F1  TRADE  DESK</small></span></button><nav>${pages.map(([k,t],i)=>btn('nav'+i,t,k,i===page?'selected':'')).join('')}</nav><div class="actions">${btn('safe',demo?'退出演示':'数据中心','data','plain')}<button data-do="advice" aria-label="查看待办" class="bell">${ic('bell')}${a.pending.length||!a.qty?'<i></i>':''}</button><button data-do="companions" title="英灵图鉴与偏好" aria-label="英灵图鉴与偏好">${avatar()}</button></div></div>`;
  const [k,t,eng]=pages[page];
  const command=['budget','buys','orders','costs','export','quotes','newCard'][page];
  const hero=page?`<div class="mini wrap"><div class="chapter"><button class="guideIcon" data-do="companions" aria-label="英灵图鉴">${avatar([0,1,3,5,8,7,4][page])}</button><div><div class="eyebrow">CAMELOT &nbsp; / &nbsp; 0${page+1} &nbsp; ${eng}</div><h1>${t}</h1></div></div>${btn(command,page===4?'导出报表':page===6?'收卡 / 出卡':'新增'+labels[command],page===4?'download':'add','primary')}</div>`:
   `<div class="wrap headline"><div class="eyebrow"><i></i> BATCH &nbsp; ${String(a.groups.length).padStart(2,'0')} <b></b> 代购计划 &nbsp;·&nbsp; ${b.qty} 盒</div>
   <h1>2026 Topps Chrome F1</h1><em>LogoFractor Edition</em>
   <div class="cta">${btn('orders','新建订单','add','primary')}${btn('plan','调整预算','adjust')}${btn('compare','回本推演','trend')}</div></div>`;
  $('main').innerHTML=`<section class="hero ${page?'inner':''}"><div class="vista"></div><div class="art"></div><div class="shade"></div>${hero}</section>
  <div class="wrap content">${[0,4].includes(page)?historic():''}${demo?'<div class="notice">当前为虚构演示，修改不会写入正式账本。'+btn('safe','退出演示')+'</div>':readOnly?'<div class="notice">浏览器未开放本地存储，修改只在本次会话生效，请及时备份。</div>':''}
  ${[overview,inventory,orders,costs,report,market,singles][page](p,b,a)}</div>`;
  if(page===0)Payback.attach($('#payback'),F.project(db));
  $('footer').innerHTML=`<div class="wrap"><span>✧ &nbsp; CAMELOT &nbsp; / &nbsp; LF-01</span><span>${demo?'演示账本':readOnly?'临时会话':privateBook()?'本机私人账本':'本机账本'} &nbsp; · &nbsp; CNY &nbsp; · &nbsp; ${btn('guide','指标口径与帮助')}</span></div>`;
  const activeNav=document.querySelector('nav .selected');if(activeNav&&innerWidth<870)$('nav').scrollLeft=activeNav.offsetLeft-innerWidth/2;
  $('#hint').style.display='none';
}
function overview(p,b,a){
  const v=F.project(db),t=F.cashPeriod(db);
  const metrics=live?
   card('累计净到账',money(t.inflow),t.paid.length+' 笔已结算 · 含历史交易','wallet')+
   card('卡盒代购到账',money(t.boxIn),'含期初之前已售整盒','box','accent')+
   card('台账可售库存',a.available+' <small>盒</small>','已入库 '+a.qty+' 盒 · 已占用 '+a.occupied+' 盒','box')+
   card('单卡买卖到账',money(t.singleIn),'折合人民币 · 已扣平台费用','coin'):
   card('本批货值含杂费',money(b.total),'含期初货值 '+money(b.old.estimate)+(b.old.missing?'（估）':''),'wallet')+
   card('整盒预算利润',money(b.profit),'利润率 '+ratio(b.margin)+' · 回报率 <b>'+ratio(b.roi)+'</b>','trend','accent')+
   card('批次保本单价',money(b.breakeven),'预算成交 '+money(p.price,0)+' / 盒','coin')+
   card('覆盖本批成本',b.recover&&b.recover<=b.qty?b.recover+' <small>/ '+b.qty+' 盒</small>':'批内未覆盖','仅衡量本批货值与杂费','target');
  const list=[['采购货值',b.purchase],['平台扣费',b.qty*b.fee],['物流与售后',b.qty*b.fulfill],['批次杂费',p.fixed]];
  return `${!v.spent&&!v.inflow&&!demo?'<div class="notice">当前浏览器还没有收支。已有账本可在数据中心选择「打开独立私人账本」。'+btn('safe','数据中心','data','compact')+'</div>':''}${Payback.render()}${runway(v)}<div class="switchline"><h2>${ic('spark')}${live?'两项业务实账':'整盒代购 · 本批预算'}</h2><div class="tabs">${btn('forecast','预算推演','',!live?'on':'')}${btn('actual','逐笔实账','',live?'on':'')}</div></div>
   <div class="deck">${metrics}</div>
   <div class="columns"><section class="panel">${title(live?'两项业务结算走势':'本批现金回本曲线',chip(live?'按结款日':'情景推演'))}
   ${live?settlementChart():batchPlot(b)}</section><section class="panel">${title(live?'TOTAL　累计投入构成':'整盒成本 · 本批',chip(live?'逐笔实账':'全售预算'))}${live?donut(investments(v),'累计投入'):donut(list)}
   <p class="fine">${live?'包括历史采购、自拆和代购。期初在库货值不重复计入。':'含本批采购货值及销售费用。'+(b.old.missing?b.old.missing+' 盒期初成本暂按 '+pounds(p.gbp)+' / 盒估算。':'')+'旧库存已付，不再占用新增现金。'}</p></section></div>
   ${brief(a,p,b)}
   <section class="panel">${title('最近订单',btn('nav2','全部订单','arrow','plain'))}${orderTable(F.sales(db).slice(0,5))}</section>
   <p class="fine">${live?'已结算按原币净到账计入。按批次加权平均法核算整盒库存。':'按整批售完测算，未计个人时间、额外行程与待核税费。预算不生成实际入库。'}</p>`;
}
function brief(a,p,b){
  const stage=s=>db.orders.filter(x=>F.stage(x)===s).length;
  const lines=[
    [stage('待对账'),'笔到账存在差额，请核对平台扣费和退款。','nav2','去对账'],
    [stage('售后中'),'笔售后需要处理，暂停确认相关收入。','nav2','处理售后'],
    [stage('待发货'),'笔订单已付款，请及时发货并补录运费。','nav2','查看订单'],
    [a.old.missing?a.old.missing+' 盒期初货值待核。':'','可直接建单，补齐原小票后才能核算整盒实际利润。','nav1','补录成本'],
    [!a.qty&&records().length?'原币账尚待分摊。':'','核实已售盒与库存进价后，再计算拆盒成本。','nav6','查看原币账'],
    [!a.qty?'尚未入库。':'','请先核实盒封、采购凭证和实付汇率。','buys','登记采购'],
    [a.pending.length,'笔交易尚未完成结算。','nav2','查看进度'],
    ['当前可售 '+a.available+' 盒。','试挂 '+money(p.list,0)+'，预算成交 '+money(p.price,0)+'。','nav4','查看财务']
  ];
  const m=lines.find(x=>x[0]);
  return `<div class="brief">${avatar(page?[0,1,3,2,4,1][page]:face)}<div><small>${film?'经营提醒':people[page?[0,1,3,2,4,1][page]:face]} &nbsp; / &nbsp; 作战提示</small><p>${m[0]}${m[1]}</p></div>${btn(m[2],m[3],'arrow','plain')}</div>`;
}
function chart(vals,labs,formatter=money,mark=-1){
 if(!vals.length)return '<div class="empty graph">暂无已对账订单，结款后自动绘制。</div>';
 const max=Math.max(1,...vals),min=Math.min(0,...vals),span=max-min;
 const X=i=>78+610*i/Math.max(1,vals.length-1),Y=v=>18+(max-v)/span*177;
 const line=vals.map((v,i)=>(i?'L':'M')+X(i)+' '+Y(v)).join(' ');
 let levels=Array.from({length:5},(_,i)=>max-i*span/4);
 return `<svg class="plot" viewBox="0 0 715 240"><defs><linearGradient id="wash" x2="0" y2="1"><stop stop-color="#489eff" stop-opacity=".42"/><stop offset="1" stop-color="#438bff" stop-opacity=".02"/></linearGradient></defs>
  ${levels.map(v=>`<path class="grid" d="M78 ${Y(v)}H688"/><text x="66" y="${Y(v)+5}" text-anchor="end">${fmt(v,0)}</text>`).join('')}
  <path d="${line}V195H78Z" fill="url(#wash)"/><path d="${line}" fill="none" stroke="#73b5ff" stroke-width="3"/>
  ${min<0?`<path stroke="#e6c887" stroke-dasharray="6 5" d="M78 ${Y(0)}H688"/>`:''}
  ${vals.map((v,i)=>`<g tabindex="0" data-tip="${esc(labs[i]+'  ·  '+formatter(v))}"><circle cx="${X(i)}" cy="${Y(v)}" r="${i===mark?7:4.5}" stroke="${i===mark?'#ffe0a0':'#87c3ff'}" stroke-width="2.5" fill="${i===mark?'#dfb36b':'#102646'}"/><circle cx="${X(i)}" cy="${Y(v)}" r="15" fill="transparent"/>${i%Math.ceil(vals.length/11)===0?`<text x="${X(i)}" y="222" text-anchor="middle">${esc(labs[i])}</text>`:''}</g>`).join('')}
  ${mark<0?'':`<g transform="translate(${Math.min(X(mark),623)} ${Math.max(34,Y(vals[mark])-40)})"><rect x="-58" y="-20" width="116" height="31" rx="5" fill="#eac886"/><text class="badge" text-anchor="middle">${labs[mark]} · 回本</text></g>`}</svg>`;
}
function donut(rows,label='本批成本'){
 const total=F.sum(rows,r=>r[1]),colors=['#689ff3','#e8c784','#71d3c3','#a699ef'];let offset=0;
 return `<div class="donut"><div class="ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="50" fill="none" stroke="#20334c" stroke-width="10"/>${rows.map(([s,v],i)=>{
 const size=total?100*v/total:0,orig=offset;offset+=size;return `<circle cx="60" cy="60" r="50" pathLength="100" fill="none" stroke="${colors[i]}" stroke-width="10" stroke-dasharray="${Math.max(0,size-.25)} 100" stroke-dashoffset="-${orig}" transform="rotate(-90 60 60)" data-tip="${s} · ${ratio(F.div(v,total))}"/>`}).join('')}</svg><div><small>${esc(label)}</small><b>${money(total,0)}</b></div></div><div>${rows.map(([s,v],i)=>`<p data-tip="${s} · ${ratio(F.div(v,total))}"><i style="background:${colors[i]}"></i>${s}<b>${money(v)}</b></p>`).join('')}</div></div>`
}

const sorted=rows=>[...rows].sort((a,b)=>b.date.localeCompare(a.date));
const edit=(k,r)=>btn('edit:'+k+':'+r.id,'编辑','','link');
const receipt=(k,r)=>r.file?btn('file:'+k+':'+r.id,'查看凭证','','link'):'—';
const actions=(k,x)=>edit(k,x)+' '+receipt(k,x);
const downloadButton=()=>btn('export','导出 CSV','download','plain');
const options=(vs,v)=>vs.map(s=>`<option ${s===v?'selected':''}>${esc(s)}</option>`).join('');
function inventory(p,b,a){
 const transferAction=x=>{
   if(!a.groups.at(-1).buys.includes(x))return '';
   const open=a.available&&F.boxQty(x)?btn('move:'+x.id,'转为自拆','','link'):'';
   const undo=F.opened(x)?btn('undoMove:'+x.id,'撤销自拆','','link'):'';
   return ' '+open+' '+undo;
 };
 return `<div class="deck">${card('本轮代购盒数',a.data.at(-1).qty+' 盒','期初 '+b.old.qty+' · 新增代购 '+b.posted+' · 待购 '+b.need+' 盒','box')+card('台账可售库存',a.available+' 盒','本轮占用 '+(a.data.at(-1).qty-a.available)+' 盒','orders','accent')+card('本轮加权单价',money(a.data.at(-1).qty?a.unit:null),a.old.missing?'请补期初总货值':'实付及分摊费用','coin')+card('未结转货值',money(a.goodsCost==null?null:a.goodsCost-a.cogs),'含履约中库存','wallet')}</div>
 ${supplyNote(a,b,true)}
 ${batchLog(a)}
 ${a.old.qty?`<section class="panel">${title('期初库存',chip('已含在历史采购中'))}
 ${table(['来源','期初数量','合计采购成本','凭证','操作'],a.old.rows.map(x=>[esc(x.name),x.qty+' 盒',x.cost==null?'待补小票':currency(x.cost,x.currency),receipt('journal',x),edit('journal',x)]))}
 <p class="fine">首轮期初盒数已纳入库存。编辑时填整笔的合计成本，售出后系统扣减可售量。${b.scheduledQty?'已排期的 '+b.scheduledQty+' 盒请从上方「按小票入库」登记。':''}未排期的 ${b.unscheduled} 盒可直接新增采购。</p></section>`:''}
 <section class="panel">${title('新增采购与凭证',downloadButton())}${table(['入库日期','供应方','入库盒封','购入 / 转自拆','采购单价','实付汇率','附加费','采购成本','操作'],sorted(db.buys).map(x=>[dt(x.date),esc(x.channel),esc(x.seal),x.qty+' / '+F.opened(x),'£'+fmt(x.gbp),x.fx+(x.fxEstimated?'（参考）':''),money(x.extra),money(F.landed(x)),actions('buys',x)+transferAction(x)]),'请按真实小票登记入库，预算中的盒数不会自动入账。')}</section>
 ${brief(a,p,b)}<section class="panel">${title('定价与盈亏试算',btn('plan','调整预算','adjust','plain'))}
 <div class="slider"><span>成交单价</span><input aria-label="模拟成交单价" id="priceTest" type="range" min="0" max="${Math.max(4000,p.list*1.6,p.price*1.6)}" step="1" value="${p.price}"><b id="trial">${money(p.price)}</b></div>
 <div id="trialTable">${sensitivity(p,p.price)}</div><p class="fine">拖动只改变试算。按预算数量、采购单价和费率比较，不会改写历史订单。</p></section>`
}
function sensitivity(p,price){
 const ref=F.budget(p,db);
 const ceiling=ref.need?((price*(1-p.rate/100)-p.ship-p.pack-p.loss-300)*ref.qty-p.fixed-ref.old.estimate-ref.purchased)/p.fx/ref.need:null;
 const limit=!ref.need?'<p class="limit">计划已备齐。</p>':'<p class="limit">按全批每盒平均留出 ¥300 预算利润，待购盒最高单价 <b>'+(ceiling>0?'£'+fmt(Math.floor(ceiling*100)/100):'无可行报价')+'</b>。额外费用需另扣。</p>';
 const rows=[['保本价',Math.ceil(ref.breakeven*100)/100],['试算价',price],['建议试挂',p.list],['预算成交',p.price]];
 return limit+table(['情景','每盒售价','每盒扣费','全售利润','销售利润率','覆盖本批成本盒数'],rows.map(([s,v])=>{
   const b=F.budget({...p,price:v},db);return [s,money(v),money(b.fee),money(b.profit),ratio(b.margin),b.recover&&b.recover<=b.qty?b.recover:'批内未覆盖']
 }));
}
let business='';
function orderTable(rows){
 const costOf=F.report(db).costOf;
 return table(['订单 / 日期','业务类型','平台','数量','成交总额','状态','净到账 · 原币','折合人民币','贡献¹','操作'],rows.map(r=>{
   const x=r.raw,old=r.source==='journal';
   const profit=old?F.cardProfit(x):F.checked(x)&&costOf(x)!==null?F.round(F.revenue(x)-x.fee-x.delivery-costOf(x)):null;
   return [`<div class="trade-name"><b>${esc(r.number)}</b> ${badges(x)}<small>${dt(r.date)}</small>${old?`<small>${esc(r.name)}</small>`:''}</div>`,
      chip(r.kind,r.kind==='单卡买卖'?'good':'box-label'),esc(r.channel),r.qty==null?'合单':esc(r.qty)+(r.kind==='卡盒代购'?' 盒':' 张'),
      currency(r.amount,r.currency)+(old?'':`<small>${money(x.price)} / 盒</small>`),
      chip(r.stage,r.net!=null?'good':'warn')+(old&&x.deliveryState?`<small>${esc(x.deliveryState)}</small>`:''),
      `<b>${currency(r.net,r.currency)}</b>`,money(r.cny),currency(profit,r.currency),actions(r.source,x)];
 }),'暂无匹配订单。')+'<p class="fine">¹ 贡献按原币列示。仅有净到账时，成交总额留空。缺少成本或另付费用时，贡献显示 —。历史整盒销售不占用当前库存。</p>';
}
function tradeCSV(rows){
 const costOf=F.report(db).costOf;
 return [['订单','业务类型','平台','说明','币种','数量','总价','状态','日期','结款或成交日','净到账','折合人民币','买家','获客','单价','付款','发货','到货','评价','快递','退款','扣费','运包或另付','应收','差额','贡献（原币）','凭证','备注'],...rows.map(r=>{
   const x=r.raw,old=r.source==='journal';
   return [r.number,r.kind,r.channel,r.name,r.currency,r.qty,r.amount,r.stage,r.date,r.day,r.net,r.cny,x.buyer,x.source,old?'':x.price,x.paid,x.shipped||x.deliveryState,x.delivered,x.review,x.tracking,x.refund,x.fee,old?x.extra:x.delivery,old?'':F.expected(x),old||r.net==null?'':F.round(r.net-F.expected(x)),old?F.cardProfit(x):F.checked(x)&&costOf(x)!==null?F.round(F.revenue(x)-x.fee-x.delivery-costOf(x)):'',x.file?.name,x.note]
 })];
}
const filtered=()=>F.sales(db).filter(x=>(!business||x.kind===business)&&(!filter||x.stage===filter||filter==='已结算'&&x.net!=null)&&[x.channel,x.kind,x.number,x.name,x.raw.tracking,x.raw.note].join(' ').toLowerCase().includes(q.toLowerCase()));
function orders(p,b,a){
 const t=F.cashPeriod(db);
 return `<div class="switchline"><h2>${ic('box')}当前可售 ${a.available} 盒</h2>${btn('nav1','查看库存','arrow','plain')}</div>
 <div class="deck">${card('已结算订单',t.paid.length+' 笔','两项业务合计','orders')+card('累计净到账',money(t.inflow),'已扣平台费用','wallet','accent')+card('卡盒代购',money(t.boxIn),t.paid.filter(x=>x.kind==='卡盒代购').length+' 笔已结算','box')+card('单卡买卖',money(t.singleIn),t.paid.filter(x=>x.kind==='单卡买卖').length+' 笔已结算','spark')}</div>
 <section class="panel">${title('订单台账',downloadButton())}<div class="filters"><input type="search" id="search" aria-label="搜索订单" placeholder="订单号、平台、卡名、物流单号" value="${esc(q)}">
 <select id="business" aria-label="业务类型"><option value="">全部业务</option>${options(['卡盒代购','单卡买卖'],business)}</select>
 <select id="stage" aria-label="履约状态"><option value="">全部状态</option>${options(['已结算','已成交','待付款','待发货','运输中','待结款','待对账','待评价','已完成','取消','售后中','已退回'],filter)}</select>
 ${btn('sellCard','新增单卡订单','add','compact')}</div><div id="rows">${orderTable(filtered())}</div></section>
 <section class="panel">${title('整盒履约进度')}<div class="toolbar">${['待付款','待发货','运输中','待结款','待对账','待评价'].map(s=>btn('stage:'+s,s+'　'+db.orders.filter(x=>F.stage(x)===s).length+' 笔','','compact')).join('')}</div></section>${brief(a,p,b)}`
}
function investments(v){
 const history=records().filter(x=>x.type==='卡盒采购');
 const open=F.sum(history.filter(x=>x.basis==='自拆'),x=>F.round(x.cost*(x.currency==='GBP'?db.plan.fx:1)));
 const items=[['历史采购',F.round(v.history-open)],['新增自拆',F.round(open+v.a.transferred)],['代购入库',v.a.cashBuys],['其余支出',F.round(v.spent-v.history-v.a.cashBuys)]].filter(x=>x[1]>0);
 return items;
}
function cashCharts(v){
 const items=investments(v);
 const receipts=[['卡盒代购',v.boxIn],['单卡买卖',v.singleIn]];
 return `<div class="columns totals"><section class="panel">${title('TOTAL　实际投入构成',chip('已含历史采购'))}${donut(items,'累计投入')}<p class="fine">期初库存已计入历史采购，单卡分摊不重复扣款。金额按凭证逐笔折算至分。</p></section>
 <section class="panel">${title('净到账构成',chip('两项业务'))}${receipts.map(([name,n],i)=>`<div class="split-money"><div>${name}　${percent(F.div(n,v.inflow))}<b>${money(n)}</b></div><div><i style="width:${v.inflow?100*n/v.inflow:0}%;background:${i?'var(--green)':'var(--blue)'}"></i></div></div>`).join('')}
 <div class="pb-caption"><span>现金回本进度　${percent(v.recovery==null?null:Math.min(1,v.recovery))}</span><b class="${signClass(v.balance)}">Balance　${signed(v.balance)}</b></div></section></div>`;
}
function settlementChart(){
 const by=new Map();
 for(const r of F.cashPeriod(db).paid){const d=r.day.slice(0,10)||'待补日期';by.set(d,F.round((by.get(d)||0)+r.cny))}
 const days=[...by.keys()].sort().slice(-20),values=days.map(d=>by.get(d));
 if(days.length===1){days.unshift('起点');values.unshift(0)}
 return '<div class="legend">● &nbsp;净到账（元） · 最近 20 个结款日</div>'+chart(values,days.map(d=>d.length===10?d.slice(5):d));
}
function batchPlot(b){
 const n=Math.max(1,Math.ceil(b.qty/25)),qty=Array.from({length:Math.ceil(b.qty/n)},(_,i)=>n*i).concat(b.qty);
 if(b.recover>0&&b.recover<b.qty&&!qty.includes(b.recover))qty.push(b.recover);
 qty.sort((a,b)=>a-b);
 return '<div class="legend">● &nbsp;本批净回款减整批成本（元）</div>'+chart(qty.map(k=>F.round(k*b.net-b.total)),qty.map(k=>k+'盒'),money,qty.indexOf(b.recover))+'<p class="fine">只衡量当前代购批次，含包材、售后准备和批次杂费。全项目现金结余见上方 TOTAL。</p>';
}

function dateFilters(){
 return `<div class="filters"><label>起始日期<input type="date" id="from" value="${start}"></label><label>结束日期<input type="date" id="to" value="${end}"></label>${btn('reset','全部日期','','compact')}${btn('month','本月','','compact')}</div>`
}
function costs(){
 const {a,paid}=F.cashPeriod(db,start,end),cs=[...new Set([...db.costs,...db.orders,...paid].map(x=>x.channel))];
 return `<div class="strip">${dateFilters()}${downloadButton()}</div>
 <div class="deck">${card('广告投入',money(a.ads),'按支出日期','costs')+card('付费获客成本 · CAC',money(a.cac),a.newPaid+' 名广告首购客户','target','accent')+card('广告回报 · ROAS',times(a.roas),'归因销售额 '+money(a.attributed),'trend')+card('已结算订单',paid.length+' 笔','含原币记录和单卡','orders')}</div>
 <section class="panel">${title('渠道表现')}${table(['来源平台','结算订单','折合净到账','广告费','付费新客','CAC','ROAS','履约订单利润'],cs.map(ch=>{
   const r=F.report(db,start,end,ch),xs=paid.filter(x=>x.channel===ch);return [esc(ch),xs.length,money(F.sum(xs,x=>x.cny)),money(r.ads),r.newPaid,money(r.cac),times(r.roas),r.done.length?money(r.profit):"—"]
 }))}<p class="fine">净到账包括历史销售与单卡。广告归因和利润仅计算有完整履约信息的整盒订单。同一买家跨平台请保持同一代号。无分母时显示 —。</p></section>
 <section class="panel">${title('费用流水',btn('costs','新增费用','add','plain'))}${table(['日期','平台','类别','金额','备注','操作'],sorted(db.costs).filter(x=>(!start||x.date>=start)&&(!end||x.date<=end)).map(x=>[dt(x.date),esc(x.channel),esc(x.kind),money(x.amount),esc(x.note),actions('costs',x)]))}</section>`
}
function statements(a){
 return [['销售总额',a.sales+a.refunds],['减 · 部分退款',a.refunds],['净销售额',a.sales],['减 · 销货成本',a.cogs],['毛利润',a.cogs===null?null:a.sales-a.cogs],['减 · 平台扣费',a.fees],['减 · 运费与包材',a.freight],['订单贡献',a.contribution],['减 · 广告费',a.ads],['减 · 其他费用',a.opex-a.ads],['经营利润',a.profit]];
}
const cashLines=a=>[['平台实收',a.cashIn],['采购支出',a.cashBuys],['已发货履约支出',a.cashOut-a.opex-a.cashBuys],['期间费用',a.opex],['净现金流',a.netCash]];
function indicators(a){
 return [['毛利率',ratio(a.grossMargin)],['经营利润率',ratio(a.margin)],['成本回报率',ratio(a.roi)],['平台费率',ratio(a.feeRate)],['结算退款率',ratio(a.refundRate)],['平均客单价',money(a.perOrder)],['盒均成交净价',money(a.avg)],['平均回款周期',a.days===null?'—':fmt(a.days,1)+' 天'],['已结转盒数',a.sold],['付费 CAC',money(a.cac)],['ROAS',times(a.roas)]];
}
const lines=(arr,f=money)=>`<div class="lines">${arr.map(([k,v])=>`<div><span>${k}</span><b>${f(v)}</b></div>`).join('')}</div>`;
function report(){
 const t=F.cashPeriod(db,start,end),{a}=t,v=F.project(db);
 const boxCount=t.paid.filter(x=>x.kind==='卡盒代购').length;
 const branch=(name,n,count,icon)=>card(name,money(n),count+' 笔已结算',icon);
 return `${cashCharts(v)}
 <div class="strip"><h2>两项业务 · 期间收支</h2>${dateFilters()}${btn('print','打印 / PDF','report','compact')}</div>
 <div class="deck">${branch('卡盒代购',t.boxIn,boxCount,'box')+branch('单卡买卖',t.singleIn,t.paid.length-boxCount,'spark')+card('净到账',money(t.inflow),t.paid.length+' 笔已结算','wallet','accent')+card('净现金流',signed(t.balance),'期间支出 '+money(t.spent),'trend')}</div>
 <section class="panel">${title('已结算交易',chip(t.paid.length+' 笔'))}${orderTable(t.paid)}</section>
 <div class="columns"><section class="panel">${title('期间现金收支')+lines([['卡盒代购到账',t.boxIn],['单卡买卖到账',t.singleIn],['减 · 历史和自拆采购',t.history],['减 · 代购采购',a.cashBuys],['减 · 外购单卡',t.singleBuy],['减 · 履约及其他费用',F.round(t.extra+a.cashOut-a.cashBuys)],['净现金流',t.balance]])}</section>
 <section class="panel">${title('期间结算指标')+lines([['结算笔数',t.paid.length],['每笔平均到账',money(F.div(t.inflow,t.paid.length))],['卡盒代购占比',percent(F.div(t.boxIn,t.inflow))],['单卡买卖占比',percent(F.div(t.singleIn,t.inflow))],['当前可售',a.available+' 盒']],x=>x)}
 <p class="fine">净现金流含全部历史投入，尚未售出的库存也占用现金。历史交易按成交日、履约订单按结款日计入，未填写日期的交易仅在全部日期下显示。净到账已扣平台费用，原价和进价待补时暂不确认利润。</p></section></div>
 <details class="panel math"><summary>代购履约订单专表 · ${a.done.length} 笔已核对，另有历史销售和单卡见上方</summary>
 <p class="fine">仅列按采购库存出货的整盒订单。历史整盒销售与单卡不参与本批售罄率或加权平均成本。</p>
 <div class="thirds"><section class="panel">${title('经营损益')+lines(statements(a))}</section>
 <section class="panel">${title('现金收支')+lines(cashLines(a))}${btn('guide','查看口径','arrow','plain')}</section>
 <section class="panel">${title('经营指标')+lines([...indicators(a),['累计售罄率',ratio(a.sellThrough)]],v=>v)}</section></div></details>`
}

function market(){
 const rows=sorted([...markets,...db.quotes]);
 const groupKey=x=>[x.channel,x.currency,x.seal,x.kind].join(' · ');
 const groups=[...new Set(rows.map(groupKey))];
 if(!groups.includes(marketFilter))marketFilter=groups.find(x=>x.endsWith('挂牌')&&x.includes('未封盒'))||groups[0];
 const selected=rows.filter(x=>groupKey(x)===marketFilter);
 const averages={};for(const r of selected)(averages[r.date]??=[]).push(r.price);
 const days=Object.keys(averages).sort(),avg=days.map(d=>F.sum(averages[d],x=>x)/averages[d].length);
 return `<section class="panel">${title('LogoFractor 整盒走势',downloadButton())}
 <div class="filters"><select id="quoteGroup" aria-label="行情分组">${options(groups,marketFilter)}</select><small>${selected.length} 条记录 · 按日期取均价</small></div>
 ${days.length>1?chart(avg,days.map(d=>d.slice(5)),v=>selected[0].currency+' '+fmt(v)):'<p class="empty">当前同条件只有一个日期，无法判断涨跌。补录另一天的同平台、币种、盒封和价格类型即可绘图。</p>'}</section>
 <p class="fine">默认展示同一英国链接的挂牌快照。区域、买家费用和抓取版本都可能影响页面价格。切换至已售可查看成交证据，国内原封成交仍缺样本。</p>
 <section class="panel">${title('整盒证据库',chip('历史快照 · 手动更新'))}${table(['日期','平台','盒封','类型','单盒价格','证据','说明',''],rows.map(x=>[dt(x.date),esc(x.channel),esc(x.seal),chip(x.kind,x.kind==='已售'?'good':''),esc(x.currency)+' '+fmt(x.price),`<a rel="noopener noreferrer" target="_blank" href="${esc(x.url)}">原始链接 ↗</a>`,esc(x.note),x.id?edit('quotes',x):'']))}</section>
 <section class="panel">${title('实体卡店与行情工具')}<div class="shops">${links.map(([s,t,u])=>`<a href="${u}" target="_blank" rel="noopener noreferrer">${s} ↗<small>${t}</small></a>`).join('')}</div><p class="fine">门店是否接收该款整盒需先询问。报价、缺货与已售分开记录，不拼接成成交趋势。</p></section>`
}


const panel=$('#panel');
function drawer(name,body,sub='CAMELOT   /   LF-01'){
  dirty=false;
  panel.innerHTML=`<div class="drawerHead"><small>${esc(sub)}</small>${btn('close','关闭','x','plain')}<h2>${esc(name)}</h2></div><div class="drawerBody">${body}</div>`;
  if(!panel.open)panel.showModal();panel.scrollTop=0;
}
function closePanel(force=false){if(!force&&dirty&&!confirm('放弃尚未保存的修改？'))return;panel.close();dirty=false}
panel.oncancel=e=>{e.preventDefault();closePanel()};
const platforms=['Vinted','闲鱼','小红书','卡淘','eBay','线下卡店','微信','其他'];
function form(k,id,schedule){
  const p=db.plan,original=id?db[k].find(x=>x.id===id):null;
  let r=original||({plan:p,orders:{date:now(),qty:1,channel:'闲鱼',price:p.price,fee:F.round(p.price*p.rate/100),refund:0,delivery:p.ship+p.pack,issue:'正常',source:'自然'},
    buys:{date:today(),qty:1,gbp:p.gbp,fx:p.fx,extra:0},costs:{date:today(),channel:'闲鱼'},quotes:{date:today()}})[k];
  if(schedule)r={...r,qty:schedule.remaining,gbp:null,date:schedule.date,note:schedule.name+' · 整盒代购'};
  editing={k,id,r};
  function field(key,label,type='number',extra='',optional=false){
    const attrs=`name="${key}" ${optional?'':'required'} ${extra}`,v=esc(r[key]??'');
    return `<label>${label}${Array.isArray(type)?`<select ${attrs}>${options(type,r[key])}</select>`:`<input ${attrs} type="${type}" value="${v}" ${type==='number'?(key==='singleFlow'?'step="0.01"':'min="0" step="any"'):type==='text'?'maxlength="220"':''}>`}</label>`;
  }
  const txt=(key,label,op=false)=>field(key,label,'text','',op),date=()=>field('date','日期','date'),platform=()=>field('channel','平台','text','list="platforms"'),group=t=>'<h3>'+t+'</h3>';
  const quantity=()=>field('qty','数量（盒）'),price=()=>field('gbp','采购单价（£）')+field('fx','有效汇率（¥ / £）');
  const opt=(key,label)=>field(key,label,'datetime-local','',true);
  let parts='';
  if(k==='plan')parts=group('01  /  代购计划')+field('qty','目标总盒数（含期初）')+price()+field('fixed','批次杂费（¥）')+group('02  /  试挂与成交')+field('list','试挂单价（¥）')+field('price','预算成交单价（¥）')+group('03  /  销售费用')+field('rate','平台费率（%）')+field('ship','运费 / 盒（¥）')+field('pack','包材 / 盒（¥）')+field('loss','售后准备 / 盒（¥）')+
    group('04  /  后续轮次假设')+field('cycleDays','每轮天数（可选）','number','',true)+field('singleFlow','每轮单卡净贡献（¥）','number','',true)+
    '<p class="full fine">本批先用期初及已购库存。下轮起按目标盒数全部重新采购。单卡净贡献填预计净到账减另付收卡款及费用，亏损填负数，留空按 0。天数不填时仅显示轮数。</p>';
  if(k==='buys')parts=(schedule?'<p class="full fine">仅在实际购买后入库。请按小票填写实际数量、单价、日期和汇率。</p>':'')+date()+txt('channel','商店 / 供应方')+quantity()+field('seal','盒封状态',['待核实','原封','未封盒','店拆盒封'])+price()+field('extra','整笔附加成本（¥）')+txt('ref','采购小票号',true);
  if(k==='costs')parts=date()+platform()+field('kind','支出类别',['广告','售后损失','仓储','平台服务','其他'])+field('amount','实付金额（¥）')+`<p class="full fine">订单已扣的平台费、运费及采购附加成本请勿重复登记。广告费用请与订单平台名称保持一致。</p>`;
  if(k==='quotes')parts=date()+platform()+field('kind','价格类型',['已售','挂牌','首发','缺货','聚合'])+field('seal','盒封',['标称原封','确认原封','未封盒','店拆盒封','未核实'])+field('currency','币种',['CNY','GBP','USD'])+field('price','每盒价格')+field('url','证据链接','url');
  if(k==='orders')parts=(id?'<div class="full">业务类型　卡盒代购</div>':'<label class="full">业务类型<select id="orderKind"><option>卡盒代购</option><option>单卡买卖</option></select></label>')+group('01  /  订单信息')+platform()+txt('number','平台订单号')+txt('buyer','买家代号（用于去重）')+field('source','获客来源',['自然','广告','转介绍'])+quantity()+field('price','实际成交单价（¥）')+field('date','下单时间','datetime-local')+field('issue','订单状态',['正常','售后中','取消','已退回'])+
    group('02  /  履约进度 · 发生后再填')+opt('paid','付款时间')+opt('shipped','发货时间')+opt('delivered','到货时间')+opt('settled','结款时间')+opt('review','评价时间')+txt('tracking','快递及物流单号',true)+group('03  /  结款核对 · 整单人民币')+field('refund','退款')+field('fee','平台实际扣费')+field('delivery','实际运费与包材')+field('received','平台净到账','number','',true)+
    '<small class="full">扣费和运包费按预算预填，请结款前核对。平台净到账 = 成交总额 − 退款 − 平台扣费。</small>';
  if(k!=='plan')parts+=txt('note','备注（选填）',true);
  if(!['quotes','plan'].includes(k))parts+=`<label class="full">凭证 · PNG / JPG / WebP / PDF，限 8 MB<input type="file" name="receipt" accept="image/png,image/jpeg,image/webp,application/pdf"></label>${r.file?`<label class="full"><input type="checkbox" name="remove"> 移除已有凭证 · ${esc(r.file.name)}</label>`:''}`;
  drawer((id?'编辑':'')+labels[k],`<form id="entry"><datalist id="platforms">${options(platforms)}</datalist><div class="formgrid">${parts}</div><div class="summary" id="calc"></div><p role="alert" class="error"></p><div class="bottom">${id?btn('delete','删除记录','','danger'):btn('close','取消')}<button type="submit" class="primary">${ic('spark')}保存${labels[k]}</button></div></form>`);
  const form=$('#entry');let touched=new Set();
  if($('#orderKind'))$('#orderKind').onchange=()=>{if(!touched.size||confirm('切换到单卡买卖会放弃当前未保存的整盒信息，继续吗？'))journalForm(null,false,true);else $('#orderKind').selectedIndex=0};
  function recalc(e){
    if(e){dirty=true;touched.add(e.target.name)}
    const o=readForm(form);let t='';
    if(k==='orders'){
      if(!id&&!touched.has('fee'))form.elements.fee.value=o.fee=F.active(o)?F.round(o.price*o.qty*p.rate/100):0;
      if(!id&&!touched.has('delivery'))form.elements.delivery.value=o.delivery=F.active(o)?F.round(o.qty*(p.ship+p.pack)):0;
      t='订单 '+money(F.gross(o))+'　应收 '+money(F.expected(o))+'　'+(o.received==null?F.stage(o):'差额 '+money(o.received-F.expected(o)));
    }
    if(k==='plan'&&o.qty&&o.rate<100){
      const v=F.project(db,o),b=v.b;
      t='期初 '+b.old.qty+' 盒 + 已买 '+b.posted+' 盒，待购 '+b.need+' 盒 · '+pounds(b.addGBP)+'。计划结清后'+gapLabel(v.after)+'。';
    }
    if(k==='buys')t='合计入库成本　'+money(F.landed(o))+(F.opening(db).qty?' · 仅登记新增采购，期初库存已入账。':'');
    $('#calc').textContent=t;
  }
  recalc();form.oninput=recalc;form.onsubmit=async e=>{
    e.preventDefault();const submit=form.querySelector('[type=submit]');submit.disabled=true;
    try{
      const data=readForm(form),next={...db};
      if(k==='plan'){
        if(data.qty<F.report(db).data.at(-1).qty)throw Error('目标盒数不能低于已入库数量（含期初）。');
        next.plan=data;
      }
      else{
        data.id=id||crypto.randomUUID();
        if(k==='buys'){
          if(data.date>today()&&schedule)throw Error('计划尚未到期，请填实际已付款的采购日期。');
          if(schedule||original?.planId)data.planId=schedule?.id||original.planId;
          if(original?.openedDates)data.openedDates=original.openedDates;
          if(original?.fxEstimated&&original.fx===data.fx)data.fxEstimated=true;
        }
        if(r.file&&!form.elements.remove?.checked)data.file=r.file;
        const file=form.elements.receipt?.files[0];
        if(file){
          if(file.size>8388608)throw Error('文件超过 8 MB。请压缩后重试。');
          data.file={name:file.name,data:await asData(file)};
        }
        next[k]=id?db[k].map(x=>x.id===id?data:x):[data,...db[k]];
      }
      await commit(next,(id?'编辑':'保存')+labels[k]);closePanel(true);if(k==='orders'||k==='buys')live=true;if(k==='plan')live=false;
      if(k==='orders'){filter='';q=''}layout();notify(labels[k]+'已保存');
    }catch(err){$('.error').textContent=err.message;$('.error').scrollIntoView({block:'nearest'})}finally{submit.disabled=false}
  }
}
function readForm(f){
  const obj={};
  for(const input of f.elements){
    if(!input.name||['checkbox','file'].includes(input.type))continue;
    obj[input.name]=input.type==='number'?(input.value===''?null:Number(input.value)):input.value.trim();
  }return obj;
}
function asData(file){return new Promise((ok,no)=>{const fr=new FileReader();fr.onload=()=>ok(fr.result);fr.onerror=no;fr.readAsDataURL(file)})}
async function commit(next,reason){
  next={...next,revision:db.revision+1,history:[{date:now(),reason},...db.history].slice(0,80)};
  F.validate(next);
  if(!demo&&!readOnly)await new Promise((ok,no)=>{
    const tx=storage.transaction('store','readwrite'),store=tx.objectStore('store');
    tx.oncomplete=ok;tx.onabort=()=>no(Error('写入失败或其他窗口已修改账本，请刷新后重试。'));
    const request=store.get(ledgerKey);
    request.onsuccess=()=>{if((request.result?.revision??0)!==db.revision){tx.abort();return}store.put(next,ledgerKey)};
  });
  db=next;
}
function download(file,content,type){
  const url=URL.createObjectURL(new Blob([content],{type})),a=document.createElement('a');
  a.href=url;a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
let ledgerKey='current',hasPrivate=false;
const profilePref='camelot-ledger-key-v1';
const privateBook=()=>!!globalThis.personalSeed||ledgerKey==='private';
function ledgerSelector(){
 if(globalThis.personalSeed||readOnly)return '';
 return `<h3>本机账本</h3><div class="toolbar">${hasPrivate?btn('switchLedger',privateBook()?'切回原账本':'切到私人账本','data','primary'):'<button type="button" id="openPrivate" class="primary">打开独立私人账本</button><input hidden id="importPrivate" type="file" accept=".json">'}</div>
 <p class="fine">${hasPrivate?'两个账本相互独立，可随时切换。':'选择 JSON 备份，在此浏览器中另存为私人账本，保留原账本。'}数据只保存在本机。</p>`;
}
function switchLedger(){
 localStorage.setItem(profilePref,privateBook()?'current':'private');
 location.reload();
}
function setupPrivate(){
 if(!$('#importPrivate'))return;
 $('#openPrivate').onclick=()=>$('#importPrivate').click();
 $('#importPrivate').onchange=async e=>{
   const file=e.target.files[0];if(!file)return;
   try{
     const next=F.validate(JSON.parse(await file.text()));
     await new Promise((ok,no)=>{
       const tx=storage.transaction('store','readwrite');
       tx.oncomplete=ok;tx.onabort=()=>no(Error('私人账本已存在或空间不足，请刷新后检查。'));
       tx.objectStore('store').add({...next,revision:1},'private');
     });
     switchLedger();
   }catch(err){notify('打开失败 · '+err.message)}
 };
}


function dataCenter(){
  drawer('数据中心',`${ledgerSelector()}<h3>${privateBook()?'私人账本':'原账本'} · 第 ${db.revision} 版</h3><p>可售 ${F.report(db).available} 盒，共 ${F.sales(db).length} 笔订单、${db.costs.length} 笔费用。账本与凭证只保存在此浏览器。换电脑或移动文件前请备份。</p>
   <div class="toolbar">${btn('backup','备份完整账本','download','primary')}<label class="file">恢复备份<input hidden id="restore" type="file" accept=".json"></label></div>
   <p class="fine">备份含原始凭证，未加密。仅通过私人渠道传递。两台电脑请轮流编辑，恢复会替换本机数据，无自动合并。</p>
   <h3>演示与设置</h3><div class="toolbar">${btn('demo','进入演示账本','play')}${btn('companions','英灵与动效','moon')}</div>
   <p class="fine">演示含虚构订单，不会改动正式数据。</p><h3>最近变更</h3>${table(['时间','操作'],db.history.slice(0,12).map(x=>[dt(x.date),esc(x.reason)]),'还没有变更。')}`);
  setupPrivate();
  $('#restore').onchange=async e=>{
    try{
      const next=F.validate(JSON.parse(await e.target.files[0].text()));
      if(!confirm('将用备份中的 '+F.sales(next).length+' 笔订单替换当前账本。系统会先下载当前备份。继续？'))return;
      backup();await commit({...next,history:next.history},'恢复备份');closePanel(true);live=true;layout();notify('已恢复备份');
    }catch(err){notify('恢复失败 · '+err.message)}
  }
}
function backup(){download('Camelot-backup-'+today()+'-v'+db.revision+'.json',JSON.stringify(db),'application/json')}
function exportCSV(){
 const t=F.cashPeriod(db,start,end),a=t.a;
 const arr=page===1?[['入库日期','商店','票号','封膜','盒数','单价GBP','汇率','附加费','总成本','凭证','备注','转自拆盒数','自拆日期','代购盒数（含已售）'],...a.old.rows.map(x=>[x.date,x.channel,'期初',x.name,x.qty,'','','',x.cost==null?'':F.round(x.cost*(x.currency==='GBP'?db.plan.fx:1)),x.file?.name,'已包含在历史采购款',0,'',x.qty]),...db.buys.map(x=>[x.date,x.channel,x.ref,x.seal,x.qty,x.gbp,x.fx,x.extra,F.landed(x),x.file?.name,x.note,F.opened(x),(x.openedDates||[]).join(' / '),F.boxQty(x)]),...(F.pendingPlans(db).length?[[],['预计日期','待采购商品','剩余盒数','预估单价 GBP','预估小计 GBP（未付）'],...F.pendingPlans(db).map(x=>[x.date,x.name,x.remaining,x.gbp??db.plan.gbp,F.round(x.remaining*(x.gbp??db.plan.gbp))])]:[])]:
 page===2?tradeCSV(filtered()):
 page===3?[['日期','平台','类型','金额','备注','凭证'],...db.costs.filter(x=>(!start||x.date>=start)&&(!end||x.date<=end)).map(x=>[x.date,x.channel,x.kind,x.amount,x.note,x.file?.name])]:
 page===5?[['日期','平台','盒封','类型','币种','单盒价格','证据','说明'],...[...markets,...db.quotes].map(x=>[x.date,x.channel,x.seal,x.kind,x.currency,x.price,x.url,x.note])]:
 [...cashSummary(F.project(db)),[],['期间汇总',start||'全部',end||'至今'],['净到账',t.inflow],['支出',t.spent],['净现金流',t.balance],...tradeCSV(t.paid),[],['整盒逐笔报表',start||'全部',end||'至今'],['损益','人民币'],...statements(a),[],['现金','人民币'],...cashLines(a),[],...indicators(a)];
 saveCSV(pages[page][1],arr);
}
function saveCSV(name,arr){
 const csv=arr.map(row=>row.map(v=>{let s=String(v??'');if(typeof v==='string'&&/^[\s]*[=+\-@]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}).join(',')).join('\r\n');
 download((demo?'演示-':'')+name+'-'+today()+'.csv','\ufeff'+csv,'text/csv;charset=utf-8')
}
function guide(){
 drawer('指标口径与帮助',`<h3>全项目回本</h3><p>累计净到账包括整盒与单卡。支出包括历史卡盒、新增采购、外购单卡及已登记费用。期初库存可直接销售，旧盒货值和拆盒分摊不再扣现金。项目现金转正与单批盈利分别判断。</p><h3>从采购到回款</h3><p>先按小票登记实际入库，再建销售订单。未付款也会占货。依次记录付款、发货、到货与结款，评价可在到货后单独填写。售后中暂停确认利润，未结清的整单退回需先核销并另外登记损失。</p>
 <h3>利润与现金</h3><p>按每轮加权平均采购成本核算。库存售完并对账后，去采购库存页开启下一轮。净销售额扣除货值、平台费、运包费、广告和其他经营支出得到经营利润。平台实收与应收相差不超过 ¥0.01 才确认收入。现金按实际结算、发货、入库及支出时点列示。</p>
 <h3>预算与实际</h3><p>预算投入含整批采购及杂费。预算投入回报率 = 预计利润 ÷ 批次投入。实际成本回报率 = 经营利润 ÷ 已结转成本与全部费用。未核税费未计入，结果用于内部管理。日期按录入的当地时间，不自动换时区。</p>
 <h3>广告与客户</h3><p>付费 CAC = 广告支出 ÷ 广告带来的首购买家数。ROAS = 广告归因净销售额 ÷ 广告支出。退款率只统计已结算订单的部分退款，完整退回单另记。分母为零时显示 —。跨设备使用请先在数据中心备份。</p>`)
}


function companions(){
 drawer('英灵图鉴',`<p>选择首页作战提示与导航头像。主视觉保留阿尔托莉雅。</p><div class="gallery">${people.map((n,i)=>`<button class="${face===i?'chosen':''}" data-do="choose:${i}">${avatar(i)}<small>${n}</small></button>`).join('')}</div>${btn('motion',reduced?'开启动效':'减少动态效果','moon')}`)
}
function tasks(){
 const a=F.report(db);
 drawer('作战提示',`<div class="dialogue">${avatar()}<p>Master，${!a.qty?'先根据小票确认入库。':a.pending.length?'还有 '+a.pending.length+' 笔订单需要跟进。':'当前无待对账交易。'}</p></div>
 <div class="taskList">${['待对账','售后中','待发货','待付款','运输中','待结款','待评价'].map(t=>btn('stage:'+t,t+'　·　'+db.orders.filter(x=>F.stage(x)===t).length+' 笔','arrow')).join('')}</div>${btn('buys','登记采购','box','primary')}`)
}
async function click(a){
 const [op,k,id]=a.split(':');
 if(op.startsWith('nav')||op==='stage'){
   closePanel(true);page=op==='stage'?2:Number(op.slice(3));business=q='';filter=op==='stage'?k:'';
   layout();window.scrollTo(0,0);return
 }
 if(op in labels)return form(op);
 switch(op){
 case 'close':return closePanel();
 case 'edit':return k==='journal'?journalForm(id):form(k,id);
 case 'move':case 'undoMove':{
   const b=db.buys.find(x=>x.id===k),undo=op==='undoMove',day=undo?null:today();
   const next=F.changeUse(db,k,day);
   const name=undo?'撤销最近一次自拆':'代购转自拆';
   drawer(name,`<p>${dt(day||b.openedDates.at(-1))}　·　${undo?'退回代购库存':'转入自拆'} 1 盒</p>
     ${lines([['原采购日期',dt(b.date)],['采购记录',esc(b.ref||b.channel)+' · '+b.qty+' 盒'],['原采购单价',pounds(b.gbp)],['可售库存',F.report(db).available+' → '+F.report(next).available+' 盒'],['新增支出',money(0)]],v=>v)}
     <p class="fine">保留原采购单据和已付金额。${undo?'仅在误操作时撤销。':'这盒的成本将转入自拆，后续可在单卡页分摊。'}</p>
     <div class="toolbar">${btn('close','取消')}${btn('confirmMove',undo?'确认撤销':'确认转自拆','box','primary')}</div>`);
   const submit=panel.querySelector('[data-do="confirmMove"]');
   submit.onclick=async e=>{
     e.stopPropagation();submit.disabled=true;
     try{
       await commit(next,name+' 1 盒 · '+k);closePanel(true);layout();notify(name+'完成，当前可售 '+F.report(db).available+' 盒');
     }catch(error){submit.disabled=false;notify(error.message)}
   };
   break
 }
 case 'receivePlan':{
   const schedule=F.pendingPlans(db).find(r=>r.id===k);
   if(schedule)return form('buys',null,schedule);
   break
 }
 case 'estimatePlan':{
   const plan=F.pendingPlans(db).find(x=>x.id===k);
   if(!plan)return;
   const value=prompt('每盒预估采购单价（英镑）',plan.gbp??db.plan.gbp);
   if(value===null)return;
   const gbp=F.round(Number(value));
   if(!Number.isFinite(gbp)||gbp<0.01||gbp>1e8)throw Error('请填写有效的英镑单价');
   await commit({...db,purchasePlans:db.purchasePlans.map(x=>x.id===k?{...x,gbp}:x)},'调整待购预估单价');
   layout();break
 }
 case 'dropPlan':{
   if(confirm('移除这项待购计划？已入库的采购记录将保留。')){
     await commit({...db,purchasePlans:db.purchasePlans.filter(r=>r.id!==k)},'移除采购计划');layout()
   }
   break
 }
 case 'sellCard':return journalForm(null,false,true);
 case 'switchLedger':return switchLedger();
 case 'newCard':return journalForm();
 case 'newBox':return journalForm(null,true);
 case 'journalCSV':return exportJournal();
 case 'onlyHigh':highOnly=!highOnly;layout();break;
 case 'limit':{
   const v=prompt('大额单卡的人民币门槛',highLimit());if(v===null)return;
   if(!(Number(v)>0&&Number(v)<1e9))throw Error('请填写有效正数');
   await commit({...db,highLimit:Number(v)},'调整大额标签门槛');layout();break
 }
 case 'file':{
   const f=db[k].find(r=>r.id===id).file;
   const binary=atob(f.data.split(',')[1]),bytes=Uint8Array.from(binary,c=>c.charCodeAt(0));
   const url=URL.createObjectURL(new Blob([bytes],{type:f.data.slice(5,f.data.indexOf(';'))}));
   drawer('原始凭证',`<a href="${url}" download="${esc(f.name)}">下载 · ${esc(f.name)}</a>${f.data.startsWith('data:image/')?`<img alt="凭证" src="${url}" style="width:100%;margin-top:20px">`:`<iframe title="PDF 凭证" src="${url}" style="width:100%;height:68vh"></iframe>`}`);
   panel.addEventListener('close',()=>URL.revokeObjectURL(url),{once:true});break}
 case 'delete':{
   const {k,id}=editing;if(k==='buys'&&F.opened(db.buys.find(b=>b.id===id)))throw Error('请先撤销关联的自拆记录，再删除采购。');if(!confirm('确定删除这条记录及所附凭证？'))return;
   await commit({...db,[k]:db[k].filter(x=>x.id!==id)},'删除'+labels[k]);closePanel(true);layout();break}
 case 'closeBatch':{
   if(!confirm('结转本轮实际库存和收支，并按当前预算开启下一轮？历史订单、单卡与累计现金都将保留。'))return;
   await commit(F.closeBatch(db,today()),'结转本轮并开启下一轮');live=false;page=0;layout();window.scrollTo(0,0);notify('新一轮已开启，尚未产生采购支出');break
 }
 case 'undoBatch':{
   if(!db.rounds?.length||!confirm('将当前和上一轮合并，重新计算平均成本。保留全部记录，继续吗？'))return;
   await commit({...db,rounds:db.rounds.slice(0,-1)},'撤销最近一次结转');layout();notify('已合并最近两轮');break
 }
 case 'actual':case 'forecast':live=op==='actual';layout();break;
 case 'backup':backup();break;
 case 'safe':if(!demo)return dataCenter();db=saved;demo=false;page=0;live=!!db.buys.length;start=end=business=q=filter='';layout();window.scrollTo(0,0);break;
 case 'demo':saved=db;db=sample();demo=true;live=true;start=end=business=q=filter='';page=0;closePanel(true);layout();window.scrollTo(0,0);break;
 case 'choose':face=Number(k);localStorage.setItem('camelot-face',String(face));layout();companions();break;
 case 'motion':reduced=!reduced;localStorage.setItem('camelot-motion',String(reduced));layout();companions();break;
 case 'companions':companions();break;
 case 'advice':tasks();break;
 case 'guide':guide();break;
 case 'export':exportCSV();break;
 case 'print':window.print();break;
 case 'month':start=today().slice(0,8)+'01';end=today();layout();break;
 case 'reset':start=end='';layout();break;
 case 'compare':$('#payback').scrollIntoView({behavior:reduced?'instant':'smooth',block:'start'});break;
 case 'movie':movie();break;
 case 'endMovie':$('#cinema').close();break;
 }
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(b)click(b.dataset.do).catch(e=>notify(e.message))});
document.addEventListener('input',e=>{
 const t=e.target;
 if(t.id==='search'){q=t.value;$('#rows').innerHTML=orderTable(filtered())}
 if(t.id==='priceTest'){$('#trial').textContent=money(+t.value);$('#trialTable').innerHTML=sensitivity(db.plan,+t.value)}
});
document.addEventListener('change',e=>{
 const t=e.target;
 if(t.id==='business'){business=t.value;$('#rows').innerHTML=orderTable(filtered())}
 if(t.id==='stage'){filter=t.value;$('#rows').innerHTML=orderTable(filtered())}
 if(['from','to'].includes(t.id)){
   const s=$('#from').value,v=$('#to').value;
   if(s&&v&&s>v){notify('起始日期不能晚于结束日期');layout();return}
   start=s;end=v;layout();
 }
 if(t.id==='quoteGroup'){marketFilter=t.value;layout()}
});
const hint=$('#hint');
let targetX=0,targetY=0;
document.addEventListener('pointermove',e=>{
  targetX=e.clientX/innerWidth-.5;targetY=e.clientY/innerHeight-.5;
  const hover=e.target.closest('[data-tip]');hint.style.display=hover?'block':'none';
  if(hover){hint.textContent=hover.dataset.tip;hint.style.left=Math.min(innerWidth-hint.offsetWidth-10,e.clientX+14)+'px';hint.style.top=Math.max(5,e.clientY-52)+'px'}
});

const crestRing=`<svg class="wheel" viewBox="-110 -110 220 220"><g stroke="currentColor" fill="none" stroke-width=".55"><circle r="100"/><circle r="93" stroke-dasharray="1 3"/><circle r="83"/><path d="M0 -100 86.6 50 -86.6 50Z M0 100 86.6 -50 -86.6 -50Z"/>${Array.from({length:12},(_,i)=>`<path transform="rotate(${i*30})" d="M0 -105 3 -94 0 -79 -3 -94Z"/>`).join('')}</g></svg>`;
function movie(){
 const p=db.plan,v=F.project(db),b=v.b,c=$('#cinema');
 const data=[['起点 · 累计卡盒采购',funded(v),'目前净到账 '+money(v.inflow)+'，全项目'+gapLabel(v.balance)+'。'],['代购 · 补货','待投入 '+pounds(b.addGBP),'期初 '+b.old.qty+' 盒，新增已购 '+b.posted+' 盒。'+(b.scheduledQty?'已排期 '+b.scheduledQty+' 盒约 '+pounds(b.scheduledGBP)+'。':'')+(b.unscheduled?'其余 '+b.unscheduled+' 盒按每盒 '+pounds(p.gbp)+' 试算。':'')],['结算 · 本批货值','批次预计利润 '+money(b.profit),'每盒预算成交 '+money(p.price)+'。旧盒成本计入利润，旧盒本金无需再付。'],['复盘 · 项目现金','本批后'+gapLabel(v.after),v.cycles===null?'当前轮次假设下现金无法回正。':v.cycles?'每轮净贡献 '+money(v.repeat)+'，之后预计还需 '+v.cycles+' 轮。':'按此假设，全项目现金可覆盖支出。']];
 c.innerHTML=`<div class="spool"><div class="scene"><div class="world"></div><div class="orbit">${crestRing}${crest}</div><div class="sceneText"></div><div class="scrub"></div>${btn('endMovie','返回工作台','x')}<p>向下滚动或滑动 &nbsp; ↓ &nbsp; 控制推演进度</p></div></div>`;c.showModal();c.scrollTop=0;let cur=0;
 function tick(){
   if(!c.open)return;
   let fraction=c.scrollTop/Math.max(1,c.scrollHeight-c.clientHeight);
   cur+=(fraction-cur)*(reduced?1:.08);
   const part=cur*3.85,i=Math.min(3,Math.max(0,Math.floor(part))),t=part-i;
   const text=$('.sceneText'),style=$('.scene').style;
   if(text.dataset.i!==String(i)){
     text.innerHTML=`<div class="eyebrow">0${i+1} &nbsp; / &nbsp; ${data[i][0]}</div><h1>${data[i][1]}</h1><p>${data[i][2]}</p>`;text.dataset.i=i
   }
   text.style.opacity=reduced?1:Math.min(1,i===0?1:t*6,i===3?1:(1-t)*6);
   text.style.transform=reduced?'none':`translateY(${(0.5-t)*44}px)`;
   style.setProperty('--cur',reduced?0:cur);$('.scrub').style.width=100*cur+'%';requestAnimationFrame(tick)
 }tick()
}
function atmosphere(){
  const canvas=$('#stars'),ctx=canvas.getContext('2d');let x=0,y=0,last=0,progress=0;
  const pts=Array.from({length:90},()=>[Math.random(),Math.random(),Math.random()*2+.4,Math.random()*7]);
  function draw(t){
    requestAnimationFrame(draw);if(t-last<(reduced?160:29))return;last=t;
    const w=innerWidth,h=innerHeight;if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    x+=((reduced?0:targetX)-x)*.09;y+=((reduced?0:targetY)-y)*.09;
    progress+=(scrollY/Math.max(document.documentElement.scrollHeight-h,1)-progress)*.14;
    const root=document.documentElement.style;root.setProperty('--x',x);root.setProperty('--y',y);root.setProperty('--scroll',progress);
    ctx.clearRect(0,0,w,h);if(reduced||$('#cinema').open)return;
    for(const [u,v,r,o] of pts){
      const px=(u*w+x*40*r+w)%w,py=(v*h-t*.005*r-y*50*r-progress*r*80+100*h)%h;
      ctx.fillStyle=o>3?'#f6d28f':'#bbdfff';ctx.globalAlpha=.42+.3*Math.sin(t*.001+o);ctx.beginPath();ctx.arc(px,py,r*.68,0,Math.PI*2);ctx.fill()
    }
  }requestAnimationFrame(draw)
}
async function init(){
  $('.seal').innerHTML=crestRing+crest;
  try{
    const pref=localStorage.getItem('camelot-motion');if(pref!==null)reduced=pref==='true';
    face=Math.max(0,Math.min(8,Number(localStorage.getItem('camelot-face'))||0));
    storage=await new Promise((ok,no)=>{const req=indexedDB.open(globalThis.personalSeed?'camelot-private-v1':'camelot-F1-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('store');req.onsuccess=()=>ok(req.result);req.onerror=no});
    if(!globalThis.personalSeed){
      hasPrivate=await new Promise((ok,no)=>{const req=storage.transaction('store').objectStore('store').count('private');req.onsuccess=()=>ok(req.result>0);req.onerror=no});
      if(hasPrivate&&localStorage.getItem(profilePref)==='private')ledgerKey='private';
    }
    const record=await new Promise((ok,no)=>{const req=storage.transaction('store').objectStore('store').get(ledgerKey);req.onsuccess=()=>ok(req.result);req.onerror=no});
    if(record){
      try{db=F.validate(record)}
      catch(err){
        readOnly=true;
        $('main').innerHTML='<section class="wrap panel"><h2>已保留本机旧账本</h2><p>校验未通过 · '+esc(err.message)+'</p><p>请先下载原始账本，再核对数据。没有覆盖本机记录。</p><button type="button" id="rescue">下载原始备份</button></section>';
        $('#rescue').onclick=()=>download('Camelot-original-'+today()+'.json',JSON.stringify(record),'application/json');
        $('#intro')?.remove();return
      }
    }else if(globalThis.personalSeed){const seed=F.validate(globalThis.personalSeed);await commit(seed,'初始化私人原币账本')}
  }catch{readOnly=true;if(globalThis.personalSeed)db=F.validate(globalThis.personalSeed)}
  if(globalThis.personalSeed&&globalThis.ledgerDelta&&!readOnly){
    try{
      let merged=F.mergeChanges(db,globalThis.ledgerDelta);
      if(globalThis.privateUpgrade)merged=globalThis.privateUpgrade(merged,F);
      if(merged!==db)await commit(merged,globalThis.ledgerDelta.label);
    }catch(e){notify('增量未写入，原账本已保留。'+e.message)}
  }
  live=!!(db.buys.length||db.costs.length||records().length);layout();atmosphere();
  setTimeout(()=>$('#intro')?.remove(),reduced||args.has('quick')?0:1750);
}
init();
