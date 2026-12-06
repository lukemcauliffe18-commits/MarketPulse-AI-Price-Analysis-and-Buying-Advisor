'use strict';
// Personal decision tools. No extra APIs or AI-key requirements. All prices are
// sourced from the existing /api/catalog response and measured in published units.
(() => {
  const KEY='marketpulse-shopping-list-v2', WATCH='marketpulse-watchlist-v2', BUDGET='marketpulse-budget-v2';
  const $=id=>document.getElementById(id);
  const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money=n=>Number(n).toLocaleString('en-US',{style:'currency',currency:'USD'});
  const percent=n=>`${n>0?'+':''}${Number(n).toFixed(2)}%`;
  const get=(key,fallback)=>{try{const v=JSON.parse(localStorage.getItem(key));return v??fallback}catch{return fallback}};
  const put=(key,v)=>{try{localStorage.setItem(key,JSON.stringify(v))}catch{}};
  const rows=()=>state.items.filter(x=>x.status==='ok'&&x.analysis);
  const priced=()=>rows().filter(x=>x.kind==='price');
  const find=id=>rows().find(x=>x.id===id);
  const label=i=>i.analysis.direction==='UP'?'BUY SOONER IF NEEDED':i.analysis.direction==='DOWN'?'WAIT IF FLEXIBLE':'BUY AS NEEDED';
  let list=get(KEY,[]).filter(x=>x&&typeof x.id==='string'&&Number.isFinite(Number(x.qty))&&Number(x.qty)>0);
  let watch=get(WATCH,[]).filter(x=>typeof x==='string');
  const stores=()=>{put(KEY,list);put(WATCH,watch)};
  function plainItem(i){return `${i.name}: ${money(i.analysis.current)} ${i.unitLabel}; ${label(i)}. Estimated ${money(i.analysis.predicted)} by ${longDate(i.analysis.forecastDate)} (${percent(i.analysis.changePct)}). Latest published ${i.analysis.latest.date.slice(0,7)}.`}
  function info(i){const a=i.analysis;return `${label(i)} · projected ${percent(a.changePct)} by ${longDate(a.forecastDate)}. ${a.highUncertainty?'Forecast is uncertain;':'Forecast direction is based on a damped trend;'} the value is a national monthly ${i.kind==='price'?'average':'index'}, not a checkout quote.`}
  function setOptions(){const select=$('listItem'), w=$('watchItem');const old=select.value, oldw=w.value;
    select.innerHTML=priced().map(i=>`<option value="${safe(i.id)}">${safe(i.name)} (${safe(i.unitLabel)})</option>`).join('');
    w.innerHTML=rows().map(i=>`<option value="${safe(i.id)}">${safe(i.name)} ${i.kind==='index'?'(index)':''}</option>`).join('');
    if(priced().some(i=>i.id===old))select.value=old;if(rows().some(i=>i.id===oldw))w.value=oldw;
  }
  function listItem(id,qty){if(!find(id)||find(id).kind!=='price')return;const n=Number(qty);if(!Number.isFinite(n)||n<=0||n>100000)return;let e=list.find(x=>x.id===id);if(e)e.qty=Math.min(100000,Number(e.qty)+n);else list.push({id,qty:n});stores();renderList()}
  function renderList(){
    const container=$('shoppingRows');$('listCount').textContent=`${list.length} ${list.length===1?'item':'items'}`;
    if(!list.length){container.innerHTML='<div class="list-empty"><span>🛒</span><h4>Your shopping list starts here.</h4><p>Choose an item above to compare today’s estimated cost with its forecast price.</p></div>'}
    else container.innerHTML=list.map(x=>{const i=find(x.id);if(!i)return `<div class="shopping-row missing"><div><b>${safe(x.id)}</b><small>Price data not loaded</small></div><button data-remove="${safe(x.id)}" aria-label="Remove missing item">×</button></div>`;
      const a=i.analysis,delta=x.qty*(a.predicted-a.current);return `<div class="shopping-row"><div class="shopping-name"><strong>${safe(i.emoji)} ${safe(i.name)}</strong><small>${safe(i.unitLabel)} · ${safe(info(i))}</small></div><div class="shopping-quantity"><label>QUANTITY<input data-qty="${safe(i.id)}" type="number" min="0.1" max="100000" step="0.5" value="${Number(x.qty)}"></label></div><div class="shopping-subtotal"><strong>${money(a.current*x.qty)}</strong><small>${delta<-.005?'Potential saving if waiting':delta>.005?'Possible extra cost if waiting':'No meaningful projected cost change'}: ${money(Math.abs(delta))}</small></div><button class="remove-line" type="button" data-remove="${safe(i.id)}" aria-label="Remove ${safe(i.name)}">×</button></div>`}).join('');
    let now=0,later=0,has=0;const buy=[],wait=[],steady=[];
    for(const x of list){const i=find(x.id);if(!i)continue;has++;now+=i.analysis.current*x.qty;later+=i.analysis.predicted*x.qty;const row=`${i.name} (${x.qty} ${i.unitLabel})`;if(i.analysis.direction==='UP')buy.push(row);else if(i.analysis.direction==='DOWN')wait.push(row);else steady.push(row)}
    const budget=Math.max(0,Number($('budgetAmount').value)||0);let difference=budget-now;const bar=budget?Math.min(100,now/budget*100):0;
    $('budgetResults').innerHTML=`<div class="budget-summary"><small>ESTIMATED TOTAL TODAY</small><strong>${money(now)}</strong><span>${has} priced ${has===1?'item':'items'} · excludes local sales, tax and promotions</span></div><div class="budget-meter"><div style="width:${bar}%" class="${difference<0?'over':''}"></div></div><div class="budget-remaining ${difference<0?'budget-over':''}"><b>${difference>=0?`${money(difference)} remaining`:`${money(-difference)} over your budget`}</b><small>Budget: ${money(budget)}</small></div><div class="budget-projection"><span>Estimated total at each item's forecast month</span><b>${money(later)}</b><small>${later-now<-.005?'Potential lower total if you wait on everything':later-now>.005?'Potential higher total if you wait on everything':'Similar estimated total'}: ${money(Math.abs(later-now))}. Each item may have a different forecast month.</small></div><div class="buy-priority"><h4>Your purchase plan</h4>${buy.length?`<p><b class="prio-soon">BUY SOONER IF NEEDED</b>${safe(buy.join('; '))}</p>`:''}${wait.length?`<p><b class="prio-wait">WAIT IF FLEXIBLE</b>${safe(wait.join('; '))}</p>`:''}${steady.length?`<p><b class="prio-hold">BUY AS NEEDED</b>${safe(steady.join('; '))}</p>`:''}${!has?'<p>Add available dollar-price items to get a plan.</p>':''}<small>Trends are uncertain. Perishable items should not be stockpiled solely to avoid a projected increase.</small></div>`;
  }
  function renderWatch(){const holder=$('watchRows');if(!watch.length){holder.innerHTML='<div class="watch-empty">☆ No saved indicators yet. Add one above.</div>';return}
    holder.innerHTML=watch.map(id=>{const i=find(id);if(!i)return `<div class="watch-row"><span>${safe(id)}<small>Unavailable</small></span><button data-unwatch="${safe(id)}">Remove</button></div>`;
      return `<div class="watch-row"><div><strong>${safe(i.emoji)} ${safe(i.name)}</strong><small>${safe(i.kind==='price'?money(i.analysis.current):fmt(i.analysis.current,'index'))} · ${safe(label(i))} · ${percent(i.analysis.changePct)} by ${longDate(i.analysis.forecastDate)}</small></div><div class="watch-buttons"><button data-open="${safe(i.id)}">Inspect</button><button data-unwatch="${safe(i.id)}" aria-label="Remove ${safe(i.name)}">×</button></div></div>`}).join('');
  }
  function renderCalendar(){const filter=$('calendarFilter').value;let list=rows().filter(i=>filter==='all'||(filter==='up'&&i.analysis.direction==='UP')||(filter==='down'&&i.analysis.direction==='DOWN')||(filter==='stable'&&i.analysis.direction==='STABLE'));
    list.sort((a,b)=>a.analysis.forecastDate.localeCompare(b.analysis.forecastDate)||Math.abs(b.analysis.changePct)-Math.abs(a.analysis.changePct));
    const buckets=new Map();for(const i of list){const key=i.analysis.forecastDate.slice(0,7);if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(i)}
    const html=[...buckets].map(([month,items])=>{const title=new Date(month+'-01T12:00:00Z').toLocaleDateString('en-US',{month:'long',year:'numeric',timeZone:'UTC'});return `<div class="calendar-month"><h4><span>◷</span> ${safe(title)} <small>${items.length} indicators</small></h4><div class="calendar-items">${items.slice(0,12).map(i=>`<button class="calendar-item" type="button" data-open="${safe(i.id)}"><span>${safe(i.name)}<small>${safe(label(i))} · ${longDate(i.analysis.forecastDate)}</small></span><b class="${i.analysis.direction==='UP'?'up':i.analysis.direction==='DOWN'?'down':'flat'}">${percent(i.analysis.changePct)}</b></button>`).join('')}${items.length>12?`<small>Showing the first 12 of ${items.length}; use filters to narrow the view.</small>`:''}</div></div>`}).join('');
    $('buyCalendar').innerHTML=html||'<div class="watch-empty">No matching forecast series have loaded.</div>';
  }
  function reply(question){const q=question.toLowerCase().trim();const good=rows();if(!good.length)return {title:'Official data is not available yet',body:'Use Refresh Data to load the source observations before asking for price recommendations.'};
    const text=(title,body,ids=[])=>({title,body,ids});const picks=(items)=>items.slice(0,5).map(i=>plainItem(i)).join('\n');
    if(/(my |shopping )?(list|budget|cart)/.test(q)){
      const present=list.map(x=>({i:find(x.id),q:x.qty})).filter(x=>x.i);if(!present.length)return text('Your shopping list is empty','Open My Shopping Studio and add items to get a budget and timing plan.');
      let total=present.reduce((s,x)=>s+x.i.analysis.current*x.q,0);return text('Here is your shopping plan',`Your ${present.length} entries total approximately ${money(total)} at published national average prices, before tax and regional differences.\n${present.map(x=>`${x.i.name}: ${money(x.i.analysis.current*x.q)} today for ${x.q} ${x.i.unitLabel}. ${info(x.i)}`).join('\n')}`,present.map(x=>x.i.id));
    }
    if(/(compare|versus| vs | or )/.test(' '+q+' ')){
      const named=good.filter(i=>q.includes(i.name.toLowerCase())||i.name.toLowerCase().split(/\s+/).filter(w=>w.length>=5).some(w=>q.includes(w)));
      if(named.length>=2){const [a,b]=named.slice(0,2),choice=bestForNow(a,b);return text(`Comparison: ${a.name} vs. ${b.name}`,`${choice.reason}\n${plainItem(a)}\n${plainItem(b)}\nFor a fair value decision, check whether the items meet the same need and whether their price units match.`,[a.id,b.id]);}
      return text('Compare two products','Choose two named products from the comparison section for a same-unit price verdict, forecast analysis, and similarities/differences.');
    }
    const terms=[['meat','meat'],['chicken','meat'],['beef','meat'],['poultry','meat'],['grocery','pantry'],['produce','produce'],['fruit','produce'],['milk','dairy'],['egg','dairy'],['dairy','dairy'],['gas','transport'],['fuel','transport'],['electricity','utilities'],['airline','travel'],['hotel','travel'],['travel','travel'],['clothing','clothing'],['computer','tech'],['coffee','pantry'],['beverage','drinks']];
    const cat=terms.find(([word])=>q.includes(word))?.[1];
    let pool=cat?good.filter(i=>i.category===cat):good;
    if(/(cheapest|lowest|affordable|budget|least expensive)/.test(q)){
      pool=pool.filter(i=>i.kind==='price');if(!pool.length)return text('No comparable dollar prices available','This category currently has indexes rather than retail-like dollar averages. Index levels cannot identify the cheapest product.');
      const grouped=new Map();for(const i of pool){if(!grouped.has(i.unit))grouped.set(i.unit,[]);grouped.get(i.unit).push(i)}
      const groups=[...grouped].filter(([_,a])=>a.length>1).sort((a,b)=>b[1].length-a[1].length);if(!groups.length)return text('Only one dollar-price series per unit available','We cannot rank prices with different units without a comparable quantity.');
      const [unit,options]=groups[0];options.sort((a,b)=>a.analysis.current-b.analysis.current);return text(`Lowest published average per ${unit}: ${options[0].name}`,`Among ${options.length} loaded series measured per ${unit}, ${options[0].name} has the lowest latest national average at ${money(options[0].analysis.current)}. This is a cost comparison, not proof of equal quality or store-level value.\n${picks(options.slice(0,4))}`,options.slice(0,4).map(i=>i.id));
    }
    if(/(wait|later|fall|drop|decrease|cheaper|decline)/.test(q)){
      pool=pool.filter(i=>i.analysis.direction==='DOWN').sort((a,b)=>a.analysis.changePct-b.analysis.changePct);return pool.length?text('Potential price drops — consider waiting',`These have the largest projected percentage decreases from the selected ${state.days}-day outlook. For monthly economic data, the forecast date is a month-end target, not an exact-day quote.\n${picks(pool)}`,pool.slice(0,5).map(i=>i.id)):text('No projected price drops here','No loaded indicators in this category currently have a downward projection. Try another category or the 180-day horizon.');
    }
    if(/(soon|now|buy|rise|increase|expensive|go up)/.test(q)){
      pool=pool.filter(i=>i.analysis.direction==='UP').sort((a,b)=>b.analysis.changePct-a.analysis.changePct);return pool.length?text('Items to consider buying sooner',`These have the largest projected percentage increases, which could make postponing more expensive. Buy only what you need; the model is uncertain and is not a retailer quote.\n${picks(pool)}`,pool.slice(0,5).map(i=>i.id)):text('No projected increases here','The selected data do not show upward projections in this category. That does not guarantee future prices will stay low.');
    }
    const exact=good.find(i=>q.includes(i.name.toLowerCase())||i.name.toLowerCase().split(/\s+/).filter(w=>w.length>5).some(w=>q.includes(w)));
    if(exact)return text(`Price insight: ${exact.name}`,`${plainItem(exact)}\n${info(exact)}\nOpen the complete chart and source below for more information.`,[exact.id]);
    return text('Try a more specific shopping question',`I can answer questions about the cheapest comparable products, expected increases or drops, your shopping list, and particular items. Examples: “Which meat is cheapest right now?”, “What may get cheaper?”, or “What should I buy sooner?” Current forecast window: ${state.days} days.`);
  }
  function answer(question){const out=$('askAnswer');const data=reply(question);out.innerHTML=`<span class="answer-icon">✦</span><div><strong>${safe(data.title)}</strong>${data.body.split('\n').map(p=>`<p>${safe(p)}</p>`).join('')}${data.ids?.length?`<div class="answer-actions">${data.ids.map(id=>{const i=find(id);return i?`<button type="button" data-open="${safe(id)}">Inspect ${safe(i.name)} ↗</button>`:''}).join('')}</div>`:''}<small>Based on currently loaded published U.S. data; forecasts are estimates. This is a transparent, rule-based answer tool, not a conversational LLM.</small></div>`;}
  function openItem(id){select(id);$('insights').scrollIntoView({behavior:'smooth',block:'start'})}
  function valueGuide(a,b){const target=$('valueGuide');if(!target)return;const sameUnit=a.kind==='price'&&b.kind==='price'&&a.unit===b.unit;const cheap=sameUnit?(a.analysis.current<=b.analysis.current?a:b):null;const trend=a.analysis.changePct<=b.analysis.changePct?a:b;target.innerHTML=`<div class="value-guide"><div class="value-guide-head"><span class="kicker">YOUR PRIORITY, YOUR WINNER</span><h3>Which option better fits your goal?</h3><p>A product can be cheaper today while the other has a better future trend. Pick the question that matters most.</p></div><div class="value-guide-grid"><div><span>💰</span><b>Lowest cost today</b><strong>${cheap?safe(cheap.name):'No directly comparable dollar winner'}</strong><small>${cheap?`${money(cheap.analysis.current)} ${safe(cheap.unitLabel)} national average. Choose only if the items meet the same need.`:'Different units or price indexes cannot establish a cheaper checkout choice.'}</small></div><div><span>📉</span><b>Better projected price trend</b><strong>${safe(trend.name)}</strong><small>${percent(trend.analysis.changePct)} by ${longDate(trend.analysis.forecastDate)}. A lower projected change may favor a flexible shopper, but not necessarily the better product.</small></div><div><span>🎯</span><b>Best fit for your needs</b><strong>Consider purpose and quantity</strong><small>These statistics do not measure quality, features, nutrition, brand preference, or local availability. Compare actual products before purchasing.</small></div></div></div>`}
  window.renderValueGuide=valueGuide;
  function init(){setOptions();renderList();renderWatch();renderCalendar();
    $('addList').addEventListener('click',()=>listItem($('listItem').value,$('listQty').value));
    $('budgetAmount').value=String(get(BUDGET,100));$('budgetAmount').addEventListener('input',()=>{put(BUDGET,Number($('budgetAmount').value)||0);renderList()});
    $('shoppingRows').addEventListener('click',e=>{const btn=e.target.closest('[data-remove]');if(!btn)return;list=list.filter(x=>x.id!==btn.dataset.remove);stores();renderList()});
    $('shoppingRows').addEventListener('change',e=>{const id=e.target.dataset.qty;if(!id)return;const n=Number(e.target.value);if(!Number.isFinite(n)||n<=0||n>100000){renderList();return}const row=list.find(x=>x.id===id);if(row)row.qty=n;stores();renderList()});
    $('clearList').addEventListener('click',()=>{if(!list.length||confirm('Clear every item from your shopping list?')){list=[];stores();renderList()}});
    $('copyList').addEventListener('click',async()=>{const text=['MARKETPULSE AI SHOPPING PLAN','Published U.S. national average prices; estimates, not store quotes.',`Budget: ${money(Number($('budgetAmount').value)||0)}`,...list.map(x=>{const i=find(x.id);return i?`${x.qty} ${i.unitLabel} of ${i.name}: ${money(i.analysis.current*x.qty)} today. ${info(i)}`:`${x.id}: not loaded`})].join('\n');try{await navigator.clipboard.writeText(text);$('copyFeedback').textContent='Shopping plan copied to clipboard.'}catch{$('copyFeedback').textContent='Could not copy automatically in this browser.'}});
    $('addWatch').addEventListener('click',()=>{const id=$('watchItem').value;if(!find(id)||watch.includes(id))return;watch.push(id);stores();renderWatch()});
    $('watchRows').addEventListener('click',e=>{const rm=e.target.closest('[data-unwatch]'),op=e.target.closest('[data-open]');if(rm){watch=watch.filter(x=>x!==rm.dataset.unwatch);stores();renderWatch()}else if(op)openItem(op.dataset.open)});
    $('clearWatch').addEventListener('click',()=>{if(!watch.length||confirm('Clear your saved watchlist?')){watch=[];stores();renderWatch()}});
    $('buyCalendar').addEventListener('click',e=>{const b=e.target.closest('[data-open]');if(b)openItem(b.dataset.open)});
    $('calendarFilter').addEventListener('change',renderCalendar);
    $('askForm').addEventListener('submit',e=>{e.preventDefault();answer($('askInput').value)});
    document.querySelectorAll('[data-question]').forEach(b=>b.addEventListener('click',()=>{$('askInput').value=b.dataset.question;answer(b.dataset.question)}));
    $('askAnswer').addEventListener('click',e=>{const b=e.target.closest('[data-open]');if(b)openItem(b.dataset.open)});
    document.addEventListener('click',e=>{const b=e.target.closest('[data-add-to-list],[data-add-to-watch]');if(!b)return;e.stopPropagation();if(b.dataset.addToList){listItem(b.dataset.addToList,1);$('shopping-studio').scrollIntoView({behavior:'smooth'})}else if(b.dataset.addToWatch){const id=b.dataset.addToWatch;if(!watch.includes(id))watch.push(id);stores();renderWatch();b.textContent='✓ Saved'}},true);
    window.addEventListener('marketpulse:data',()=>{setOptions();renderList();renderWatch();renderCalendar();const a=find($('compareA').value),b=find($('compareB').value);if(a&&b)valueGuide(a,b)});
  }
  init();
})();
