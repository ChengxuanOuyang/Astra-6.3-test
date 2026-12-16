'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const F=require('../finance.js');
const settings={qty:5,price:700,gbp:50,rate:3,ship:20,cards:0};
const simulate=(d,p={})=>F.projection(F.project(F.validate(d)),{...settings,...p});
function sample(){
 const d=F.defaults();d.plan.fx=10;
 d.buys=[{id:'base',date:'2026-05-02',channel:'示例',qty:3,gbp:47,fx:10,extra:0}];
 d.purchasePlans=[{id:'plan',date:'2026-05-03',name:'示例待购',qty:2,gbp:60}];
 d.costs=[{id:'spent',date:'2026-05-01',channel:'示例',kind:'其他',amount:2900}];
 return F.validate(d);
}
test('调整销量时共用进价和运费，排期内数量不重复采购',()=>{
 const d=sample(),snapshot=JSON.stringify(d),r=simulate(d);
 assert.equal(r.unit,659);assert.equal(r.fee,21);
 assert.equal(r.result.spent,5310);assert.equal(r.result.receipts,3295);assert.equal(r.result.gap,2015);
 assert.equal(r.at(8).spent,6810);assert.equal(r.at(8).receipts,5272);assert.equal(r.at(8).gap,1538);
 assert.equal(r.at(8).recovery,5272/6810);assert.equal(r.at(8).extra,3);
 assert.equal(JSON.stringify(d),snapshot);
 assert.equal(simulate(d,{qty:0}).result.spent,r.result.spent);
 assert.equal(simulate(d,{gbp:55}).result.spent,5410);
});
test('追加净回款可精确填平缺口，超过后呈现结余，负单盒现金也可试算',()=>{
 const d=sample(),r=simulate(d),s=simulate(d,{cards:r.at(8).gap});
 assert.equal(s.at(8).balance,0);assert.equal(s.at(8).recovery,1);assert.equal(s.result.gap,477);
 const more=simulate(d,{cards:2000}).at(8);
 assert.equal(more.balance,462);assert.equal(more.gap,0);assert.equal(more.recovery,1);assert.equal(more.profitRatio,462/6810);
 assert.equal(simulate(d,{rate:100}).unit,-20);
 assert.equal(simulate(F.defaults(),{qty:0}).result.recovery,null);
});
test('采购按小票核销，已接单只按订单实际金额计一次，已付运费不重复扣',()=>{
 const d=sample(),before=simulate(d);
 d.buys.push({...d.buys[0],id:'actual',qty:1,gbp:50,planId:'plan'});
 assert.equal(simulate(d).result.balance,before.result.balance);
 d.orders=[{id:'sale',date:'2026-05-03',paid:'2026-05-03',number:'X',buyer:'样例',channel:'示例',source:'自然',qty:1,price:700,fee:21,delivery:20,refund:0,issue:'正常',received:null}];
 const active=simulate(d);assert.equal(active.result.future,4);assert.equal(active.inTransit,679-20);
 assert.equal(active.result.balance,before.result.balance);
 Object.assign(d.orders[0],{shipped:'2026-05-04',delivered:'2026-05-05'});
 assert.equal(simulate(d).at(8).balance,before.at(8).balance);
 Object.assign(d.orders[0],{received:679,settled:'2026-05-06'});
 const settled=simulate(d);assert.equal(settled.inTransit,0);assert.equal(settled.at(8).balance,before.at(8).balance);
 assert.throws(()=>simulate(d,{qty:0}),/本轮/);
});
test('禁止非整数盒数、无效费率、非法价格或缺失的金额',()=>{
 for(const option of [{qty:.5},{qty:-1},{rate:100.2},{ship:-2},{cards:NaN},{cards:1.234},{gbp:0},{price:Infinity}]){
   assert.throws(()=>simulate(sample(),option));
 }
});
test('回本临界值按整数盒数判定，临界点之前不会提前显示盈利',()=>{
 const d=sample(),r=simulate(d),point=r.threshold;
 assert.equal(point,18);
 assert.ok(r.at(point-1).balance<0);assert.equal(r.at(point-1).profitRatio,0);
 assert.ok(r.at(point).balance>0);assert.equal(r.at(point).recovery,1);
 assert.equal(simulate(d,{price:300}).threshold,null);
 assert.equal(simulate(d,{cards:r.result.spent}).threshold,0);
 const fell=simulate(d,{gbp:99,cards:3100});
 assert.equal(fell.threshold,5);assert.ok(fell.at(6).balance<0);
});
test('两种币种及历史销售合并入账，按成交期筛选，不重复占用存量或重复记合单',()=>{
 const d=sample(),row={date:'2026-05-01',channel:'来源',basis:'拆盒分摊',name:'举例',currency:'GBP',stage:'已结算',net:20,extra:null,cost:null,price:null};
 d.journal=[
   {...row,id:'one',type:'单卡汇总',soldDate:'2026-05-02'},
   {...row,id:'two',type:'单卡',stage:'已转明细'},
   {...row,id:'three',type:'整盒成交',currency:'CNY',qty:1,net:350},
   {...row,id:'four',type:'单卡',stage:'已成交',price:99,net:null},
   {...row,id:'five',type:'卡盒采购',stage:'已入账',cost:100,net:null}
 ];
 const v=F.project(F.validate(d)),t=F.cashPeriod(d);
 assert.equal(F.sales(d).length,3);assert.equal(v.a.available,3);
 assert.equal(t.paid.length,2);assert.equal(t.boxIn,350);assert.equal(t.singleIn,200);
 assert.equal(t.spent,v.spent);assert.equal(t.balance,v.balance);assert.equal(t.inflow,v.inflow);
 assert.equal(F.cashPeriod(d,'2026-05-02').inflow,200);
 assert.equal(F.cashPeriod(d,'2026-05-03').inflow,0);
 assert.equal(F.cashPeriod(d,'','2026-05-01').spent,3900);
});
