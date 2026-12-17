'use strict';
// 统一按人民币计算。金额在凭证、费用和报表行边界取整到分。
const Finance = (() => {
  const round = n => Math.round((n + Math.sign(n)*1e-9)*100)/100;
  const sum = (rows,fn) => round(rows.reduce((a,x)=>a+fn(x),0));
  const div = (x,y) => y>0 ? x/y : null;
  const defaults = () => ({schema:1,revision:0,
    plan:{qty:10,gbp:220,fx:8.787,list:2680,price:2580,fixed:100,rate:2,ship:25,pack:8,loss:10},
    buys:[],orders:[],costs:[],quotes:[],history:[],journal:[]});
  // 期初盒数固定，出售后由订单占用。历史采购池已付款，期初成本只参与销货成本。
  const journalRows = d => (d.journal||[]).filter(r=>r.stage!=='已转明细');
  const toYuan = (x,key,fx) => round((x[key]??0)*(x.currency==='GBP'?fx:1));
  function opening(d, p=d.plan) {
    const rows=journalRows(d).filter(r=>r.type==='整盒存量');
    const qty=sum(rows,x=>x.qty),missing=sum(rows.filter(r=>r.cost==null),r=>r.qty);
    const known=sum(rows,x=>toYuan(x,'cost',p.fx));
    return {rows,qty,missing,known,estimate:round(known+missing*p.gbp*p.fx)};
  }
  // 每轮仅保存所属流水的 ID。原凭证留在原位，避免重复结算或复制附件。
  function batches(db) {
    const closed=db.rounds||[],positions=new Map();
    closed.forEach((r,i)=>r.ids.forEach(id=>positions.set(id,i)));
    const groups=Array.from({length:closed.length+1},(_,index)=>({index,orders:[],buys:[],costs:[],plan:{...db.plan,fx:closed[index]?.fx??db.plan.fx},journal:index?[]:db.journal}));
    for(const k of ['buys','orders','costs'])for(const x of db[k])groups[positions.get(x.id)??closed.length][k].push(x);
    return groups;
  }
  function batchStats(g) {
    const old=opening(g),qty=old.qty+sum(g.buys,boxQty);
    const cost=old.missing?null:round(old.known+sum(g.buys,boxCost));
    const unit=cost==null?null:div(cost,qty)||0;
    const sales=g.orders.filter(active),received=sum(sales,x=>x.received??0);
    const delivery=sum(sales.filter(x=>x.shipped),x=>x.delivery),expenses=sum(g.costs,x=>x.amount);
    const complete=qty>0&&qty===sum(sales,x=>x.qty)&&sales.every(checked)&&cost!==null;
    return {qty,unit,cost,received,expenses,delivery,complete,
      profit:complete?round(sum(sales,x=>revenue(x)-x.fee)-delivery-cost-expenses):null};
  }
  function closeBatch(db,date){
    const g=batches(db).at(-1);
    if(!batchStats(g).complete)throw Error('请先核实期初货值，并售完、核对本轮全部实物库存。');
    const ids=[...g.buys,...g.costs,...g.orders].map(x=>x.id);
    return validate({...db,rounds:[...(db.rounds||[]),{date,ids,fx:db.plan.fx}]});
  }
  function budget(p,d) {
    const scheduled=d?pendingPlans(d):[];
    const scheduledQty=sum(scheduled,x=>x.remaining);
    const scheduledGBP=sum(scheduled,x=>x.remaining*(x.gbp??p.gbp));
    if(d?.rounds?.length)d=batches(d).at(-1);
    const old=d?opening(d,p):{qty:0,estimate:0,missing:0};
    const posted=d?sum(d.buys,boxQty):0;
    const qty=Math.max(p.qty,old.qty+posted+scheduledQty);
    const need=qty-old.qty-posted,unscheduled=need-scheduledQty;
    const addGBP=round(scheduledGBP+unscheduled*p.gbp),add=round(addGBP*p.fx);
    const purchased=d?sum(d.buys,boxCost):0;
    const purchase=round(old.estimate+purchased+add),total=round(purchase+p.fixed);
    const fee=round(p.rate*p.price/100), fulfill=round(p.ship+p.pack+p.loss);
    const net=round(p.price-fee-fulfill), sales=round(p.price*qty);
    const profit=round(net*qty-total);
    return {old,posted,qty,need,scheduledQty,scheduledGBP,unscheduled,addGBP,add,purchased,purchase,total,sales,fee,fulfill,net,profit,unit:total/qty,
      breakeven:(total/qty+fulfill)/(1-p.rate/100),
      recover:net>0?Math.ceil(total/net):null,margin:div(profit,sales),roi:div(profit,total)};
  }
  const landed = b => round(b.qty*b.gbp*b.fx+b.extra);
  // 原小票不变。以整笔入库成本按数量分摊，尾差保留在已转自拆部分。
  const opened=b=>b.openedDates?.length||0;
  const boxQty=b=>b.qty-opened(b);
  const boxCost=b=>round(landed(b)*boxQty(b)/b.qty);
  const transferGBP=buys=>sum(buys,b=>opened(b)*b.gbp);
  function changeUse(db,id,day){
    const b=batches(db).at(-1).buys.find(r=>r.id===id);
    if(!b)throw Error('请选择未结转的采购记录。');
    const dates=[...(b.openedDates||[])];
    if(day===null){
      if(!dates.length)throw Error('这笔采购没有可撤销的自拆记录。');
      dates.pop();
    }else{
      if(!boxQty(b)||!report(db).available)throw Error('没有剩余可售库存。');
      dates.push(day);
    }
    const next={...b,openedDates:dates};
    return validate({...db,buys:db.buys.map(x=>x.id===id?next:x)});
  }
  const active = x => !['取消','已退回'].includes(x.issue);
  const gross = x => round(x.qty*x.price);
  const revenue = x => round(gross(x)-x.refund);
  const expected = x => round(revenue(x)-x.fee);
  const checked = x => active(x)&&x.issue==='正常'&&!!x.settled&&x.received!==null&&Math.abs(round(x.received-expected(x)))<=.01;
  const stage = x => x.issue!=='正常'?x.issue:!x.paid?'待付款':!x.shipped?'待发货':!x.delivered?'运输中':!x.settled?'待结款':!checked(x)?'待对账':!x.review?'待评价':'已完成';
  const period = (d,start,end) => !!d&&(!start||d.slice(0,10)>=start)&&(!end||d.slice(0,10)<=end);
  function report(db,start='',end='',channel=''){
    const inTime=d=>period(d,start,end);
    const buys=db.buys,old=opening(db,{...db.plan,fx:db.rounds?.[0]?.fx??db.plan.fx}),qty=old.qty+sum(buys,boxQty);
    const cashCost=sum(buys,boxCost),goodsCost=old.missing?null:round(cashCost+old.known);
    const groups=batches(db),data=groups.map(batchStats);
    const unit=data.at(-1).unit,unitByOrder=new Map();
    groups.forEach((g,i)=>g.orders.forEach(o=>unitByOrder.set(o.id,data[i].unit)));
    const costOf=o=>unitByOrder.get(o.id)==null?null:unitByOrder.get(o.id)*o.qty;
    const orders=db.orders.filter(o=>!channel||o.channel===channel);
    const real=orders.filter(active),done=real.filter(x=>checked(x)&&inTime(x.settled));
    const costs=db.costs.filter(x=>inTime(x.date)&&(!channel||x.channel===channel));
    const ads=sum(costs.filter(x=>x.kind==='广告'),x=>x.amount),opex=sum(costs,x=>x.amount);
    const sold=sum(done,x=>x.qty),sales=sum(done,revenue),fees=sum(done,x=>x.fee);
    const freight=sum(done,x=>x.delivery),cogs=done.some(o=>costOf(o)===null)?null:sum(done,costOf);
    const contribution=cogs===null?null:round(sales-fees-freight-cogs);
    const profit=contribution===null?null:round(contribution-opex);
    const cashIn=sum(real.filter(x=>inTime(x.settled)),x=>x.received||0);
    const paidBuys=buys.filter(x=>inTime(x.date));
    const cashBuys=sum(paidBuys,boxCost),transferred=round(sum(paidBuys,landed)-cashBuys);
    const cashOut=sum(real.filter(x=>inTime(x.shipped)),x=>x.delivery)+opex+cashBuys;
    const acquired=new Set(),buyers=new Set(),first=new Map();
    for(const x of db.orders.filter(checked).sort((a,b)=>a.settled.localeCompare(b.settled)||a.id.localeCompare(b.id))){
      if(!first.has(x.buyer)) first.set(x.buyer,x.id);
    }
    for(const x of done){
      buyers.add(x.buyer);
      if(x.source==='广告'&&first.get(x.buyer)===x.id) acquired.add(x.buyer);
    }
    const attributed=sum(done.filter(x=>x.source==='广告'),revenue);
    return {qty,unit,costOf,transferred,cashCost,goodsCost,old,groups,data,occupied:sum(real,x=>x.qty),available:qty-sum(real,x=>x.qty),
      sold,done,sales,fees,freight,cogs,contribution,profit,ads,opex,cashIn,cashOut:round(cashOut),
      netCash:round(cashIn-cashOut),cashBuys,margin:profit===null?null:div(profit,sales),grossMargin:cogs===null?null:div(sales-cogs,sales),
      perOrder:div(sales,done.length),avg:div(sales,sold),sellThrough:div(sold,qty),
      cac:div(ads,acquired.size),roas:div(attributed,ads),attributed,customers:buyers.size,newPaid:acquired.size,
      due:sum(real.filter(x=>x.paid&&!x.settled),expected),pending:real.filter(x=>!checked(x)),
      paid:sum(real.filter(x=>inTime(x.paid)),gross),refunds:sum(done,x=>x.refund),
      refundRate:div(sum(done,x=>x.refund),sum(done,gross)),
      feeRate:div(fees,sales),roi:profit===null?null:div(profit,cogs+opex+fees+freight),
      days:div(sum(done,x=>(Date.parse(x.settled+'Z')-Date.parse(x.paid+'Z'))/86400000),done.length)};
  }
  function cardProfit(x){
    return x.stage==='已结算'&&[x.net,x.cost,x.extra].every(Number.isFinite)?round(x.net-x.cost-x.extra):null
  }
  function cards(journal,buys=[]){
    return ['GBP','CNY'].map(c=>{
      const rows=journal.filter(x=>x.currency===c&&x.stage!=='已转明细');
      const items=rows.filter(x=>['单卡','单卡汇总'].includes(x.type)),closed=items.filter(x=>cardProfit(x)!==null);
      const profit=closed.length?sum(closed,cardProfit):null,cogs=closed.length?sum(closed,x=>x.cost):null;
      const sold=items.filter(x=>['已成交','已结算'].includes(x.stage));
      return {c,held:sum(items.filter(x=>x.type==='单卡'&&x.stage==='持有中'),x=>x.qty||1),
        sold:sum(sold.filter(x=>x.type==='单卡'),x=>x.qty||1),net:sum(items.filter(x=>x.stage==='已结算'),x=>x.net),
        priced:sum(sold.filter(x=>x.price!=null),x=>x.price),unpriced:sold.filter(x=>x.price==null).length,
        gross:sold.length&&sold.every(x=>x.price!==null)?sum(sold,x=>x.price):null,cogs,profit,roi:div(profit,cogs),
        pool:round(sum(rows.filter(x=>x.type==='卡盒采购'),x=>x.cost)+(c==='GBP'?transferGBP(buys):0)),allocated:sum(items.filter(x=>x.basis==='拆盒分摊'),x=>x.cost||0),
        pending:items.filter(x=>x.stage!=='持有中'&&cardProfit(x)===null).length};
    })
  }
  // 全项目按实际收付合并两条业务线。库存货值和自拆分摊均为原采购的重新归类。
  function project(db,p=db.plan) {
    const a=report(db),b=budget(p,db),rows=journalRows(db),fx=p.fx;
    const pick=t=>rows.filter(r=>t.includes(r.type));
    const box=pick(['整盒成交']),single=pick(['单卡','单卡汇总']),base=pick(['卡盒采购']);
    const amount=(list,key)=>sum(list,x=>toYuan(x,key,fx));
    const paid=list=>list.filter(x=>x.stage==='已结算');
    const pending=single.filter(x=>x.stage==='已成交');
    const movedGBP=transferGBP(db.buys),history=round(amount(base,'cost')+a.transferred);
    const historicGBP=round(sum(base.filter(x=>x.currency==='GBP'),x=>x.cost)+movedGBP);
    const openedGBP=round(sum(base.filter(x=>x.currency==='GBP'&&x.basis==='自拆'),x=>x.cost)+movedGBP);
    const boughtGBP=sum(db.buys,x=>boxQty(x)*x.gbp);
    const stockGBP=round(historicGBP+boughtGBP);
    const stockCNY=sum(base.filter(x=>x.currency==='CNY'),x=>x.cost);
    const {boxIn,singleIn}=cashPeriod(db);
    const singleBuy=amount(single.filter(x=>x.basis==='收卡'),'cost');
    const singleOut=round(singleBuy+amount(single,'extra'));
    const boxOut=round(a.cashOut+amount([...base,...box,...a.old.rows],'extra'));
    const inflow=round(boxIn+singleIn),spent=round(history+boxOut+singleOut);
    const balance=round(inflow-spent),gap=Math.max(0,-balance),recovery=div(inflow,spent);
    const plannedSpend=round(spent+round(b.scheduledGBP*fx));
    const plannedBalance=round(inflow-plannedSpend);
    const pendingGross=amount(pending,'price');
    const unresolved=single.filter(x=>x.basis==='待确认'||(x.basis==='收卡'&&x.cost==null)).length;
    const unchecked=[...paid(single),...paid(box)].filter(x=>x.extra==null).length;
    // 有订单的货按订单金额推算，已收到的钱和已付的运费不再预测。
    const current=a.groups.at(-1),orders=current.orders.filter(active);
    const occupied=sum(orders,o=>o.qty);
    const free=b.qty-occupied;
    const inFlight=sum(orders.filter(x=>!x.settled),x=>x.issue==='正常'?expected(x)-(x.shipped?0:x.delivery)-p.loss*x.qty:0);
    const fixedLeft=round(Math.max(0,p.fixed-a.data.at(-1).expenses));
    const additional=round(free*b.net+inFlight-fixedLeft-b.add);
    const after=round(balance+additional);
    // 后续每轮重新购入全部货品，不重复享有第一轮的期初库存。
    const full=budget(p),repeat=round(full.profit+(p.singleFlow??0));
    const cycles=after>=0?0:repeat>0?Math.ceil(round(-after*100)/round(repeat*100)):null;
    const days=cycles!==null&&p.cycleDays?cycles*p.cycleDays:null;
    return {a,b,occupied,history,historicGBP,openedGBP,boughtGBP,stockGBP,stockCNY,boxIn,singleIn,boxOut,singleBuy,singleOut,
      inflow,spent,balance,gap,recovery,pendingGross,unresolved,unchecked,free,inFlight,fixedLeft,
      plannedSpend,plannedBalance,additional,after,full,repeat,cycles,days};
  }

  // 订单台账只投影来源记录。历史净收不改变当前实物数量。
  function sales(db) {
    const regular=db.orders.map(r=>({
      raw:r,source:'orders',kind:'卡盒代购',date:r.date,day:r.settled||'',stage:stage(r),
      number:r.number,name:r.buyer,currency:'CNY',qty:r.qty,amount:gross(r),
      net:active(r)&&r.settled?r.received:null
    }));
    const original=journalRows(db).filter(r=>['单卡','单卡汇总','整盒成交'].includes(r.type)&&['已成交','已结算'].includes(r.stage))
      .map(r=>({
        raw:r,source:'journal',kind:r.type==='整盒成交'?'卡盒代购':'单卡买卖',
        date:r.soldDate||r.date||'',day:r.soldDate||r.date||'',stage:r.stage,
        number:r.id,name:r.name,currency:r.currency,qty:r.qty,amount:r.price,
        net:r.stage==='已结算'?r.net:null
      }));
    return [...regular,...original].map(r=>({...r,channel:r.raw.channel,cny:r.net==null?null:toYuan(r,'net',db.plan.fx)}))
      .sort((a,b)=>b.date.localeCompare(a.date)||a.number.localeCompare(b.number));
  }
  function cashPeriod(db,start='',end=''){
    const a=report(db,start,end),inTime=d=>(!start&&!end)||period(d,start,end);
    const paid=sales(db).filter(r=>r.net!=null&&inTime(r.day));
    const boxIn=sum(paid.filter(r=>r.kind==='卡盒代购'),r=>r.cny);
    const singleIn=sum(paid.filter(r=>r.kind==='单卡买卖'),r=>r.cny);
    const inflow=round(boxIn+singleIn);
    const rows=journalRows(db),amount=(list,key)=>sum(list,r=>toYuan(r,key,db.plan.fx));
    const history=round(amount(rows.filter(r=>r.type==='卡盒采购'&&inTime(r.date)),'cost')+a.transferred);
    const singleBuy=amount(rows.filter(r=>['单卡','单卡汇总'].includes(r.type)&&r.basis==='收卡'&&inTime(r.date)),'cost');
    const extra=amount(rows.filter(r=>inTime(r.soldDate||r.date)),'extra');
    const spent=round(history+a.cashOut+singleBuy+extra);
    return {a,paid,boxIn,singleIn,inflow,history,singleBuy,extra,spent,balance:round(inflow-spent)};
  }
  const projectionDefaults=()=>({qty:6,price:2700,gbp:225,cards:0,rate:2,ship:25});
  function projection(v,inputs){
    const {price,gbp,cards,rate,ship,qty}=inputs;
    const limits={price:[.01,1e7],gbp:[.01,1e6],cards:[0,1e9],rate:[0,100],ship:[0,1e6]};
    for(const [k,[min,max]] of Object.entries(limits)){
      const n=inputs[k];
      if(!Number.isFinite(n)||n<min||n>max||round(n)!==n)throw Error('请检查金额和费率，最多填写两位小数。');
    }
    const min=v.occupied,limit=Math.max(10000,min);
    if(!Number.isInteger(qty)||qty<min||qty>limit)
      throw Error('销量须为 '+min+' 至 '+limit+' 的整数，含本轮已接订单。');
    const current=v.a.groups.at(-1),fx=current.plan.fx;
    const received=v.a.data.at(-1).qty,scheduled=v.b.scheduledQty;
    const inTransit=sum(current.orders.filter(x=>x.issue==='正常'&&!x.settled),
      x=>expected(x)-(x.shipped?0:x.delivery));
    const fee=round(price*rate/100),unit=round(price-fee-ship);
    const planCost=round(scheduled*gbp*fx);
    function at(n){
      const future=n-min,extra=Math.max(0,n-received-scheduled);
      const toBuy=scheduled+extra,gbpCost=round(toBuy*gbp);
      const addedCost=round(planCost+round(extra*gbp*fx));
      const spent=round(v.spent+addedCost);
      const boxes=round(future*unit),receipts=round(v.inflow+inTransit+boxes+cards);
      const balance=round(receipts-spent);
      return {qty:n,future,extra,toBuy,gbpCost,addedCost,spent,boxes,receipts,balance,
        recovery:spent?Math.min(1,Math.max(0,receipts/spent)):null,
        profitRatio:div(Math.max(0,balance),spent),gap:Math.max(0,-balance)};
    }
    // 库存用完时斜率变化。先在已有货物内查找，再判断补货后能否覆盖缺口。
    const edge=Math.min(limit,received+scheduled);
    let lo=min,hi=at(edge).balance>=0?edge:limit;
    let threshold=null;
    if(at(lo).balance>=0&&at(lo).spent>0)threshold=lo;
    else if(at(hi).spent>0&&at(hi).balance>=0){
      while(lo<hi){
        const mid=Math.floor((lo+hi)/2),s=at(mid);
        if(s.spent>0&&s.balance>=0)hi=mid;else lo=mid+1;
      }
      threshold=lo;
    }
    return {result:at(qty),at,min,limit,threshold,received,scheduled,fee,unit,fx,inTransit,marginal:round(unit-gbp*fx)};
  }

  // 已排期的盒数优先占用本轮预算。实际入库后按关联编号抵减预估。
  function pendingPlans(db){
    return (db.purchasePlans||[]).map(x=>{
      const posted=sum(db.buys.filter(b=>b.planId===x.id),b=>b.qty);
      return {...x,remaining:Math.max(0,x.qty-posted)};
    }).filter(x=>x.remaining>0);
  }
  // 离线更新合并指定的增量记录。保留用户自己的预算、已改凭证和手工删除。
  function mergeChanges(db,change){
    if(!change||db.appliedChanges?.includes(change.key))return db;
    if(change.previous)db=mergeChanges(db,change.previous);
    const next={...db,appliedChanges:[...(db.appliedChanges||[]),change.key]};
    for(const k of ['journal','buys','purchasePlans']){
      const prior=db[k]||[];
      next[k]=[...(change[k]||[]).filter(x=>!prior.some(r=>r.id===x.id)).map(x=>
        k==='buys'&&x.fx==null?{...x,fx:db.plan.fx}:x),...prior];
    }
    for(const estimate of change.planEstimates||[]){
      const i=next.purchasePlans.findIndex(x=>x.id===estimate.id);
      if(i>=0&&next.purchasePlans[i].gbp==null)next.purchasePlans[i]={...next.purchasePlans[i],gbp:estimate.gbp};
    }
    for(const paid of change.settlements||[]){
      const i=next.journal.findIndex(r=>r.id===paid.id&&r.type==='单卡'&&r.currency===paid.currency);
      const old=next.journal[i];
      if(old?.stage==='已成交'&&old.net==null){
        const preserve=paid.originalNote!=null&&old.note!==paid.originalNote;
        next.journal[i]={...old,stage:'已结算',net:paid.net,note:preserve?old.note:(paid.note??old.note)};
      }
    }
    return validate(next);
  }
  function validate(db) {
    const assert=(ok,msg)=>{if(!ok) throw Error(msg||'账本格式不正确')};
    const num=(v,min=0,max=1e8)=>assert(Number.isFinite(v)&&v>=min&&v<=max,'金额、数量或费率超出范围');
    const string=v=>assert(typeof v==='string'&&!!v.trim()&&v.length<=500,'请填完整必填信息');
    const date=v=>assert(typeof v==='string'&&/^\d{4}-\d\d-\d\d(T\d\d:\d\d)?$/.test(v)&&!isNaN(Date.parse(v)),'日期无效');
    const qty=v=>{num(v,1,10000);assert(Number.isInteger(v),'盒数必须为正整数')};
    assert(db.schema===1&&Array.isArray(db.history));
    const p=db.plan;
    for(const k of Object.keys(defaults().plan)) num(p[k]);
    if(p.cycleDays!=null){num(p.cycleDays,1,3650);assert(Number.isInteger(p.cycleDays),'周期天数需为正整数')}
    if(p.singleFlow!=null)num(p.singleFlow,-1e8,1e8);
    qty(p.qty);num(p.fx,.0001,1000);num(p.rate,0,99.99);num(p.price,.01);num(p.gbp,.01);
    const ids=new Set(),refs=new Set();
    for(const k of ['orders','buys','costs','quotes']){
      assert(Array.isArray(db[k]));
      for(const r of db[k]){
        string(r.id);assert(/^[a-zA-Z0-9_-]+$/.test(r.id)&&!ids.has(r.id),'重复记录');ids.add(r.id);
        date(r.date);string(r.channel);
        if(r.file)assert(/^data:(image\/(png|jpeg|webp)|application\/pdf);base64,[a-zA-Z0-9+/=]+$/.test(r.file.data),'凭证格式不支持');
        if(k==='buys'){qty(r.qty);num(r.gbp,.01);num(r.fx,.0001,1000);num(r.extra);
          if(r.openedDates!==undefined){
            assert(Array.isArray(r.openedDates)&&r.openedDates.length<=r.qty,'自拆数量不能超过购入盒数。');
            for(const day of r.openedDates){
              date(day);
              assert(day.length===10&&day>=r.date.slice(0,10),'自拆日期不能早于采购日期。');
            }
          }
        }
        if(k==='costs'){num(r.amount,.01);string(r.kind)}
        if(k==='quotes'){num(r.price,.01);string(r.seal);string(r.kind);string(r.currency);
          assert(/^https?:\/\/[^\s]+$/i.test(r.url),'请填写行情来源的 http 或 https 链接');
          let key=r.date+r.url.split('#')[0];assert(!refs.has(key),'同日同链接已记录');refs.add(key)}
        if(k==='orders'){
          string(r.number);string(r.buyer);qty(r.qty);num(r.price,.01);num(r.refund,0,gross(r));num(r.fee);num(r.delivery);
          assert(['正常','售后中','取消','已退回'].includes(r.issue));
          assert(['自然','广告','转介绍'].includes(r.source));
          const key=r.channel+'|'+r.number;assert(!refs.has(key),'该平台订单号已存在');refs.add(key);
          let time=r.date;
          for(const d of [r.paid,r.shipped,r.delivered,r.settled]){
            if(d){date(d);assert(time&&d>=time,'请依次填写下单、付款、发货、到货、结款时间')}
            time=d;
          }
          if(r.review){date(r.review);assert(r.delivered&&r.review>=r.delivered,'评价时间须在到货后')}
          if(r.settled) num(r.received,0);
          else assert(r.received===null,'请填写结款时间，或清空到账金额');
          if(!active(r))assert(!r.settled&&!r.received&&!r.delivery&&!r.fee&&(!r.paid||r.refund===gross(r)),'关闭订单前需全额退款并清空结款及费用，损失另记支出');
        }
      }
    }
    if(db.appliedChanges!=null)assert(Array.isArray(db.appliedChanges)&&db.appliedChanges.every(x=>typeof x==='string'));
    if(db.purchasePlans!=null){
      assert(Array.isArray(db.purchasePlans));
      for(const x of db.purchasePlans){
        date(x.date);qty(x.qty);string(x.name);
        if(x.gbp!=null)num(x.gbp,.01);
        assert(typeof x.id==='string'&&/^[a-zA-Z0-9_-]+$/.test(x.id)&&!ids.has(x.id),'采购计划编号错误');
        ids.add(x.id);
      }
    }
    if(db.highLimit!=null)num(db.highLimit,.01,1e9);
    db.journal??=[];assert(Array.isArray(db.journal));
    for(const r of db.journal){
      for(const key of ['name','channel','id','basis'])string(r[key]);
      assert(/^[a-zA-Z0-9_-]+$/.test(r.id)&&!ids.has(r.id));ids.add(r.id);
      assert(['单卡','单卡汇总','卡盒采购','整盒成交','整盒存量'].includes(r.type)&&['GBP','CNY'].includes(r.currency));
      assert(['待补录','持有中','已成交','已结算','已转明细','已入账'].includes(r.stage));
      for(const k of ['price','cost','net','extra'])if(r[k]!==null)num(r[k]);
      if(r.type==='整盒存量'||(r.type==='单卡'&&r.qty!=null))qty(r.qty);
      if(r.deliveryState!=null)assert(['','待发货','已发货','已签收'].includes(r.deliveryState),'单卡物流状态错误');
      if(r.stage==='已入账')assert(r.type==='卡盒采购','已入账仅用于卡盒采购');
      if(r.type==='卡盒采购')assert(r.cost!==null,'请填入卡盒采购成本');
      if(['卡盒采购','整盒存量'].includes(r.type))assert(!['已成交','已结算'].includes(r.stage),'期初存量请保留原始数量，售出时在订单履约中登记。');
      if(r.stage==='已结算')assert(r.net!==null,'已结算需填写净到账，可暂缺原成交价');
      if(r.stage==='已成交')assert(r.price!==null,'请填写成交额');
      if(r.date)date(r.date);if(r.soldDate)date(r.soldDate);
      if(r.date&&r.soldDate)assert(r.date<=r.soldDate,'成交日期不能早于买入日期');
      if(r.file)assert(/^data:(image\/(png|jpeg|webp)|application\/pdf);base64,[a-zA-Z0-9+/=]+$/.test(r.file.data),'不支持此凭证格式');
    }
    for(const a of cards(db.journal,db.buys)){
      const reserved=sum(journalRows(db).filter(x=>x.currency===a.c&&['整盒成交','整盒存量'].includes(x.type)),x=>x.cost||0);
      if(a.pool>0)assert(round(a.allocated+reserved)<=a.pool,'单卡分摊、期初库存与已售整盒货值合计超出同币种历史采购额');
    }
    if(db.rounds!=null){
      assert(Array.isArray(db.rounds));
      const ungrouped=new Set([...db.buys,...db.orders,...db.costs].map(r=>r.id));
      for(const r of db.rounds){
        date(r.date);if(r.fx!=null)num(r.fx,.0001,1000);assert(Array.isArray(r.ids)&&r.ids.length>0);
        for(const id of r.ids)assert(ungrouped.delete(id),'结转流水缺失或重复，请检查原始记录');
      }
    }
    const groups=batches(db);
    assert(report(db).available>=0,'可售库存不足。请先登记实际采购，或减少订单盒数。');
    for(const group of groups){
      const events=[...group.buys.map(r=>[r.date,r.qty]),...group.buys.flatMap(r=>(r.openedDates||[]).map(day=>[day+'T23:59',-1])),...group.orders.filter(active).map(r=>[r.date,-r.qty])].sort((a,b)=>a[0].localeCompare(b[0])||b[1]-a[1]);
      let balance=opening(group).qty;
      for(const [d,n] of events){balance+=n;assert(balance>=0,'订单日期早于可用库存，请核对入库时间')}
      if(group.index<groups.length-1)assert(batchStats(group).complete,'此操作会造成已结转批次库存或结算不平，请先撤销结转。');
    }
    return db;
  }
  return {opened,boxQty,boxCost,transferGBP,changeUse,sales,cashPeriod,projectionDefaults,projection,pendingPlans,mergeChanges,project,opening,batches,batchStats,closeBatch,cards,cardProfit,round,sum,div,defaults,budget,landed,active,gross,revenue,expected,checked,stage,report,validate};
})();
if(typeof module!=='undefined') module.exports=Finance;
