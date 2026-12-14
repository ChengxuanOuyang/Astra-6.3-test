'use strict';
// 统一按人民币计算。金额在凭证、费用和报表行边界取整到分。
const Finance = (() => {
  const round = n => Math.round((n + Math.sign(n)*1e-9)*100)/100;
  const sum = (rows,fn) => round(rows.reduce((a,x)=>a+fn(x),0));
  const div = (x,y) => y>0 ? x/y : null;
  const defaults = () => ({schema:1,revision:0,
    plan:{qty:10,gbp:220,fx:8.787,list:2680,price:2580,fixed:100,rate:2,ship:25,pack:8,loss:10},
    buys:[],orders:[],costs:[],quotes:[],history:[],journal:[]});
  function budget(p) {
    const purchase=round(p.gbp*p.fx*p.qty), total=round(purchase+p.fixed);
    const fee=round(p.rate*p.price/100), fulfill=round(p.ship+p.pack+p.loss);
    const net=round(p.price-fee-fulfill), sales=round(p.price*p.qty);
    const profit=round(net*p.qty-total);
    return {purchase,total,sales,fee,fulfill,net,profit,unit:total/p.qty,
      breakeven:(total/p.qty+fulfill)/(1-p.rate/100),
      recover:net>0?Math.ceil(total/net):null,margin:div(profit,sales),roi:div(profit,total)};
  }
  const landed = b => round(b.qty*b.gbp*b.fx+b.extra);
  const active = x => !['取消','已退回'].includes(x.issue);
  const gross = x => round(x.qty*x.price);
  const revenue = x => round(gross(x)-x.refund);
  const expected = x => round(revenue(x)-x.fee);
  const checked = x => active(x)&&x.issue==='正常'&&!!x.settled&&x.received!==null&&Math.abs(round(x.received-expected(x)))<=.01;
  const stage = x => x.issue!=='正常'?x.issue:!x.paid?'待付款':!x.shipped?'待发货':!x.delivered?'运输中':!x.settled?'待结款':!checked(x)?'待对账':!x.review?'待评价':'已完成';
  const period = (d,start,end) => !!d&&(!start||d.slice(0,10)>=start)&&(!end||d.slice(0,10)<=end);
  function report(db,start='',end='',channel=''){
    const inTime=d=>period(d,start,end);
    const buys=db.buys,qty=sum(buys,b=>b.qty),cashCost=sum(buys,landed),unit=div(cashCost,qty)||0;
    const orders=db.orders.filter(o=>!channel||o.channel===channel);
    const real=orders.filter(active),done=real.filter(x=>checked(x)&&inTime(x.settled));
    const costs=db.costs.filter(x=>inTime(x.date)&&(!channel||x.channel===channel));
    const ads=sum(costs.filter(x=>x.kind==='广告'),x=>x.amount),opex=sum(costs,x=>x.amount);
    const sold=sum(done,x=>x.qty),sales=sum(done,revenue),fees=sum(done,x=>x.fee);
    const freight=sum(done,x=>x.delivery),cogs=round(unit*sold),contribution=round(sales-fees-freight-cogs);
    const profit=round(contribution-opex);
    const cashIn=sum(real.filter(x=>inTime(x.settled)),x=>x.received||0);
    const cashBuys=sum(buys.filter(x=>inTime(x.date)),landed);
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
    return {qty,unit,cashCost,occupied:sum(real,x=>x.qty),available:qty-sum(real,x=>x.qty),
      sold,done,sales,fees,freight,cogs,contribution,profit,ads,opex,cashIn,cashOut:round(cashOut),
      netCash:round(cashIn-cashOut),cashBuys,margin:div(profit,sales),grossMargin:div(sales-cogs,sales),
      perOrder:div(sales,done.length),avg:div(sales,sold),sellThrough:div(sold,qty),
      cac:div(ads,acquired.size),roas:div(attributed,ads),attributed,customers:buyers.size,newPaid:acquired.size,
      due:sum(real.filter(x=>x.paid&&!x.settled),expected),pending:real.filter(x=>!checked(x)),
      paid:sum(real.filter(x=>inTime(x.paid)),gross),refunds:sum(done,x=>x.refund),
      refundRate:div(sum(done,x=>x.refund),sum(done,gross)),
      feeRate:div(fees,sales),roi:div(profit,cogs+opex+fees+freight),
      days:div(sum(done,x=>(Date.parse(x.settled+'Z')-Date.parse(x.paid+'Z'))/86400000),done.length)};
  }
  function cardProfit(x){
    return x.stage==='已结算'&&[x.net,x.cost,x.extra].every(Number.isFinite)?round(x.net-x.cost-x.extra):null
  }
  function cards(journal){
    return ['GBP','CNY'].map(c=>{
      const rows=journal.filter(x=>x.currency===c&&x.stage!=='已转明细');
      const items=rows.filter(x=>['单卡','单卡汇总'].includes(x.type)),closed=items.filter(x=>cardProfit(x)!==null);
      const profit=closed.length?sum(closed,cardProfit):null,cogs=closed.length?sum(closed,x=>x.cost):null;
      const sold=items.filter(x=>['已成交','已结算'].includes(x.stage));
      return {c,held:items.filter(x=>x.type==='单卡'&&x.stage==='持有中').length,
        sold:sold.filter(x=>x.type==='单卡').length,net:sum(items.filter(x=>x.stage==='已结算'),x=>x.net),
        gross:sold.length&&sold.every(x=>x.price!==null)?sum(sold,x=>x.price):null,cogs,profit,roi:div(profit,cogs),
        pool:sum(rows.filter(x=>x.type==='卡盒采购'),x=>x.cost),allocated:sum(items.filter(x=>x.basis==='拆盒分摊'),x=>x.cost||0),
        pending:items.filter(x=>x.stage!=='持有中'&&cardProfit(x)===null).length};
    })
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
    qty(p.qty);num(p.fx,.0001,1000);num(p.rate,0,99.99);num(p.price,.01);num(p.gbp,.01);
    const ids=new Set(),refs=new Set();
    for(const k of ['orders','buys','costs','quotes']){
      assert(Array.isArray(db[k]));
      for(const r of db[k]){
        string(r.id);assert(/^[a-zA-Z0-9_-]+$/.test(r.id)&&!ids.has(r.id),'重复记录');ids.add(r.id);
        date(r.date);string(r.channel);
        if(r.file)assert(/^data:(image\/(png|jpeg|webp)|application\/pdf);base64,[a-zA-Z0-9+/=]+$/.test(r.file.data),'凭证格式不支持');
        if(k==='buys'){qty(r.qty);num(r.gbp,.01);num(r.fx,.0001,1000);num(r.extra)}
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
    if(db.highLimit!=null)num(db.highLimit,.01,1e9);
    db.journal??=[];assert(Array.isArray(db.journal));
    for(const r of db.journal){
      for(const key of ['name','channel','id','basis'])string(r[key]);
      assert(/^[a-zA-Z0-9_-]+$/.test(r.id)&&!ids.has(r.id));ids.add(r.id);
      assert(['单卡','单卡汇总','卡盒采购','整盒成交','整盒存量'].includes(r.type)&&['GBP','CNY'].includes(r.currency));
      assert(['待补录','持有中','已成交','已结算','已转明细'].includes(r.stage));
      for(const k of ['price','cost','net','extra'])if(r[k]!==null)num(r[k]);
      if(r.type==='整盒存量')qty(r.qty);
      if(r.type==='卡盒采购')assert(r.cost!==null,'请填入卡盒采购成本');
      if(['卡盒采购','整盒存量'].includes(r.type))assert(!['已成交','已结算'].includes(r.stage),'售出时请另建整盒成交记录，并更新剩余存量');
      if(r.stage==='已结算')assert(r.net!==null,'已结算需填写净到账，可暂缺原成交价');
      if(r.stage==='已成交')assert(r.price!==null,'请填写成交额');
      if(r.date)date(r.date);if(r.soldDate)date(r.soldDate);
      if(r.date&&r.soldDate)assert(r.date<=r.soldDate,'成交日期不能早于买入日期');
      if(r.file)assert(/^data:(image\/(png|jpeg|webp)|application\/pdf);base64,[a-zA-Z0-9+/=]+$/.test(r.file.data),'不支持此凭证格式');
    }
    for(const a of cards(db.journal))if(a.pool>0)assert(a.allocated<=a.pool,'分摊的单卡成本已超出采购总额');
    assert(report(db).available>=0,'可售库存不足。请先登记实际采购，或减少订单盒数。');
    const events=[...db.buys.map(r=>[r.date,r.qty]),...db.orders.filter(active).map(r=>[r.date,-r.qty])].sort((a,b)=>a[0].localeCompare(b[0])||b[1]-a[1]);
    let balance=0;for(const [d,n] of events){balance+=n;assert(balance>=0,'订单日期早于可用库存，请核对入库时间')}
    return db;
  }
  return {cards,cardProfit,round,sum,div,defaults,budget,landed,active,gross,revenue,expected,checked,stage,report,validate};
})();
if(typeof module!=='undefined') module.exports=Finance;
