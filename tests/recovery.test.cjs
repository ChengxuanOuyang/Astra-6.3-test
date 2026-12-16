const test=require('node:test'),assert=require('node:assert/strict');
const F=require('../finance.js');
// 独立构造的教学数字。期初两盒已包含在总采购中。
function fresh(){
 const d=F.defaults();
 Object.assign(d.plan,{qty:6,gbp:50,fx:10,price:650,fixed:60,ship:10,pack:0,loss:0,rate:0});
 const base={price:null,cost:null,net:null,extra:null,currency:'GBP',type:'卡盒采购',basis:'卡盒采购',name:'测试',stage:'待补录',channel:'测试'};
 d.journal=[
   {...base,id:'A',cost:500},
   {...base,id:'B',type:'整盒存量',qty:2,stage:'持有中'},
   {...base,id:'C',type:'整盒成交',net:600,currency:'CNY',stage:'已结算'},
   {...base,id:'D',type:'单卡汇总',net:20,stage:'已结算',basis:'拆盒分摊'},
   {...base,id:'E',type:'单卡',price:80,stage:'已成交',basis:'拆盒分摊'}];
 return F.validate(d);
}
const buy=(qty=4)=>({date:'2026-10-01',id:'BUY',channel:'TEST',gbp:50,fx:10,extra:0,qty});
const order=(qty=1)=>({date:'2026-10-02T10:00',id:'SELL',channel:'TEST',buyer:'T',number:'01',source:'自然',price:650,qty,paid:'2026-10-02T11:00',shipped:'2026-10-02T12:00',delivered:'2026-10-02T13:00',settled:'2026-10-02T14:00',received:650*qty,fee:0,refund:0,delivery:10*qty,issue:'正常'});
test('期初含在总采购中，只有补货占用新现金',()=>{
 const d=fresh(),v=F.project(d);
 assert.equal(v.stockGBP,500);assert.equal(v.a.available,2);assert.equal(v.b.addGBP,200);
 assert.equal(v.spent,5000);assert.equal(v.inflow,800);assert.equal(v.pendingGross,800);
 assert.equal(v.balance,-4200);assert.equal(v.additional,1780);assert.equal(v.after,-2420);
 assert.equal(v.b.profit,780);assert.equal(v.cycles,4);
 d.buys.push(buy(1));const next=F.project(F.validate(d));
 assert.equal(next.stockGBP,550);assert.equal(next.b.need,3);assert.equal(next.after,v.after);
});
test('旧盒成本待核时允许销售，补成本只改利润不改现金',()=>{
 const d=fresh();d.orders.push(order());
 const before=F.project(F.validate(d));assert.equal(before.a.available,1);assert.equal(before.a.profit,null);
 assert.equal(before.a.netCash,640);assert.equal(before.after,-2420);
 d.journal[1].cost=90;
 const v=F.project(F.validate(d));assert.equal(v.a.profit,190);assert.equal(v.after,before.after);
 assert.equal(v.b.profit,880);d.orders[0]=order(3);assert.throws(()=>F.validate(d));
});
test('待核成交、拆盒分摊和外购单卡现金分开',()=>{
 const d=fresh();Object.assign(d.journal[4],{cost:10,extra:1,net:75,stage:'已结算'});
 const v=F.project(d);assert.equal(v.inflow,1550);assert.equal(v.pendingGross,0);assert.equal(v.singleOut,10);
 d.journal[4].basis='收卡';assert.equal(F.project(d).singleOut,110);
 d.journal[4].stage='已转明细';assert.equal(F.project(d).balance,-4200);
});
test('在途订单和已付运包不重复预测，期间支出占用杂费预算',()=>{
 const d=fresh();d.orders.push({...order(),settled:'',received:null});
 d.costs.push({id:'POST',date:'2026-10-01',kind:'其他',channel:'TEST',amount:30});
 const v=F.project(F.validate(d));assert.equal(v.after,-2420);assert.equal(v.fixedLeft,30);assert.equal(v.inflow,800);
 d.orders[0].shipped='';d.orders[0].delivered='';assert.equal(F.project(F.validate(d)).after,v.after);
});
test('每轮净贡献可正可负，缺周期时不猜天数',()=>{
 const d=fresh();assert.equal(F.project(d).days,null);
 d.plan.cycleDays=21;d.plan.singleFlow=40;assert.equal(F.project(d).days,63);
 d.plan.singleFlow=-780;assert.equal(F.project(d).cycles,null);assert.equal(F.project(d).days,null);
 d.plan.cycleDays=0;assert.throws(()=>F.validate(d));
});
test('结转要实际售完且对账，下一轮价格不改历史利润',()=>{
 const d=fresh();d.journal[1].cost=100;d.buys.push(buy());assert.throws(()=>F.closeBatch(d,'2026-10-03'));
 d.orders.push(order(6));const old=F.report(d);
 const next=F.closeBatch(d,'2026-10-03'),v=F.project(next);
 assert.equal(v.a.profit,840);assert.equal(v.b.need,6);assert.equal(v.b.old.qty,0);assert.equal(v.occupied,0);
 assert.equal(v.a.netCash,old.netCash);assert.equal(v.balance,F.project(d).balance);
 next.buys.push({...buy(1),id:'NEW',gbp:60,date:'2026-10-05'});
 const saved=F.report(F.validate(JSON.parse(JSON.stringify(next))));
 assert.equal(saved.unit,600);assert.equal(saved.available,1);assert.equal(saved.profit,old.profit);
 assert.equal(saved.costOf(next.orders[0]),3000);
 next.rounds[0].ids.push('SELL');assert.throws(()=>F.validate(next));
});
test('已归入整数盒的成本不可再分摊给卡片',()=>{
 const d=fresh();d.journal[1].cost=100;d.journal[4].cost=401;assert.throws(()=>F.validate(d));
});
test('结转后调整参考汇率不重估已结转的期初成本',()=>{
 const d=fresh();d.journal[1].cost=100;d.orders.push(order(2));
 const old=F.report(d),next=F.closeBatch(d,'2026-10-03');
 next.plan.fx=12;const a=F.report(F.validate(next));
 assert.equal(a.profit,old.profit);assert.equal(a.cogs,a.goodsCost);
});
test('合单按张计量，到账增量只结一次，保留原有预算及履约状态',()=>{
 const d=fresh(),card=d.journal[4];
 Object.assign(card,{qty:2,deliveryState:'待发货'});
 const delta={key:'test-paid',settlements:[{id:card.id,currency:'GBP',net:58}]};
 const next=F.mergeChanges(d,delta),summary=F.cards(next.journal)[0];
 assert.equal(summary.sold,2);assert.equal(summary.net,78);assert.equal(summary.profit,null);
 assert.equal(next.plan.price,650);assert.equal(next.journal[4].deliveryState,'待发货');
 assert.equal(F.project(next).inflow,1380);assert.equal(F.project(next).pendingGross,0);
 assert.equal(F.mergeChanges(next,delta),next);
 assert.equal(F.mergeChanges(next,{key:'test-repeat',settlements:[{id:card.id,currency:'GBP',net:55}]}).journal[4].net,58);
});
test('待购计划在按小票入库时分次核销，保留无关采购',()=>{
 const d=fresh();
 const next=F.mergeChanges(d,{key:'test-plan',purchasePlans:[{id:'plan1',name:'样品',date:'2026-10-01',qty:2}]});
 assert.equal(F.project(next).spent,F.project(d).spent);assert.equal(F.report(next).available,2);
 next.buys.push(buy(1));assert.equal(F.pendingPlans(next)[0].remaining,2);
 next.buys.push({...buy(1),id:'plan-part',planId:'plan1'});assert.equal(F.pendingPlans(next)[0].remaining,1);
 next.buys.push({...buy(1),id:'plan-rest',planId:'plan1'});assert.deepEqual(F.pendingPlans(next),[]);
 assert.equal(F.report(F.validate(next)).available,5);
});
test('排期货款先占用采购预算，分次按实价抵减并保留未排期目标',()=>{
 const d=fresh(),schedule={id:'schedule',date:'2026-10-03',name:'样品',qty:2};
 const previous={key:'first',purchasePlans:[schedule]};
 const patch={key:'next',previous,planEstimates:[{id:schedule.id,gbp:57}],
   settlements:[{id:'E',currency:'GBP',net:76}]};
 const updated=F.mergeChanges(d,patch),a=F.project(updated);
 assert.equal(a.inflow,1560);assert.equal(a.pendingGross,0);assert.equal(a.stockGBP,500);
 assert.equal(a.b.scheduledGBP,114);assert.equal(a.b.addGBP,214);assert.equal(a.plannedSpend,6140);
 assert.equal(a.b.unscheduled,2);assert.equal(a.a.available,2);assert.equal(a.plannedBalance,-4580);
 assert.deepEqual(F.mergeChanges(F.mergeChanges(d,previous),patch),updated);
 assert.equal(F.mergeChanges(updated,patch),updated);
 updated.buys.push({...buy(1),planId:schedule.id,gbp:53});
 const b=F.project(F.validate(updated));assert.equal(b.stockGBP,553);assert.equal(b.b.scheduledGBP,57);
 assert.equal(b.plannedSpend,6100);assert.equal(b.b.addGBP,157);assert.equal(b.after,a.after+40);
 updated.buys.push({...buy(1),id:'rest',planId:schedule.id,gbp:57});
 const c=F.project(F.validate(updated));assert.equal(c.spent,b.plannedSpend);assert.equal(c.b.scheduledGBP,0);
 assert.equal(c.b.addGBP,100);assert.equal(c.after,b.after);
 assert.throws(()=>F.validate({...updated,purchasePlans:[{...schedule,gbp:-2}]}));
});
test('增量更新不恢复已取消计划，不覆盖手动预估价或复核备注',()=>{
 const previous={key:'base',purchasePlans:[{id:'S',name:'计划',qty:1,date:'2026-10-05'}]};
 const next=F.mergeChanges(fresh(),previous);next.purchasePlans[0].gbp=45;
 next.journal[4].note='已补充';
 const paid={key:'paid',previous,planEstimates:[{id:'S',gbp:55}],settlements:[{id:'E',currency:'GBP',net:77,originalNote:'待补',note:'已核实'}]};
 const result=F.mergeChanges(next,paid);
 assert.equal(result.journal[4].note,'已补充');assert.equal(F.project(result).b.scheduledGBP,45);
 assert.equal(F.project(F.mergeChanges({...next,purchasePlans:[]},paid)).b.scheduledGBP,0);
});
