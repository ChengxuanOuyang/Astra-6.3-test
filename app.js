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
const pages=[['home','经营总览','OVERVIEW'],['box','采购库存','INVENTORY'],['orders','订单履约','ORDERS'],['costs','渠道投放','ACQUISITION'],['report','财务报表','FINANCE'],['trend','整盒行情','MARKET']];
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
  const p=db.plan,b=F.budget(p),a=F.report(db);
  document.body.classList.toggle('film',film);document.body.classList.toggle('still',reduced);
  $('header').innerHTML=`<div class="wrap bar"><button class="brand" data-do="nav0">${crest}<span>CAMELOT<small>F1  TRADE  DESK</small></span></button><nav>${pages.map(([k,t],i)=>btn('nav'+i,t,k,i===page?'selected':'')).join('')}</nav><div class="actions">${btn('safe',demo?'退出演示':'数据中心','data','plain')}<button data-do="advice" aria-label="查看待办" class="bell">${ic('bell')}${a.pending.length||!a.qty?'<i></i>':''}</button><button data-do="companions" title="英灵图鉴与偏好" aria-label="英灵图鉴与偏好">${avatar()}</button></div></div>`;
  const [k,t,eng]=pages[page];
  const command=['budget','buys','orders','costs','export','quotes'][page];
  const hero=page?`<div class="mini wrap"><div><div class="eyebrow">CAMELOT &nbsp; / &nbsp; 0${page+1} &nbsp; ${eng}</div><h1>${t}</h1></div>${btn(command,page===4?'导出报表':'新增'+labels[command],page===4?'download':'add','primary')}</div>`:
   `<div class="wrap headline"><div class="eyebrow"><i></i> BATCH &nbsp; 01 <b></b> 试运营 &nbsp;·&nbsp; ${p.qty} 盒</div>
   <h1>2026 Topps Chrome F1</h1><em>LogoFractor Edition</em>
   <div class="cta">${btn('orders','新建订单','add','primary')}${btn('plan','调整预算','adjust')}${btn('movie','批次推演','play','ghost')}</div></div>`;
  $('main').innerHTML=`<section class="hero ${page?'inner':''}"><div class="vista"></div><div class="art"></div><div class="shade"></div>${hero}</section>
  <div class="wrap content">${demo?'<div class="notice">当前为虚构演示，修改不会写入正式账本。'+btn('safe','退出演示')+'</div>':readOnly?'<div class="notice">浏览器未开放本地存储，修改只在本次会话生效，请及时备份。</div>':''}
  ${[overview,inventory,orders,costs,report,market][page](p,b,a)}</div>`;
  $('footer').innerHTML=`<div class="wrap"><span>✧ &nbsp; CAMELOT &nbsp; / &nbsp; LF-01</span><span>${demo?'演示账本':readOnly?'临时会话':'本机账本'} &nbsp; · &nbsp; CNY &nbsp; · &nbsp; ${btn('guide','指标口径与帮助')}</span></div>`;
  document.querySelector('nav .selected')?.scrollIntoView({block:'nearest',inline:'nearest'});
  $('#hint').style.display='none';
}
function overview(p,b,a){
  const metrics=live?
   card('结算销售额',money(a.sales),a.done.length+' 笔已对账','wallet')+
   card('经营利润',money(a.profit),'利润率 &nbsp; '+ratio(a.margin),'trend','accent')+
   card('可售库存',a.available+' <small>盒</small>','已入库 '+a.qty+' 盒 · 已占用 '+a.occupied+' 盒','box')+
   card('待结款',money(a.due),a.pending.length+' 笔待跟进','coin'):
   card('批次投入',money(b.total),'采购 &nbsp; £'+fmt(p.qty*p.gbp,0)+' &nbsp; · &nbsp; 汇率 '+p.fx,'wallet')+
   card('预计利润',money(b.profit),'投入回报率 &nbsp; <b>'+ratio(b.roi)+'</b>','trend','accent')+
   card('保本单价',money(b.breakeven),'预计成交 &nbsp; '+money(p.price,0)+' / 盒','coin')+
   card('回本销量',b.recover&&b.recover<=p.qty?b.recover+' <small>/ '+p.qty+' 盒</small>':'批内未回本',b.recover&&b.recover<=p.qty?'需售出 &nbsp; '+ratio(b.recover/p.qty):'请调整售价或成本','target');
  let list=live?[['采购成本',a.cogs],['平台扣费',a.fees],['发货履约',a.freight],['期间费用',a.opex]]:[['采购货款',b.purchase],['平台扣费',p.qty*b.fee],['物流与售后',p.qty*b.fulfill],['批次杂费',p.fixed]];
  return `<div class="switchline"><h2>${ic('spark')}经营概览</h2><div class="tabs">${btn('forecast','预算推演','',!live?'on':'')}${btn('actual','实际经营','',live?'on':'')}</div></div>
   <div class="deck">${metrics}</div>
   <div class="columns"><section class="panel">${title(live?'结算销售走势':'现金回本曲线',chip(live?'按结款日':'按售出盒数'))}
   ${live?settlementChart(a):cashChart(p,b)}</section><section class="panel">${title('成本构成',chip(live?'实际':'预算'))}${donut(list)}</section></div>
   ${brief(a,p,b)}
   <section class="panel">${title('最近订单',btn('nav2','全部订单','arrow','plain'))}${orderTable(sorted(db.orders).slice(0,5))}</section>
   <p class="fine">${live?'按已核对结款确认收入，库存按批次加权平均法计价。':'按整批售完测算，未计个人时间、额外行程与待核税费。预算不生成实际入库。'}</p>`;
}
function brief(a,p,b){
  const stage=s=>db.orders.filter(x=>F.stage(x)===s).length;
  const lines=[
    [stage('待对账'),'笔到账存在差额，请核对平台扣费和退款。','nav2','去对账'],
    [stage('售后中'),'笔售后需要处理，暂停确认相关收入。','nav2','处理售后'],
    [stage('待发货'),'笔订单已付款，请及时发货并补录运费。','nav2','查看订单'],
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
function cashChart(p,b){
 const bins=Math.min(40,p.qty),xs=[...new Set([...Array.from({length:bins+1},(_,i)=>Math.round(i*p.qty/bins)),...(b.recover&&b.recover<=p.qty?[b.recover]:[])])].sort((a,c)=>a-c);
 return '<div class="legend">● &nbsp;累计净现金流（元） <span>┄ &nbsp;零现金线</span></div>'+chart(xs.map(n=>n*b.net-b.total),xs.map(n=>n+'盒'),money,xs.indexOf(b.recover));
}
function settlementChart(a){
 const by={};for(const o of a.done){let d=o.settled.slice(0,10);by[d]=(by[d]||0)+F.revenue(o)}
 const days=Object.keys(by).sort().slice(-20);
 return '<div class="legend">● &nbsp;每日净销售额（元） · 最近 20 个结款日</div>'+chart(days.map(d=>by[d]),days.map(d=>d.slice(5)));
}
function donut(rows){
 const total=F.sum(rows,r=>r[1]),colors=['#689ff3','#e8c784','#71d3c3','#a699ef'];let offset=0;
 return `<div class="donut"><div class="ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="50" fill="none" stroke="#20334c" stroke-width="10"/>${rows.map(([s,v],i)=>{
 const size=total?100*v/total:0,orig=offset;offset+=size;return `<circle cx="60" cy="60" r="50" pathLength="100" fill="none" stroke="${colors[i]}" stroke-width="10" stroke-dasharray="${Math.max(0,size-.25)} 100" stroke-dashoffset="-${orig}" transform="rotate(-90 60 60)" data-tip="${s} · ${ratio(F.div(v,total))}"/>`}).join('')}</svg><div><small>总成本</small><b>${money(total,0)}</b></div></div><div>${rows.map(([s,v],i)=>`<p data-tip="${s} · ${ratio(F.div(v,total))}"><i style="background:${colors[i]}"></i>${s}<b>${money(v)}</b></p>`).join('')}</div></div>`
}

const sorted=rows=>[...rows].sort((a,b)=>b.date.localeCompare(a.date));
const edit=(k,r)=>btn('edit:'+k+':'+r.id,'编辑','','link');
const receipt=(k,r)=>r.file?btn('file:'+k+':'+r.id,'查看凭证','','link'):'—';
const actions=(k,x)=>edit(k,x)+' '+receipt(k,x);
const downloadButton=()=>btn('export','导出 CSV','download','plain');
const options=(vs,v)=>vs.map(s=>`<option ${s===v?'selected':''}>${esc(s)}</option>`).join('');
function inventory(p,b,a){
 return `<div class="deck">${card('实际入库',a.qty+' 盒','计划 '+p.qty+' 盒','box')+card('可售库存',a.available+' 盒','占用 '+a.occupied+' 盒','orders','accent')+card('加权采购单价',money(a.qty?a.unit:null),'实付及分摊费用','coin')+card('未结转货值',money(a.cashCost-a.cogs),'含履约中库存','wallet')}</div>
 <section class="panel">${title('采购与凭证',downloadButton())}${table(['入库日期','供应方','盒封','数量','采购单价','实付汇率','附加费','采购成本','操作'],sorted(db.buys).map(x=>[dt(x.date),esc(x.channel),esc(x.seal),x.qty,'£'+fmt(x.gbp),x.fx,money(x.extra),money(F.landed(x)),actions('buys',x)]),'请按真实小票登记入库，预算中的盒数不会自动入账。')}</section>
 ${brief(a,p,b)}<section class="panel">${title('定价与盈亏试算',btn('plan','调整预算','adjust','plain'))}
 <div class="slider"><span>成交单价</span><input aria-label="模拟成交单价" id="priceTest" type="range" min="0" max="${Math.max(4000,p.list*1.6,p.price*1.6)}" step="1" value="${p.price}"><b id="trial"></b></div>
 <div id="trialTable">${sensitivity(p,p.price)}</div><p class="fine">拖动只改变试算。按预算数量、采购单价和费率比较，不会改写历史订单。</p></section>`
}
function sensitivity(p,price){
 const rows=[['保本价',Math.ceil(F.budget(p).breakeven*100)/100],['试算价',price],['建议试挂',p.list],['预算成交',p.price]];
 return table(['情景','每盒售价','每盒扣费','全售利润','销售利润率','回本盒数'],rows.map(([s,v])=>{
   const b=F.budget({...p,price:v});return [s,money(v),money(b.fee),money(b.profit),ratio(b.margin),b.recover&&b.recover<=p.qty?b.recover:'批内未回本']
 }));
}
function orderTable(rows){
 return table(['订单号 / 时间','平台','盒数','实际单价','订单金额','履约状态','实收','操作'],rows.map(r=>[
 `<b>${esc(r.number)}</b><small>${dt(r.date)}</small>`,esc(r.channel),r.qty,money(r.price),money(F.gross(r)),chip(F.stage(r),F.checked(r)?'good':F.active(r)?'warn':''),money(r.received),actions('orders',r)
 ]),'暂无匹配订单。可从右上角「数据中心」打开演示账本。')
}
const filtered=()=>sorted(db.orders).filter(x=>(!filter||F.stage(x)===filter)&&[x.channel,x.number,x.buyer,x.tracking,x.note].join(' ').toLowerCase().includes(q.toLowerCase()));
function orders(p,b,a){
 return `<div class="deck">${['待付款','待发货','运输中','待结款'].map((s,i)=>card(s,db.orders.filter(x=>F.stage(x)===s).length+' 笔',['未付也占用库存','请核对物流单号','已发出未签收','到货待平台结算'][i],['orders','box','trend','wallet'][i])).join('')}</div>
 <section class="panel">${title('订单台账',downloadButton())}<div class="filters"><input type="search" id="search" aria-label="搜索订单" placeholder="订单号、买家、物流单号、平台" value="${esc(q)}"><select id="stage" aria-label="履约状态"><option value="">全部状态</option>${options(['待付款','待发货','运输中','待结款','待对账','待评价','已完成','取消','售后中','已退回'],filter)}</select></div><div id="rows">${orderTable(filtered())}</div></section>${brief(a,p,b)}`
}
function dateFilters(){
 return `<div class="filters"><label>起始日期<input type="date" id="from" value="${start}"></label><label>结束日期<input type="date" id="to" value="${end}"></label>${btn('reset','全部日期','','compact')}${btn('month','本月','','compact')}</div>`
}
function costs(){
 const a=F.report(db,start,end),cs=[...new Set([...db.costs,...db.orders].map(x=>x.channel))];
 return `<div class="strip">${dateFilters()}${downloadButton()}</div>
 <div class="deck">${card('广告投入',money(a.ads),'按支出日期','costs')+card('付费获客成本 · CAC',money(a.cac),a.newPaid+' 名广告首购客户','target','accent')+card('广告回报 · ROAS',times(a.roas),'归因销售额 '+money(a.attributed),'trend')+card('结款买家',a.customers+' 人','按买家代号去重','orders')}</div>
 <section class="panel">${title('渠道表现')}${table(['来源平台','结算订单','净销售额','广告费','付费新客','CAC','ROAS','经营利润'],cs.map(ch=>{
   const r=F.report(db,start,end,ch);return [esc(ch),r.done.length,money(r.sales),money(r.ads),r.newPaid,money(r.cac),times(r.roas),money(r.profit)]
 }))}<p class="fine">广告首购按全账本首次核对结款判定。同一买家跨平台请保持同一代号。无分母时显示 —。</p></section>
 <section class="panel">${title('费用流水',btn('costs','新增费用','add','plain'))}${table(['日期','平台','类别','金额','备注','操作'],sorted(db.costs).filter(x=>(!start||x.date>=start)&&(!end||x.date<=end)).map(x=>[dt(x.date),esc(x.channel),esc(x.kind),money(x.amount),esc(x.note),actions('costs',x)]))}</section>`
}
function statements(a){
 return [['销售总额',a.sales+a.refunds],['减 · 部分退款',a.refunds],['净销售额',a.sales],['减 · 销货成本',a.cogs],['毛利润',a.sales-a.cogs],['减 · 平台扣费',a.fees],['减 · 运费与包材',a.freight],['订单贡献',a.contribution],['减 · 广告费',a.ads],['减 · 其他费用',a.opex-a.ads],['经营利润',a.profit]];
}
const cashLines=a=>[['平台实收',a.cashIn],['采购支出',a.cashBuys],['已发货履约支出',a.cashOut-a.opex-a.cashBuys],['期间费用',a.opex],['净现金流',a.netCash]];
function indicators(a){
 return [['毛利率',ratio(a.grossMargin)],['经营利润率',ratio(a.margin)],['成本回报率',ratio(a.roi)],['平台费率',ratio(a.feeRate)],['结算退款率',ratio(a.refundRate)],['平均客单价',money(a.perOrder)],['盒均成交净价',money(a.avg)],['平均回款周期',a.days===null?'—':fmt(a.days,1)+' 天'],['已结转盒数',a.sold],['付费 CAC',money(a.cac)],['ROAS',times(a.roas)]];
}
const lines=(arr,f=money)=>`<div class="lines">${arr.map(([k,v])=>`<div><span>${k}</span><b>${f(v)}</b></div>`).join('')}</div>`;
function report(){
 const a=F.report(db,start,end),all=F.report(db);
 return `<div class="strip">${dateFilters()}${btn('print','打印 / PDF','report','compact')}</div>
 <div class="deck">${card('净销售额',money(a.sales),a.done.length+' 笔已核对','wallet')+card('经营利润',money(a.profit),'利润率 '+ratio(a.margin),'trend','accent')+card('净现金流',money(a.netCash),'按实际收付日期','coin')+card('累计售罄率',ratio(all.sellThrough),'全批次结转 '+all.sold+' 盒','box')}</div>
 <div class="thirds"><section class="panel">${title('经营损益')+lines(statements(a))}</section>
 <section class="panel">${title('现金收支')+lines(cashLines(a))}<p class="fine">实收按结款日计入，包含待核差额。采购按入库日计付，运包费按发货日计付。损益只计已核对的订单。</p>${btn('guide','查看口径','arrow','plain')}</section>
 <section class="panel">${title('经营指标')+lines(indicators(a),v=>v)}</section></div>
 <section class="panel">${title('已结算交易')+orderTable(sorted(a.done))}</section>`
}
function market(){
 const rows=sorted([...markets,...db.quotes]);
 const groupKey=x=>[x.channel,x.currency,x.seal,x.kind].join(' · ');
 const groups=[...new Set(rows.map(groupKey))];
 if(!groups.includes(marketFilter))marketFilter=groups.find(x=>x.endsWith('已售'))||groups[0];
 const selected=rows.filter(x=>groupKey(x)===marketFilter);
 const averages={};for(const r of selected)(averages[r.date]??=[]).push(r.price);
 const days=Object.keys(averages).sort(),avg=days.map(d=>F.sum(averages[d],x=>x)/averages[d].length);
 return `<section class="panel">${title('LogoFractor 整盒走势',downloadButton())}
 <div class="filters"><select id="quoteGroup" aria-label="行情分组">${options(groups,marketFilter)}</select><small>${selected.length} 条记录 · 按日期取均价</small></div>
 ${days.length>1?chart(avg,days.map(d=>d.slice(5)),v=>selected[0].currency+' '+fmt(v)):'<p class="empty">当前同条件只有一个日期，无法判断涨跌。补录另一天的同平台、币种、盒封和价格类型即可绘图。</p>'}</section>
 <section class="panel">${title('整盒证据库',chip('历史快照 · 手动更新'))}${table(['日期','平台','盒封','类型','单盒价格','证据','说明',''],rows.map(x=>[dt(x.date),esc(x.channel),esc(x.seal),chip(x.kind,x.kind==='已售'?'good':''),esc(x.currency)+' '+fmt(x.price),`<a rel="noopener noreferrer" target="_blank" href="${esc(x.url)}">原始链接 ↗</a>`,esc(x.note),x.id?edit('quotes',x):'']))}</section>
 <section class="panel">${title('实体卡店与行情工具')}<div class="shops">${links.map(([s,t,u])=>`<a href="${u}" target="_blank" rel="noopener noreferrer">${s} ↗<small>${t}</small></a>`).join('')}</div><p class="fine">门店是否接收该款整盒需先询问。报价、缺货与已售分开记录，不拼接成成交趋势。</p></section>`
}

