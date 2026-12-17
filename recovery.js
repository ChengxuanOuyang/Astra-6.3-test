'use strict';
const pounds=n=>'£'+fmt(n,Number.isInteger(n)?0:2);
const funded=(v,more=0)=>pounds(F.round(v.stockGBP+more))+(v.stockCNY?' + '+money(v.stockCNY):'');
const gapLabel=n=>n<0?'尚差 '+money(-n):'结余 '+money(n);
function cashSummary(v){
 const {a,b}=v;
 return [['项目累计 · 不受下方日期筛选影响','人民币折算'],['参考汇率',db.plan.fx],
 ['历史与自拆采购（含期初库存）',v.history],['整盒代购 · 净到账',v.boxIn],['整盒 · 逐笔采购及另付费用',v.boxOut],
 ['单卡买卖 · 净到账',v.singleIn],['单卡 · 外购及另付费用',v.singleOut],
 ['累计已付',v.spent],['累计净到账',v.inflow],['累计现金结余',v.balance],['回本进度',percent(v.recovery==null?null:Math.min(1,v.recovery))],['盈利进度',percent(F.div(Math.max(0,v.balance),v.spent))],
 ['待核单卡成交额（未计入）',v.pendingGross],['首轮期初盒数',a.old.qty],['可售盒数',a.available],
 ['卡盒采购已付（GBP 部分）',v.stockGBP],['已排期待购盒数',b.scheduledQty],['已排期采购估算（GBP）',b.scheduledGBP],
 ['含已排期采购总额（GBP 部分）',F.round(v.stockGBP+b.scheduledGBP)],['含已排期采购的预计支出',v.plannedSpend],['含已排期采购的预计现金结余',v.plannedBalance],
 ['本轮待购盒数（含已排期）',b.need],['本轮待购额（含已排期，GBP）',b.addGBP],['预算 · 计划结清后现金结余',v.after]];
}
function historic(){
 const rows=records();
 if(!rows.length&&!db.buys.length&&!db.costs.length)return '';
 const v=F.project(db),{a,b}=v;
 const important=rows.filter(r=>highCard(r)||r.deliveryState==='待发货').map(r=>`<div class="priority">${badges(r)}${r.deliveryState?chip(r.channel+' · '+r.deliveryState,'warn'):''}<b>${r.deliveryState&&r.qty>1?'单卡合单 · '+r.qty+' 张':esc(r.name)}</b><span>${currency(r.price??r.net,r.currency)} · ${r.stage==='已结算'?'已结算':r.stage==='已成交'?'待核到账':esc(r.stage)}</span>${edit('journal',r)}</div>`).join('');
 const item=(k,amt,n)=>`<div><small>${k}</small><strong>${amt}</strong><small>${n}</small></div>`;
 const track=(k,t,n,list,action)=>{
   const sources=[...new Set([...list.filter(r=>r.stage==='已结算'),...(t===1?a.groups.flatMap(g=>g.orders.filter(r=>r.settled)):[])].map(r=>esc(r.channel)))].join(' / ');
   const raw=['GBP','CNY'].map(c=>[c,F.sum(list.filter(x=>x.currency===c&&x.stage==='已结算'),x=>x.net)+(c==='CNY'&&t===1?a.cashIn:0)]).filter(r=>r[1]>0).map(([c,n])=>currency(n,c)).join(' + ');
   return `<button class="stream" data-do="${action}">${ic(t===1?'box':'spark')}<span>${k} <small>${sources?(sources+(raw.includes('£')?' · '+raw:'')):'暂无已到账记录'}</small></span><b>${money(n)}</b>${ic('arrow')}</button>`;
 };
 const pct=Math.min(100,(v.recovery??0)*100);
 return `<section class="panel historic">${title(`TOTAL　项目总账 <span class="book-chip">${demo?'演示':privateBook()?'本机私人账本':'本机账本'} · ${a.available} 盒可售 · ${F.cashPeriod(db).paid.length} 笔已结算</span>`,btn('nav6','查看原币记录','arrow','plain'))}
 <div class="capital">
 ${b.scheduledQty?item('卡盒总投入 · 含排期预估',funded(v,b.scheduledGBP),'已付 '+funded(v)+' ＋ 待购 '+pounds(b.scheduledGBP)):item('累计卡盒采购 · 已投入',funded(v),'历史 '+pounds(F.round(v.historicGBP-v.openedGBP))+(v.stockCNY?' + '+money(v.stockCNY):'')+(v.openedGBP?' · 自拆 '+pounds(v.openedGBP):'')+' · 代购 '+pounds(v.boughtGBP))}
 ${item('累计现金支出',money(v.spent),'含外购单卡与已填费用')}
 ${item('两项业务净到账',money(v.inflow),'仅计已收款 · 扣费后')}
 ${item('Balance · 实账','<span class="'+signClass(v.balance)+'">'+signed(v.balance)+'</span>','回本进度 '+percent(v.recovery==null?null:Math.min(1,v.recovery))+(v.balance>0?' · 盈利 '+percent(F.div(v.balance,v.spent)):''))}
 </div>
 <div class="cashbar" role="img" aria-label="整盒与单卡现金回收率 ${ratio(v.recovery)}"><i style="width:${v.inflow?pct*v.boxIn/v.inflow:0}%"></i><i style="width:${v.inflow?pct*v.singleIn/v.inflow:0}%"></i></div>
 <div class="streams">${track('卡盒代购',1,v.boxIn,rows.filter(r=>r.type==='整盒成交'),'nav2')}${track('单卡买卖',2,v.singleIn,rows.filter(r=>r.type==='单卡'||r.type==='单卡汇总'),'nav6')}</div>
 ${b.scheduledQty?`<div class="bridge">购入已排期的 ${b.scheduledQty} 盒后，预计累计支出 <b>${money(v.plannedSpend)}</b>，按现有回款<b>${gapLabel(v.plannedBalance)}</b>。实际可售 ${a.available} 盒，预计入库后 ${a.available+b.scheduledQty} 盒。</div>`:''}
 ${page===0?important:''}
 <details class="math" ${page===4?'open':''}><summary>查看收支明细 · 参考汇率 ${db.plan.fx}${v.unchecked?' · '+v.unchecked+' 笔另付费用待补':''}${v.unresolved?' · '+v.unresolved+' 笔成本待核':''}</summary>
 <div class="streams">${lines([['历史与自拆采购',v.history],['新增整盒及另付支出',v.boxOut],['收卡及单卡另付支出',v.singleOut]])}${lines([['整盒净到账',v.boxIn],['单卡净到账',v.singleIn],['待核单卡成交额 · 未计入',v.pendingGross]])}</div>
 <p class="fine">净到账减去已记录的全部现金支出，得到累计现金结余。库存和自留卡仍占用资金，现金缺口不能直接当作亏损。历史英镑按参考汇率折算，逐笔采购按实付汇率。拆盒分摊只影响单卡利润。</p></details></section>`;
}
function runway(v){
 const {b,full,after,cycles,days}=v,p=db.plan;
 const step=(name,big,fine)=>`<div><small>${name}</small><strong>${big}</strong><span>${fine}</span></div>`;
 const sale='整轮预算 · Balance';
 const or=cycles===0?'已覆盖':cycles===null?'暂无法覆盖':'再做 '+cycles+' 轮';
 const watch=(cycles===null?'每轮净贡献需转正':cycles>0&&days!==null?'约 '+fmt(days,0)+' 天 · 每轮 '+p.cycleDays+' 天':'每轮净贡献 '+money(v.repeat));
 const explain=b.old.qty&&!b.posted&&!v.occupied&&!v.a.opex&&v.additional>=0?
    `<div class="bridge">期初库存货值 <b>${money(b.old.estimate)}</b> ＋ 整盒预算利润 <b>${money(b.profit)}</b> ＝ 预计新增净现金 <b>${money(v.additional)}</b>${b.old.missing?'　·　旧盒单价暂按 '+pounds(p.gbp):''}</div>`:'';
 return `<section class="panel runway">${title('整轮预算与回本周期 · 含预留费用',btn('movie','批次推演','play','plain'))}
 <div class="round-settings"><span>按批次预算计算　售价 ${money(p.price,0)} · 进价 ${pounds(p.gbp)} · 含包装、售后和杂费</span>${btn('plan','调整预算','adjust','plain')}</div>
 <div class="road">
 ${step('01　代购计划 · '+b.qty+' 盒',(b.old.qty?'期初 '+b.old.qty+' + ':'')+(b.posted?'代购 '+b.posted+' + ':'')+'待购 '+b.need+' 盒','当前可售 '+v.a.available+' 盒 · 本轮占用 '+v.occupied+' 盒')}
 ${step('02　本轮待购总额',pounds(b.addGBP),(b.scheduledQty?'含排期 '+pounds(b.scheduledGBP)+' · ':'')+'购齐后累计 '+funded(v,b.addGBP))}
 ${step('03　'+sale,signed(after),'预计新增净现金 '+money(v.additional))}
 ${step('04　之后还需几轮',or,watch)}
 </div>
 ${supplyNote(v.a,b)}${explain}<details class="math"><summary>核对推演假设 · 此后每轮全新采购 ${p.qty} 盒，单卡另贡献 ${money(p.singleFlow??0)}</summary>
 <div class="streams">${lines([['目前现金结余',v.balance],['减 · 尚需采购',b.add],['加 · 未被占用的 '+v.free+' 盒预计净回款',F.round(v.free*b.net)],['加 · 在途订单预计净回款',v.inFlight],['减 · 剩余杂费预算',v.fixedLeft],['计划结清后现金结余',after]])}
 ${lines([['后续每轮全新采购',full.purchase],['后续每轮整盒利润',full.profit],['后续每轮单卡净贡献',p.singleFlow??0],['每轮可用于回本',v.repeat],['单卡待核成交 · 未计入',v.pendingGross]])}</div>
 <p class="fine">暂按未售货品全部按预算价卖出并结款。未结订单按应收扣除未付运包与售后准备，售后中不预估收入。已记期间费用冲减本期杂费预算。下一轮重新进货，同样的价格与费用可能变化。轮数向上取整，时长从本批结清后开始计算。${v.pendingGross?' 若待核单卡均按成交额净收且没有重叠，计划结清后'+gapLabel(after+v.pendingGross)+'。':''}</p></details></section>`;
}
function batchLog(a){
 const current=a.data.at(-1),past=db.rounds||[],n=a.data.length;
 const startNext=current.complete?btn('closeBatch','开启下一轮','arrow','primary'):chip('第 '+n+' 轮进行中');
 return `<section class="panel">${title('整盒代购 · 轮次记录',startNext)}
 ${table(['轮次','结转日期','实际入库','采购货值','净到账','履约与费用','整轮利润'],a.data.map((r,i)=>[
   '第 '+(i+1)+' 轮',past[i]?dt(past[i].date):chip(r.complete?'可结转':'进行中',r.complete?'good':''),r.qty+' 盒',money(r.cost),money(r.received),money(r.delivery+r.expenses),money(r.profit)
 ]))}
 <p class="fine">本轮实物全部售完、结款核对且成本完整后，可开启下一轮。订单和凭证保留，后续补货另算成本。单卡收支持续计入项目总账。未完成整轮时，已结算订单的利润可在财务报表查看。</p>
 ${past.length?btn('undoBatch','撤销最近一次结转','','plain'):''}</section>`
}
function openedCost(){
 const rows=records(),fx=db.plan.fx,base=rows.filter(x=>x.type==='卡盒采购');
 const moved=F.transferGBP(db.buys);
 if(!base.length&&!moved)return '';
 const value=rs=>F.sum(rs,r=>(r.cost||0)*(r.currency==='GBP'?fx:1));
 const sealed=rows.filter(r=>r.type==='整盒存量'),sold=rows.filter(r=>r.type==='整盒成交');
 const gbp=rs=>F.sum(rs,r=>(r.cost||0)/(r.currency==='GBP'?1:fx));
 const estimated=F.sum(sealed.filter(r=>r.cost==null),r=>r.qty)*db.plan.gbp;
 const residual=F.round(gbp(base)+moved-gbp(sealed)-gbp(sold)-estimated);
 const logged=base.filter(x=>x.basis==='自拆');
 const gross=F.round(value(base)+F.report(db).transferred),unverified=[...sealed,...sold].some(r=>r.cost===null);
 const pool=F.round(gross-value(sealed)-value(sold));
 const openCards=rows.filter(r=>r.basis==='拆盒分摊'&&['单卡汇总','单卡'].includes(r.type));
 const receipts=F.sum(openCards.filter(r=>r.stage==='已结算'),r=>(r.net||0)*(r.currency==='GBP'?fx:1));
 const unvalued=rs=>rs.some(r=>r.cost===null);
 return `${logged.length||moved?`<p class="bridge">已单列自拆采购 <b>${pounds(F.round(gbp(logged)+moved))}</b>　｜　按剩余成本归自拆${unverified?'暂估':''} <b>${pounds(residual)}</b><br>期初未定价库存按每盒 ${pounds(db.plan.gbp)} 试算。历史已售盒进价未填时，其成本暂留在余额中，补齐后自动扣除。</p>`:''}<details class="math"><summary>历史自拆成本 · ${unverified?'待补整盒进价':pool<0?'请核对成本':money(pool)}　｜　自拆卡净到账 ${money(receipts)}</summary>
 ${lines([['历史采购及代购转自拆',gross],['减 · 期初未拆盒成本',unvalued(sealed)?null:value(sealed)],['减 · 历史已售整盒成本',unvalued(sold)?null:value(sold)],['剩余自拆成本估算',unverified||pool<0?null:pool]])}
 <p class="fine">假定其余历史卡盒均已自拆。请在下方补齐两类整盒的实际购入总额，未核实金额留空。外购单卡单独核算。此处只拆分已付款项，不会增加累计支出。</p></details>`;
}
function transfers(){
 const moves=sorted(db.buys.flatMap(b=>(b.openedDates||[]).map(date=>({date,b}))));
 if(!moves.length)return '';
 return `<h3>代购转自拆 · ${moves.length} 盒</h3>${table(['自拆日期','采购日期','来源','转出数量','原采购单价','新增支出'],moves.map(({date,b})=>[dt(date),dt(b.date),esc(b.ref||b.channel),'1 盒',pounds(b.gbp),money(0)]))}`;
}
function supplyNote(a,b,detail=false){
 const plans=F.pendingPlans(db),opened=records().filter(x=>x.type==='卡盒采购'&&x.basis==='自拆');
 if(!plans.length&&(!detail||(!opened.length&&!db.buys.some(F.opened))))return '';
 const planned=F.sum(plans,x=>x.remaining);
 const body=plans.length?`<div class="bridge">${plans.map(x=>dt(x.date)+' · '+esc(x.name)+'　'+x.remaining+' 盒 × '+pounds(x.gbp??db.plan.gbp)+' ＝ <b>'+pounds(F.round(x.remaining*(x.gbp??db.plan.gbp)))+'</b>（预估）').join('<br>')}<br>预计到货后可售 <b>${a.available+planned} 盒</b>，距 ${db.plan.qty} 盒目标还差 ${b.unscheduled} 盒。排期金额已计入采购预算，付款入库后转为实支。 ${detail?'':btn('nav1','采购库存','arrow','link')}</div>`:'';
 if(!detail)return body;
 return `<section class="panel">${title('代购计划与自拆记录')}${body}
 ${plans.map(x=>`<div class="toolbar">${btn('receivePlan:'+x.id,dt(x.date)+' · 按小票入库','add','primary')}${btn('estimatePlan:'+x.id,'修改预估单价','adjust','plain')}${btn('dropPlan:'+x.id,'取消计划','','plain')}</div>`).join('')}
 ${transfers()}${opened.length?journalTable(opened):''}
 <p class="fine">自拆采购已包含在项目总投入内，单卡后续分摊不再扣现金。待购物品实际买到后按小票入库一次。</p></section>`;
}
