'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function mean(a){return a.reduce((s,x)=>s+x,0)/a.length}
function analyze(points, days=90, kind='price', category='pantry'){
  const valid=points.filter(x=>Number.isFinite(x.value)&&x.value>0).sort((a,b)=>a.date.localeCompare(b.date));
  if(valid.length<12)throw Error('Not enough published observations for forecasting (12 monthly observations required)');
  const vals=valid.map(x=>x.value), n=vals.length, current=vals[n-1];
  const h=clamp(Math.round(days/30),1,6);
  // Monthly indicators are forecasts for a target observation MONTH, not a precise daily checkout quote.
  const [latestYear,latestMonth]=valid[valid.length-1].date.slice(0,7).split('-').map(Number);
  const forecastMonthDate=new Date(Date.UTC(latestYear,latestMonth-1+h,1));
  const forecastMonth=forecastMonthDate.toISOString().slice(0,7);
  const forecastDate=new Date(Date.UTC(forecastMonthDate.getUTCFullYear(),forecastMonthDate.getUTCMonth()+1,0)).toISOString().slice(0,10);
  const recent=vals.slice(-Math.min(12,n));
  const x=recent.map((_,i)=>i), xm=mean(x), ym=mean(recent);
  const den=x.reduce((a,v)=>a+(v-xm)**2,0);
  const slope=x.reduce((a,v,i)=>a+(v-xm)*(recent[i]-ym),0)/den;
  // Damped trend to avoid exaggerating one-year swings. Model forecasts at monthly frequency.
  const damping=.6;
  const predicted=Math.max(0,current+slope*h*damping);
  const changePct=100*(predicted/current-1);
  const returns=recent.slice(1).map((v,i)=>(v/recent[i]-1)*100);
  const avg=mean(returns);
  const volatility=Math.sqrt(mean(returns.map(r=>(r-avg)**2)));
  const uncertaintyPct=Math.max(1.25,1.65*volatility*Math.sqrt(h));
  const low=Math.max(0,predicted*(1-uncertaintyPct/100)),high=predicted*(1+uncertaintyPct/100);
  const prev=vals[n-2], year= n>=13?vals[n-13]:null;
  const change1m=100*(current/prev-1);
  const change12m=year?100*(current/year-1):null;
  const mean12=mean(recent);
  const rangeLow=Math.min(...recent),rangeHigh=Math.max(...recent);
  const pricePosition=rangeHigh===rangeLow?.5:(current-rangeLow)/(rangeHigh-rangeLow);
  const highUncertainty=uncertaintyPct > Math.max(4,Math.abs(changePct)*2.5);
  const perishable=['produce','dairy','meat'].includes(category);
  const direction=changePct>0.15?'UP':changePct<-.15?'DOWN':'STABLE';
  const priceGapPct=100*(current/mean(recent)-1);
  const trendDescription=change1m>0.3?'increased in the latest published month':change1m<-.3?'decreased in the latest published month':'was roughly unchanged in the latest published month';
  let signal='HOLD / MONITOR',reason='The expected move is small or uncertain, so there is no clear timing advantage.';
  if(!highUncertainty && changePct>=1.5){signal=perishable?'BUY AS NEEDED':'BUY SOONER';reason=perishable?'Prices may rise, but freshness and storage matter more than stockpiling.':'The model points higher; buying sooner may avoid a future increase if you already need the item.'}
  if(!highUncertainty && changePct<=-1.5){signal='WAIT IF FLEXIBLE';reason='The model points lower; waiting may save money if the purchase is not urgent.'}
  if(highUncertainty)reason='Recent price movement is too variable relative to the expected change to make a confident timing call. If you need this now, compare current prices instead of waiting solely for the forecast.';
  // Every available item gets a directional shopping interpretation, not a fabricated high-confidence signal.
  const timingAdvice = direction==='UP'?'BUY SOONER (TENTATIVE)':direction==='DOWN'?'WAIT IF FLEXIBLE (TENTATIVE)':'BUY AS NEEDED / MONITOR';
  const adviceStrength = !highUncertainty&&Math.abs(changePct)>=1.5?'STRONGER MODEL SIGNAL':'TENTATIVE / LIMITED EDGE';
  const whyTiming = direction==='UP'?'The projected average is higher, so consider buying sooner if you already need this item.':direction==='DOWN'?'The projected average is lower, so waiting may help if your purchase is optional.':'Prices are projected to be mostly stable; choose based on your needs and today’s available price.';
  const reliability = Math.round(clamp(100-uncertaintyPct*5,20,95));
  return {latest:valid[n-1],current,previous:prev,mean12,rangeLow,rangeHigh,pricePosition,
    change1m,change12m,predicted,changePct,uncertaintyPct,low,high,volatility,reliability,
    direction,forecastDate,forecastMonth,priceGapPct,trendDescription,timingAdvice,adviceStrength,whyTiming,
    forecastMonths:h,forecastDays:days,signal,reason,highUncertainty,
    model:'Damped 12-month linear trend (60% of fitted slope), with volatility-based indicative range',
    history:valid.slice(-25),dataCount:valid.length,
    methodology:'Historical BLS observations via FRED; estimates are statistical scenarios, not guaranteed retailer prices.'};
}
module.exports={analyze};
