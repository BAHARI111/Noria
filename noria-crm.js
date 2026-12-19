'use strict';
const $ = selector => document.querySelector(selector);
const icon = name => '<svg class="ico" aria-hidden="true"><use href="#i-'+name+'"/></svg>';
const count = new Intl.NumberFormat('fr-FR');
let money = new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'});
const shortDate = new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'short'});
const dateLabel = new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'long',year:'numeric'});
const weekdayLabel = new Intl.DateTimeFormat('fr-FR',{weekday:'long',day:'numeric',month:'long'});
const monthLabel = new Intl.DateTimeFormat('fr-FR',{month:'short',year:'numeric'});
const periodControl = $('#period');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const colors = ['#c6f432','#84cc16','#5f9a10','#a1a1aa'];
const tints = ['#222f08','#17171a','#2b3a0a','#1c1c20'];
const iconBackgrounds = ['#26340a','#1c1c20','#26340a','#1c1c20'];

const definitions = {
  revenue:{label:'Encaissements',tab:'Entrées',icon:'sales',caption:'Sur la période sélectionnée'},
  expense:{label:'Sorties',tab:'Sorties',icon:'sales',caption:'Sur la période sélectionnée'},
  balance:{label:'Solde disponible',icon:'sales',caption:'Toutes périodes'},
  due:{label:'Reste à recevoir',icon:'goal',caption:'Crédit client en cours'},
  clients:{label:'Fiches clients',tab:'Clients',icon:'users',caption:'Portefeuille actuel'},
  stock:{label:'Unités en stock',icon:'stock',caption:'Inventaire actuel'},

};
const overview = {
  name:'Vue d’ensemble',title:'Bonjour, Mohammed.',
  metrics:['balance','revenue','expense','due'],series:['revenue','expense','clients'],
  chart:'Activité',gauge:'Taux de règlement',mix:'Stock par catégorie'
};
const pages = {
  overview:$('#page-overview'), sales:$('#page-sales'), clients:$('#page-clients'),
  stock:$('#page-stock'), calendar:$('#page-calendar'), invoices:$('#page-invoices')
};
let series = 'revenue';
let animationID = 0;
let gaugeValue = 0;
let manualPause = false;
let pointerFrame = 0;
let selected = new Date();
let calendarDate = new Date(selected.getFullYear(),selected.getMonth(),1);
let activeProfile = null;
const sum = values => values.reduce((total,value)=>total+value,0);
const cap = (value,min,max) => Math.min(max,Math.max(min,value));
const paused = () => manualPause || reducedMotion.matches;
const amountText=cents=>money.format(cents/100);
const foldSearch=text=>text.normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('fr-FR').trim();
const crmStorageKey=(space,email)=>'noria-'+space+'-v1:'+email.trim().toLowerCase();

// Correspondance région / monnaie locale. Les montants existants conservent leur valeur numérique.
const currencies={"AD":"EUR","AE":"AED","AF":"AFN","AG":"XCD","AI":"XCD","AL":"ALL","AM":"AMD","AO":"AOA","AR":"ARS","AS":"USD","AT":"EUR","AU":"AUD","AW":"AWG","AX":"EUR","AZ":"AZN","BA":"BAM","BB":"BBD","BD":"BDT","BE":"EUR","BF":"XOF","BG":"EUR","BH":"BHD","BI":"BIF","BJ":"XOF","BL":"EUR","BM":"BMD","BN":"BND","BO":"BOB","BQ":"USD","BR":"BRL","BS":"BSD","BT":"BTN","BW":"BWP","BY":"BYN","BZ":"BZD","CA":"CAD","CC":"AUD","CD":"CDF","CF":"XAF","CG":"XAF","CH":"CHF","CI":"XOF","CK":"NZD","CL":"CLP","CM":"XAF","CN":"CNY","CO":"COP","CR":"CRC","CU":"CUP","CV":"CVE","CW":"XCG","CX":"AUD","CY":"EUR","CZ":"CZK","DE":"EUR","DJ":"DJF","DK":"DKK","DM":"XCD","DO":"DOP","DZ":"DZD","EC":"USD","EE":"EUR","EG":"EGP","ER":"ERN","ES":"EUR","ET":"ETB","FI":"EUR","FJ":"FJD","FK":"FKP","FM":"USD","FO":"DKK","FR":"EUR","GA":"XAF","GB":"GBP","GD":"XCD","GE":"GEL","GF":"EUR","GG":"GBP","GH":"GHS","GI":"GIP","GL":"DKK","GM":"GMD","GN":"GNF","GP":"EUR","GQ":"XAF","GR":"EUR","GT":"GTQ","GU":"USD","GW":"XOF","GY":"GYD","HK":"HKD","HN":"HNL","HR":"EUR","HT":"HTG","HU":"HUF","ID":"IDR","IE":"EUR","IL":"ILS","IM":"GBP","IN":"INR","IO":"USD","IQ":"IQD","IR":"IRR","IS":"ISK","IT":"EUR","JE":"GBP","JM":"JMD","JO":"JOD","JP":"JPY","KE":"KES","KG":"KGS","KH":"KHR","KI":"AUD","KM":"KMF","KN":"XCD","KP":"KPW","KR":"KRW","KW":"KWD","KY":"KYD","KZ":"KZT","LA":"LAK","LB":"LBP","LC":"XCD","LI":"CHF","LK":"LKR","LR":"LRD","LS":"LSL","LT":"EUR","LU":"EUR","LV":"EUR","LY":"LYD","MA":"MAD","MC":"EUR","MD":"MDL","ME":"EUR","MF":"EUR","MG":"MGA","MH":"USD","MK":"MKD","ML":"XOF","MM":"MMK","MN":"MNT","MO":"MOP","MP":"USD","MQ":"EUR","MR":"MRU","MS":"XCD","MT":"EUR","MU":"MUR","MV":"MVR","MW":"MWK","MX":"MXN","MY":"MYR","MZ":"MZN","NA":"NAD","NC":"XPF","NE":"XOF","NF":"AUD","NG":"NGN","NI":"NIO","NL":"EUR","NO":"NOK","NP":"NPR","NR":"AUD","NU":"NZD","NZ":"NZD","OM":"OMR","PA":"PAB","PE":"PEN","PF":"XPF","PG":"PGK","PH":"PHP","PK":"PKR","PL":"PLN","PM":"EUR","PN":"NZD","PR":"USD","PS":"ILS","PT":"EUR","PW":"USD","PY":"PYG","QA":"QAR","RE":"EUR","RO":"RON","RS":"RSD","RU":"RUB","RW":"RWF","SA":"SAR","SB":"SBD","SC":"SCR","SD":"SDG","SE":"SEK","SG":"SGD","SH":"SHP","SI":"EUR","SJ":"NOK","SK":"EUR","SL":"SLE","SM":"EUR","SN":"XOF","SO":"SOS","SR":"SRD","SS":"SSP","ST":"STN","SV":"USD","SX":"XCG","SY":"SYP","SZ":"SZL","TC":"USD","TD":"XAF","TG":"XOF","TH":"THB","TJ":"TJS","TK":"NZD","TL":"USD","TM":"TMT","TN":"TND","TO":"TOP","TR":"TRY","TT":"TTD","TV":"AUD","TW":"TWD","TZ":"TZS","UA":"UAH","UG":"UGX","UM":"USD","US":"USD","UY":"UYU","UZ":"UZS","VA":"EUR","VC":"XCD","VE":"VES","VG":"USD","VI":"USD","VN":"VND","VU":"VUV","WF":"XPF","WS":"WST","XK":"EUR","YE":"YER","YT":"EUR","ZA":"ZAR","ZM":"ZMW","ZW":"ZWG","EH":"MAD"};
const regionNames=new Intl.DisplayNames('fr',{type:'region'});
const currencyNames=new Intl.DisplayNames('fr',{type:'currency'});
const regions=Object.keys(currencies).sort((a,b)=>regionNames.of(a).localeCompare(regionNames.of(b),'fr'));
function fillRegions(input,empty='Choisissez votre pays'){
  input.replaceChildren(new Option(empty,''),...regions.map(code=>{
    const iso=currencies[code];
    return new Option(regionNames.of(code)+' · '+currencyNames.of(iso)+' ('+iso+')',code);
  }));
  input.options[0].disabled=true;
}
function dateKey(date){
  return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
}

function readCrmData(key,validRecord){
  const stored=JSON.parse(localStorage.getItem(key)??'[]');
  const records=Array.isArray(stored)?stored:stored?.records;
  const activity=Array.isArray(stored)?[]:stored?.activity;
  if(!Array.isArray(records)||!records.every(validRecord)||!Array.isArray(activity)){
    throw new Error('Invalid CRM data');
  }
  return {records,activity,lastInvoice:stored?.lastInvoice||0};
}

function updateRecords(records,action,id,record){
  if(action==='add')return [record,...records];
  if(action==='delete')return records.filter(item=>item.id!==id);
  return records.map(item=>item.id===id?record:item);
}

function saveCrmData(key,records,activity,event){
  // Conserver uniquement les totaux journaliers nécessaires au calendrier.
  const days=new Map();
  for(const move of [event,...activity]){
    if(!move.delta)continue;
    const id=move.day+(move.delta>0?'+':'-');
    const day=days.get(id)||{day:move.day,delta:0,count:0};
    day.delta+=move.delta;
    day.count+=move.count||1;
    days.set(id,day);
  }
  const snapshot={records,activity:[...days.values()]};
  localStorage.setItem(key,JSON.stringify(snapshot));
  return snapshot;
}

function crmEvent(kind,action,title,detail=''){
  const now=new Date();
  return {kind,action,title,detail,day:dateKey(now),at:now.toISOString()};
}

function initializeFonts(){
  const link=$('#noria-fonts');
  const enable=()=>{link.media='all';};
  if(link.sheet)enable();
  else link.addEventListener('load',enable,{once:true});
}

function periodDates(){
  const end=new Date();
  const start=new Date(end.getFullYear(),end.getMonth(),end.getDate());
  if(periodControl.value==='week')start.setDate(start.getDate()-6);
  else{
    start.setDate(1);
    if(periodControl.value==='quarter')start.setMonth(start.getMonth()-2);
  }
  return {start,end};
}
function liveSeries(){
  const {start,end}=periodDates();
  const dates=[];
  for(const date=new Date(start);dateKey(date)<=dateKey(end);date.setDate(date.getDate()+1)){
    dates.push(new Date(date));
  }
  const byDay=new Map();
  const add=(day,value)=>byDay.set(day,(byDay.get(day)||0)+value);
  if(series!=='clients'){
    for(const sale of salesWorkspace.records()){
      if(sale.day)add(sale.day,Math.max(0,series==='expense'?-sale.amount:sale.amount));
    }
  }else{
    for(const event of clientWorkspace.activity())if(event.action==='add')add(event.day,1);
  }
  const size=Math.max(1,Math.ceil(dates.length/7));
  const values=[],labels=[];
  for(let i=0;i<dates.length;i+=size){
    const days=dates.slice(i,i+size);
    values.push(sum(days.map(day=>byDay.get(dateKey(day))||0)));
    labels.push(days.length===1?shortDate.format(days[0]):shortDate.formatRange(days[0],days.at(-1)));
  }
  return {values,labels};
}
function metricNumber(key){
  if(key==='stock')return sum(stockWorkspace.records().map(article=>article.quantity));
  if(key==='clients')return clientWorkspace.records().length;
  if(key==='balance'||key==='due')return salesWorkspace.totals()[key];
  const {start,end}=periodDates();
  const first=dateKey(start),last=dateKey(end);
  const period=salesWorkspace.records().filter(x=>x.day>=first&&x.day<=last);
  return salesWorkspace.totals(period)[key==='revenue'?'income':key];
}
function metricText(key,value){return key==='clients'?count.format(Math.round(value)):amountText(Math.round(value));}
function renderMetrics(){
  $('#metrics').innerHTML=overview.metrics.map((key,index)=>{
    const def=definitions[key];
    return '<article class="metric card" style="--tint:'+tints[index]+';--accent:'+colors[index]+';--icon-bg:'+iconBackgrounds[index]+'"><div class="metric-head">'+def.label+'<span class="glyph">'+icon(def.icon)+'</span></div><div class="metric-value num" data-value="'+key+'">'+metricText(key,metricNumber(key))+'</div><div class="metric-foot">'+def.caption+'</div></article>';
  }).join('');
}
function renderSeries(){
  const view=overview;
  $('#chart-title').textContent=view.chart;
  const label=series!=='clients'?definitions[series].label:'Créations de fiches clients';
  $('#chart-description').textContent=label+' sur la période sélectionnée';
  $('#series').innerHTML=view.series.map(key=>'<button type="button" data-series="'+key+'" aria-pressed="'+(key===series)+'">'+definitions[key].tab+'</button>').join('');
  $('#chart-legend').innerHTML='<span><i class="dot"></i>'+label+'</span><span><i class="dot" style="--dot:#71717a"></i>Moyenne par intervalle</span>';
}
function renderChart(){
  const svg=$('#chart');
  const width=Math.max(230,svg.clientWidth),height=svg.clientHeight||191;
  const {values,labels}=liveSeries();
  const left=36,right=width-15,top=11,bottom=height-24;
  const max=Math.max(...values,4);
  const base=Math.max(1,Math.pow(10,Math.floor(Math.log10(max/4))));
  const step=Math.ceil(max/4/base)*base;
  const x=i=>values.length===1?(left+right)/2:left+(right-left)*i/(values.length-1);
  const y=value=>bottom-value/(step*4)*(bottom-top);
  const points=values.map((value,i)=>[x(i),y(value)]);
  let curve='M'+points[0].join(' ');
  for (let i=1;i<points.length;i++){
    const [x0,y0]=points[i-1],[x1,y1]=points[i],mid=(x0+x1)/2;
    curve+='C'+mid+' '+y0+' '+mid+' '+y1+' '+x1+' '+y1;
  }
  const area=curve+'L'+right+' '+bottom+'H'+left+'Z';
  const formatTick=value=>{
    const units=series!=='clients'?value/100:value;
    return units>=1000?count.format(units/1000)+' k':count.format(units);
  };
  const grid=Array.from({length:5},(_,i)=>{
    const py=y(step*i);
    return '<path d="M'+left+' '+py+'H'+right+'" stroke="#2a2a2e" stroke-dasharray="3 4"/><text x="'+(left-6)+'" y="'+(py+3)+'" text-anchor="end">'+formatTick(step*i)+'</text>';
  }).join('');
  const ticks=labels.map((label,i)=>'<text x="'+x(i)+'" y="'+(height-5)+'" text-anchor="'+(i===0?'start':i===labels.length-1?'end':'middle')+'">'+label+'</text>').join('');
  const average=y(sum(values)/values.length);
  svg.setAttribute('viewBox','0 0 '+width+' '+height);
  svg.innerHTML='<defs><linearGradient id="fill" x2="0" y2="1"><stop stop-color="#a3e635" stop-opacity=".49"/><stop offset="1" stop-color="#ecfccb" stop-opacity=".08"/></linearGradient><linearGradient id="line"><stop stop-color="#4d7c0f"/><stop offset=".67" stop-color="#65a30d"/><stop offset="1" stop-color="#c6f432"/></linearGradient></defs><g fill="#a1a1aa" font-size="9">'+grid+ticks+'</g><path class="chart-fill" d="'+area+'" fill="url(#fill)"/><path d="M'+left+' '+average+'H'+right+'" stroke="#71717a" stroke-width="1.15" stroke-dasharray="4 5"/><path class="chart-line" pathLength="1" d="'+curve+'" fill="none" stroke="url(#line)" stroke-width="3" stroke-linecap="round"/>';
  const tip=$('#chart-tip');
  tip.hidden=true;
  points.forEach(([px,py],index)=>{
    const marker=document.createElementNS('http://www.w3.org/2000/svg','circle');
    const label=labels[index]+' · '+metricText(series,values[index]);
    for (const [key,val] of Object.entries({cx:px,cy:py,r:4.5,fill:'#c6f432',stroke:'#0a0a0b','stroke-width':2,tabindex:0,'aria-label':label})) marker.setAttribute(key,val);
    function show(){
      tip.textContent=label;
      tip.hidden=false;
      const half=tip.offsetWidth/2+2;
      tip.style.left=cap(px,half,width-half)+'px';
      tip.style.top=Math.max(20,py)+'px';
    }
    marker.addEventListener('focus',show);
    marker.addEventListener('pointerenter',show);
    marker.addEventListener('blur',()=>{tip.hidden=true;});
    marker.addEventListener('pointerleave',()=>{tip.hidden=document.activeElement!==marker;});
    svg.append(marker);
  });
}
function setGauge(value){
  gaugeValue=value;
  const arc=$('#gauge-arc');
  const progress=cap(value,0,100);
  arc.setAttribute('stroke-dasharray',progress+' 100');
  $('#gauge-marker').setAttribute('visibility',value>0?'visible':'hidden');
  const point=arc.getPointAtLength(arc.getTotalLength()*progress/100);
  $('#gauge-marker').setAttribute('cx',point.x);
  $('#gauge-marker').setAttribute('cy',point.y);
  $('#gauge-value').textContent=conversion().closed?count.format(Math.round(value))+' %':'—';
}
function conversion(){
  const clients=clientWorkspace.records();
  const won=sum(clients.map(x=>x.paid||0)),closed=sum(clients.map(x=>x.total||0));
  return {won,closed,value:closed?100*won/closed:0};
}
function animateStats(previous){
  cancelAnimationFrame(animationID);
  const gaugeTarget=conversion().value;
  const gaugeStart=gaugeValue;
  const metrics=[...document.querySelectorAll('[data-value]')].map(node=>({
    node,key:node.dataset.value,start:previous[node.dataset.value]??0,target:metricNumber(node.dataset.value)
  }));
  const interpolate=(start,end,progress)=>start+(end-start)*progress;
  function update(progress){
    for (const {node,key,start,target} of metrics){
      const value=Math.round(interpolate(start,target,progress));
      node.textContent=metricText(key,value);
      node.dataset.current=String(value);
    }
    setGauge(interpolate(gaugeStart,gaugeTarget,progress));
  }
  if (paused()){update(1);return;}
  update(0);
  let start;
  function frame(time){
    start??=time;
    const progress=Math.min((time-start)/540,1);
    update(1-Math.pow(1-progress,3));
    if(progress<1&&!paused()) animationID=requestAnimationFrame(frame);
    else update(1);
  }
  animationID=requestAnimationFrame(frame);
}
function renderGauge(){
  const view=overview;
  const {won,closed,value}=conversion();
  $('#gauge-title').textContent=view.gauge;
  $('#gauge-description').textContent='Part reçue sur le total des fiches clients';
  $('#gauge-detail').textContent=closed?amountText(won)+' sur '+amountText(closed):'Aucune somme à recevoir';
  const badge=$('#gauge-status');
  badge.textContent='Toutes périodes';
  $('#gauge').setAttribute('aria-label',view.gauge+' · '+(closed?count.format(Math.round(value))+' %':'aucune somme à recevoir'));
}
function renderMix(){
  $('#mix-title').textContent=overview.mix;
  $('#mix-description').textContent='Quantités actuellement disponibles';
  $('#mix-icon').innerHTML=icon('stock');
  renderStockCategories($('#mix'),stockWorkspace.records());
  $('#mix-total').textContent='Total · '+count.format(metricNumber('stock'))+' unités';
}
function renderStockCategories(container,articles){
  const categories=new Map();
  for(const article of articles){
    const name=article.category||'Sans catégorie';
    const key=name.toLocaleLowerCase('fr-FR');
    const category=categories.get(key)??{name,quantity:0};
    category.quantity+=article.quantity;
    categories.set(key,category);
  }
  const entries=[...categories.values()].sort((a,b)=>b.quantity-a.quantity||a.name.localeCompare(b.name,'fr'));
  container.replaceChildren();
  if(!entries.length){
    const empty=document.createElement('p');
    empty.className='calendar-empty';
    empty.textContent='Aucun article dans l’inventaire.';
    container.append(empty);
    return;
  }
  const maximum=Math.max(1,entries[0].quantity);
  entries.forEach(({name,quantity},index)=>{
    const color=colors[index%colors.length];
    const row=document.createElement('div');
    row.innerHTML='<div class="mix-label"><i class="dot" aria-hidden="true"></i><span></span><strong></strong></div><div class="bar-track" aria-hidden="true"><div class="bar-fill"></div></div>';
    row.querySelector('.dot').style.setProperty('--dot',color);
    row.querySelector('span').textContent=name;
    row.querySelector('strong').textContent=count.format(quantity);
    const bar=row.querySelector('.bar-fill');
    bar.style.setProperty('--bar',color);
    bar.style.setProperty('--fill',quantity/maximum*100+'%');
    bar.style.setProperty('--delay','0ms');
    container.append(row);
  });
}
function updateDashboard(){
  const previous=Object.fromEntries([...document.querySelectorAll('[data-value]')].map(node=>[node.dataset.value,Number(node.dataset.current)||0]));
  $('#hero-title').textContent=activeProfile?'Bonjour, '+activeProfile.name+'.':overview.title;
  const {start,end}=periodDates();
  $('#date-range').textContent=dateLabel.formatRange(start,end);
  renderMetrics();
  renderSeries();
  renderChart();
  renderGauge();
  renderMix();
  renderCrmSummaries();
  animateStats(previous);
  $('#update-status').textContent=overview.name+' · '+periodControl.selectedOptions[0].text+' · indicateurs actualisés';
}
function combinedActivity(){
  return [...clientWorkspace.activity(),...salesWorkspace.activity(),...stockWorkspace.activity()];
}
function renderCrmSummaries(){
  const clients=clientWorkspace.records();
  const totals=salesWorkspace.totals();
  function line(label,value,color){
    return '<div class="sales-stage-line"><i class="dot" style="--dot:'+color+'"></i><span>'+label+'</span><strong>'+value+'</strong></div>';
  }
  $('#overview-clients-summary').innerHTML=[['Actifs','active','#c6f432'],['Prospects','prospect','#5f9a10'],['Inactifs','inactive','#71717a']].map(([label,key,color])=>line(label,count.format(clients.filter(x=>x.state===key).length),color)).join('');
  $('#overview-sales-summary').innerHTML=line('Encaissements',amountText(totals.income),'#c6f432')+line('Sorties',amountText(totals.expense),'#ffa19a')+line('Solde disponible',amountText(totals.balance),'#84cc16');
}
function renderSelectedDay(){
  const key=dateKey(selected);
  const clientActions=clientWorkspace.activity().filter(event=>event.day===key).length;
  const sales=salesWorkspace.records().filter(sale=>sale.day===key);
  const movements=stockWorkspace.activity().filter(event=>event.day===key&&event.delta);
  const incoming=sum(movements.map(event=>Math.max(0,event.delta)));
  const outgoing=sum(movements.map(event=>Math.max(0,-event.delta)));
  const date=weekdayLabel.format(selected);
  $('#calendar-preview-day').textContent=date;
  $('#calendar-day-title').textContent=date;
  $('#calendar-client-count').textContent=count.format(clientActions);
  $('#calendar-won-count').textContent=count.format(sales.length);
  $('#calendar-won-total').textContent=amountText(sum(sales.map(sale=>sale.amount)));
  const daily=salesWorkspace.totals(sales);
  $('#daily-cash').textContent='Entrées '+amountText(daily.income)+' · Sorties '+amountText(daily.expense);
  $('#calendar-stock-moves').textContent=count.format(sum(movements.map(m=>m.count||1)));
  $('#calendar-stock-delta').textContent='+'+count.format(incoming)+' / −'+count.format(outgoing)+' unités';
  const byClient=new Map();
  for(const sale of sales)if(sale.amount>0)byClient.set(sale.title,(byClient.get(sale.title)||0)+sale.amount);
  const entries=[...byClient].sort((a,b)=>b[1]-a[1]);
  renderCalendarChart($('#calendar-sales-chart'),entries);
  renderCalendarChart($('#calendar-preview-chart'),entries);
}
function renderCalendarChart(chart,entries){
  chart.replaceChildren();
  const ns='http://www.w3.org/2000/svg';
  const scroll=document.createElement('div');
  scroll.className='calendar-chart-scroll';
  const svg=document.createElementNS(ns,'svg');
  svg.setAttribute('class','calendar-chart-svg');
  const width=Math.max(330,60+entries.length*62);
  const height=222,left=48,right=width-12,top=24,bottom=168;
  svg.setAttribute('viewBox','0 0 '+width+' '+height);
  svg.setAttribute('role','group');
  svg.setAttribute('aria-label','Entrées par provenance');
  svg.style.minWidth=(entries.length>4?width:235)+'px';
  scroll.append(svg);
  chart.append(scroll);

  const maximum=Math.max(entries.length?4:400,entries[0]?.[1]??0);
  const scale=Math.max(1,10**Math.floor(Math.log10(maximum/4)));
  const step=Math.ceil(maximum/4/scale)*scale;
  const y=cents=>bottom-cents/(step*4)*(bottom-top);
  const axisNumbers=new Intl.NumberFormat('fr-FR',{notation:'compact',maximumFractionDigits:2});
  const columns=Math.max(1,entries.length);
  const slot=(right-left)/columns;
  const barWidth=Math.min(50,slot*.6);
  function draw(tag,attributes,label,parent=svg){
    const node=document.createElementNS(ns,tag);
    for(const [name,value] of Object.entries(attributes))node.setAttribute(name,value);
    if(label!==undefined)node.textContent=label;
    parent.append(node);
    return node;
  }
  for(let tick=0;tick<=4;tick++){
    const position=y(step*tick);
    draw('line',{x1:left,x2:right,y1:position,y2:position,stroke:'#2a2a2e','stroke-dasharray':'3 4'});
    draw('text',{x:left-6,y:position+3,fill:'#a1a1aa','font-size':10,'text-anchor':'end'},axisNumbers.format(step*tick/100));
  }
  draw('path',{d:'M'+left+' '+top+'V'+bottom+'H'+right,fill:'none',stroke:'#52525b','stroke-width':1.3});
  draw('text',{x:4,y:13,fill:'#e4e8d8','font-size':10,'font-weight':700},'Montant ('+money.resolvedOptions().currency+')');
  draw('text',{x:(left+right)/2,y:211,fill:'#e4e8d8','font-size':11,'font-weight':700,'text-anchor':'middle'},'Provenance');

  entries.forEach(([name,cents],index)=>{
    const x=left+slot*(index+.5);
    const topOfBar=y(cents);
    const exact=name+' · '+amountText(cents);
    const bar=draw('rect',{x:x-barWidth/2,y:topOfBar,width:barWidth,height:Math.max(1,bottom-topOfBar),
      rx:3,fill:colors[index%colors.length],tabindex:0,role:'img','aria-label':exact,'data-client-sale':''});
    draw('title',{},exact,bar);
    draw('text',{x,y:topOfBar-5,fill:'#eef2e0','font-size':10,'text-anchor':'middle','pointer-events':'none'},axisNumbers.format(cents/100));
    const letters=Array.from(name);
    const textLength=entries.length===1?27:Math.max(8,Math.floor(slot/5.7));
    const shortName=letters.length>textLength?letters.slice(0,textLength-1).join('')+'…':name;
    draw('text',{x,y:bottom+17,fill:'#eef2e0','font-size':10,'text-anchor':'middle'},shortName);
  });
  if(!entries.length){
    const empty=document.createElement('p');
    empty.className='calendar-empty';
    empty.textContent='Aucune entrée pour cette journée.';
    chart.append(empty);
  }
}
function fillCalendar(grid,events){
  const year=calendarDate.getFullYear(),month=calendarDate.getMonth();
  const offset=(new Date(year,month,1).getDay()+6)%7;
  const days=new Date(year,month+1,0).getDate();
  grid.innerHTML=['Lu','Ma','Me','Je','Ve','Sa','Di'].map(day=>'<span class="weekday" aria-hidden="true">'+day+'</span>').join('')+'<span aria-hidden="true"></span>'.repeat(offset);
  const today=dateKey(new Date());
  for(let day=1;day<=days;day++){
    const date=new Date(year,month,day);
    const key=dateKey(date);
    const button=document.createElement('button');
    button.type='button';
    button.className='day'+(key===today?' today':'');
    button.textContent=day;
    button.setAttribute('aria-label',dateLabel.format(date)+(events.has(key)?' · Activité enregistrée':''));
    button.dataset.date=key;
    button.setAttribute('aria-pressed',String(key===dateKey(selected)));
    if(events.has(key))button.dataset.event='';
    button.addEventListener('click',()=>{
      selected=date;
      for(const item of document.querySelectorAll('.day[data-date]')){
        item.setAttribute('aria-pressed',String(item.dataset.date===key));
      }
      renderSelectedDay();
    });
    grid.append(button);
  }
}
function renderCalendar(){
  const days=new Set(combinedActivity().map(event=>event.day));
  $('#calendar-month').textContent=monthLabel.format(calendarDate);
  $('#calendar-full-month').textContent=monthLabel.format(calendarDate);
  fillCalendar($('#calendar-grid'),days);
  fillCalendar($('#calendar-full-grid'),days);
  renderSelectedDay();
}
function changeMonth(offset){
  calendarDate=new Date(calendarDate.getFullYear(),calendarDate.getMonth()+offset,1);
  selected=new Date(calendarDate);
  renderCalendar();
}
function showToday(){
  selected=new Date();
  calendarDate=new Date(selected.getFullYear(),selected.getMonth(),1);
  renderCalendar();
}
function refreshCrm(){
  salesWorkspace.render();
  if(!activeProfile)return;
  renderCalendar();
  if(!pages.overview.hidden)updateDashboard();
}
function toggleMenu(open){
  $('#sidebar').classList.toggle('open',open);
  $('.menu-btn').setAttribute('aria-expanded',open);
}
function handleRoute(initial=false){
  if(!activeProfile)return;
  const hash=location.hash.slice(1);
  const route=Object.hasOwn(pages,hash)?hash:'overview';
  for(const [name,page] of Object.entries(pages))page.hidden=name!==route;
  const heading=pages[route].querySelector('h1');
  const label=route==='overview'?overview.name:heading.textContent;
  $('#breadcrumb').textContent=label;
  document.title='Noria · '+label;
  if(route==='overview')updateDashboard();
  else cancelAnimationFrame(animationID);
  document.querySelectorAll('.nav-item').forEach(link=>{
    if(link.hash==='#'+route)link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  });
  toggleMenu(false);
  if(!initial){
    heading.tabIndex=-1;
    heading.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
}
function toggleAnimation(){
  const isPaused=paused();
  document.documentElement.classList.toggle('quiet',isPaused);
  $('.motion').setAttribute('aria-pressed',isPaused);
  $('.motion').disabled=reducedMotion.matches;
  if(isPaused){
    document.querySelectorAll('.metric').forEach(resetTilt);
    $('.art-stage').removeAttribute('style');
    $('.grid-back').removeAttribute('style');
  }
}
function resetTilt(card){
  card.style.removeProperty('--tx');
  card.style.removeProperty('--ty');
}
periodControl.addEventListener('change',updateDashboard);
$('#series').addEventListener('click',event=>{
  const button=event.target.closest('[data-series]');
  if(!button||series===button.dataset.series)return;
  series=button.dataset.series;
  renderSeries();
  $('#series [data-series='+series+']').focus({preventScroll:true});
  renderChart();
});
$('#prev-month').addEventListener('click',()=>changeMonth(-1));
$('#next-month').addEventListener('click',()=>changeMonth(1));
$('#calendar-prev').addEventListener('click',()=>changeMonth(-1));
$('#calendar-next').addEventListener('click',()=>changeMonth(1));
$('#calendar-today').addEventListener('click',showToday);
$('.menu-btn').addEventListener('click',()=>toggleMenu(!$('#sidebar').classList.contains('open')));
$('#sidebar').addEventListener('click',event=>{
  const link=event.target.closest('a');
  if(!link)return;
  const sidebar=event.currentTarget;
  if(sidebar.matches(':hover'))sidebar.classList.add('blur-dismissed');
  toggleMenu(false);
  if(link.hash===location.hash)handleRoute();
});
$('#sidebar').addEventListener('mouseleave',event=>{
  event.currentTarget.classList.remove('blur-dismissed');
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&$('#sidebar').classList.contains('open')){
    toggleMenu(false);
    $('.menu-btn').focus();
  }
});
window.addEventListener('hashchange',()=>handleRoute());
$('.motion').addEventListener('click',()=>{manualPause=!manualPause;toggleAnimation();});
reducedMotion.addEventListener('change',toggleAnimation);
document.addEventListener('pointermove',event=>{
  if(paused()||event.pointerType==='touch')return;
  const {clientX:x,clientY:y}=event;
  cancelAnimationFrame(pointerFrame);
  pointerFrame=requestAnimationFrame(()=>{
    if(paused())return;
    const backdrop=$('.grid-back');
    backdrop.style.setProperty('--light-x',(x-backdrop.getBoundingClientRect().left)+'px');
    backdrop.style.setProperty('--light-y',y+'px');
    const stage=$('.art-stage');
    stage.style.setProperty('--art-x',(x/innerWidth-.5)*24+'px');
    stage.style.setProperty('--art-y',(y/innerHeight-.5)*16+'px');
    const card=event.target.closest('.metric');
    if(card?.isConnected){
      const bounds=card.getBoundingClientRect();
      const px=cap((x-bounds.left)/bounds.width,0,1),py=cap((y-bounds.top)/bounds.height,0,1);
      card.style.setProperty('--tx',(.5-py)*7+'deg');
      card.style.setProperty('--ty',(px-.5)*8+'deg');
      card.style.setProperty('--cx',px*100+'%');
      card.style.setProperty('--cy',py*100+'%');
    }
  });
},{passive:true});
$('#metrics').addEventListener('pointerout',event=>{
  const card=event.target.closest('.metric');
  if(card&&!card.contains(event.relatedTarget)){
    cancelAnimationFrame(pointerFrame);
    resetTilt(card);
  }
});
toggleAnimation();
let chartWidth=$('#chart').clientWidth;
new ResizeObserver(()=>{
  const width=$('#chart').clientWidth;
  if(width&&width!==chartWidth){chartWidth=width;renderChart();}
}).observe($('.chart-wrap'));

const escapeHtml=text=>String(text??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
function notify(message,warning=false){
  const region=$('#toast-region');
  if(!region||!message)return;
  const toast=document.createElement('div');
  toast.className='toast';
  toast.toggleAttribute('data-warning',warning);
  toast.textContent=message;
  region.append(toast);
  while(region.children.length>3)region.firstElementChild.remove();
  setTimeout(()=>{toast.classList.add('leaving');setTimeout(()=>toast.remove(),300);},3800);
}
document.querySelectorAll('.client-feedback[role=status]').forEach(node=>{
  new MutationObserver(()=>notify(node.textContent,node.hasAttribute('data-warning'))).observe(node,{childList:true,characterData:true,subtree:true});
});
function initializeClients(){
  const states={
    active:{label:'Actif',color:'#c6f432'},
    prospect:{label:'Prospect',color:'#5f9a10'},
    inactive:{label:'Inactif',color:'#71717a'}
  };
  const form=$('#client-form');
  const dialog=$('#client-dialog');
  const deletion=$('#client-delete-dialog');
  const search=$('#client-search');
  const filter=$('#client-filter');
  const rows=$('#client-rows');
  const feedback=$('#client-feedback');
  const fields=['name','company','email','phone','state'];
  let selectedInvoice=null;
  const cents=value=>Math.max(0,Math.round((parseFloat(value)||0)*100));
  const owed=client=>Math.max(0,(client.total||0)-(client.paid||0));
  const dayText=value=>dateLabel.format(new Date(String(value).length>10?value:value+'T12:00:00'));
  function highestInvoice(data){
    let number=data.lastInvoice||0;
    for(const x of [...data.records,...data.activity]){
      const n=Number(x.invoiceNo?.split('-').pop());
      if(Number.isSafeInteger(n))number=Math.max(number,n);
    }
    return number;
  }
  const nextInvoice=()=>{
    const last=highestInvoice(read());
    return 'FAC-'+new Date().getFullYear()+'-'+String(last+1).padStart(4,'0');
  };
  function convert(client,error=feedback){
    if(!(client.total>0)){
      openForm(client,true);
      form.elements.total.focus();
      return false;
    }
    const invoice={...client,state:client.state==='prospect'?'active':client.state,invoiceNo:client.invoiceNo||nextInvoice(),
      invoiceDate:client.invoiceDate||dateKey(new Date()),payments:client.payments||[]};
    if(!save('edit',invoice,(client.state==='prospect'?'Client activé · ':'')+'Facture '+invoice.invoiceNo,error))return false;
    openInvoice(client.id);
    $('#toast-region')?.replaceChildren();
    return true;
  }
  function openInvoice(id){
    selectedInvoice=id;
    renderInvoices();
    if(location.hash==='#invoices')window.scrollTo({top:0,behavior:'smooth'});
    else location.hash='#invoices';
  }
  function invoiceHtml(c){
    const total=c.total||0,paid=c.paid||0,left=owed(c),done=total>0&&left===0;
    const stamp=done?['paid','Payée']:paid?['partial','Paiement partiel']:['due','À payer'];
    const payments=paymentHistory(c);

    const lines=payments.map(p=>'<li><span>'+(p.at?dayText(p.at):'Solde antérieur')+'</span><b class="num">'+amountText(p.amount)+'</b></li>').join('')||'<li class="muted">Aucun paiement enregistré.</li>';
    return '<header class="inv-head"><div class="inv-logo"><span class="brand-mark">'+icon('brand')+'</span><div><b>Noria</b><small>Academy</small></div></div><div class="inv-meta"><h2>Facture</h2><p>N° <strong>'+escapeHtml(c.invoiceNo)+'</strong></p><p>Date : '+dayText(c.invoiceDate||dateKey(new Date()))+'</p></div></header>'
      +'<div class="inv-stamp" data-state="'+stamp[0]+'">'+stamp[1]+'</div>'
      +'<section class="inv-parties"><div><small>Facturé à</small><strong>'+escapeHtml(c.name)+'</strong>'+[c.company,c.email,c.phone].filter(Boolean).map(value=>'<p>'+escapeHtml(value)+'</p>').join('')+'</div><div><small>Émetteur</small><strong>Noria Academy</strong><p>Service facturation</p></div></section>'
      +'<table class="inv-lines"><thead><tr><th>Description</th><th>Quantité</th><th>Montant</th></tr></thead><tbody><tr><td>'+escapeHtml(c.category||'Prestation Noria Academy')+'</td><td>1</td><td class="num">'+amountText(total)+'</td></tr></tbody></table>'
      +'<div class="inv-totals"><div><span>Total</span><b class="num">'+amountText(total)+'</b></div><div><span>Déjà payé</span><b class="num">'+amountText(paid)+'</b></div><div class="inv-due"><span>Reste à payer</span><b class="num">'+amountText(left)+'</b></div></div>'
      +'<section class="inv-payments"><h3>Paiements reçus</h3><ul>'+lines+'</ul></section>'
      +'<footer class="inv-foot">'+(done?'Facture acquittée. Merci de votre confiance.':'Merci d’indiquer la référence '+escapeHtml(c.invoiceNo)+' lors du règlement.')+'</footer>';
  }
  function renderInvoices(){
    const docs=clients.filter(client=>client.invoiceNo).sort((a,b)=>b.invoiceNo.localeCompare(a.invoiceNo));
    $('#invoice-feedback').textContent='';
    const list=$('#invoice-list');
    list.replaceChildren();
    $('#invoice-empty').hidden=docs.length>0;
    $('#invoice-layout').hidden=!docs.length;
    if(!docs.length){selectedInvoice=null;$('#invoice-sheet').replaceChildren();$('#invoice-amount').value='';return;}
    const current=docs.find(client=>client.id===selectedInvoice)||docs[0];
    selectedInvoice=current.id;
    for(const client of docs){
      const done=client.total>0&&owed(client)===0;
      const item=document.createElement('button');
      item.type='button';
      item.className='invoice-item';
      item.setAttribute('aria-pressed',client.id===current.id);
      item.innerHTML='<span class="inv-who"><strong></strong><small></small></span><span class="num inv-amt"></span>';
      item.querySelector('strong').textContent=client.name;
      item.querySelector('small').textContent=client.invoiceNo;
      item.querySelector('.inv-amt').textContent=amountText(client.total||0);
      const pill=document.createElement('span');
      pill.className='client-pill';
      pill.dataset.state=done?'active':client.paid?'prospect':'inactive';
      pill.textContent=done?'Payée':client.paid?'Partielle':'À payer';
      item.append(pill);
      item.addEventListener('click',()=>{selectedInvoice=client.id;renderInvoices();});
      list.append(item);
    }
    $('#invoice-sheet').innerHTML=invoiceHtml(current);
    const left=owed(current);
    $('#invoice-amount').value=left?(left/100).toFixed(2):'';
    $('#invoice-amount').disabled=$('#invoice-pay').disabled=!left;
  }
  function pay(client,amount){
    const paid=Math.min(client.total,(client.paid||0)+amount);
    const done=paid>=client.total;
    const next={...client,paid,state:done&&client.state==='prospect'?'active':client.state};
    save('edit',next,done?'Facture réglée en totalité.':'Paiement de '+amountText(amount)+' enregistré.',$('#invoice-feedback'));
  }
  function printInvoice(){
    const client=clients.find(item=>item.id===selectedInvoice);
    if(!client)return;
    const root=document.createElement('div');
    root.id='print-root';
    const sheet=$('#invoice-sheet').cloneNode(true);
    sheet.removeAttribute('id');
    sheet.querySelector('.brand-mark svg').replaceChildren(...$('#i-brand').cloneNode(true).childNodes);
    sheet.querySelector('.brand-mark svg').setAttribute('viewBox','0 0 24 24');
    root.append(sheet);
    document.body.append(root);
    const title=document.title;
    document.title=client.invoiceNo+' · '+client.name;
    document.documentElement.classList.add('printing');
    const cleanup=()=>{root.remove();document.documentElement.classList.remove('printing');document.title=title;window.removeEventListener('afterprint',cleanup);};
    window.addEventListener('afterprint',cleanup);
    window.print();
  }
  function creditsChanged(prior,paid){
    if(paid>=(prior.paid||0))return false;
    return !window.confirm('Cette correction retirera '+amountText(prior.paid-paid)+' de la trésorerie. Confirmer ?');
  }
  function updateRemaining(){
    const left=Math.max(0,cents(form.elements.total.value)-cents(form.elements.paid.value)-cents(form.elements.extra.value));
    $('#client-remaining').textContent=form.elements.total.value?'Reste à payer : '+amountText(left):'';
  }
  let storageKey='';
  let clients=[];
  let editing=null;
  let removing=null;

  function report(message,warning=false){
    feedback.textContent=message;
    feedback.toggleAttribute('data-warning',warning);
  }
  function read(){
    const data=readCrmData(storageKey,record=>record&&typeof record.id==='string'&&
      fields.every(field=>typeof record[field]==='string')&&Object.hasOwn(states,record.state));
    if(data.activity.length){
      const dates=new Map();
      for(const event of data.activity)if(event.action==='add'&&!dates.has(event.title))dates.set(event.title,event.day);
      for(const record of data.records)record.createdDay??=dates.get(record.name)||'';
    }
    return data;
  }
  function save(action,record,message,error){
    let next;
    try{
      const current=read();
      const id=record?.id??removing;
      const previous=current.records.find(client=>client.id===id);
      if(action!=='add'&&!previous){
        error.textContent='Cette fiche a déjà été supprimée.';
        return false;
      }
      if(previous&&JSON.stringify(previous)!==JSON.stringify(clients.find(c=>c.id===id))){
        error.textContent='Cette fiche a changé dans un autre onglet. Rouvrez-la avant de continuer.';return false;
      }
      if(record){
        const delta=(record.paid||0)-(previous?.paid||0);
        record.payments=previous?paymentHistory(previous):[];
        if(delta)record.payments.push({amount:delta,at:new Date().toISOString(),day:dateKey(new Date()),name:record.name,category:record.category});
      }
      const records=updateRecords(current.records,action,id,record);
      // La fiche suffit pour les paiements et le calendrier. Aucun journal de suppression.
      if(record&&!record.createdDay)record.createdDay=previous?.createdDay||(!previous?dateKey(new Date()):'');
      const lastInvoice=Math.max(highestInvoice(current),Number(record?.invoiceNo?.split('-').pop())||0);
      next={records,activity:[],lastInvoice};
      localStorage.setItem(storageKey,JSON.stringify(next));
    }catch{
      error.textContent='Impossible d’enregistrer cette action dans le navigateur.';
      return false;
    }
    clients=next.records;
    if(action==='add'){
      if(filter.value&&record.state!==filter.value)filter.value='';
      if(!matchesSearch(record,foldSearch(search.value)))search.value='';
    }
    render();
    refreshCrm();
    report(message);
    return true;
  }
  function renderDashboard(){
    const totals={active:0,prospect:0,inactive:0};
    for(const client of clients)totals[client.state]++;
    $('#client-total').textContent=count.format(clients.length);
    const legend=$('#client-legend');
    legend.replaceChildren();
    let angle=0;
    const stops=[];
    for(const [key,state] of Object.entries(states)){
      const total=totals[key];
      $('#client-'+key).textContent=count.format(total);
      if(total){
        const end=angle+total/clients.length*360;
        stops.push(state.color+' '+angle+'deg '+end+'deg');
        angle=end;
      }
      const line=document.createElement('div');
      line.innerHTML='<i class="dot" aria-hidden="true"></i><span></span><strong></strong>';
      line.firstElementChild.style.setProperty('--dot',state.color);
      line.querySelector('span').textContent=state.label;
      line.querySelector('strong').textContent=count.format(total);
      legend.append(line);
    }
    $('#client-donut').style.setProperty('--segments',stops.length?'conic-gradient('+stops.join(',')+')':'#2a2a2e');
  }
  function matchesSearch(client,query){
    return foldSearch([client.name,client.company,client.email,client.phone,client.category||''].join(' ')).includes(query);
  }
  function renderList(){
    const query=foldSearch(search.value);
    const shown=clients.filter(client=>(!filter.value||client.state===filter.value)&&matchesSearch(client,query));
    rows.replaceChildren();
    const el=(tag,className,text)=>{const node=document.createElement(tag);if(className)node.className=className;if(text!==undefined)node.textContent=text;return node;};
    const cell=(row,...nodes)=>{const item=row.insertCell();item.setAttribute('role','cell');item.append(...nodes);return item;};
    for(const client of shown){
      const row=rows.insertRow();
      row.setAttribute('role','row');
      const who=[el('strong','',client.name)];
      if(client.company)who.push(el('small','',client.company));
      const contact=[client.email,client.phone].filter(Boolean).join(' · ');
      if(contact)who.push(el('small','',contact));
      cell(row,...who);
      cell(row,client.category?el('span','client-tag',client.category):'—');
      const total=client.total||0,paid=client.paid||0;
      const status=el('span','client-pill',states[client.state].label);
      status.dataset.state=client.state;
      cell(row,status);
      const conversion=el('div','client-row-actions');
      if(client.state==='prospect'){
        const button=el('button','convert-btn','Convertir en client');
        button.type='button';
        button.setAttribute('aria-label','Convertir '+client.name+' en client et ouvrir la facture');
        button.addEventListener('click',()=>convert(client));
        conversion.append(button);
      }else if(client.invoiceNo){
        const button=el('button','client-action','Voir la facture');
        button.type='button';
        button.addEventListener('click',()=>openInvoice(client.id));
        conversion.append(button);
      }else if(total>0){
        const button=el('button','convert-btn ghost','Créer la facture');
        button.type='button';
        button.addEventListener('click',()=>convert(client));
        conversion.append(button);
      }else conversion.append('—');
      cell(row,conversion);
      cell(row,el('span','num',amountText(total)));
      const fill=el('i','pay-fill');
      fill.style.setProperty('--w',(total?Math.min(100,paid/total*100):0)+'%');
      const track=el('span','pay-bar');
      track.append(fill);
      cell(row,el('span','num',amountText(paid)),track);
      cell(row,el('strong','num '+(owed(client)?'due':'ok'),amountText(owed(client))));
      const actions=el('div','client-row-actions');
      for(const [label,handler] of [['Modifier',()=>openForm(client)],['Supprimer',()=>openDeletion(client)]]){
        const button=el('button',label==='Supprimer'?'client-action client-danger':'client-action',label);
        button.type='button';
        button.setAttribute('aria-label',label+' la fiche de '+client.name);
        button.addEventListener('click',handler);
        actions.append(button);
      }
      cell(row,actions);
    }
    const sumOf=pick=>clients.reduce((all,client)=>all+pick(client),0);
    $('#client-results').textContent=count.format(shown.length)+' / '+count.format(clients.length)+' fiches · encaissé '+amountText(sumOf(client=>client.paid||0))+' · reste '+amountText(sumOf(owed));
    const empty=$('#client-empty');
    empty.hidden=shown.length>0;
    empty.textContent=clients.length?'Aucune fiche ne correspond aux filtres.':'Ajoutez un premier client pour commencer.';
  }
  function render(){
    renderDashboard();
    renderList();
    renderInvoices();
  }
  function openForm(client=null,converting=false){
    form.dataset.convert=String(converting);
    form.elements.total.required=converting||!!client?.invoiceNo;
    form.elements.total.min=form.elements.total.required?'0.01':'0';
    form.elements.state.disabled=converting;
    form.querySelector('[type=submit]').textContent=converting?'Créer la facture':'Enregistrer';
    editing=client?.id??null;
    form.dataset.snapshot=JSON.stringify(client||{});
    form.reset();
    form.elements.extra.closest('.auth-field').hidden=!client;
    form.elements.name.setCustomValidity('');
    $('#client-form-feedback').textContent='';
    $('#client-dialog-title').textContent=converting?'Indiquez le montant à facturer':client?'Modifier le client':'Ajouter un client';
    if(client){
      for(const field of fields)form.elements[field].value=client[field];
      form.elements.category.value=client.category||'';
      form.elements.total.value=client.total?(client.total/100).toFixed(2):'';
      form.elements.paid.value=client.paid?(client.paid/100).toFixed(2):'';
    }
    updateRemaining();
    dialog.showModal();
  }
  function openDeletion(client){
    removing=client.id;
    $('#client-delete-feedback').textContent='';
    $('#client-delete-message').textContent='La fiche de '+client.name+' sera supprimée définitivement avec sa facture et tous ses versements. Le solde sera recalculé.';
    deletion.showModal();
  }
  function closeDialog(target){
    target.close();
    $('#add-client').focus({preventScroll:true});
  }
  $('#add-client').addEventListener('click',()=>openForm());
  form.elements.total.addEventListener('input',updateRemaining);
  form.elements.paid.addEventListener('input',updateRemaining);
  form.elements.extra.addEventListener('input',updateRemaining);
  $('#invoice-print').addEventListener('click',printInvoice);
  $('#invoice-form').addEventListener('submit',event=>{
    event.preventDefault();
    const client=clients.find(item=>item.id===selectedInvoice);
    if(!client||!storageKey)return;
    const amount=cents($('#invoice-amount').value);
    if(!amount){notify('Saisissez un montant supérieur à zéro.',true);return;}
    if(amount>owed(client)){notify('Le montant dépasse le reste à payer ('+amountText(owed(client))+').',true);return;}
    pay(client,amount);
  });
  search.addEventListener('input',renderList);
  filter.addEventListener('change',renderList);
  form.elements.name.addEventListener('input',()=>form.elements.name.setCustomValidity(''));
  document.querySelectorAll('[data-client-close]').forEach(button=>{
    button.addEventListener('click',()=>button.closest('dialog').close());
  });
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if(!storageKey)return;
    const values=Object.fromEntries(fields.map(field=>[field,form.elements[field].value.trim()]));
    if(!values.name){
      form.elements.name.setCustomValidity('Saisissez le nom du client.');
      form.elements.name.reportValidity();
      return;
    }
    const prior=clients.find(client=>client.id===editing)||{};
    if(editing&&form.dataset.snapshot!==JSON.stringify(prior)){
      $('#client-form-feedback').textContent='Cette fiche a changé. Fermez-la et rouvrez-la avant de continuer.';
      return;
    }
    const total=cents(form.elements.total.value),paid=cents(form.elements.paid.value)+cents(form.elements.extra.value);
    if(paid>total){$('#client-form-feedback').textContent='Le montant payé dépasse le montant total.';return;}
    if(creditsChanged(prior,paid))return;
    const record={...prior,id:editing??crypto.randomUUID(),...values,category:form.elements.category.value.trim(),total,paid};
    if(form.dataset.convert==='true'){
      if(convert(record,$('#client-form-feedback')))dialog.close();
      return;
    }
    const message=editing?'Fiche modifiée.':'Client ajouté.';
    if(save(editing?'edit':'add',record,message,$('#client-form-feedback')))closeDialog(dialog);
  });
  $('#client-delete-form').addEventListener('submit',event=>{
    event.preventDefault();
    if(!storageKey||removing===null)return;
    if(save('delete',null,'Client supprimé.',$('#client-delete-feedback'))){
      form.reset();delete form.dataset.snapshot;editing=removing=null;
      $('#client-delete-message').textContent='';
      closeDialog(deletion);
    }
  });
  window.addEventListener('storage',event=>{
    if(!storageKey||event.key!==storageKey)return;
    try{
      const data=read();
      clients=data.records;
      render();
      refreshCrm();
    }
    catch{report('Les fiches enregistrées n’ont pas pu être lues.',true);}
  });
  return {
    render,show(client){if(client.invoiceNo)openInvoice(client.id);else openForm(client);},
    names(){return [...new Set(clients.map(client=>client.name))];},
    records(){return clients;},
    activity(){return clients.filter(c=>c.createdDay).map(c=>({action:'add',day:c.createdDay}));},
    open(email){
      storageKey=crmStorageKey('clients',email);
      clients=[];
      search.value=filter.value='';
      report('');
      try{
        const data=read();
        clients=data.records;
      }
      catch{report('Les fiches enregistrées n’ont pas pu être lues.',true);}
      render();
    },
    close(){
      storageKey='';
      clients=[];
      editing=removing=selectedInvoice=null;
      if(dialog.open)dialog.close();
      if(deletion.open)deletion.close();
      form.reset();
      render();
      report('');
    }
  };
}
// Les versements sont rattachés à la fiche et disparaissent avec elle.
function paymentHistory(client){
  const list=client.payments||[];
  const prior=(client.paid||0)-sum(list.map(p=>p.amount));
  return prior?[{amount:prior,at:null},...list]:list;
}
function clientMovements(client){
  return paymentHistory(client).map(p=>({
    title:p.name||client.name,category:p.category??client.category,
    note:client.invoiceNo||'Fiche client',clientId:client.id,
    type:p.amount<0?'adjust':'client',amount:p.amount,at:p.at||'',
    day:p.day||(p.at?dateKey(new Date(p.at)):'')
  }));
}
function initializeSales(){
  const unit=$('#cash-unit'),form=$('#sale-form'),dialog=$('#sale-dialog');
  const search=$('#sales-search'),filter=$('#sales-filter'),month=$('#cash-month');
  const feedback=$('#sales-feedback'),error=$('#sale-form-feedback');
  const labels={client:'Versement',expense:'Dépense',income:'Recette',adjust:'Correction'};
  let key='',unitKey='',legacyUnit='',manual=[],type='',reversed=null,page=0;
  function records(){
    return [...manual,...clientWorkspace.records().flatMap(clientMovements)];
  }
  // Une annulation neutralise le mouvement d'origine, même après filtrage par date.
  function effective(){
    const items=records();
    const undone=new Set(items.map(x=>x.reverses).filter(Boolean));
    return items.filter(x=>!x.reverses&&!undone.has(x.id));
  }
  function totals(items=effective()){
    const income=sum(items.map(x=>Math.max(0,x.amount)));
    const expense=sum(items.map(x=>Math.max(0,-x.amount)));
    const due=sum(clientWorkspace.records().map(x=>(x.total||0)-(x.paid||0)));
    return {income,expense,balance:income-expense,due};
  }
  function read(){
    const list=JSON.parse(localStorage.getItem(key)||'[]');
    if(!Array.isArray(list)||!list.every(x=>x&&Number.isSafeInteger(x.amount)&&Object.hasOwn(labels,x.type)))throw Error('Journal invalide');
    return list;
  }
  function applyUnit(){
    const country=localStorage.getItem(unitKey)||'';
    const code=currencies[country]||localStorage.getItem(legacyUnit)||'EUR';
    if(!unit.options.length)fillRegions(unit);
    unit.options[0].textContent='Choisir un pays · '+code;
    unit.value=country;
    money=new Intl.NumberFormat('fr-FR',{style:'currency',currency:code,minimumFractionDigits:2,maximumFractionDigits:2});
    document.querySelectorAll('.cash-symbol').forEach(el=>el.textContent=code==='EUR'?'€':code);
  }
  function render(){
    if(!key)return;
    const items=records(),values=totals();
    for(const [k,v] of Object.entries(values))$('#cash-'+k).textContent=amountText(v);
    $('#cash-balance').classList.toggle('negative',values.balance<0);
    $('#unit-note').textContent='Devise de l’espace · '+money.resolvedOptions().currency+' · Le changement de pays ne convertit pas les montants.';
    renderRows(items);
  }
  function renderRows(items=records()){
    const query=foldSearch(search.value);
    const undone=new Set(items.map(x=>x.reverses).filter(Boolean));
    const linkedClients=new Map(clientWorkspace.records().map(c=>[c.id,c]));
    const visible=items.filter(x=>(!filter.value||x.type===filter.value)&&(!month.value||x.day.startsWith(month.value))&&foldSearch([x.title,x.note,x.category,...(x.items||[]).map(i=>i.name+' '+i.reference)].join(' ')).includes(query))
      .sort((a,b)=>b.day.localeCompare(a.day)||b.at.localeCompare(a.at));
    const rows=$('#sales-rows');
    rows.replaceChildren();
    const pageCount=Math.max(1,Math.ceil(visible.length/10));
    page=Math.min(page,pageCount-1);
    $('#cash-pages').hidden=pageCount===1;
    $('#cash-page').textContent=(page+1)+' / '+pageCount;
    $('#cash-prev').disabled=!page;
    $('#cash-next').disabled=page===pageCount-1;
    for(const x of visible.slice(page*10,page*10+10)){
      const row=rows.insertRow();
      const cell=(text,style='')=>{const td=row.insertCell();td.textContent=text;td.className=style;return td;};
      cell(x.day?dateLabel.format(new Date(x.day+'T12:00:00')):'Date inconnue');
      const detail=cell(x.title);
      if(x.note||x.items?.length){
        const note=document.createElement('small');
        note.textContent=[x.note,...(x.items||[]).map(i=>i.quantity+' × '+i.name+(i.reference?' · '+i.reference:''))].filter(Boolean).join(' · ');
        detail.append(note);
      }
      cell(x.category||'—');
      cell(labels[x.type]+(undone.has(x.id)?' · annulée':''));
      cell((x.amount>0?'+':'')+amountText(x.amount),x.amount>0?'num cash-in':'num cash-out');
      const action=cell('');
      const linked=linkedClients.get(x.clientId);
      if(linked||(x.id&&!x.reverses&&!undone.has(x.id))){
        const button=document.createElement('button');
        button.className='client-action';
        button.textContent=linked?(linked.invoiceNo?'Facture':'Fiche'):'Annuler';
        button.onclick=()=>linked?clientWorkspace.show(linked):openForm('adjust',x);
        action.append(button);
      }else action.textContent=x.clientId?'Fiche supprimée':'—';
    }
    $('#sales-empty').hidden=!!visible.length;
    $('#sales-results').textContent=visible.length+' / '+items.length+' mouvements · Solde de la sélection '+amountText(totals(visible.filter(x=>!x.reverses&&!undone.has(x.id))).balance);
  }
  $('#cash-prev').onclick=()=>{page--;renderRows();};
  $('#cash-next').onclick=()=>{page++;renderRows();};
  function reset(){page=0;search.value=filter.value=month.value='';renderRows();}
  function preview(){
    const delta=reversed?-reversed.amount:(type==='expense'?-1:1)*Math.round((form.elements.amount.valueAsNumber||0)*100);
    $('#cash-preview').textContent='Solde après opération  '+amountText(totals().balance+delta);
  }
  function openForm(kind,original=null){
    type=kind;reversed=original;form.reset();error.textContent='';
    lines.replaceChildren();
    $('#purchase').hidden=kind!=='expense';
    if(kind==='expense')addLine();
    const f=form.elements;
    $('#sale-dialog-title').textContent=original?'Annuler ce mouvement ?':kind==='expense'?'Ajouter une dépense':'Ajouter une recette';
    $('#cash-help').textContent=original?(original.items?.length?'Ce mouvement sera supprimé et ses quantités seront déduites du stock.':'Ce mouvement sera supprimé et le solde recalculé.'):kind==='expense'?'Indiquez le montant total effectivement réglé.':'Pour un versement client, utilisez sa fiche ou sa facture. Saisissez ici les autres entrées ou le solde initial.';
    f.title.placeholder=kind==='expense'?'Achat de matériel':'Cotisation, don, solde initial…';
    f.day.max=f.day.value=dateKey(new Date());
    for(const name of ['title','amount','day','category'])f[name].readOnly=!!original;
    if(original){
      f.title.value='Annulation · '+original.title;
      f.category.value=original.category;
      f.amount.value=(Math.abs(original.amount)/100).toFixed(2);
    }
    $('#cash-options').replaceChildren(...[...new Set([...(kind==='expense'?['Matériel','Transport','Loyer','Fournitures']:['Solde initial','Cotisation','Don']),...records().map(x=>x.category).filter(Boolean)])].map(x=>new Option(x,x)));
    preview();dialog.showModal();
  }
  const lines=$('#purchase-lines');
  function addLine(){
    const node=$('#item-template').content.firstElementChild.cloneNode(true);
    const name=node.querySelector('.item-name'),qty=node.querySelector('.item-qty'),ref=node.querySelector('.item-ref');
    const extra=!!lines.children.length;
    name.required=extra;qty.required=extra;
    if(extra)name.placeholder='Nom de l’article';
    node.querySelector('button').onclick=()=>{
      if(extra)node.remove();
      else{qty.value=name.value=ref.value='';qty.required=false;}
    };
    node.oninput=()=>{qty.required=extra||!!(name.value.trim()||ref.value.trim());};
    lines.append(node);
    if(extra)name.focus();
  }
  $('#more-items').onclick=addLine;
  form.elements.amount.oninput=preview;
  $('#add-sale').onclick=()=>openForm('expense');
  $('#add-income').onclick=()=>openForm('income');
  $('#cash-close').onclick=()=>dialog.close();
  $('#cash-reset').onclick=reset;
  for(const field of [search,filter,month])field.oninput=()=>{page=0;renderRows();};
  form.onsubmit=e=>{
    e.preventDefault();
    const f=form.elements,title=f.title.value.trim(),category=f.category.value.trim();
    if(!title||!category){error.textContent='Complétez le libellé et la catégorie.';return;}
    const amount=reversed?-reversed.amount:(type==='expense'?-1:1)*Math.round(f.amount.valueAsNumber*100);
    try{
      const current=read();
      if(reversed&&!current.some(x=>x.id===reversed.id)){error.textContent='Ce mouvement a déjà été supprimé.';return;}
      const items=[];
      for(const line of lines.children){
        const value=line.querySelector('.item-qty').value;
        const name=line.querySelector('.item-name').value.trim();
        const reference=line.querySelector('.item-ref').value.trim();
        if(!value&&!name&&!reference)continue;
        if(!/^[1-9][0-9]{0,8}$/.test(value)||(!name&&line!==lines.firstElementChild)){
          error.textContent='Vérifiez le nom et la quantité entière positive de chaque article.';return;
        }
        items.push({name:name||title,quantity:Number(value),reference,category});
      }
      const entry={id:crypto.randomUUID(),type,title,category,note:f.note.value.trim(),amount,
        day:f.day.value,at:new Date().toISOString(),items};
      const next=reversed?current.filter(x=>x.id!==reversed.id):[entry,...current];
      const saveCash=()=>localStorage.setItem(key,JSON.stringify(next));
      if((reversed||entry).items?.length){
        const issue=stockWorkspace.purchase(reversed||entry,!!reversed,saveCash);
        if(issue){error.textContent=issue;return;}
      }else saveCash();
      manual=next;
    }catch{error.textContent='Enregistrement impossible. Le solde reste inchangé.';return;}
    dialog.close();reset();refreshCrm();feedback.textContent=reversed?'Mouvement annulé.':'Mouvement enregistré · '+amountText(amount);
  };
  unit.onchange=()=>{
    const code=currencies[unit.value];
    if(!code)return;
    try{
      if(code!==money.resolvedOptions().currency&&(records().length||clientWorkspace.records().some(c=>c.total))&&
        !window.confirm('Afficher tous les montants en '+code+' sans conversion ? Le nombre reste identique sur les factures et dans la trésorerie.')){
        applyUnit();return;
      }
      localStorage.setItem(unitKey,unit.value);
      applyUnit();clientWorkspace.render();refreshCrm();
    }catch{applyUnit();feedback.textContent='Impossible de changer la devise.';}
  };
  function load(){
    try{manual=read();applyUnit();render();}
    catch{feedback.textContent='Journal illisible. Vérifiez le stockage du navigateur.';}
  }
  window.addEventListener('storage',e=>{
    if(key&&(e.key===key||e.key===unitKey)){load();clientWorkspace.render();refreshCrm();}
  });
  return {records:effective,totals,render,
    activity:()=>records().filter(x=>x.day),
    open(email){
      key=crmStorageKey('cash',email);unitKey=crmStorageKey('country',email);legacyUnit=crmStorageKey('currency',email);
      manual=[];feedback.textContent='';reset();load();clientWorkspace.render();
      const archive=$('#legacy-sales'),list=archive.querySelector('ul');
      archive.hidden=true;list.replaceChildren();
      try{
        const old=readCrmData(crmStorageKey('sales',email),s=>s&&Number.isSafeInteger(s.cents));
        for(const s of old.records){
          const li=document.createElement('li');
          li.textContent=[s.title,s.client,({won:'Gagnée',lost:'Perdue',open:'En cours'})[s.state],(s.cents/100).toFixed(2)+' €',s.wonOn].filter(Boolean).join(' · ');
          list.append(li);
        }
        archive.hidden=!old.records.length;
      }catch{feedback.textContent='Anciennes opportunités illisibles.';}
    },
    close(){key=unitKey='';manual=[];dialog.close();form.reset();reversed=null;$('#sales-rows').replaceChildren();}
  };
}
function initializeStock(){
  const statuses={available:'Disponible',low:'Stock faible',out:'En rupture'};
  const limit=999999999;
  const search=$('#stock-search');
  const filter=$('#stock-filter');
  const rows=$('#stock-rows');
  const feedback=$('#stock-feedback');
  const add=$('#add-stock');
  const form=$('#stock-form');
  const dialog=$('#stock-dialog');
  const moveForm=$('#stock-move-form');
  const moveDialog=$('#stock-move-dialog');
  const deletion=$('#stock-delete-dialog');
  const dialogs=[dialog,moveDialog,deletion];
  const validQuantity=value=>Number.isSafeInteger(value)&&value>=0&&value<=limit;
  const status=article=>article.quantity===0?'out':article.quantity<=article.threshold?'low':'available';
  const matches=(article,query)=>foldSearch([article.name,article.reference,article.category].join(' ')).includes(query);
  let key='';
  let articles=[];
  let activity=[];
  let selectedId=null;

  function read(){
    return readCrmData(key,article=>article&&typeof article.id==='string'&&
      typeof article.name==='string'&&typeof article.reference==='string'&&typeof article.category==='string'&&
      validQuantity(article.quantity)&&validQuantity(article.threshold));
  }
  function refresh(){
    try{
      const data=read();
      articles=data.records;
      activity=data.activity;
    }catch{feedback.textContent='L’inventaire enregistré n’a pas pu être lu.';}
    render();
  }
  function render(){
    $('#stock-article-count').textContent=count.format(articles.length);
    $('#stock-unit-count').textContent=count.format(sum(articles.map(article=>article.quantity)));
    $('#stock-low-count').textContent=count.format(articles.filter(article=>status(article)==='low').length);
    $('#stock-out-count').textContent=count.format(articles.filter(article=>status(article)==='out').length);
    renderStockCategories($('#stock-categories'),articles);
    renderRows();
  }
  function renderRows(){
    const query=foldSearch(search.value);
    const visible=articles.filter(article=>(!filter.value||status(article)===filter.value)&&matches(article,query));
    rows.replaceChildren();
    for(const article of visible){
      const row=rows.insertRow();
      row.setAttribute('role','row');
      const name=document.createElement('strong');
      name.textContent=article.name;
      const info=document.createElement('small');
      info.textContent=[article.reference,article.category].filter(Boolean).join(' · ');
      row.insertCell().append(name,info);
      const quantity=document.createElement('strong');
      quantity.textContent=count.format(article.quantity)+(article.quantity===1?' unité':' unités');
      const threshold=document.createElement('small');
      threshold.textContent='Seuil : '+count.format(article.threshold);
      row.insertCell().append(quantity,threshold);
      const availability=document.createElement('span');
      availability.className='client-pill stock-state';
      availability.dataset.state=status(article);
      availability.textContent=statuses[status(article)];
      row.insertCell().append(availability);
      const actions=document.createElement('div');
      actions.className='client-row-actions';
      for(const [label,handler,className] of [
        ['Mouvement',()=>openMove(article),'client-action'],
        ['Modifier',()=>openForm(article),'client-action'],
        ['Supprimer',()=>openDelete(article),'client-action client-danger']
      ]){
        const button=document.createElement('button');
        button.type='button';
        button.className=className;
        button.textContent=label;
        button.setAttribute('aria-label',label+' · '+article.name);
        button.addEventListener('click',handler);
        actions.append(button);
      }
      row.insertCell().append(actions);
      for(const cell of row.cells)cell.setAttribute('role','cell');
    }
    $('#stock-results').textContent=count.format(visible.length)+' / '+count.format(articles.length)+' articles';
    const empty=$('#stock-empty');
    empty.hidden=visible.length>0;
    empty.textContent=articles.length?'Aucun article ne correspond aux filtres.':'Ajoutez un premier article pour commencer.';
  }
  function openForm(article=null){
    selectedId=article?.id??null;
    form.reset();
    $('#stock-form-feedback').textContent='';
    $('#stock-dialog-title').textContent=article?'Modifier l’article':'Ajouter un article';
    form.elements.quantity.disabled=Boolean(article);
    form.elements.quantity.closest('.auth-field').hidden=Boolean(article);
    if(article){
      form.elements.itemName.value=article.name;
      form.elements.reference.value=article.reference;
      form.elements.category.value=article.category;
      form.elements.threshold.value=article.threshold;
    }
    dialog.showModal();
  }
  function openMove(article){
    selectedId=article.id;
    moveForm.reset();
    $('#stock-move-feedback').textContent='';
    $('#stock-move-item').textContent=article.name+' · '+count.format(article.quantity)+' unités disponibles';
    moveDialog.showModal();
  }
  function openDelete(article){
    selectedId=article.id;
    $('#stock-delete-feedback').textContent='';
    $('#stock-delete-message').textContent='L’article « '+article.name+' » sera supprimé de l’inventaire.';
    deletion.showModal();
  }
  function commit(action,details,target,error,message){
    if(!key)return;
    try{
      const current=read();
      const previous=current.records.find(article=>article.id===selectedId);
      if(action!=='add'&&!previous){
        error.textContent='Cet article a déjà été supprimé.';
        return;
      }
      let updated;
      if(action==='add')updated={id:crypto.randomUUID(),...details};
      else if(action==='edit')updated={...previous,...details};
      else if(action==='move')updated={...previous,quantity:previous.quantity+details.delta};
      if(updated&&!validQuantity(updated.quantity)){
        error.textContent=updated.quantity<0?'Stock insuffisant pour cette sortie.':'La quantité maximale est dépassée.';
        return;
      }
      const records=updateRecords(current.records,action,selectedId,updated);
      const event=crmEvent('stock',action,(updated??previous).name);
      event.delta=updated?updated.quantity-(previous?.quantity??0):0;
      const next=saveCrmData(key,records,current.activity,event);
      articles=next.records;
      activity=next.activity;
      if(updated){
        if(filter.value&&status(updated)!==filter.value)filter.value='';
        if(!matches(updated,foldSearch(search.value)))search.value='';
      }
    }catch{
      error.textContent='Impossible d’enregistrer le changement de stock dans le navigateur.';
      return;
    }
    target.close();
    render();
    refreshCrm();
    feedback.textContent=message;
    add.focus({preventScroll:true});
  }
  add.addEventListener('click',()=>openForm());
  search.addEventListener('input',renderRows);
  filter.addEventListener('change',renderRows);
  document.querySelectorAll('[data-stock-close]').forEach(button=>{
    button.addEventListener('click',()=>button.closest('dialog').close());
  });
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const error=$('#stock-form-feedback');
    const name=form.elements.itemName.value.trim();
    if(!name){
      error.textContent='Saisissez le nom de l’article.';
      form.elements.itemName.focus();
      return;
    }
    const details={name,reference:form.elements.reference.value.trim(),
      category:form.elements.category.value.trim(),threshold:form.elements.threshold.valueAsNumber};
    if(!selectedId)details.quantity=form.elements.quantity.valueAsNumber;
    commit(selectedId?'edit':'add',details,dialog,error,selectedId?'Article modifié.':'Article ajouté.');
  });
  moveForm.addEventListener('submit',event=>{
    event.preventDefault();
    const isEntry=moveForm.elements.direction.value==='in';
    const delta=moveForm.elements.quantity.valueAsNumber*(isEntry?1:-1);
    commit('move',{delta},moveDialog,$('#stock-move-feedback'),isEntry?'Entrée enregistrée.':'Sortie enregistrée.');
  });
  $('#stock-delete-form').addEventListener('submit',event=>{
    event.preventDefault();
    commit('delete',null,deletion,$('#stock-delete-feedback'),'Article supprimé.');
  });
  window.addEventListener('storage',event=>{
    if(key&&event.key===key){
      refresh();
      refreshCrm();
    }
  });
  return {
    // Préparer toutes les lignes avant de toucher au stockage.
    purchase(entry,undo,saveCash){
      const before=localStorage.getItem(key);
      const data=read();
      for(const item of entry.items){
        let article;
        if(undo){
          article=data.records.find(a=>a.id===item.stockId);
          if(!article||article.quantity<item.quantity)return 'Annulation impossible, stock insuffisant pour '+item.name+'.';
        }else{
          const sameName=a=>foldSearch(a.name)===foldSearch(item.name);
          const matches=data.records.filter(a=>item.reference
            ? foldSearch(a.reference)===foldSearch(item.reference)
            : sameName(a)&&(!a.category||foldSearch(a.category)===foldSearch(item.category)));
          if(matches.length>1)return 'Plusieurs articles correspondent à '+item.name+'. Précisez une référence unique.';
          article=matches[0];
          if(article&&!sameName(article))return 'Cette référence appartient déjà à '+article.name+'.';
          if(!article){
            article={id:crypto.randomUUID(),name:item.name,reference:item.reference,category:item.category,threshold:0,quantity:0};
            data.records.unshift(article);
          }
          item.stockId=article.id;
        }
        article.quantity+=undo?-item.quantity:item.quantity;
        if(!validQuantity(article.quantity))return 'Quantité hors limites pour '+item.name+'.';
      }
      localStorage.setItem(key,JSON.stringify(data));
      try{saveCash();}
      catch(err){
        if(before===null)localStorage.removeItem(key);else localStorage.setItem(key,before);
        throw err;
      }
      articles=data.records;activity=data.activity;
      search.value=filter.value='';render();
      return '';
    },
    records(){return articles;},
    activity(){
      const purchases=salesWorkspace.records().filter(x=>x.items?.length);
      return [...activity,...purchases.map(x=>({day:x.day,delta:sum(x.items.map(i=>i.quantity))}))];
    },
    open(email){
      key=crmStorageKey('stock',email);
      articles=[];
      activity=[];
      search.value=filter.value='';
      feedback.textContent='';
      refresh();
    },
    close(){
      key='';
      articles=[];
      activity=[];
      selectedId=null;
      for(const target of dialogs)if(target.open)target.close();
      render();
      feedback.textContent='';
    }
  };
}
function initializeAuth(){
  const storageKey='noria-demo-profile-v1';
  const auth=$('#auth-screen');
  const workspace=$('#workspace-shell');
  const sidebar=$('#sidebar');
  const form=$('#auth-form');
  const name=$('#auth-name');
  const email=$('#auth-email');
  const password=$('#auth-password');
  const confirm=$('#auth-confirm');
  const country=$('#auth-country'),socialCountry=$('#social-country');
  function setupCountry(input){
    fillRegions(input);
    input.closest('.region-field').hidden=mode!=='signup';
    input.disabled=mode!=='signup';
    input.required=mode==='signup';
    fieldError(input,'');
  }
  function checkCountry(input,errors){
    if(mode==='signup'&&!currencies[input.value])errors.set(input,'Choisissez le pays pour définir votre devise.');
  }
  const social=$('#social-dialog');
  const socialForm=$('#social-form');
  const profile=$('#profile');
  const providers=['Google','Facebook','X'];
  let mode='signin';
  let provider='';
  let authFrame=0;

  function readProfile(){
    for(const storage of ['localStorage','sessionStorage']){
      try{
        const saved=JSON.parse(window[storage].getItem(storageKey));
        if(saved&&typeof saved.name==='string'&&saved.name.trim()&&saved.name.length<=254&&
           typeof saved.email==='string'&&saved.email.includes('@')&&saved.email.length<=254&&
           (saved.provider==='Formulaire'||providers.includes(saved.provider))){
          return {name:saved.name,email:saved.email,provider:saved.provider};
        }
      }catch{}
    }
    return null;
  }
  function rememberProfile(user){
    const profileData=JSON.stringify(user);
    try{
      localStorage.setItem(storageKey,profileData);
    }catch{
      try{sessionStorage.setItem(storageKey,profileData);}catch{}
      return;
    }
    try{sessionStorage.removeItem(storageKey);}catch{}
  }
  function emailName(address){
    const localPart=address.split('@')[0];
    return localPart.replace(/[._-]+/g,' ').trim()||address;
  }
  function renderProfile(){
    const {name,email,provider}=activeProfile;
    $('#profile-name').textContent=name;
    $('#profile-full-name').textContent=name;
    $('#profile-email').textContent=email;
    $('#profile-provider').textContent=provider==='Formulaire'?'Connexion locale de démonstration':'Simulation '+provider;
    $('#profile-avatar').textContent=name.split(/\s+/).slice(0,2).map(part=>Array.from(part)[0]).join('').toLocaleUpperCase('fr-FR');
  }
  function openWorkspace(user,{restore=false}={}){
    activeProfile=user;
    clientWorkspace.open(user.email);
    salesWorkspace.open(user.email);
    stockWorkspace.open(user.email);
    rememberProfile(user);
    if(!restore){
      history.replaceState(null,'','#overview');
      series=overview.series[0];
    }
    if(social.open)social.close();
    form.reset();
    socialForm.reset();
    resetReveals();
    auth.hidden=true;
    workspace.hidden=false;
    sidebar.hidden=false;
    renderProfile();
    showToday();
    handleRoute(true);
    if(!restore){
      workspace.classList.remove('workspace-enter');
      requestAnimationFrame(()=>{if(activeProfile&&!paused())workspace.classList.add('workspace-enter');});
      $('#hero-title').tabIndex=-1;
      $('#hero-title').focus({preventScroll:true});
      window.scrollTo(0,0);
    }
  }
  function switchMode(next){
    mode=next;
    setupCountry(country);
    const signup=mode==='signup';
    document.querySelectorAll('[data-auth-mode]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.authMode===mode)));
    $('#auth-title').textContent=signup?'Créer un compte':'Se connecter';
    $('#auth-intro').textContent=signup?'Renseignez les informations de votre profil.':'Accédez à votre tableau de bord.';
    $('#auth-name-optional').hidden=signup;
    $('#auth-confirm-field').hidden=!signup;
    password.autocomplete=signup?'new-password':'current-password';
    name.required=signup;
    confirm.disabled=!signup;
    confirm.required=signup;
    password.value=confirm.value='';
    resetReveals();
    setErrors([name,email,password,confirm],new Map());
    form.querySelector('.auth-primary span').textContent=signup?'Créer mon compte':'Se connecter';
    $('#auth-status').textContent='';
  }
  function signOut({fromAnotherTab=false}={}){
    if(!fromAnotherTab){
      try{localStorage.removeItem(storageKey);}catch{}
    }
    try{sessionStorage.removeItem(storageKey);}catch{}
    activeProfile=null;
    clientWorkspace.close();
    salesWorkspace.close();
    stockWorkspace.close();
    profile.open=false;
    workspace.hidden=true;
    sidebar.hidden=true;
    toggleMenu(false);
    ['profile-name','profile-full-name','profile-email','profile-provider','profile-avatar'].forEach(id=>document.getElementById(id).textContent='');
    auth.hidden=false;
    form.reset();
    switchMode('signin');
    history.replaceState(null,'',location.pathname+location.search);
    document.title='Noria · Connexion';
    window.scrollTo(0,0);
    $('#auth-title').focus({preventScroll:true});
    $('#auth-status').textContent='Vous êtes déconnecté de la démo.';
  }
  function setReveal(button,visible){
    const input=document.getElementById(button.getAttribute('aria-controls'));
    input.type=visible?'text':'password';
    button.setAttribute('aria-pressed',String(visible));
    button.querySelector('use').setAttribute('href',visible?'#i-eye-off':'#i-eye');
  }
  function resetReveals(){
    form.querySelectorAll('.reveal').forEach(button=>setReveal(button,false));
  }
  function fieldError(input,message){
    if(message)input.setAttribute('aria-invalid','true');
    else input.removeAttribute('aria-invalid');
    document.getElementById(input.id+'-error').textContent=message;
  }
  function setErrors(fields,errors){
    for(const field of fields)fieldError(field,errors.get(field)||'');
  }
  function profileErrors(nameField,emailField){
    const errors=new Map();
    if(nameField.required&&!nameField.value.trim())errors.set(nameField,'Saisissez votre nom complet.');
    if(!emailField.value.trim())errors.set(emailField,'Saisissez votre adresse e-mail.');
    else if(emailField.validity.typeMismatch)errors.set(emailField,'Saisissez une adresse e-mail valide.');
    return errors;
  }
  async function enterDemo(formElement,user){
    if(mode==='signup'){
      const region=formElement.elements.country.value;
      try{
        const key=crmStorageKey('country',user.email);
        const previous=localStorage.getItem(key);
        if(previous&&previous!==region){
          fieldError(formElement.elements.country,'Ce profil existe déjà. Modifiez son pays dans Trésorerie.');
          return;
        }
        if(!previous&&(localStorage.getItem(crmStorageKey('clients',user.email))||localStorage.getItem(crmStorageKey('cash',user.email)))){
          if(!window.confirm('Cet espace existe déjà. Appliquer '+currencies[region]+' sans convertir les montants ?'))return;
        }
        localStorage.setItem(key,region);
      }catch{fieldError(formElement.elements.country,'Impossible de sauvegarder le pays dans ce navigateur.');return;}
    }
    const submit=formElement.querySelector('button[type=submit]');
    const label=submit.querySelector('span');
    const previous=label.textContent;
    submit.disabled=true;
    formElement.setAttribute('aria-busy','true');
    label.textContent='Ouverture de l’espace…';
    const status=formElement===form?$('#auth-status'):$('#social-status');
    status.textContent='Ouverture de l’espace de démonstration…';
    await new Promise(resolve=>setTimeout(resolve,paused()?0:360));
    submit.disabled=false;
    label.textContent=previous;
    formElement.removeAttribute('aria-busy');
    status.textContent='';
    if(formElement===socialForm&&!social.open)return;
    openWorkspace(user);
  }
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if(form.hasAttribute('aria-busy')||socialForm.hasAttribute('aria-busy'))return;
    const errors=profileErrors(name,email);
    if(password.value.length<8)errors.set(password,'Saisissez au moins 8 caractères.');
    if(mode==='signup'&&(!confirm.value||confirm.value!==password.value)){
      errors.set(confirm,confirm.value?'Les mots de passe doivent correspondre.':'Confirmez le mot de passe.');
    }
    checkCountry(country,errors);
    setErrors([name,email,password,confirm,country],errors);
    if(errors.size){
      errors.keys().next().value.focus();
      $('#auth-status').textContent='Vérifiez les champs signalés.';
      return;
    }
    const address=email.value.trim();
    const user={name:name.value.trim()||emailName(address),email:address,provider:'Formulaire'};
    password.value=confirm.value='';
    resetReveals();
    enterDemo(form,user);
  });
  const socialName=$('#social-name');
  const socialEmail=$('#social-email');
  document.querySelectorAll('[data-provider]').forEach(button=>button.addEventListener('click',()=>{
    if(form.hasAttribute('aria-busy')||socialForm.hasAttribute('aria-busy'))return;
    provider=button.dataset.provider;
    $('#social-title').textContent='Simulation '+provider;
    $('#social-intro').textContent='Saisissez un nom et un e-mail fictifs pour prévisualiser votre profil dans Noria.';
    socialForm.reset();
    $('#social-status').textContent='';
    setupCountry(socialCountry);
    socialCountry.value=country.value;
    socialName.value=name.value;
    socialEmail.value=email.value;
    setErrors([socialName,socialEmail],new Map());
    social.showModal();
    socialName.focus();
  }));
  socialForm.addEventListener('submit',event=>{
    event.preventDefault();
    if(socialForm.hasAttribute('aria-busy'))return;
    const errors=profileErrors(socialName,socialEmail);
    checkCountry(socialCountry,errors);
    setErrors([socialName,socialEmail,socialCountry],errors);
    if(errors.size){
      $('#social-status').textContent='Vérifiez les champs signalés.';
      errors.keys().next().value.focus();
      return;
    }
    enterDemo(socialForm,{name:socialName.value.trim(),email:socialEmail.value.trim(),provider});
  });
  $('#social-close').addEventListener('click',()=>social.close());
  document.querySelectorAll('[data-auth-mode]').forEach(button=>button.addEventListener('click',()=>{
    if(!form.hasAttribute('aria-busy')&&button.dataset.authMode!==mode)switchMode(button.dataset.authMode);
  }));
  form.querySelectorAll('.reveal').forEach(button=>button.addEventListener('click',()=>setReveal(button,button.getAttribute('aria-pressed')!=='true')));
  for(const field of [name,email,password,confirm,socialName,socialEmail,country,socialCountry])field.addEventListener('input',()=>{
    fieldError(field,'');
    if(field===password&&confirm.value)fieldError(confirm,'');
  });
  $('#sign-out').addEventListener('click',()=>signOut());
  window.addEventListener('storage',event=>{
    if(activeProfile&&event.key===storageKey&&event.newValue===null){
      signOut({fromAnotherTab:true});
    }
  });
  document.addEventListener('click',event=>{
    if(profile.open&&!profile.contains(event.target))profile.open=false;
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&profile.open){
      profile.open=false;
      profile.querySelector('summary').focus();
    }
  });
  auth.addEventListener('pointermove',event=>{
    if(paused()||event.pointerType==='touch')return;
    const {clientX:x,clientY:y}=event;
    cancelAnimationFrame(authFrame);
    authFrame=requestAnimationFrame(()=>{
      auth.style.setProperty('--auth-x',Math.round(x/innerWidth*100)+'%');
      auth.style.setProperty('--auth-y',Math.round(y/innerHeight*100)+'%');
    });
  },{passive:true});
  form.querySelector('fieldset').disabled=false;
  socialForm.querySelector('fieldset').disabled=false;
  const saved=readProfile();
  if(saved)openWorkspace(saved,{restore:true});
  else document.title='Noria · Connexion';
}

initializeFonts();
const clientWorkspace=initializeClients();
const salesWorkspace=initializeSales();
const stockWorkspace=initializeStock();
initializeAuth();
