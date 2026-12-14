'use strict';
const markets=[
  ['2026-12-14','eBay UK','未封盒','挂牌','GBP',311.24,'https://www.ebay.co.uk/itm/840121296125','同链接展示价，抓取版本有差异，未确认成交'],
  ['2026-11-12','Fanatics London','店拆盒封','首发','GBP',220,'https://fanaticscollectibleslondon.runfair.com/en-GB/gb/2026-topps-chrome-formula-1-logofractor','首发限量，补货另核'],
  ['2026-11-15','eBay UK','未封盒','已售','GBP',282.98,'https://www.ebay.co.uk/itm/800909594788','标题为未封盒，£293 扣 £10.02 买保，未含邮费'],
  ['2026-12-10','eBay UK','未封盒','挂牌','GBP',275.10,'https://www.ebay.co.uk/itm/840121296125','未确认成交'],
  ['2026-12-10','eBay UK','标称原封','挂牌','GBP',313.27,'https://www.ebay.co.uk/itm/880117121848','实际盒封待核'],
  ['2026-12-10','Grid Cards','标称原封','缺货','GBP',399,'https://gridcards.co.uk/products/topps-f1-chrome-2026-logofractor-edition-box-new-sealed','缺货标价'],
  ['2026-12-10','Waxstat','未核实','聚合','USD',429.95,'https://www.waxstat.com/boxes/2026-topps-chrome-formula-1-f1-racing-logofractor-edition-box','报价快照']
].map(([date,channel,seal,kind,currency,price,url,note])=>({date,channel,seal,kind,currency,price,url,note}));
const links=[
 ['爱卡 LOVECARD','上海、北京门店 · 咨询寄售','https://www.lovecard.net.cn/aikashitidian'],
 ['耀卡 YourCard','上海环球港 · 门店询价','https://www.yaocard.com/'],
 ['Card Cop','伦敦 Borough Yards · 收购时段','https://thehuddlefc.com/pages/store-and-events'],
 ['Grid Cards','英国 F1 专营 · 出售或寄售','https://gridcards.co.uk/blogs/blog/consign-sell'],
 ['GETGOT 盖高','行情工具 · 自行核对整盒匹配','https://play.google.com/store/apps/details?hl=zh&id=com.mingwu.getgot'],
 ['Cardtrace','整套卡表 · 核对版本','https://cardtrace.app/checklists/f1/2026-topps-logofractor'],
 ['Waxstat','整盒跟踪 · 美元报价','https://www.waxstat.com/boxes/2026-topps-chrome-formula-1-f1-racing-logofractor-edition-box'],
 ['闲鱼','国内交易 · 核对实际成交','https://www.goofish.com/']
];
function sample(){
  const d=Finance.defaults();
  const day=i=>'2026-12-'+String(i).padStart(2,'0');
  d.buys=[{id:'B01',channel:'演示门店',date:day(1),qty:10,gbp:220,fx:8.787,extra:0,seal:'原封',note:'虚构示例'}];
  d.costs=[{id:'E01',date:day(2),kind:'广告',amount:150,channel:'闲鱼',note:'演示推广'}];
  d.orders=Array.from({length:7},(_,i)=>{
    const price=[2580,2620,2590,2650,2580,2600,2620][i],fee=price*.02;
    const t=n=>day(i+n)+'T14:30';
    return {id:'A'+i,number:'DEMO-00'+(i+1),channel:i%2?'小红书':'闲鱼',source:i%2?'自然':'广告',buyer:'会员'+(i%4+1),qty:1,price,fee,refund:0,delivery:33,issue:'正常',date:t(2),paid:t(2),shipped:i<6?t(3):'',delivered:i<5?t(4):'',settled:i<4?t(5):'',received:i<4?Finance.round(price-fee):null,review:i<3?t(6):'',note:'虚构示例'}
  });
  d.journal=[
    {id:'S01',type:'单卡',name:'示例车手 · 限编卡 01/25',channel:'卡淘',stage:'已结算',currency:'CNY',cost:350,net:500,basis:'收卡',qty:null,note:'虚构演示',extra:15,date:day(3),soldDate:day(9),price:510},
    {id:'S02',type:'单卡',name:'示例车手 · 签名卡 1/1',channel:'闲鱼',stage:'已成交',currency:'CNY',cost:null,net:null,basis:'待确认',qty:null,note:'虚构演示',extra:null,date:day(3),soldDate:day(9),price:6200}
  ];
  return Finance.validate(d);
}
