const test=require('node:test'),assert=require('node:assert/strict');
const F=require('../finance.js');
function fresh(){
 const d=F.defaults();
 d.buys.push({date:'2026-12-01',id:'B',qty:10,gbp:220,fx:8.787,extra:0,channel:'TEST'});
 d.orders.push({date:'2026-12-02T10:00',id:'O',number:'T',channel:'闲鱼',buyer:'A',source:'广告',qty:1,price:2580,fee:51.6,delivery:33,refund:0,issue:'正常',paid:'2026-12-02T11:00',shipped:'2026-12-02T12:00',delivered:'2026-12-03T10:00',settled:'2026-12-03T11:00',received:2528.4});
 return F.validate(d);
}
test('预算、采购和现金回本',()=>{
 const b=F.budget(F.defaults().plan);assert.equal(b.total,19431.4);assert.equal(b.profit,5422.6);assert.equal(b.recover,8);assert.equal(F.round(b.breakeven),2026.67)
});
test('结算和毛利',()=>{const a=F.report(fresh());assert.equal(a.days,1);assert.equal(a.profit,562.26);assert.equal(a.netCash,-16836);assert.equal(a.available,9);assert.equal(a.roas,null)});
test('售后暂停确认、实收仍入现金',()=>{const d=fresh();d.orders[0].issue='售后中';const a=F.report(d);assert.equal(a.sales,0);assert.equal(a.cashIn,2528.4)});
test('到账差额超过一分暂停入账',()=>{const d=fresh();d.orders[0].received-=.02;assert.equal(F.report(d).sold,0)});
test('广告归因按首单去重',()=>{const d=fresh();d.orders.push({...d.orders[0],number:'X',id:'X'});d.costs.push({date:'2026-12-01',id:'C',channel:'闲鱼',kind:'广告',amount:100});const a=F.report(F.validate(d));assert.equal(a.cac,100);assert.equal(a.roas,51.6);assert.equal(a.profit,1024.52)});
test('库存、时间、重复订单防错',()=>{for(const patch of [{qty:11},{paid:''},{date:'2026-11-01T12:00'},{refund:5000},{qty:-1}]){const d=fresh();Object.assign(d.orders[0],patch);assert.throws(()=>F.validate(d))}const d=fresh();d.orders.push({...d.orders[0],id:'X'});assert.throws(()=>F.validate(d))});
test('部分退款和日期筛选',()=>{let d=fresh();d.orders[0].received-=50;d.orders[0].refund=50;F.validate(d);assert.equal(F.report(d,'2026-12-03').profit,512.26);assert.equal(F.report(d,'2026-12-04').profit,0)});
test('取消放货',()=>{let d=fresh();Object.assign(d.orders[0],{issue:'已退回',delivery:0,fee:0,refund:2580,received:null,settled:''});assert.equal(F.report(F.validate(d)).available,10)});

test('单卡收入不能提前当成利润',()=>{
 const a={type:'单卡',currency:'CNY',stage:'已成交',price:6200,cost:null,extra:null,net:null};
 assert.equal(F.cardProfit(a),null);a.stage='已结算';a.net=6100;assert.equal(F.cardProfit(a),null);a.extra=50;a.cost=4200;
 assert.equal(F.cardProfit(a),1850);const r=F.cards([a,{...a,stage:'已转明细'}]);assert.equal(r[1].profit,1850);assert.equal(r[0].profit,null)
});
test('拆盒分摊不得超过采购池',()=>{
 const d=F.defaults(),row={type:'卡盒采购',name:'EXAMPLE',id:'T1',channel:'example',stage:'待补录',basis:'卡盒采购',currency:'GBP',cost:100,price:null,extra:null,net:null};
 d.journal=[row,{...row,id:'T2',type:'单卡',stage:'持有中',basis:'拆盒分摊',cost:101}];assert.throws(()=>F.validate(d));
});
test('原封转自拆按原小票分摊，采购和结算均不重记',()=>{
 const d=fresh(),b=d.buys[0];
 b.extra=3.27;b.planId='planned';
 d.purchasePlans=[{id:b.planId,name:'商品',date:b.date,qty:b.qty}];
 const n=F.changeUse(d,b.id,'2026-12-04'),v=F.project(n),prior=F.project(d);
 assert.equal(v.a.available,prior.a.available-1);
 assert.equal(v.b.need,1);assert.equal(v.b.scheduledQty,0);assert.equal(v.openedGBP,b.gbp);
 assert.equal(F.cards(n.journal,n.buys)[0].pool,b.gbp);
 assert.equal(F.round(v.a.transferred+v.a.goodsCost),F.landed(b));
 assert.deepEqual(F.sales(n),F.sales(d));
 assert.deepEqual([v.spent,v.inflow,v.stockGBP],[prior.spent,prior.inflow,prior.stockGBP]);
 for(const day of [b.date,'2026-12-04'])assert.equal(F.cashPeriod(n,day,day).spent,F.cashPeriod(d,day,day).spent);
 const model=F.projection(v,F.projectionDefaults());
 assert.equal(model.at(9).toBuy,0);assert.equal(model.at(10).toBuy,1);
 assert.equal(F.report(F.changeUse(n,b.id,null)).available,prior.a.available);
 assert.equal(F.opened(b),0);
});
test('拒绝超量、抢占已售库存、早于采购和跨结转期的自拆',()=>{
 const d=fresh(),b=d.buys[0];b.qty=2;
 assert.throws(()=>F.changeUse(d,b.id,'2026-11-30'),/日期/);
 const n=F.changeUse(d,b.id,'2026-12-04');
 assert.throws(()=>F.changeUse(n,b.id,'2026-12-05'),/库存/);
 const closed=F.closeBatch(n,'2026-12-05');
 assert.throws(()=>F.changeUse(closed,b.id,null),/未结转/);
 assert.throws(()=>F.validate({...d,buys:[{...b,openedDates:Array(3).fill(b.date)}]}),/购入盒数/);
});
