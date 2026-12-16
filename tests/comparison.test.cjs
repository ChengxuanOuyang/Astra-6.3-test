'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const F=require('../finance.js');
const settings={A:5,B:8,price:700,gbp:50,rate:3,ship:20,cards:0};
const simulate=(d,p={})=>F.compareRecovery(F.project(F.validate(d)),{...settings,...p});
function sample(){
 const d=F.defaults();d.plan.fx=10;
 d.buys=[{id:'base',date:'2026-05-02',channel:'示例',qty:3,gbp:47,fx:10,extra:0}];
 d.purchasePlans=[{id:'plan',date:'2026-05-03',name:'示例待购',qty:2,gbp:60}];
 d.costs=[{id:'spent',date:'2026-05-01',channel:'示例',kind:'其他',amount:2900}];
 return F.validate(d);
}
test('对比方案共用进价和运费，排期内数量不重复采购',()=>{
 const d=sample(),snapshot=JSON.stringify(d),r=simulate(d);
 assert.equal(r.unit,659);assert.equal(r.fee,21);
 assert.equal(r.A.spent,5310);assert.equal(r.A.receipts,3295);assert.equal(r.A.gap,2015);
 assert.equal(r.B.spent,6810);assert.equal(r.B.receipts,5272);assert.equal(r.B.gap,1538);
 assert.equal(r.B.recovery,5272/6810);assert.equal(r.B.extra,3);
 assert.equal(JSON.stringify(d),snapshot);
 assert.equal(simulate(d,{A:0}).A.spent,r.A.spent);
 assert.equal(simulate(d,{gbp:55}).A.spent,5410);
});
test('追加净回款可精确填平缺口，超过后呈现结余，负单盒现金也可试算',()=>{
 const d=sample(),r=simulate(d),s=simulate(d,{cards:r.B.requiredCards});
 assert.equal(s.B.balance,0);assert.equal(s.B.recovery,1);assert.equal(s.A.gap,477);
 const more=simulate(d,{cards:2000}).B;
 assert.equal(more.balance,462);assert.equal(more.gap,0);assert.ok(more.recovery>1);
 assert.equal(simulate(d,{rate:100}).unit,-20);
 assert.equal(simulate(F.defaults(),{A:0}).A.recovery,null);
});
test('采购按小票核销，已接单只按订单实际金额计一次，已付运费不重复扣',()=>{
 const d=sample(),before=simulate(d);
 d.buys.push({...d.buys[0],id:'actual',qty:1,gbp:50,planId:'plan'});
 assert.equal(simulate(d).A.balance,before.A.balance);
 d.orders=[{id:'sale',date:'2026-05-03',paid:'2026-05-03',number:'X',buyer:'样例',channel:'示例',source:'自然',qty:1,price:700,fee:21,delivery:20,refund:0,issue:'正常',received:null}];
 const active=simulate(d);assert.equal(active.A.future,4);assert.equal(active.inTransit,679-20);
 assert.equal(active.A.balance,before.A.balance);
 Object.assign(d.orders[0],{shipped:'2026-05-04',delivered:'2026-05-05'});
 assert.equal(simulate(d).B.balance,before.B.balance);
 Object.assign(d.orders[0],{received:679,settled:'2026-05-06'});
 const settled=simulate(d);assert.equal(settled.inTransit,0);assert.equal(settled.B.balance,before.B.balance);
 assert.throws(()=>simulate(d,{A:0}),/本轮/);
});
test('禁止非整数盒数、无效费率、非法价格或缺失的金额',()=>{
 for(const option of [{A:.5},{B:-1},{rate:100.2},{ship:-2},{cards:NaN},{cards:1.234},{gbp:0},{price:Infinity}]){
   assert.throws(()=>simulate(sample(),option));
 }
});
