'use strict';
const http=require('node:http'), fs=require('node:fs'),path=require('node:path');
const {catalog,categories}=require('./catalog');
const {analyze}=require('./analysis');
const PORT=Number(process.env.PORT)||3000;
const CACHE_MS=10*60*1000, MAX_AGE=16*30*24*3600*1000;
const cache=new Map();
function parseCSV(csv,id){
 const lines=csv.trim().split(/\r?\n/).filter(Boolean);
 if(lines.length<3||!lines[0].includes(','))throw Error('Unexpected upstream CSV');
 const headers=lines[0].replace(/^\ufeff/,'').split(',').map(s=>s.replace(/"/g,'').trim());
 const idx=headers.findIndex(x=>x.toUpperCase()===id.toUpperCase());
 const dateIdx=headers.findIndex(x=>['DATE','OBSERVATION_DATE'].includes(x.toUpperCase()));
 if(idx<0||dateIdx<0)throw Error('Upstream CSV did not contain expected series');
 return lines.slice(1).map(line=>{const p=line.split(',');return {date:p[dateIdx],value:Number(p[idx])}}).filter(p=>/^\d{4}-\d\d-\d\d$/.test(p.date)&&Number.isFinite(p.value)&&p.value>0);
}
async function fetchSeries(item){
 const hit=cache.get(item.series);
 if(hit && Date.now()-hit.at<CACHE_MS)return {data:hit.data,cached:true};
 const abort=new AbortController(), timeout=setTimeout(()=>abort.abort(),13000);
 try{
  const url=`https://fred.stlouisfed.org/graph/fredgraph.csv?id=${encodeURIComponent(item.series)}&cosd=2023-01-01`;
  const r=await fetch(url,{headers:{'User-Agent':'MarketPulseAI-StudentProject/1.0','Accept':'text/csv'},signal:abort.signal});
  if(!r.ok)throw Error(`FRED HTTP ${r.status}`);
  const txt=await r.text();
  if(txt.length>2_000_000)throw Error('Unexpectedly large response');
  const data=parseCSV(txt,item.series);
  if(data.length<12)throw Error('Insufficient observations');
  if(Date.now()-new Date(data[data.length-1].date+'T00:00:00Z').getTime()>MAX_AGE)throw Error('Upstream series has not been updated recently');
  cache.set(item.series,{at:Date.now(),data});return {data,cached:false};
 }catch(e){if(hit && Date.now()-hit.at<7*24*3600000)return {data:hit.data,cached:true,stale:true};throw e}
 finally{clearTimeout(timeout)}
}
async function itemResult(item,days){
 try{const src=await fetchSeries(item);return {...item,status:'ok',cached:src.cached,stale:!!src.stale,analysis:analyze(src.data,days,item.kind,item.category)}}
 catch(err){return {...item,status:'unavailable',error:String(err.message||err).slice(0,130)}}
}
async function limitedMap(items,concurrency,fn){let i=0;const out=new Array(items.length);await Promise.all(Array.from({length:Math.min(items.length,concurrency)},async()=>{while(i<items.length){const idx=i++;out[idx]=await fn(items[idx]);}}));return out}
function json(res,data,status=200){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Access-Control-Allow-Origin':'*'});res.end(JSON.stringify(data))}
const base=path.join(__dirname,'public');
const fileMap={'/':'index.html','/index.html':'index.html','/style.css':'style.css','/app.js':'app.js','/extras.js':'extras.js'};
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8'};
const server=http.createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost'), route=url.pathname;
  if(route==='/api/health')return json(res,{ok:true,provider:'FRED / Bureau of Labor Statistics',now:new Date().toISOString()});
  if(route==='/api/categories')return json(res,{categories,items:catalog.map(({id,name,category,kind,unit,unitLabel,series,source,emoji})=>({id,name,category,kind,unit,unitLabel,series,source,emoji}))});
  if(route==='/api/catalog'){
    const c=url.searchParams.get('category')||'all', days=Number(url.searchParams.get('days')||90);
    if(![30,90,180].includes(days))return json(res,{error:'Invalid horizon'},400);
    if(c!=='all'&&!categories.some(x=>x.id===c))return json(res,{error:'Invalid category'},400);
    const list=c==='all'?catalog:catalog.filter(i=>i.category===c);
    return json(res,{dateFetched:new Date().toISOString(),items:await limitedMap(list,7,item=>itemResult(item,days))});
  }
  if(route.startsWith('/api/item/')){
   const id=route.split('/').pop(),item=catalog.find(i=>i.id===id);if(!item)return json(res,{error:'Unknown item'},404);
   const days=Number(url.searchParams.get('days')||90);if(![30,90,180].includes(days))return json(res,{error:'Invalid horizon'},400);
   return json(res,{dateFetched:new Date().toISOString(),item:await itemResult(item,days)});
  }
  if(!fileMap[route]){res.writeHead(404);res.end('Not found');return}
  const file=path.join(base,fileMap[route]);res.writeHead(200,{'Content-Type':mime[path.extname(file)],'Cache-Control':'no-cache'});fs.createReadStream(file).pipe(res);
 }catch(e){json(res,{error:'Internal server error',detail:String(e.message).slice(0,100)},500)}
});
if(require.main===module)server.listen(PORT,()=>console.log(`MarketPulse AI — http://localhost:${PORT}`));
module.exports={server,parseCSV,limitedMap};
