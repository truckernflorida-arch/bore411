/* Daily bore report & delay log (Dec 5, 2026). Everything stays in the browser (localStorage b411dailylog); nothing is sent anywhere.
   Rules: FDOT Standard Specifications FY 2026-27 5-12.2.2, 8-7.3.2, 555-2.2(2), 555-3.4, 555-4.1, 555-5.1, 555-5.2 (read Dec 5, 2026); F.S. 556.105 ticket life via B411.ticketExpiry. */
(function(){
const B=window.B411,esc=B.esc,$=i=>document.getElementById(i),KEY='b411dailylog';
const J=['jCo','jLic','jJob','jLoc','jFor','jNo','jOwn','jNtc','jDay','jTk','jTkD'];
const D=['dDate','dCrew','dN','dS','dE','dRig','dWx','dWxH','dWat','dPh','dBag','dAdd','dHaul','dIRt','dUt','dDamT','dVis','dSbH','dSbC','dIdle','dSbT','dNote','dBy'];
const DC=['dRain','dAddOk','dIR','dCon','dDam','dCtl','dSbEnd'];
const STEP={pilot:'Pilot',ream:'Ream',pull:'Pullback',other:'Other'};
const CAUSE={direct:'Owner / engineer / prime direction or hold',util:'Utility conflict or relocation not done',mark:'Unmarked or mis-marked utility (811)',site:'Differing site conditions',plans:'Plans or permit problem',mat:'Materials not delivered (by others)',access:'No access / other trades in the way',wx:'Weather',own:'Own equipment breakdown or supply',other:'Other'};
let S={job:{},days:[],cur:null,rows:[]};
try{const o=JSON.parse(localStorage.getItem(KEY)||'null');if(o&&typeof o==='object'){S.job=o.job||{};S.days=Array.isArray(o.days)?o.days:[];S.cur=o.cur||null;S.rows=Array.isArray(o.rows)?o.rows:[]}}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const pd=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(s||'');return m?new Date(Date.UTC(+m[1],m[2]-1,+m[3])):null};
const ymd=d=>d.toISOString().slice(0,10);
const addD=(s,n)=>{const d=pd(s);return d?ymd(new Date(d.getTime()+n*864e5)):''};
const fd=s=>{const d=pd(s);return d?d.toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'numeric',year:'numeric'}):''};
const today=()=>{const n=new Date();return n.getFullYear()+'-'+String(n.getMonth()+1).padStart(2,'0')+'-'+String(n.getDate()).padStart(2,'0')};
const diff=(a,b)=>Math.round((pd(b)-pd(a))/864e5);
const num=x=>{const v=parseFloat(x);return isFinite(v)&&v>=0?v:0};
const f1=x=>(Math.round(x*10)/10).toLocaleString('en-US');
const J_=k=>(S.job[k]||'').toString().trim();
const fdot=()=>J_('jOwn')==='fdot';
function hrs(d){if(!d.dS||!d.dE)return 0;const [a,b]=d.dS.split(':').map(Number),[c,e]=d.dE.split(':').map(Number);let h=(c*60+e-(a*60+b))/60;if(h<0)h+=24;return h}
const crewH=d=>hrs(d)*(num(d.dN)||1);
const feet=d=>(d.rows||[]).reduce((s,r)=>s+num(r.ft),0);
const pulls=d=>(d.rows||[]).filter(r=>r.done);
const isWx=d=>!!d.dRain||(num(J_('jDay'))>0&&num(d.dWxH)>=num(J_('jDay'))/2);
function tkExp(){const c=J_('jTkD');if(!pd(c))return '';try{return B.ticketExpiry(c)}catch(e){return ''}}
function flags(d){const f=[],ex=tkExp();
 if(d.dIR)f.push('Frac-out');if(d.dCon)f.push('Possible contamination');if(d.dDam)f.push('Damage');
 if(isWx(d))f.push('Weather day');if(d.dSbC&&num(d.dSbH))f.push('Standby: '+(CAUSE[d.dSbC]||d.dSbC));
 if(ex&&d.dDate>ex)f.push('After 811 ticket expired');
 if(fdot()&&d.dPh!==''&&d.dPh!=null&&num(d.dPh)<6)f.push('Mix water pH under 6.0');
 if(fdot()&&(d.dAdd||'').trim()&&!d.dAddOk)f.push('Additives without written OK');
 return f}
/* ---------- form ---------- */
function readDay(){const d={};D.forEach(k=>d[k]=$(k).value.trim());DC.forEach(k=>d[k]=$(k).checked);d.rows=S.rows.map(r=>Object.assign({},r));return d}
function fillDay(d){d=d||{};D.forEach(k=>$(k).value=d[k]==null?'':d[k]);DC.forEach(k=>$(k).checked=!!d[k]);S.rows=(d.rows||[]).map(r=>Object.assign({},r));drawRows()}
function drawRows(){$('bb').innerHTML=S.rows.map((r,i)=>{const n=i+1;return `<tr class="qrow"><td data-l="Bore / station"><input class="d" aria-label="Bore ${n} name or station" data-i="${i}" data-k="id" value="${esc(r.id||'')}" placeholder="e.g. Bore 3, Sta 12+40"></td><td data-l="Product"><input class="d" aria-label="Bore ${n} product" data-i="${i}" data-k="prod" value="${esc(r.prod||'')}" placeholder='e.g. 2-2" HDPE SDR 11'></td><td data-l="Step"><select aria-label="Bore ${n} step" data-i="${i}" data-k="step">${Object.keys(STEP).map(s=>`<option value="${s}"${s===(r.step||'pilot')?' selected':''}>${STEP[s]}</option>`).join('')}</select></td><td data-l="Feet today"><input class="n" type="number" min="0" step="any" inputmode="decimal" aria-label="Bore ${n} feet today" data-i="${i}" data-k="ft" value="${esc(r.ft||'')}"></td><td data-l="Rods"><input class="n" type="number" min="0" step="1" inputmode="numeric" aria-label="Bore ${n} rods" data-i="${i}" data-k="rods" value="${esc(r.rods||'')}"></td><td data-l="Pullback done"><input type="checkbox" style="width:auto" aria-label="Bore ${n} pullback done today" data-i="${i}" data-k="done"${r.done?' checked':''}></td><td><button type="button" class="btn s" data-x="${i}" aria-label="Remove bore ${n}" style="padding:6px 10px;margin:0">✕</button></td></tr>`}).join('')||'<tr><td colspan="7" class="mut">No bores added for this day.</td></tr>'}
$('bb').addEventListener('input',e=>{const t=e.target,i=t.dataset.i;if(i==null||t.type==='checkbox')return;S.rows[i][t.dataset.k]=t.value;draft()});
$('bb').addEventListener('change',e=>{const t=e.target,i=t.dataset.i;if(i==null)return;S.rows[i][t.dataset.k]=t.type==='checkbox'?t.checked:t.value;if(t.dataset.k==='done'&&t.checked){S.rows[i].step='pull';drawRows()}draft()});
$('bb').addEventListener('click',e=>{const x=e.target.dataset.x;if(x!=null){S.rows.splice(+x,1);drawRows();draft()}});
$('bAddB').onclick=()=>{const l=S.rows[S.rows.length-1];S.rows.push({id:'',prod:l?l.prod:'',step:'pilot',ft:'',rods:'',done:false});drawRows();draft()};
function draft(){S.cur=readDay();save()}
/* ---------- job ---------- */
J.forEach(k=>{$(k).value=S.job[k]||'';$(k).addEventListener('input',()=>{S.job[k]=$(k).value;save();all()});$(k).addEventListener('change',()=>{S.job[k]=$(k).value;save();all()})});
D.forEach(k=>{$(k).addEventListener('input',draft);$(k).addEventListener('change',draft)});DC.forEach(k=>$(k).addEventListener('change',draft));
function tk(){const ex=tkExp(),o=$('tkOut');if(!ex){o.textContent='Enter the call-in date to see when the ticket runs out.';return}
 const t=today(),left=diff(t,ex);o.innerHTML=`Ticket good through end of day <b>${esc(fd(ex))}</b> (F.S. 556.105, 30 calendar days; <a href="/tools.html">811 calculator</a>). `+(left<0?'<span class="late">Expired. You need a new ticket before digging.</span>':left<=5?`<span class="flag">${left} day${left===1?'':'s'} left.</span>`:`${left} days left.`)}
/* ---------- log ---------- */
const sorted=()=>S.days.slice().sort((a,b)=>a.dDate<b.dDate?-1:1);
function drawLog(){const L=sorted().reverse();$('lgb').innerHTML=L.map(d=>{const f=flags(d);return `<tr><td>${esc(fd(d.dDate))}</td><td>${hrs(d)?f1(crewH(d)):''}</td><td>${feet(d)?f1(feet(d)):''}</td><td>${pulls(d).map(r=>esc(r.id||'bore')).join(', ')}</td><td>${num(d.dSbH)?f1(num(d.dSbH))+' h':''}</td><td>${f.map(esc).join('; ')}</td><td><button type="button" class="btn s" data-ed="${esc(d.dDate)}" style="padding:6px 10px;margin:0 4px 0 0">Edit</button><button type="button" class="btn s" data-del="${esc(d.dDate)}" style="padding:6px 10px;margin:0" aria-label="Delete ${esc(fd(d.dDate))}">✕</button></td></tr>`}).join('')||'<tr><td colspan="7" class="mut">No days saved yet.</td></tr>'}
$('lgb').addEventListener('click',e=>{const ed=e.target.dataset.ed,de=e.target.dataset.del;
 if(ed){fillDay(S.days.find(d=>d.dDate===ed));draft();$('sMsg').textContent='Loaded '+fd(ed)+' into the form. Save to update it.';$('dDate').focus()}
 if(de&&confirm('Delete the report for '+fd(de)+'?')){S.days=S.days.filter(d=>d.dDate!==de);save();all()}});
function totals(){const L=S.days;if(!L.length){$('tot').innerHTML='<p>Save a day to see totals.</p>';return}
 const by={};let ch=0,sb=0,wx=0,wxh=0,bag=0,fr=0;const sbc={};
 L.forEach(d=>{ch+=crewH(d);bag+=num(d.dBag);if(isWx(d))wx++;wxh+=num(d.dWxH);if(d.dIR)fr++;if(num(d.dSbH)){sb+=num(d.dSbH);const c=CAUSE[d.dSbC]||'Cause not given';sbc[c]=(sbc[c]||0)+num(d.dSbH)}(d.rows||[]).forEach(r=>{const s=STEP[r.step]||'Pilot';by[s]=(by[s]||0)+num(r.ft)})});
 const s=sorted(),nb=L.reduce((n,d)=>n+pulls(d).length,0);
 $('tot').innerHTML=`<p>${L.length} day${L.length===1?'':'s'} logged, ${esc(fd(s[0].dDate))} to ${esc(fd(s[s.length-1].dDate))}. Crew hours: <b>${f1(ch)}</b>.</p><p>Feet logged: ${Object.keys(by).map(k=>`${k} <b>${f1(by[k])}</b>`).join(', ')||'none'}. Bores with pullback done: <b>${nb}</b>.</p><p>Weather days (lost half the day or more): <b>${wx}</b>; hours lost to weather: ${f1(wxh)}. Frac-out days: ${fr}. Bentonite: ${f1(bag)} bags.</p><p>Standby: <b>${f1(sb)} h</b>${Object.keys(sbc).length?' ('+Object.keys(sbc).map(k=>esc(k)+' '+f1(sbc[k])+' h').join('; ')+')':''}.</p>`}
function period(){const a=$('pF').value,b=$('pT').value,L=S.days.filter(d=>(!a||d.dDate>=a)&&(!b||d.dDate<=b));
 if(!L.length){$('per').innerHTML='<p class="mut">No saved days in that range.</p>';return}
 const g={};L.forEach(d=>(d.rows||[]).forEach(r=>{const k=(r.prod||'Product not given')+'|'+(STEP[r.step]||'Pilot');g[k]=(g[k]||0)+num(r.ft)}));
 const ks=Object.keys(g).sort();
 $('per').innerHTML=`<div class="tbl"><table><caption>${L.length} day${L.length===1?'':'s'}${a?' from '+esc(fd(a)):''}${b?' through '+esc(fd(b)):''}</caption><thead><tr><th>Product</th><th>Step</th><th>Feet</th></tr></thead><tbody>${ks.map(k=>{const [p,s]=k.split('|');return `<tr><td>${esc(p)}</td><td>${esc(s)}</td><td>${f1(g[k])}</td></tr>`}).join('')||'<tr><td colspan="3" class="mut">No footage logged.</td></tr>'}</tbody></table></div><p class="mut">Bore411 adds up what you logged. Pullback feet are usually what gets billed per foot installed; check how your contract measures it, then type the quantity into this period on the <a href="/payapp.html">pay request builder</a>.</p>`}
['pF','pT'].forEach(k=>$(k).addEventListener('change',period));
/* ---------- clocks ---------- */
function events(){const ev=[];const open={};
 sorted().forEach(d=>{const c=d.dSbC;if(!c||(!num(d.dSbH)&&!d.dCtl))return;const e=open[c];
  if(e&&!e.ended&&diff(e.last,d.dDate)<=4){e.last=d.dDate;e.h+=num(d.dSbH);e.ctl=e.ctl||d.dCtl;e.days.push(d);if(d.dSbEnd)e.ended=true}
  else{const n={cause:c,start:d.dDate,last:d.dDate,h:num(d.dSbH),ctl:!!d.dCtl,days:[d],ended:!!d.dSbEnd};open[c]=n;ev.push(n)}});
 return ev}
function due(lbl,s,src){if(!s)return `<li>${lbl}: <span class="mut">${src}</span></li>`;const left=diff(today(),s);return `<li>${lbl}: <b>${esc(fd(s))}</b> ${left<0?'<span class="late">(passed)</span>':`(${left} day${left===1?'':'s'} left)`}${src?` <span class="ref">${src}</span>`:''}</li>`}
function clocks(){const ev=events(),n=parseInt(J_('jNtc'),10),F=fdot();let h='';
 const real=ev.filter(e=>e.cause!=='wx'&&e.cause!=='own');
 if(!J_('jOwn'))h+='<p class="mut">Pick the job owner in step 1 to see the right clocks.</p>';
 real.forEach(e=>{h+=`<h4 style="margin:10px 0 2px">${esc(CAUSE[e.cause]||e.cause)}</h4><p class="mut" style="margin:0">Started ${esc(fd(e.start))}${e.ended?', ended '+esc(fd(e.last)):', still going as of '+esc(fd(e.last))} · ${e.days.length} logged day${e.days.length===1?'':'s'}, ${f1(e.h)} standby h${e.ctl?' · held up controlling work':''}</p><ul>`;
  if(F){h+=due('Written notice of intent + preliminary time extension request to the Engineer',addD(e.start,10),'FDOT 5-12.2.2, 10 days after the delay starts');
   h+=due('Request for Contract Time extension',e.ended?addD(e.last,30):'','FDOT 5-12.2.2 / 8-7.3.2, 30 days after the delay ends'+(e.ended?'':' (tick "This delay ended today" on the last day)'));
   if(!e.ctl)h+='<li class="mut">FDOT gives time or money only for delays to a controlling work item; on other items, idle labor and equipment only, at 4-3.2.1 rates (5-12.2.2).</li>'}
  if(n>=0&&!isNaN(n))h+=due(`Notice under your contract (${n} day${n===1?'':'s'})`,addD(e.start,n),'from step 1');
  else if(!F)h+='<li class="mut">Enter your contract\'s notice days in step 1 to get a date.</li>';
  h+='</ul>'});
 if(F&&real.length)h+='<p class="mut">Working for a prime? FDOT\'s clock runs against the prime, so the prime needs your notice sooner. Send it to the prime right away and in writing.</p>';
 if(!real.length)h+='<p class="mut">No owner-side delays logged. Log standby hours with a cause to start a clock.</p>';
 const own=ev.filter(e=>e.cause==='own');if(own.length)h+=`<p class="mut">${own.length} delay${own.length===1?'':'s'} from your own equipment or supply: no notice clock (and no FDOT time, 8-7.3.2).</p>`;
 const wx=S.days.filter(isWx).length;
 h+=`<h4 style="margin:10px 0 2px">Weather</h4><p class="mut" style="margin:0">${wx} weather day${wx===1?'':'s'} logged.`+(F?' FDOT grants weather days day for day when you could not work at least half of the normal work day on controlling items, without a request; no added pay. If you disagree with the Engineer\'s weather-day notice, object in writing within 10 calendar days of getting it (8-7.3.2).':' Weather days come from your contract; your log is the proof.')+'</p>';
 $('dly').innerHTML=h;
 const done=[];sorted().forEach(d=>pulls(d).forEach(r=>done.push({d:d.dDate,r})));
 let g=F?'':'<p class="mut">These are FDOT Section 555 clocks. On county, city, utility or private jobs, the permit or specs set the rules; the dates are shown as a guide.</p>';
 if(!done.length)g+='<p class="mut">No bores marked "Pullback done" yet.</p>';
 done.forEach(x=>{g+=`<h4 style="margin:10px 0 2px">${esc(x.r.id||'Bore')} ${x.r.prod?'· '+esc(x.r.prod):''}</h4><p class="mut" style="margin:0">Pullback done ${esc(fd(x.d))}</p><ul>`+due('Excess slurry and spoils cleaned up',addD(x.d,2),'555-2.2 item 2, within 48 hours')+due('Bore Path Report to the Engineer',addD(x.d,7),'555-5.1, within 7 days (<a href="/fdot-bore.html">builder</a>)')+'</ul>'});
 if(done.length){const last=done[done.length-1].d;g+=`<ul>${due('As-built plans, all bores (good and failed), if this was the end of the work',addD(last,30),'555-5.2, 30 calendar days')}</ul>`}
 if(S.days.some(d=>d.dCon))g+='<p class="flag">You logged signs of contamination. On FDOT jobs, contact the Engineer at once and do not keep drilling without approval; test and dispose of the drilling fluid properly (555-4.1).</p>';
 $('fin').innerHTML=g;
 const sel=$('nSel'),v=sel.value;sel.innerHTML=real.length?real.map((e,i)=>`<option value="${i}">${esc(fd(e.start))}: ${esc(CAUSE[e.cause]||e.cause)}</option>`).join(''):'<option value="">No delays logged</option>';if(v&&real[v])sel.value=v;notice(real)}
function notice(real){real=real||events().filter(e=>e.cause!=='wx'&&e.cause!=='own');const e=real[$('nSel').value];if(!e){$('nTxt').textContent='Log a day with standby hours and a cause (other than weather or your own equipment) to build a notice.';return}
 const F=fdot(),co=J_('jCo')||'[Your company]',idle=[...new Set(e.days.map(d=>d.dIdle).filter(Boolean))],what=e.days.filter(d=>d.dSbT).map(d=>`  ${fd(d.dDate)}: ${d.dSbT}`);
 const t=[fd(today()),'',`To: ${J_('jFor')||'[Prime / Engineer / owner]'}`,`From: ${co}${J_('jLic')?' (Lic. '+J_('jLic')+')':''}`,`Re: ${J_('jJob')||'[Job]'}${J_('jNo')?' — '+J_('jNo'):''}${J_('jLoc')?', '+J_('jLoc'):''}`,`Subject: Written notice of delay${F?' and preliminary request for time extension':''}`,'',
 `This is written notice that our work on this job has been delayed starting ${fd(e.start)}${e.ended?' and ending '+fd(e.last):'; the delay is continuing'}.`,
 `Cause: ${CAUSE[e.cause]||e.cause}.`,`Our daily reports show ${e.days.length} day${e.days.length===1?'':'s'} affected and ${f1(e.h)} crew standby hours so far${e.ctl?', and the delay is holding up controlling work':''}.`];
 if(idle.length)t.push('Idle: '+idle.join('; ')+'.');if(what.length)t.push('','What happened:',...what);
 t.push('',F?`We intend to seek additional compensation and an extension of Contract Time for this delay, per FDOT Standard Specifications 5-12.2.2 and 8-7.3.2. ${e.ended?'We will submit the request for Contract Time extension within 30 calendar days after the end of the delay.':'We will submit the request for Contract Time extension within 30 calendar days after the delay ends.'} If this notice goes to the prime contractor, please pass it on to the Department.`:'We are giving this notice under our contract and ask for the time and costs the contract allows for this delay.',
 'Our daily reports are available on request. Please tell us how you want us to proceed.','',co,J_('jCo')?'':'[Name, title]');
 $('nTxt').textContent=t.join('\n')}
$('nSel').addEventListener('change',()=>notice());
$('bNCopy').onclick=()=>copy($('nTxt').textContent,$('bNCopy'));
/* ---------- output ---------- */
const hdr=()=>`<h3>${esc(J_('jCo')||'Daily bore report')}</h3><p class="mut">${[J_('jLic')?'Lic. '+esc(J_('jLic')):'',J_('jJob')?'Job: '+esc(J_('jJob')):'',J_('jNo')?esc(J_('jNo')):'',J_('jLoc')?esc(J_('jLoc')):'',J_('jFor')?'For: '+esc(J_('jFor')):'',J_('jTk')?'811 ticket '+esc(J_('jTk'))+(tkExp()?' (good through '+esc(fd(tkExp()))+')':''):''].filter(Boolean).join(' · ')}</p>`;
function dayHtml(d){const L=(k,v)=>v?`<tr><th>${k}</th><td>${esc(v)}</td></tr>`:'',f=flags(d);
 return `<h4>Daily report: ${esc(fd(d.dDate)||'date not set')}</h4><div class="tbl"><table><tbody>${L('Crew',[d.dCrew,d.dN?d.dN+' on site':''].filter(Boolean).join(' · '))}${L('Hours',d.dS&&d.dE?`${d.dS}–${d.dE} (${f1(hrs(d))} h, ${f1(crewH(d))} crew h)`:'')}${L('Equipment',d.dRig)}${L('Weather',[d.dWx,d.dRain?'Lost half the day or more to weather':'',num(d.dWxH)?f1(num(d.dWxH))+' h lost':''].filter(Boolean).join(' · '))}${L('Water / mud',[d.dWat?'Water: '+d.dWat:'',d.dPh?'pH '+d.dPh:'',num(d.dBag)?num(d.dBag)+' bags bentonite':'',d.dAdd?'Additives: '+d.dAdd+(d.dAddOk?' (Engineer OK on file)':''):''].filter(Boolean).join(' · '))}${L('Hauled',d.dHaul)}${L('Frac-out',d.dIR?('Yes. '+(d.dIRt||'')):'')}${L('Utilities / obstructions',d.dUt)}${L('Contamination signs',d.dCon?'Yes':'')}${L('Damage',d.dDam?('Yes. '+(d.dDamT||'')):'')}${L('Standby',num(d.dSbH)?`${f1(num(d.dSbH))} h · ${CAUSE[d.dSbC]||'cause not given'}${d.dCtl?' · held up controlling work':''}${d.dSbEnd?' · delay ended':''}`:'')}${L('Idle',num(d.dSbH)?d.dIdle:'')}${L('Delay notes',d.dSbT)}${L('Inspector / visitors',d.dVis)}${L('Notes',d.dNote)}${L('Report by',d.dBy)}</tbody></table></div>`+
 ((d.rows||[]).length?`<div class="tbl"><table><thead><tr><th>Bore / station</th><th>Product</th><th>Step</th><th>Feet</th><th>Rods</th><th>Pullback done</th></tr></thead><tbody>${d.rows.map(r=>`<tr><td>${esc(r.id||'')}</td><td>${esc(r.prod||'')}</td><td>${STEP[r.step]||'Pilot'}</td><td>${num(r.ft)?f1(num(r.ft)):''}</td><td>${esc(r.rods||'')}</td><td>${r.done?'Yes':''}</td></tr>`).join('')}</tbody></table></div>`:'')+(f.length?`<p class="flag">Flags: ${f.map(esc).join('; ')}</p>`:'')}
function logHtml(){return hdr()+`<h4>Job totals</h4>${$('tot').innerHTML}`+sorted().map(dayHtml).join('')}
function dayText(d){return dayHtml(d).replace(/<\/(tr|h4|p)>/g,'\n').replace(/<\/t[hd]>/g,'  ').replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'")}
function logText(){return [J_('jCo'),J_('jJob'),J_('jNo'),J_('jLoc')].filter(Boolean).join(' | ')+'\n\n'+sorted().map(dayText).join('\n')}
function copy(t,btn){const ok=()=>{const o=btn.textContent;btn.textContent='Copied';setTimeout(()=>btn.textContent=o,1500)};if(navigator.clipboard)navigator.clipboard.writeText(t).then(ok,()=>{});else{const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();document.execCommand('copy');a.remove();ok()}}
function dl(name,text,type){const u=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000)}
const cq=v=>{v=(v==null?'':String(v));return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
function csv(){const H=['date','crew','crew_size','start','stop','hours','crew_hours','weather','weather_day','weather_hours_lost','bore','product','step','feet','rods','pullback_done','bentonite_bags','water_source','ph','additives','frac_out','frac_out_notes','utilities_obstructions','contamination_signs','damage','standby_hours','standby_cause','controlling','delay_ended','idle','delay_notes','inspector_visitors','notes','report_by'];
 const out=[H.join(',')];sorted().forEach(d=>{const rs=(d.rows||[]).length?d.rows:[{}];rs.forEach((r,i)=>{const first=i===0;out.push([d.dDate,d.dCrew,d.dN,d.dS,d.dE,first&&hrs(d)?f1(hrs(d)):'',first&&hrs(d)?f1(crewH(d)):'',d.dWx,isWx(d)?'yes':'',first?d.dWxH:'',r.id,r.prod,r.step?STEP[r.step]:'',r.ft,r.rods,r.done?'yes':'',first?d.dBag:'',d.dWat,d.dPh,d.dAdd,d.dIR?'yes':'',d.dIRt,d.dUt,d.dCon?'yes':'',d.dDam?'yes: '+(d.dDamT||''):'',first?d.dSbH:'',d.dSbC?CAUSE[d.dSbC]:'',d.dCtl?'yes':'',d.dSbEnd?'yes':'',d.dIdle,d.dSbT,d.dVis,d.dNote,d.dBy].map(cq).join(','))})});return out.join('\r\n')}
$('bSave').onclick=()=>{const d=readDay();if(!pd(d.dDate)){$('sMsg').textContent='Pick a date first.';$('dDate').focus();return}
 const had=S.days.some(x=>x.dDate===d.dDate);S.days=S.days.filter(x=>x.dDate!==d.dDate);S.days.push(d);S.cur=d;save();all();$('sMsg').textContent=(had?'Updated ':'Saved ')+fd(d.dDate)+'.'};
$('bNew').onclick=()=>{const keep={dCrew:$('dCrew').value,dN:$('dN').value,dRig:$('dRig').value,dWat:$('dWat').value,dBy:$('dBy').value,dDate:addD($('dDate').value||today(),1)||today()};const rows=S.rows.filter(r=>!r.done).map(r=>({id:r.id,prod:r.prod,step:r.step,ft:'',rods:'',done:false}));fillDay(keep);S.rows=rows;drawRows();draft();$('sMsg').textContent='New day started; crew, rig, water source and unfinished bores carried over.'};
$('bPDay').onclick=()=>{$('qdoc').innerHTML=hdr()+dayHtml(readDay());window.print()};
$('bPLog').onclick=()=>{$('qdoc').innerHTML=logHtml();window.print()};
$('bCsv').onclick=()=>dl('bore-daily-log-'+today()+'.csv',csv(),'text/csv');
$('bCopy').onclick=()=>copy(logText(),$('bCopy'));
$('bClr').onclick=()=>{if(confirm('Clear the job, every saved day and the form from this browser? Export a CSV first if you want to keep it.')){localStorage.removeItem(KEY);S={job:{},days:[],cur:null,rows:[]};J.forEach(k=>$(k).value='');fillDay({dDate:today()});all()}};
function all(){tk();drawLog();totals();period();clocks();$('qdoc').innerHTML=S.days.length?logHtml():hdr()+dayHtml(readDay())}
fillDay(S.cur||{dDate:today()});if(!$('dDate').value)$('dDate').value=today();
all();
})();
