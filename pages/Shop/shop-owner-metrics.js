(function(){
'use strict';
const M={sales:['Sales before tax','$'],billed:['Billed including tax','$'],collections:['Net collections including tax','$'],labor:['Gross labor revenue','$'],parts:['Gross parts revenue','$'],adjustments:['Fees less discounts','$'],tax:['Sales tax billed','$'],package_labor:['Prebuilt labor revenue','$'],invoices:['Invoices issued','count'],average:['Average invoice before tax','$'],new_ros:['New repair orders','count'],purchases:['Supplier bills including tax','$'],receipts:['Deliveries received','count'],received_cost:['Received stock cost before tax','$'],inspections:['Inspections completed','count'],authorizations:['Authorizations recorded','count'],billed_hours:['Hourly labor billed','hours'],planned_hours:['Prebuilt planned time','hours']};
const METRIC_COLORS={sales:'#7869a4',billed:'#7869a4',collections:'#389b91',labor:'#d96326',parts:'#4f89b0',adjustments:'#68717a',package_labor:'#b94c18'};
const COLORS=['#d96326','#4f89b0','#389b91','#7869a4','#a07639','#445967'];
const presets=()=>[
 {id:'sales',name:'Sales trend',metrics:['sales'],type:'line'},
 {id:'cash',name:'Billed vs. collected',metrics:['billed','collections'],type:'line'},
 {id:'mix',name:'Labor, parts & adjustments',metrics:['labor','parts','adjustments'],type:'stacked'},
 {id:'average',name:'Average invoice',metrics:['average'],type:'line'},
 {id:'aging',name:'Receivables aging · current',source:'aging',type:'bar'},
 {id:'workload',name:'Shop workload · current',source:'workload',type:'bar'},
 {id:'customers',name:'Top customers by sales',source:'customers',type:'bar'},
 {id:'suppliers',name:'Supplier purchases',source:'suppliers',type:'bar'},
 {id:'stock',name:'Inventory attention · current',source:'inventory',type:'bar'},
 {id:'apaging',name:'Supplier bill aging · current',source:'payable_aging',type:'bar'},
 {id:'packages',name:'Prebuilt usage',source:'packages',type:'bar'}
];
function aggregate(rows,group='day'){
 const buckets=new Map();for(const row of rows){let key=row.day;
  if(group==='month')key=key.slice(0,7);if(group==='week'){const d=new Date(key+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));key=d.toISOString().slice(0,10);}
  const b=buckets.get(key)||{label:key};for(const k of Object.keys(M))if(k!=='average')b[k]=row[k]===null||b[k]===null?null:(b[k]||0)+Number(row[k]||0);buckets.set(key,b);
 }return [...buckets.values()].map(b=>({...b,average:b.invoices?b.sales/b.invoices:null}));
}
function axisTicks(low,high,unit){
 const raw=(high-low)/4||1,power=10**Math.floor(Math.log10(raw)),fraction=raw/power;
 let step=([1,2,2.5,5,10].find(n=>n>=fraction)||10)*power;
 if(unit==='count')step=Math.max(1,Math.ceil(step));
 const lo=Math.floor(low/step)*step,hi=Math.ceil(high/step)*step;
 return Array.from({length:Math.round((hi-lo)/step)+1},(_,i)=>Number((lo+i*step).toPrecision(12)));
}
function dateLabel(label){
 if(!/^\d{4}-\d{2}(-\d{2})?$/.test(label))return label;
 return new Intl.DateTimeFormat('en-US',{timeZone:'UTC',month:'short',...(label.length===7?{year:'numeric'}:{day:'numeric'})}).format(new Date(label+(label.length===7?'-01':'')+'T12:00:00Z'));
}
function hasChartValues(series){return series.some(s=>s.values.some(v=>v!=null&&v!==0));}
function indexed(values){const base=values.find(v=>v!=null&&v!==0);return values.map(v=>base==null||v==null?null:v/base*100);}
window.shopOwnerMetricsModel={metrics:M,aggregate,indexed,presets,axisTicks,dateLabel,hasChartValues};
if(typeof document==='undefined')return;
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
const money=n=>Number(n).toLocaleString('en-US',{style:'currency',currency:'USD'});
const value=(n,unit)=>n==null?'Unavailable':unit==='$'?money(n):Number(n).toLocaleString('en-US',{maximumFractionDigits:2})+(unit==='hours'?' h':'');
function select(label,options,selected,onchange){const l=el('label',label),s=el('select');for(const [v,t] of options){const o=el('option',t);o.value=v;s.append(o);}s.value=selected;s.onchange=()=>onchange(s.value);l.append(s);return l;}
async function mount(){
 const ctx=await window.trackRightAuthReady;if(ctx.role!=='owner')return;
 await window.trackRightShopAppearanceReady;
 const root=el('section',null,'owner-metrics');root.setAttribute('aria-label','Owner metrics');const main=document.querySelector('main');if(!main)return;main.append(root);
 const simulation=new URLSearchParams(location.search).get('metrics')==='simulation';
 const navigation=el('nav',null,'metrics-navigation');navigation.setAttribute('aria-label','Dashboard view');
 const overviewButton=el('button','Shop overview'),analyticsButton=el('button','Owner analytics');navigation.append(overviewButton,analyticsButton);
 main.querySelector('.shop-dashboard-intro').after(navigation);
 // Hide only our containing workspace: existing role-controlled sections keep their own hidden state.
 const overview=el('div');for(const section of [...main.querySelectorAll('[data-dashboard-section]')])overview.append(section);navigation.after(overview);
 const pageTitle=main.querySelector('#shop-dashboard-title'),pageDescription=main.querySelector('#shop-dashboard-description');
 function showAnalytics(show){pageTitle.textContent=show?'Owner analytics':'Shop overview';pageDescription.textContent=show?'Explore shop performance and customize your charts.':'Your shop at a glance. Pick up where the work left off.';root.hidden=!show;overview.hidden=show;overviewButton.setAttribute('aria-pressed',String(!show));analyticsButton.setAttribute('aria-pressed',String(show));const url=new URL(location.href);if(show)url.searchParams.set('view','analytics');else url.searchParams.delete('view');history.replaceState(null,'',url);}
 overviewButton.onclick=()=>showAnalytics(false);analyticsButton.onclick=()=>showAnalytics(true);
 showAnalytics(simulation||new URLSearchParams(location.search).get('view')==='analytics');
 if(simulation){const banner=el('p','SIMULATED YEAR · 2025 · 1,000 repair orders. Fictitious review data; no shop records were created or changed.','metrics-simulation');const back=el('a','Return to shop analytics');back.href='shop-dashboard.html?view=analytics';banner.append(back);root.append(banner);}
 else if(!ctx.isSimulationShop&&location.hostname==='test-pilot-offline-candidate.long-shift-test.pages.dev'){const demo=el('a','Explore the full simulated shop · 1,000 ROs','metrics-demo-link');demo.href='shop-dashboard.html?view=analytics&shopSimulation=year';root.append(demo);}
 const masthead=el('div',null,'metrics-masthead');root.append(masthead);const heading=el('div',null,'metrics-heading'),titleGroup=el('div');titleGroup.append(el('p','SHOP PERFORMANCE','metrics-eyebrow'),el('h2','Owner metrics'));heading.append(titleGroup);const add=el('button','Create custom chart','metrics-primary');heading.append(add);masthead.append(heading);
 masthead.append(el('p','Choose the numbers, chart style, and layout that work for your shop. Chart preferences are saved for this user, shop, and browser.','metrics-description'));
 const key='longshift-owner-charts:v1:'+ctx.shopId+':'+ctx.user.id+(simulation?':simulation':'');
 let config={charts:presets(),columns:2},data=null,request=0,simulationData=null;
 try{const saved=JSON.parse(localStorage.getItem(key)||'null');if(saved&&Array.isArray(saved.charts)&&saved.charts.length<=24){config={columns:[1,2,3].includes(saved.columns)?saved.columns:2,charts:saved.charts.filter(c=>typeof c.name==='string'&&c.name.length<=100&&(c.source&&['aging','workload','customers','suppliers','packages','inventory','payable_aging'].includes(c.source)||Array.isArray(c.metrics)&&c.metrics.length>0&&c.metrics.length<=6&&c.metrics.every(m=>M[m])))};}}catch(e){}
 for(const c of config.charts)if(c.source&&!c.orientation)c.orientation='horizontal';
 const status=el('p','','metrics-status');status.setAttribute('role','status');
 function save(){try{localStorage.setItem(key,JSON.stringify(config));}catch(e){status.textContent='Layout changed, but browser storage could not save your preferences.';}}
 const toolbar=el('div',null,'metrics-toolbar'),now=new Date();const today=new Intl.DateTimeFormat('en-CA',{timeZone:'UTC',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
 const start=el('input'),end=el('input');start.type=end.type='date';end.value=today;const initial=new Date(today+'T12:00:00Z');initial.setUTCDate(initial.getUTCDate()-(ctx.isSimulationShop?364:29));start.value=initial.toISOString().slice(0,10);
 const range=select('Period',[['30','Last 30 days'],['90','Last 90 days'],['365','Last 365 days'],['custom','Custom dates']],ctx.isSimulationShop?'365':'30',v=>{if(v==='custom')return;const d=new Date(end.value+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-Number(v)+1);start.value=d.toISOString().slice(0,10);load();});toolbar.append(range);
 for(const [text,input] of [['From',start],['Through',end]]){const l=el('label',text);l.append(input);toolbar.append(l);input.onchange=()=>{range.querySelector('select').value='custom';};}
 const refresh=el('button','Apply dates');refresh.onclick=load;toolbar.append(refresh,select('Chart columns',[[1,'1'],[2,'2'],[3,'3']],config.columns,v=>{config.columns=Number(v);save();render();}));
 const reset=el('button','Restore standard suite');reset.onclick=()=>{if(!confirm('Replace this browser’s chart layout with the standard suite?'))return;config.charts=presets().map(c=>c.source?{...c,orientation:'horizontal'}:c);save();render();};toolbar.append(reset);masthead.append(toolbar,status);
 if(simulation){start.value='2025-01-01';end.value='2025-12-31';range.querySelector('select').value='custom';}
 const builder=el('div',null,'metrics-builder');builder.hidden=true;root.append(builder);let editing=null;let initialDates=true;
 function editChart(chart){
  editing=chart||null;builder.replaceChildren();builder.hidden=false;builder.append(el('h3',chart?'Edit chart':'Create a named chart'));
  const nameLabel=el('label','Chart name'),name=el('input');name.maxLength=100;name.value=chart?.name||'';nameLabel.append(name);builder.append(nameLabel);
  const options=el('div',null,'metrics-options'),checks=[];for(const [k,[title,unit]] of Object.entries(M)){const l=el('label'),c=el('input');c.type='checkbox';c.checked=chart?.metrics?.includes(k)||false;l.append(c,el('span',title+' · '+unit));options.append(l);checks.push([k,c]);}builder.append(options);
  let type=chart?.type||'line',group=chart?.group||'week',normalize=!!chart?.indexed;
  builder.append(select('Chart style',[['line','Line'],['area','Area'],['bar','Grouped bars'],['stacked','Stacked bars'],['table','Table']],type,v=>type=v),select('Group dates',[['day','Daily'],['week','Weekly'],['month','Monthly']],group,v=>group=v));
  const norm=el('label'),nc=el('input');nc.type='checkbox';nc.checked=normalize;nc.onchange=()=>normalize=nc.checked;norm.append(nc,el('span','Index each series to its first nonzero value (100)'));builder.append(norm);
  const error=el('p');error.setAttribute('role','status');builder.append(error);const done=el('button','Save chart','metrics-primary');done.onclick=()=>{
   const metrics=checks.filter(([,c])=>c.checked).map(([k])=>k);if(!name.value.trim()||!metrics.length||metrics.length>6){error.textContent='Name the chart and choose 1–6 metrics.';return;}
   if(new Set(metrics.map(k=>M[k][1])).size>1&&!normalize){error.textContent='Different units selected. Enable indexed comparison or keep the same unit.';return;}
   if(type==='stacked'&&(normalize||metrics.includes('average'))){error.textContent='Use grouped bars or a line for indexed values and averages.';return;}
   const next={id:chart?.id||crypto.randomUUID(),name:name.value.trim(),metrics,type,group,indexed:normalize,orientation:chart?.orientation||'vertical'};
   if(editing)config.charts[config.charts.indexOf(editing)]=next;else if(config.charts.length<24)config.charts.push(next);else {error.textContent='Use at most 24 charts.';return;}save();builder.hidden=true;render();
  };const cancel=el('button','Cancel');cancel.onclick=()=>builder.hidden=true;builder.append(done,cancel);name.focus();
 }
 add.onclick=()=>editChart();
 const kpis=el('div',null,'metrics-kpis'),grid=el('div',null,'metrics-grid');root.append(kpis,grid);
 const disclaimer=el('details',null,'metrics-disclaimer');disclaimer.append(el('summary','How to read these numbers · productivity tracking limits'),el('p','Planned time and billed hours are not technician productivity. Actual time is currently an editable repair-order total, without dated technician time entries. No efficiency ranking, utilization, or profit is inferred. Parts costs are not frozen at consumption; purchases and received-stock costs are not cost of goods sold. Collections include tax and reversals, and represent recorded payments—not bank deposits or processor payouts.'));
 root.append(el('p','Productivity tracking: planned and billed hours are not actual technician productivity. Efficiency and utilization are not calculated.','metrics-disclaimer'),disclaimer);
 const svgEl=(tag,attrs={})=>{const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));return e;};
 function draw(host,rows,series,chart){
  if(chart.type==='table')return;
  const horizontal=chart.orientation==='horizontal'&&['bar','stacked'].includes(chart.type),W=640,H=horizontal?Math.max(260,rows.length*24+75):280,L=horizontal?205:70,R=20,T=18,B=45,iw=W-L-R,ih=H-T-B;
  const svg=svgEl('svg',{viewBox:`0 0 ${W} ${H}`,role:'img','aria-label':chart.name+'; exact values in data table'});host.append(svg);
  const vals=rows.flatMap((r,i)=>series.map(s=>s.values[i]).filter(v=>v!=null)),stack=chart.type==='stacked';
  let lo=Math.min(0,...vals),hi=Math.max(0,...vals);
  if(stack){lo=Math.min(0,...rows.map((_,i)=>series.reduce((n,s)=>n+Math.min(0,s.values[i]||0),0)));hi=Math.max(0,...rows.map((_,i)=>series.reduce((n,s)=>n+Math.max(0,s.values[i]||0),0)));}
  const unit=chart.indexed?'index':series[0].unit,ticks=axisTicks(lo,hi,unit);lo=ticks[0];hi=ticks.at(-1);if(hi===lo)hi=lo+1;const scale=v=>horizontal?L+(v-lo)/(hi-lo)*iw:T+(hi-v)/(hi-lo)*ih;
  for(const v of ticks){const p=scale(v);svg.append(svgEl('line',horizontal?{x1:p,y1:T,x2:p,y2:H-B,stroke:'#dce5ea'}:{x1:L,y1:p,x2:W-R,y2:p,stroke:'#dce5ea'}));const text=svgEl('text',horizontal?{x:p,y:H-B+17,'text-anchor':'middle'}:{x:L-8,y:p+4,'text-anchor':'end'});const amount=new Intl.NumberFormat('en-US',{notation:Math.abs(v)>=1000?'compact':'standard',maximumFractionDigits:2}).format(v);text.textContent=(unit==='$'?'$':'')+amount+(unit==='hours'?' h':'');svg.append(text);}
  const step=(horizontal?ih:iw)/Math.max(rows.length,1),position=i=>(horizontal?T:L)+step*(i+.5);
  for(let i=0;i<rows.length;i++){if(!horizontal&&i%Math.max(1,Math.ceil(rows.length/6))!==0)continue;const text=svgEl('text',horizontal?{x:L-8,y:position(i)+4,'text-anchor':'end'}:{x:position(i),y:H-B+20,'text-anchor':'middle'});text.textContent=dateLabel(rows[i].label);const title=svgEl('title');title.textContent=rows[i].label;text.append(title);if(horizontal&&rows[i].label.length>31){text.setAttribute('textLength',L-16);text.setAttribute('lengthAdjust','spacingAndGlyphs');}svg.append(text);}
  if(['line','area'].includes(chart.type)){
   series.forEach((s,n)=>{let d='',segment=[];const flush=()=>{if(!segment.length)return;const path=segment.map((p,i)=>(i?'L':'M')+p.join(',')).join(' ');if(chart.type==='area'){svg.append(svgEl('path',{d:path+` L${segment.at(-1)[0]},${scale(0)} L${segment[0][0]},${scale(0)} Z`,fill:s.color||COLORS[n],opacity:.12}));}svg.append(svgEl('path',{d:path,fill:'none',stroke:s.color||COLORS[n],'stroke-width':2.5}));segment=[];};s.values.forEach((v,i)=>{if(v==null){flush();return;}segment.push([position(i),scale(v)]);const c=svgEl('circle',{cx:position(i),cy:scale(v),r:3,fill:s.color||COLORS[n]});const t=svgEl('title');t.textContent=rows[i].label+' · '+s.label+': '+value(v,chart.indexed?'index':s.unit);c.append(t);svg.append(c);});flush();});
  }else rows.forEach((r,i)=>{let positive=0,negative=0;series.forEach((s,n)=>{const v=s.values[i];if(v==null)return;let from=0,to=v;if(stack){from=v>=0?positive:negative;to=from+v;if(v>=0)positive=to;else negative=to;}const size=step*.72/(stack?1:series.length),cross=position(i)-step*.36+(stack?0:n*size);const rect=svgEl('rect',horizontal?{x:Math.min(scale(from),scale(to)),y:cross,width:Math.max(.5,Math.abs(scale(to)-scale(from))),height:Math.max(1,size-1),fill:s.color||COLORS[n]}:{x:cross,y:Math.min(scale(from),scale(to)),width:Math.max(1,size-1),height:Math.max(.5,Math.abs(scale(to)-scale(from))),fill:s.color||COLORS[n]});const title=svgEl('title');title.textContent=r.label+' · '+s.label+': '+value(v,chart.indexed?'index':s.unit);rect.append(title);svg.append(rect);});});
 }
 function render(){
  if(!data)return;grid.replaceChildren();kpis.replaceChildren();grid.style.setProperty('--metric-columns',config.columns);
  const sums=aggregate(data.daily,'month').reduce((s,r)=>{for(const k of ['sales','collections','invoices'])s[k]+=r[k];return s;},{sales:0,collections:0,invoices:0});
  for(const [label,n,href,unit] of [['Sales · before tax',sums.sales,'invoices.html','$'],['Collected · including tax',sums.collections,'invoices.html','$'],['Average invoice',sums.invoices?sums.sales/sums.invoices:null,'invoices.html','$'],['Invoices issued',sums.invoices,'invoices.html','count'],['Outstanding · current',data.balances.receivable,'net-accounts.html','$'],['Supplier bills · current',data.balances.payable,'accounts-payable.html','$']]){const a=el('a',label);a.href=simulation?'#':href;if(simulation){a.removeAttribute('href');a.setAttribute('aria-label',label+' · simulated data');}a.className='metric-kpi-'+(unit==='count'?'count':label.startsWith('Outstanding')?'receivable':label.startsWith('Supplier')?'payable':label.startsWith('Collected')?'collections':'sales');a.append(el('strong',value(n,unit)));kpis.append(a);}
  for(const [index,c] of config.charts.entries()){
   const card=el('article',null,'metric-card'),head=el('header'),actions=el('div');head.append(el('h3',c.name));
   for(const [label,fn] of [['Move up',()=>{if(index){[config.charts[index-1],config.charts[index]]=[c,config.charts[index-1]];save();render();}}],['Move down',()=>{if(index<config.charts.length-1){[config.charts[index+1],config.charts[index]]=[c,config.charts[index+1]];save();render();}}],...(!c.source?[['Edit',()=>editChart(c)]]:[]),['Remove',()=>{config.charts.splice(index,1);save();render();}]]){const b=el('button',label==='Move up'?'↑':label==='Move down'?'↓':label);b.setAttribute('aria-label',label+' '+c.name);b.onclick=fn;actions.append(b);}head.append(actions);card.append(head);
   const controls=el('div',null,'metric-controls');controls.append(select('View',[['line','Line'],['area','Area'],['bar','Bars'],['stacked','Stacked bars'],['table','Table']].filter(([v])=>!(v==='stacked'&&(c.indexed||c.metrics?.includes('average')))),c.type,v=>{c.type=v;save();render();}));
   if(!c.source)controls.append(select('Group',[['day','Daily'],['week','Weekly'],['month','Monthly']],c.group||'week',v=>{c.group=v;save();render();}));
   if(['bar','stacked'].includes(c.type))controls.append(select('Orientation',[['vertical','Vertical'],['horizontal','Horizontal']],c.orientation||'vertical',v=>{c.orientation=v;save();render();}));card.append(controls);
   const rows=c.source?(data[c.source]||[]):aggregate(data.daily,c.group||'week');
   const series=c.source?[{label:c.name,unit:['workload','packages','inventory'].includes(c.source)?'count':'$',values:rows.map(r=>r.value)}]:c.metrics.map(k=>({label:M[k][0],unit:M[k][1],color:METRIC_COLORS[k],values:rows.map(r=>r[k])}));if(c.indexed)series.forEach(s=>s.values=indexed(s.values));
   if(c.source&&['workload','aging','inventory','payable_aging'].includes(c.source))card.append(el('small','Current snapshot · independent of selected dates'));
   if(c.indexed)card.append(el('small','Indexed: first nonzero = 100'));

   const legend=el('div',null,'metric-legend');series.forEach((s,i)=>{const label=el('span',s.label);label.style.setProperty('--series',s.color||COLORS[i]);legend.append(label);});card.append(legend);if(c.type==='stacked'&&c.metrics?.some(k=>!['labor','parts','adjustments'].includes(k)))card.append(el('small','Selected metrics may overlap. Stacking them does not represent additional sales.'));
   if(!hasChartValues(series)){card.classList.add('metric-card-empty');card.append(el('p',series.some(s=>s.values.some(v=>v===null))?'No measurable activity for this view. Missing values remain unavailable.':'No activity for this view.','metric-empty'));}
   else {const graph=el('div',null,'metric-chart');card.append(graph);draw(graph,rows,series,c);}
   const details=el('details');details.open=c.type==='table';details.append(el('summary','View exact values'));const wrap=el('div',null,'metric-table'),table=el('table'),tr=el('tr');tr.append(el('th',c.source?'Category':'Period'));series.forEach(s=>tr.append(el('th',s.label+(c.indexed?' · index':''))));const thead=el('thead');thead.append(tr);table.append(thead);const tbody=el('tbody');rows.forEach((r,i)=>{const row=el('tr');row.append(el('th',r.label));series.forEach(s=>row.append(el('td',value(s.values[i],c.indexed?'index':s.unit))));tbody.append(row);});table.append(tbody);wrap.append(table);details.append(wrap);card.append(details);
   const sources=new Map();
   if(c.source){const inventory=c.source==='inventory',ap=['suppliers','payable_aging'].includes(c.source),ro=c.source==='workload',packages=c.source==='packages';sources.set(inventory?'inventory.html':ap?'accounts-payable.html':ro?'repair-orders.html':packages?'prebuilt-jobs.html':'invoices.html',inventory?'Inventory':ap?'Supplier bills':ro?'Repair orders':packages?'Prebuilt catalog':'Invoices');}
   else for(const metric of c.metrics){const ap=metric==='purchases',inventory=['receipts','received_cost'].includes(metric),ro=['new_ros','authorizations','inspections'].includes(metric);sources.set(ap?'accounts-payable.html':inventory?'inventory.html':ro?'repair-orders.html':'invoices.html',ap?'Supplier bills':inventory?'Inventory & receiving':ro?'Repair orders':'Invoices');}
   if(!simulation)for(const [href,title] of sources){const a=el('a','Open '+title.toLowerCase()+' (full list)','metric-source');a.href=href;card.append(a);}
   grid.append(card);
  }
 }
 async function load(){
  const id=++request;refresh.disabled=true;status.textContent='Loading shop metrics…';kpis.replaceChildren();grid.replaceChildren();
  try{if(!start.value||!end.value||end.value<start.value)throw new Error('Choose a valid date range.');
   let r;if(simulation){if(!simulationData){const response=await fetch('./shop-owner-metrics-simulation.json');if(!response.ok)throw new Error('Simulated year could not load');simulationData=await response.json();}if(start.value<'2025-01-01'||end.value>'2025-12-31')throw new Error('Simulated records cover January–December 2025.');r={data:{...simulationData,start:start.value,end:end.value,daily:simulationData.daily.filter(d=>d.day>=start.value&&d.day<=end.value),customers:[],suppliers:[],packages:[]}};for(const field of ['customers','suppliers','packages']){const groups=new Map();for(const row of simulationData.period_categories[field])if(row.day>=start.value&&row.day<=end.value)groups.set(row.label,(groups.get(row.label)||0)+row.value);r.data[field]=[...groups].map(([label,value])=>({label,value})).sort((a,b)=>b.value-a.value).slice(0,10);}}else r=await window.trackRightSupabase.rpc('shop_owner_metrics',{p_shop:ctx.shopId,p_start:start.value,p_end:end.value});if(r.error)throw r.error;if(id!==request)return;data=r.data;if(initialDates&&!simulation){initialDates=false;if(data.today!==end.value&&range.querySelector('select').value!=='custom'){end.value=data.today;const d=new Date(data.today+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-Number(range.querySelector('select').value)+1);start.value=d.toISOString().slice(0,10);return load();}}status.textContent=(simulation?'Simulated 2025 · snapshots as of December 31, 2025. ':'')+`${data.start.slice(0,4)!==data.end.slice(0,4)?data.start.slice(0,4)+" ":""}${dateLabel(data.start)} – ${data.start.slice(0,4)!==data.end.slice(0,4)?data.end.slice(0,4)+" ":""}${dateLabel(data.end)} · Updated ${new Date(data.as_of).toLocaleString()} · ${data.timezone}. ${data.quality.invoice_date_fallbacks} invoices use creation-date fallback; ${data.quality.legacy_payments} legacy payment records; ${data.quality.missing_revenue_breakdowns} invoices lack a revenue breakdown. Sales exclude drafts. Labor/parts are gross; fees less discounts reconcile net sales.`;render();}catch(e){if(id===request){data=null;status.textContent='Metrics unavailable: '+e.message;}}finally{if(id===request)refresh.disabled=false;}
 }
 await load();
}
mount().catch(e=>console.error('Owner metrics unavailable',e));
})();
