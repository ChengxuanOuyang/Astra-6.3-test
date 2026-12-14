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

