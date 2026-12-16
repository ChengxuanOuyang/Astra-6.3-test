'use strict';
// 仅存界面参数，不向实账写入采购、订单或收款。
const Payback=(()=>{
 const memory=new Map();
 const key=()=>`camelot-comparison-v1-${demo?'demo':globalThis.personalSeed?'private':'public'}`;
 const defaults=v=>{
   const x=F.comparisonDefaults();
   x.A=Math.max(x.A,v.occupied);x.B=Math.max(x.B,v.occupied);
   return x;
 };
 function read(v){
   const x=defaults(v);
   try{
     const stored=memory.get(key())||(!demo&&JSON.parse(localStorage.getItem(key())));
     if(!stored)return x;
     const y=Object.fromEntries(Object.keys(x).map(k=>[k,stored[k]??x[k]]));
     for(const k of ['A','B'])y[k]=Math.max(y[k],v.occupied);
     F.compareRecovery(v,y);return y;
   }catch{return x}
 }
 function remember(x){
   memory.set(key(),x);
   if(!demo)try{localStorage.setItem(key(),JSON.stringify(x))}catch{}
 }
 function boxPanel(k){
   return `<article data-case="${k}" aria-label="方案 ${k}">
    <div class="pb-top">
     <b><i>${k}</i>预计售出</b>
     <div class="pb-step">
      <button type="button" data-shift="-1" aria-label="方案 ${k} 减一盒">−</button>
      <label><input type="number" inputmode="numeric" step="1" id="pb-${k}" data-param="${k}" min="0" max="10000" aria-label="方案 ${k} 预计销售盒数" required> 盒</label>
      <button type="button" data-shift="1" aria-label="方案 ${k} 加一盒">＋</button>
     </div>
    </div>
    <div class="pb-stats">
     <div class="pb-dial" role="img">
      <svg viewBox="0 0 120 120" aria-hidden="true" fill="none">
       <circle r="57" cx="60" cy="60" pathLength="180" stroke-dasharray="0.5 2.5" stroke-width="2.8" stroke="currentColor" opacity=".6"/>
       <circle r="49" cx="60" cy="60" stroke-width="6" stroke="#293c58"/>
       <circle class="pb-fill" r="49" cx="60" cy="60" pathLength="100" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-dasharray="100" stroke-dashoffset="100" transform="rotate(-90 60 60)"/>
      </svg>
      <div><b data-value="rate"></b><small>回本进度</small></div>
     </div>
     <div class="pb-balance" aria-live="polite" aria-atomic="true">
      <small data-value="status"></small>
      <strong data-value="balance"></strong>
      <span data-value="purchase"></span>
     </div>
    </div>
    <dl>${[['boxes','新增整盒净回款'],['receipts','预计累计净回款'],['spent','预计累计投入']].map(([name,label])=>`<div><dt>${label}</dt><dd data-value="${name}"></dd></div>`).join('')}</dl>
    <button class="pb-match" type="button" data-match="${k}"></button>
   </article>`;
 }
 function render(){
   const field=(k,label,unit,max=1e6,min=0)=>`<label>${label}<span><i>${unit}</i><input type="number" inputmode="decimal" id="pb-${k}" data-param="${k}" min="${min}" max="${max}" step=".01" required></span></label>`;
   return `<section class="panel payback" id="payback" aria-label="回本推演">
     ${title('回本推演 · 销量对比',`<div class="pb-actions"><button type="button" class="plain" data-reset>恢复默认</button><button type="button" class="compact" data-csv>${ic('download')}导出对比</button></div>`)}
     <div class="pb-fields">
      ${field('price','每盒售价','¥',1e7,.01)}
      ${field('gbp','每盒采购价','£',1e6,.01)}
      ${field('rate','平台费率','%',100)}
      ${field('ship','每盒运费','¥')}
      ${field('cards','预计新增单卡净回款','¥',1e9)}
     </div>
     <div class="pb-basis"></div>
     <p role="alert" class="pb-error"></p>
     <div class="pb-pair">${boxPanel('A')}${boxPanel('B')}</div>
     <div class="pb-compare" aria-live="polite"></div>
     <details class="math"><summary>查看计算明细与假设</summary>
      <div class="pb-detail"></div>
      <p class="fine">销量含本轮已接订单，已结算的金额和已入库的成本沿用实账。待结订单按实际应收扣未付运费估算，售后中的未结订单暂不预估收入。已安排的采购按模拟进价计入，超过现货和排期的部分按需补货。<br>新增单卡净回款仅填预计未来还能收回的金额，两组共用这笔假设。回本进度按预计累计净回款除以预计累计投入计算。只从模拟售价中扣平台费和运费。下方整轮预算另计包装、售后及杂费。推演设置只保存在本机，不更改实账。</p>
     </details>
   </section>`;
 }
 function rows(v,x,r){
   const pair=(label,fn)=>[label,fn(r.A),fn(r.B)];
   const both=(label,n)=>[label,n,n];
   return [['项目','方案 A','方案 B'],pair('本轮销量（盒）',s=>s.qty),
     both('本轮已接单（盒）',v.occupied),both('本轮已入库（盒）',r.received),both('已排期待购（盒）',r.scheduled),
     pair('排期以外补购（盒）',s=>s.extra),both('模拟采购单价（£）',x.gbp),both('人民币 / 英镑',r.fx),
     pair('待购货款（£）',s=>s.gbpCost),pair('待购货款（¥）',s=>s.addedCost),both('累计已支出（¥）',v.spent),
     pair('预计累计投入（¥）',s=>s.spent),both('模拟售价（¥）',x.price),both('平台费率（%）',x.rate),
     both('每盒扣费（¥）',r.fee),both('每盒运费（¥）',x.ship),both('每盒净回款（¥）',r.unit),
     both('已有净回款（¥）',v.inflow),both('在途订单预计净回款（¥）',r.inTransit),
     pair('新增销量（盒）',s=>s.future),pair('新增整盒净回款（¥）',s=>s.boxes),
     both('新增单卡净回款（¥）',x.cards),pair('预计累计净回款（¥）',s=>s.receipts),
     pair('回本进度',s=>pct(s.recovery)),pair('回本缺口（¥）',s=>s.gap),pair('回本后结余（¥）',s=>Math.max(0,s.balance))];
 }
 const pct=n=>n===null?'—':fmt(n*100,2)+'%';
 function attach(root,v){
   const el=s=>root.querySelector(s),input=k=>el(`#pb-${k}`);
   const controls=[...root.querySelectorAll('input')];
   const details=el('details'),csv=el('[data-csv]');
   let x,r;
   function breakdown(){
     if(!r||!details.open)return;
     const [head,...data]=rows(v,x,r);
     el('.pb-detail').innerHTML=table(head,data.map(row=>row.map(n=>typeof n==='number'?fmt(n,row[0]==='人民币 / 英镑'?Math.max(3,String(n).split('.')[1]?.length||0):Number.isInteger(n)?0:2):esc(n))));
   }
   function draw(k){
     const card=el(`[data-case="${k}"]`),s=r[k],done=s.balance>=0;
     const set=(name,value)=>card.querySelector(`[data-value="${name}"]`).textContent=value;
     card.classList.toggle('pb-done',done);
     const arc=card.querySelector('.pb-fill'),percent=Math.min(100,Math.max(0,(s.recovery??0)*100));
     arc.style.strokeDashoffset=String(100-percent);
     arc.style.opacity=percent>0?'1':'0';
     card.querySelector('.pb-dial').setAttribute('aria-label',`方案 ${k} 回本进度 ${pct(s.recovery)}`);
     card.querySelector('[data-shift="-1"]').disabled=s.qty<=v.occupied;
     card.querySelector('[data-shift="1"]').disabled=s.qty>=10000;
     const label=pct(s.recovery);
     set('rate',label);
     card.querySelector('[data-value="rate"]').style.fontSize=Math.min(15,106/label.length)+'cqw';
     set('status',s.balance<0?'距离回本还差':s.balance>0?'回本后结余':'已回本 · 收支平衡');
     set('balance',money(Math.abs(s.balance)));set('purchase',s.toBuy?`还需购入 ${s.toBuy} 盒 · ${pounds(s.gbpCost)}`:'现有库存足够');
     for(const name of ['boxes','receipts','spent'])set(name,money(s[name]));
     const match=card.querySelector('[data-match]');
     match.textContent=s.requiredCards?(x.cards===s.requiredCards?'已填入回本所需金额':`填入回本所需金额 ${money(s.requiredCards)}　↗`):'无需额外单卡回款';
     match.disabled=!s.requiredCards||x.cards===s.requiredCards||s.requiredCards>1e9;
     match.title='将新增单卡净回款设为本方案的回本门槛，两组同步更新';
   }
   function update(save=true){
     x=Object.fromEntries(controls.map(t=>[t.dataset.param,t.valueAsNumber]));
     for(const t of controls)t.setAttribute('aria-invalid',String(!t.validity.valid));
     try{r=F.compareRecovery(v,x)}catch(e){
       r=null;csv.disabled=true;el('.pb-error').textContent=e.message;
       root.classList.add('pb-invalid');return;
     }
     csv.disabled=false;root.classList.remove('pb-invalid');el('.pb-error').textContent='';
     if(save)remember(x);
     el('.pb-basis').innerHTML=`<span>每盒净回款 <b>${money(r.unit)}</b>　扣费 ${money(r.fee)} · 运费 ${money(x.ship)}</span><span>已入库 ${r.received} 盒 · 已排期 ${r.scheduled} 盒 · 汇率 ${r.fx}</span>`;
     draw('A');draw('B');
     const [lower,higher]=x.A<=x.B?[r.A,r.B]:[r.B,r.A];
     const gain=F.round(higher.balance-lower.balance),cost=F.round(higher.gbpCost-lower.gbpCost);
     const change=lower.balance<=0&&higher.balance<=0?(gain<0?'回本缺口扩大':'回本缺口缩小'):(gain<0?'预计现金结余减少':'预计现金结余增加');
     el('.pb-compare').innerHTML=higher.qty===lower.qty?'两组销量相同，调整任一组盒数即可比较。':
       `${ic('trend')}<span>从 ${lower.qty} 盒到 ${higher.qty} 盒，${cost?'需多投入 <b>'+pounds(cost)+'</b>':'无需再补货'}，${change} <b class="${gain<0?'danger':'good'}">${money(Math.abs(gain))}</b>。</span>`;
     breakdown();
   }
   function fill(values,save){
     for(const t of controls)t.value=values[t.dataset.param];update(save);
   }
   input('A').min=input('B').min=v.occupied;
   root.oninput=()=>update();
   details.ontoggle=breakdown;
   root.onclick=e=>{
     const button=e.target.closest('button');if(!button)return;
     const {shift,match}=button.dataset;
     if(shift){
       const field=button.closest('article').querySelector('input');
       field.value=Math.min(10000,Math.max(v.occupied,(Math.round(field.valueAsNumber)||0)+Number(shift)));update();
     }else if(button.hasAttribute('data-reset'))fill(defaults(v),true);
     else if(r&&match){input('cards').value=r[match].requiredCards;update()}
     else if(r&&button===csv)saveCSV('回本推演',rows(v,x,r));
   };
   fill(read(v),false);
 }
 return {render,attach};
})();
