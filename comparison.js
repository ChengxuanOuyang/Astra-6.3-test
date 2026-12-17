'use strict';
const signed=n=>(n>0?'+':'')+money(n);
const percent=n=>n==null?'—':fmt(n*100,2)+'%';
const signClass=n=>n<0?'negative':n>0?'positive':'even';
const Payback=(()=>{
  let draft=null,book=null;
  function render(){
    const field=(key,label)=>`<label>${label}<input data-pb="${key}" type="number" step="0.01" min="0" inputmode="decimal"></label>`;
    return `<section class="panel payback" id="payback">
      ${title('TOTAL　全项目回本推演','<div class="pb-jump">'+btn('resetProjection','恢复默认值','adjust','plain')+btn('saveProjection','导出推演','download','plain')+'</div>')}
      <div class="pb-control"><label for="pb-qty">销售数量</label>
        <div class="pb-step"><button aria-label="减少一盒" data-step="-1">−</button><input id="pb-qty" type="number" step="1" inputmode="numeric" data-pb="qty"><span>盒</span><button aria-label="增加一盒" data-step="1">+</button></div>
        <input type="range" step="1" id="pb-range" aria-label="拖动调整销售数量">
        <div class="pb-jump"><button id="pb-stock">售完现货</button><button data-target="10">10 盒</button><button id="pb-cross">回本点</button></div>
      </div>
      <div class="pb-fields">${field('price','售价 / 盒（¥）')+field('gbp','补货价 / 盒（£）')+field('cards','新增单卡净回款（¥）')+field('rate','平台费率（%）')+field('ship','运费 / 盒（¥）')}</div>
      <div id="pb-out" aria-live="polite"></div>
      <details class="math"><summary>查看计算过程与已购库存</summary><div id="pb-math"></div></details>
    </section>`;
  }
  function curve(model){
    const {at,min,limit,result:s,threshold,received,scheduled}=model;
    const last=Math.min(limit,Math.max(min+12,Math.ceil(Math.max(s.qty,threshold||0,received+scheduled,10)*1.16/5)*5));
    const seq=new Set([min,last,s.qty,Math.min(last,received+scheduled)]);
    if(threshold!=null)seq.add(threshold);
    for(let i=min;i<last;i+=Math.ceil((last-min)/100))seq.add(i);
    const rows=[...seq].sort((a,b)=>a-b).map(at);
    const max=Math.max(0,...rows.map(x=>x.balance)),low=Math.min(0,...rows.map(x=>x.balance));
    const span=Math.max(1,max-low),X=n=>86+542*(n-min)/Math.max(1,last-min),Y=n=>28+164*(max-n)/span;
    const path=rows.map((r,i)=>(i?'L':'M')+X(r.qty)+' '+Y(r.balance)).join(' ');
    const ticks=[...new Set([min,...Array.from({length:4},(_,i)=>Math.round(min+(i+1)*(last-min)/5)),last])];
    const tip=r=>`${r.qty} 盒　投入 ${money(r.spent)}　净回款 ${money(r.receipts)}　Balance ${signed(r.balance)}`;
    const levels=[max,(max+low)/2,low].filter(n=>Math.abs(n)>span*.12);
    return `<div class="pb-plot"><div class="pb-caption"><span>全项目 Balance（¥）</span><span>虚线为回本线</span></div>
      <svg viewBox="0 0 652 236" role="img" aria-label="销售数量与累计现金结余，${tip(s)}">
      <defs><linearGradient id="pb-ink" x1="0" y1="0" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop offset="${max/span}" stop-color="#67dabb"/><stop offset="${max/span}" stop-color="#81b7ff"/></linearGradient></defs>
      ${[...levels,0].map(n=>`<path d="M86 ${Y(n)}H628" stroke="${n?'#334a66':'#edca86'}" stroke-dasharray="${n?'3 5':'7 5'}"/><text x="75" y="${Y(n)+5}" text-anchor="end">${fmt(n,0)}</text>`).join('')}
      <path d="${path}V${Y(0)}H86Z" fill="url(#pb-ink)" opacity=".10"/>
      <path d="${path}" fill="none" stroke="${max===low?'#72d8bd':'url(#pb-ink)'}" stroke-width="3.5" stroke-linejoin="round"/>
      ${ticks.map(n=>`<text x="${X(n)}" y="221" text-anchor="middle">${n}${n===last?' 盒':''}</text>`).join('')}
      ${threshold==null?'':`<circle cx="${X(threshold)}" cy="${Y(at(threshold).balance)}" r="5" fill="#efc576" stroke="#ffe2a5" stroke-width="2"/>`}
      <line x1="${X(s.qty)}" x2="${X(s.qty)}" y1="${Y(s.balance)}" y2="201" stroke="#adcaff" stroke-dasharray="3 3"/>
      <circle cx="${X(s.qty)}" cy="${Y(s.balance)}" r="7" stroke="white" stroke-width="2.5" fill="${s.balance<0?'#ec8d88':'#5cc2a3'}"/>
      <g transform="translate(${Math.max(160,Math.min(553,X(s.qty)))},${Y(s.balance)+(Y(s.balance)<53?34:-25)})"><rect x="-79" y="-16" width="158" height="29" rx="6" fill="#213954"/><text text-anchor="middle" y="4" style="fill:#fff">${s.qty} 盒 · ${signed(s.balance)}</text></g>
      ${rows.map((r,i)=>{const x=X(r.qty),left=i?(X(rows[i-1].qty)+x)/2:x-6,right=rows[i+1]?(X(rows[i+1].qty)+x)/2:x+6;
        return `<rect data-point="${r.qty}" data-tip="${tip(r)}" fill="transparent" x="${left}" y="12" width="${right-left}" height="192"/>`}).join('')}
      </svg>
      <div class="pb-caption bottom-note">${threshold==null?'当前参数下，模拟范围内无法回本':`<b>首次回本　${threshold} 盒</b><span>${threshold>min?(threshold-1)+' 盒 '+signed(at(threshold-1).balance)+'　→　':''}${threshold} 盒 ${signed(at(threshold).balance)}</span>`}</div></div>`;
  }
  function attach(root,v){
    const stock=v.a.data.at(-1).qty;
    const initial=()=>({...F.projectionDefaults(),qty:stock||F.projectionDefaults().qty});
    const stockButton=$('#pb-stock');
    stockButton.dataset.target=stock;
    stockButton.textContent='现货 '+stock+' 盒';
    const key='camelot-projection-v2-'+(globalThis.personalSeed?'offline':ledgerKey);
    if(!draft||book!==db){
      draft=initial();book=db;
      if(!demo)try{
        const saved=JSON.parse(localStorage.getItem(key));
        if(saved){
          const {stockQty,...settings}=saved;
          const follow=stockQty!==undefined?settings.qty===stockQty:settings.qty===F.projectionDefaults().qty&&db.buys.some(F.opened);
          settings.qty=follow?stock:Math.max(v.occupied,settings.qty);
          F.projection(v,settings);draft=settings
        }
      }catch{}
    }
    const fields=[...root.querySelectorAll('[data-pb]')],input=$('#pb-qty'),slider=$('#pb-range'),cross=$('#pb-cross');
    const out=$('#pb-out'),math=$('#pb-math');
    let model;
    const load=()=>fields.forEach(f=>{f.value=draft[f.dataset.pb]});
    function update(){
      const inputs=Object.fromEntries(fields.map(f=>[f.dataset.pb,f.valueAsNumber]));
      try{model=F.projection(v,inputs)}catch(e){
        out.innerHTML=`<p role="alert" class="negative">${esc(e.message)}</p>`;math.innerHTML='';cross.disabled=true;model=null;return;
      }
      draft=inputs;
      if(!demo)try{localStorage.setItem(key,JSON.stringify({...inputs,stockQty:stock}))}catch{}
      const {result:r,threshold,unit,fee,fx,min,limit,received,inTransit}=model;
      input.min=slider.min=min;input.max=limit;
      slider.max=Math.min(limit,Math.max(30,threshold==null?0:threshold+5,Math.ceil(r.qty/10)*10,received+5));slider.value=r.qty;
      root.querySelectorAll('[data-target]').forEach(b=>{b.disabled=+b.dataset.target<min;b.setAttribute('aria-pressed',+b.dataset.target===r.qty)});
      cross.disabled=threshold==null;cross.textContent=threshold==null?'未达回本点':`回本点 ${threshold} 盒`;
      const row=(label,val,cl='')=>`<tr><th>${label}</th><td class="${cl}">${val}</td></tr>`;
      out.innerHTML=`<div class="pb-summary"><table aria-label="回本推演结果"><tbody>
        ${row('销售数量',r.qty+' 盒')+row('累计投入',money(r.spent))+row('累计净回款',money(r.receipts))+
          row('回本进度',`<span class="pb-meter"><i style="width:${(r.recovery||0)*100}%"></i></span>`+percent(r.recovery))+
          row('盈利进度',percent(r.profitRatio),r.balance>0?'positive':'')+
          row('Balance',signed(r.balance),signClass(r.balance))}
        </tbody></table>${curve(model)}</div>
        <div class="pb-caption pb-cost"><span>在库可售 <b>${v.a.available} 盒</b>　需补货 <b>${r.toBuy} 盒 · ${pounds(r.gbpCost)}</b></span>
        <span>单盒净回款 <b>${money(unit)}</b>　补货后每盒净增 <b>${signed(model.marginal)}</b></span></div>`;
      math.innerHTML=`<div class="streams">${lines([['实际累计投入',v.spent],['预计新增采购',r.addedCost],['累计投入',r.spent]])}${lines([['已到账 · 两项业务',v.inflow],['在途订单预计净回款',inTransit],['新增整盒净回款',r.boxes],['新增单卡净回款',inputs.cards],['累计净回款',r.receipts]])}</div>
      ${r.gap>0?btn('fillGap','单卡净回款再增加 '+money(r.gap)+' 即可回本 · 填入试算','','compact'):''}
      <p class="fine">本轮代购 ${received} 盒，目标销量含已接 ${min} 盒。超出库存才补货，已排期的采购计入预计支出。补货按 £1 = ¥${fx} 折算。每盒售价 ${money(inputs.price)}，扣平台费 ${money(fee)}、运费 ${money(inputs.ship)}。单卡只填未来新增净额。此处不预扣包材、售后准备和批次杂费，完整批次预算见下方。</p>
      <p class="fine">Balance = 累计净回款 − 累计投入。回本进度以 100% 封顶，盈利进度为正结余 ÷ 累计投入。两者均按现金计算。调整推演不会写入账本。</p>`;
    }
    const set=n=>{input.value=Math.max(v.occupied,Math.min(+input.max||10000,n));update()};
    fields.forEach(f=>f.oninput=update);
    slider.oninput=()=>set(+slider.value);
    root.onclick=e=>{
      const el=e.target.closest('button,[data-point]');if(!el)return;
      if(el.dataset.step)set((Number.isInteger(input.valueAsNumber)?+input.value:draft.qty)+Number(el.dataset.step));
      if(el.dataset.target)set(+el.dataset.target);
      if(el.dataset.point)set(+el.dataset.point);
      if(el===cross&&model.threshold!=null)set(model.threshold);
      if(el.dataset.do==='resetProjection'){draft=initial();load();update()}
      if(model&&el.dataset.do==='fillGap'){
        root.querySelector('[data-pb=cards]').value=F.round(draft.cards+model.result.gap);update();
      }
      if(model&&el.dataset.do==='saveProjection'){
        const r=model.result;
        saveCSV('全项目回本推演',[['销售数量',r.qty],['售价 CNY',draft.price],['补货价 GBP',draft.gbp],
          ['参考汇率',model.fx],['费率 %',draft.rate],['每盒运费',draft.ship],['单卡新增净回款',draft.cards],
          ['实际投入',v.spent],['已到账',v.inflow],['补货数量',r.toBuy],['新增投入',r.addedCost],
          ['累计投入',r.spent],['累计净回款',r.receipts],['回本进度',percent(r.recovery)],
          ['盈利进度',percent(r.profitRatio)],['Balance',r.balance],['回本点（盒）',model.threshold]]);
      }
    };
    load();update();
  }
  return {render,attach};
})();
