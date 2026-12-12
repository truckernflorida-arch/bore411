/* Bore411 extra work & equipment rates (extra.html). Method: FDOT Standard Specifications FY 2026-27, 4-3.2.1 / 4-3.2.2.
   Equipment reference: FEMA 2025 Schedule of Equipment Rates (fema-rates.json). Everything stays in the browser. */
(function(){
const $=i=>document.getElementById(i);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const num=v=>{const n=parseFloat(String(v==null?'':v).replace(/[$,\s]/g,''));return isFinite(n)&&n>0?n:0};
const r2=n=>Math.round((n+Number.EPSILON)*100)/100;
const usd=n=>'$'+r2(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const f1=n=>(Math.round(n*100)/100).toLocaleString('en-US',{maximumFractionDigits:2});
const MARKUP=0.175,MONTH_H=176,STBY=0.5,DAY_H=8,OH=0.08;
const KEY='b411.extra',DRAFT='b411.extraDraft';

/* ---------- pure math (exported for tests) ---------- */
function labAmt(l){const w=num(l.w),h=num(l.h),r=num(l.r),b=num(l.b);const wages=w*h*r;return {wages,burden:wages*b/100,amt:wages*(1+b/100)}}
function matAmt(m){return num(m.q)*num(m.c)}
function eqAmt(e){
 const h=num(e.h),s=num(e.s),o=num(e.o);
 let hr;if(e.basis==='fix'){hr=num(e.r)}else{const f=e.f===''||e.f==null?1:num(e.f);hr=num(e.r)/MONTH_H*f}
 const cap=h>=DAY_H?0:DAY_H-h,sbH=Math.min(s,cap);
 const run=h*(hr+o),sb=sbH*hr*STBY;
 return {hr,run,sbH,sbRate:hr*STBY,sb,amt:run+sb,capped:s>sbH}
}
function subMarkup(x){x=num(x);return 0.10*Math.min(x,50000)+0.05*Math.max(0,x-50000)}
function ohPerDay(A,B,subOrig){A=num(A);B=num(B);const As=Math.max(0,A-num(subOrig));return B>0?As*OH/B:0}
function totals(st){
 const L=st.lab.reduce((a,l)=>a+labAmt(l).amt,0),M=st.mat.reduce((a,m)=>a+matAmt(m),0);
 const Eq=st.eq.reduce((a,e)=>a+eqAmt(e).amt,0),T=num(st.trans),E=Eq+T;
 const base=L+M+E,mk=base*MARKUP;
 const sub=st.role==='prime'?num(st.subAmt):0,smk=st.role==='prime'?subMarkup(sub):0;
 const bondPct=num(st.bond),bond=(base+mk+sub+smk)*bondPct/100;
 const indA=mk+smk+bond;
 const D=ohPerDay(st.A,st.Bt,st.role==='sub'?st.subOrig:0),days=Math.max(0,Math.floor(num(st.cum))-10),indB=D*days;
 const useB=indB>indA;
 return {L,M,Eq,T,E,base,mk,sub,smk,bondPct,bond,indA,D,days,indB,useB,totA:base+sub+indA,totB:base+sub+indB,tot:base+sub+Math.max(indA,indB)}
}

/* ---------- state ---------- */
const blankLab=()=>({c:'',w:'',h:'',r:'',b:''}),blankMat=()=>({d:'',q:'',u:'',c:''}),blankEq=()=>({d:'',basis:'bb',r:'',f:'1',o:'',h:'',s:''});
const FIELDS=['jName','jDate','jDir','jDesc','role','subAmt','trans','bond','A','subOrig','Bt','cum'];
function blank(){return {jName:'',jDate:(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')})(),jDir:'',jDesc:'',role:'prime',subAmt:'',trans:'',bond:'',A:'',subOrig:'',Bt:'',cum:'',lab:[blankLab()],mat:[blankMat()],eq:[blankEq()]}}
let st=blank();
try{const d=JSON.parse(localStorage.getItem(DRAFT)||'null');if(d&&d.lab)st=Object.assign(blank(),d)}catch(e){}
const saveDraft=()=>{try{localStorage.setItem(DRAFT,JSON.stringify(st))}catch(e){}};

/* ---------- line tables ---------- */
const COLS={
 lab:[['c','Classification','text','d','e.g. Drill operator'],['w','Workers','number','n','1'],['h','Hours each','number','n','8'],['r','Wage $/h','number','n','0.00'],['b','Burden %','number','n','e.g. 35']],
 mat:[['d','Item','text','d','e.g. 2 in HDPE SDR 11'],['q','Qty','number','n','0'],['u','Unit','text','n','ft'],['c','Unit cost $','number','n','0.00']],
 eq:[['d','Equipment','text','d','e.g. 20,000 lb HDD rig'],['basis','Rate basis','sel','n'],['r','Monthly rate $ or hourly rate $','number','n','0.00'],['f','Adj. factor','number','n','1'],['o','Operating cost $/h','number','n','0.00'],['h','Hours running','number','n','0'],['s','Standby hours','number','n','0']]
};
const BODY={lab:'labB',mat:'matB',eq:'eqB'};
function render(kind){
 const tb=$(BODY[kind]);tb.innerHTML='';
 st[kind].forEach((row,i)=>{
  const tr=document.createElement('tr');tr.className='ln';
  let h='';
  COLS[kind].forEach(([k,lab,type,cls,ph])=>{
   const id=kind+i+k,al=esc(lab+', line '+(i+1));
   if(type==='sel')h+=`<td data-l="${esc(lab)}"><select id="${id}" data-k="${k}" aria-label="${al}"><option value="bb"${row.basis!=='fix'?' selected':''}>Blue Book monthly</option><option value="fix"${row.basis==='fix'?' selected':''}>Fixed hourly</option></select></td>`;
   else h+=`<td data-l="${esc(lab)}"><input id="${id}" class="${cls}" data-k="${k}" type="${type}"${type==='number'?' min="0" step="any" inputmode="decimal"':''} value="${esc(row[k])}" placeholder="${esc(ph||'')}" aria-label="${al}"${kind==='eq'&&k==='f'&&row.basis==='fix'?' disabled':''}></td>`;
  });
  h+=`<td class="o" data-l="Amount" id="${kind}${i}amt"></td><td><button type="button" data-rm="${i}" aria-label="Remove ${kind==='lab'?'labor':kind==='mat'?'material':'equipment'} line ${i+1}">✕</button></td>`;
  tr.innerHTML=h;tb.appendChild(tr);
  tr.addEventListener('input',ev=>{const k=ev.target.dataset.k;if(!k)return;row[k]=ev.target.value;if(k==='basis'){render(kind)}calc()});
  tr.querySelector('[data-rm]').addEventListener('click',()=>{st[kind].splice(i,1);if(!st[kind].length)st[kind].push(kind==='lab'?blankLab():kind==='mat'?blankMat():blankEq());render(kind);calc()});
 });
}
function renderAll(){FIELDS.forEach(f=>{if($(f))$(f).value=st[f]==null?'':st[f]});render('lab');render('mat');render('eq')}

/* ---------- output ---------- */
let T=null;
function calc(){
 T=totals(st);
 st.lab.forEach((l,i)=>{const c=$('lab'+i+'amt');if(c)c.textContent=usd(labAmt(l).amt)});
 st.mat.forEach((m,i)=>{const c=$('mat'+i+'amt');if(c)c.textContent=usd(matAmt(m))});
 st.eq.forEach((e,i)=>{const c=$('eq'+i+'amt');if(!c)return;const a=eqAmt(e);c.innerHTML=usd(a.amt)+(a.hr?'<br><span class="sm">'+usd(a.hr)+'/h'+(a.sbH?' · standby '+usd(a.sbRate)+'/h':'')+'</span>':'')+(a.capped?'<br><span class="flag sm">'+(a.sbH?'standby capped at '+f1(a.sbH)+' h (8 h a day with running time)':'no standby: ran 8 h or more')+'</span>':'')});
 let h='<h3>Total for this ticket</h3>';
 h+='<p class="big2">'+usd(T.tot)+'</p>';
 h+='<table><tbody>';
 h+='<tr><th scope="row">(1) Labor and burden</th><td class="rt">'+usd(T.L)+'</td></tr>';
 h+='<tr><th scope="row">(2) Materials and supplies</th><td class="rt">'+usd(T.M)+'</td></tr>';
 h+='<tr><th scope="row">(3) Equipment'+(T.T?' (incl. '+usd(T.T)+' transport)':'')+'</th><td class="rt">'+usd(T.E)+'</td></tr>';
 h+='<tr><th scope="row">Subtotal (1)-(3)</th><td class="rt">'+usd(T.base)+'</td></tr>';
 h+='<tr><th scope="row">(4)(a) Markup 17.5% on (1)-(3)'+(T.useB?' <span class="sm">(replaced by (4)(b) below)</span>':'')+'</th><td class="rt">'+usd(T.mk)+'</td></tr>';
 if(st.role==='prime'&&T.sub){h+='<tr><th scope="row">Subcontract extra work</th><td class="rt">'+usd(T.sub)+'</td></tr><tr><th scope="row">Prime markup on sub (10% first $50,000, 5% above)</th><td class="rt">'+usd(T.smk)+'</td></tr>'}
 if(T.bondPct)h+='<tr><th scope="row">Bond premium at '+f1(T.bondPct)+'% (estimate)</th><td class="rt">'+usd(T.bond)+'</td></tr>';
 h+='</tbody></table>';
 if(T.D>0){
  h+='<p><b>Overhead-per-day check (4-3.2.1(4)(b)):</b> D = '+usd(num(st.A)-(st.role==='sub'?num(st.subOrig):0))+' × 8% ÷ '+f1(num(st.Bt))+' days = <b>'+usd(T.D)+' a day</b>; '+(T.days?T.days+' day'+(T.days>1?'s':'')+' beyond the first 10 = '+usd(T.indB)+'.':'no pay until cumulative extension days pass 10.')+'</p>';
  h+='<p>'+(T.useB?'<span class="flag">The overhead-per-day amount ('+usd(T.indB)+') is more than the 17.5% markup items ('+usd(T.indA)+'), so the total above uses it.</span>':'The 17.5% markup items ('+usd(T.indA)+') are '+(T.indB?'more than':'used instead of')+' the overhead-per-day amount'+(T.indB?' ('+usd(T.indB)+')':'')+'.')+' FDOT pays the greater of the two for indirect costs, not both. The day count is across the whole contract, so apply it once, on the time-extension request, not on every daily ticket.</p>';
 }
 if(st.role==='sub')h+='<p class="mut">As a sub, you get (1)-(3) and the 17.5% markup; the prime adds its own sub markup. Your bond premium is paid only with proof the prime required and you paid a separate bond (4-3.2.2).</p>';
 if(st.eq.some(e=>e.basis==='fix'&&num(e.s)))h+='<p class="flag">Standby on a fixed hourly rate is an estimate: FDOT standby is 50% of the Blue Book ownership rate, without operating cost.</p>';
 h+='<p class="src">Your estimate from your own costs under FDOT Standard Specifications FY 2026-27, 4-3.2.1 and 4-3.2.2. The Engineer sets the Blue Book adjustments and decides what is paid.</p>';
 $('tOut').innerHTML=h;
 $('sheet').innerHTML=sheetHtml();
 saveDraft();
}
function lines(){
 const out=[];
 st.lab.forEach(l=>{const a=labAmt(l);if(a.amt||l.c)out.push(['Labor',l.c||'Labor',f1(num(l.w))+' × '+f1(num(l.h))+' h × '+usd(num(l.r))+'/h + '+f1(num(l.b))+'% burden',a.amt])});
 st.mat.forEach(m=>{const a=matAmt(m);if(a||m.d)out.push(['Material',m.d||'Material',f1(num(m.q))+' '+(m.u||'')+' × '+usd(num(m.c)),a])});
 st.eq.forEach(e=>{const a=eqAmt(e);if(a.amt||e.d)out.push(['Equipment',e.d||'Equipment',(e.basis==='fix'?'fixed '+usd(a.hr)+'/h':'Blue Book '+usd(num(e.r))+'/mo ÷ 176 × '+f1(e.f===''?1:num(e.f))+' = '+usd(a.hr)+'/h')+(num(e.o)?' + '+usd(num(e.o))+'/h operating':'')+'; '+f1(num(e.h))+' h running'+(a.sbH?', '+f1(a.sbH)+' h standby at '+usd(a.sbRate)+'/h':''),a.amt])});
 if(T.T)out.push(['Equipment','Transport to and from the work','actual cost',T.T]);
 return out;
}
function sheetHtml(){
 const L=lines();
 let h='<h3>Extra-work ticket (FDOT 4-3.2.1)</h3><p class="mut">Prepared with Bore411. Estimate from the contractor\'s own costs; the Engineer decides what is paid.</p>';
 h+='<p><b>Job:</b> '+esc(st.jName||'____________________')+' &nbsp; <b>Date:</b> '+esc(st.jDate||'________')+'<br><b>Engineer\'s written direction:</b> '+esc(st.jDir||'____________________')+'<br><b>Work:</b> '+esc(st.jDesc||'')+'<br><b>Prepared by:</b> '+(st.role==='sub'?'Subcontractor':'Prime contractor')+'</p>';
 h+='<table><thead><tr><th>Type</th><th>Description</th><th>Basis</th><th class="r">Amount</th></tr></thead><tbody>';
 L.forEach(r=>{h+='<tr><td>'+esc(r[0])+'</td><td>'+esc(r[1])+'</td><td>'+esc(r[2])+'</td><td class="r">'+usd(r[3])+'</td></tr>'});
 if(!L.length)h+='<tr><td colspan="4">No lines yet</td></tr>';
 h+='</tbody><tfoot>';
 const ft=(a,b)=>'<tr><th colspan="3" class="r">'+a+'</th><td class="r">'+b+'</td></tr>';
 h+=ft('Labor and burden',usd(T.L))+ft('Materials and supplies',usd(T.M))+ft('Equipment',usd(T.E))+ft('Subtotal (1)-(3)',usd(T.base))+ft('Markup 17.5%'+(T.useB?' (replaced by overhead per day below)':''),usd(T.mk));
 if(T.sub)h+=ft('Subcontract extra work',usd(T.sub))+ft('Markup on subcontract'+(T.useB?' (replaced below)':''),usd(T.smk));
 if(T.bondPct)h+=ft('Bond premium '+f1(T.bondPct)+'% (estimate)'+(T.useB?' (replaced below)':''),usd(T.bond));
 if(T.useB)h+=ft('Overhead per day instead of markup items ('+T.days+' days × '+usd(T.D)+')',usd(T.indB));
 h+=ft('<b>Total</b>','<b>'+usd(T.tot)+'</b>');
 h+='</tfoot></table>';
 h+='<p style="margin-top:18px">Contractor: ______________________ Date: ________ &nbsp;&nbsp; Engineer / inspector: ______________________ Date: ________</p>';
 h+='<p class="mut">Signing confirms the labor, materials, equipment and hours used, not entitlement or price.</p>';
 return h;
}
function csv(){
 const q=v=>'"'+String(v).replace(/"/g,'""')+'"';
 const rows=[['Job',st.jName],['Date',st.jDate],['Direction',st.jDir],['Work',st.jDesc],[],['Type','Description','Basis','Amount']];
 lines().forEach(r=>rows.push([r[0],r[1],r[2],r2(r[3]).toFixed(2)]));
 rows.push([],['Labor and burden','','',r2(T.L).toFixed(2)],['Materials and supplies','','',r2(T.M).toFixed(2)],['Equipment','','',r2(T.E).toFixed(2)],['Markup 17.5%','','',r2(T.mk).toFixed(2)]);
 if(T.sub)rows.push(['Subcontract','','',r2(T.sub).toFixed(2)],['Markup on subcontract','','',r2(T.smk).toFixed(2)]);
 if(T.bondPct)rows.push(['Bond premium (estimate)','','',r2(T.bond).toFixed(2)]);
 if(T.useB)rows.push(['Overhead per day instead of markup items','','',r2(T.indB).toFixed(2)]);
 rows.push(['Total','','',r2(T.tot).toFixed(2)]);
 return rows.map(r=>r.map(q).join(',')).join('\r\n');
}

/* ---------- saved tickets ---------- */
function store(){try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){return {}}}
function fillSaved(){const s=store(),k=Object.keys(s).sort().reverse();$('saved').innerHTML=k.length?k.map(x=>'<option>'+esc(x)+'</option>').join(''):'<option value="">(none saved)</option>'}
const msg=t=>{$('bMsg').textContent=t};

/* ---------- FEMA lookup ---------- */
const CAT={
 bore:/boring|trench|plow, cable|^auger|wire puller|wire tension|breaker|jackhammer|saw, concrete/i,
 dig:/excavator|backhoe|loader, (wheel|skid|crawler|tractor)|loader-backhoe|dozer|compactor|skid steer$/i,
 truck:/^truck, (dump|flatbed|pickup|tractor|water|hydro vac|service|fuel|backhoe|freight)|truck - water|vector|cleaner, sewer|combined sewer cleaning$|automobile, pick-up|^trailer, (equipment|rear dump|semi|water|covered)|flat bed utility trailer/i,
 power:/generator|^pump|^hose|air compressor|light tower|welder/i,
 mot:/board, arrow|board, message|attentuator|attenuator/i
};
CAT.crew={test:s=>['bore','dig','truck','power','mot'].some(k=>CAT[k].test(s))};
let FR=null,LIM=25;
function fema(more){
 if(!more)LIM=25;
 if(!FR)return;
 const q=$('fq').value.trim().toLowerCase(),c=$('fc').value,words=q.split(/\s+/).filter(Boolean);
 const hit=FR.rows.filter(r=>(c==='all'||CAT[c].test(r[1]))&&words.every(w=>(r[0]+' '+r[1]+' '+r[2]).toLowerCase().includes(w)));
 const show=hit.slice(0,LIM);
 $('fCap').textContent='FEMA 2025 rates: '+hit.length+' match'+(hit.length===1?'':'es')+(hit.length>LIM?', first '+LIM+' shown':'');
 $('frb').innerHTML=show.length?show.map(r=>{const u=r[3]==='hour'?'/hour':r[3]==='mile'?'/mile':' (unit not stated)';return '<tr><td>'+esc(r[0])+'</td><td>'+esc(r[1])+'</td><td class="sm">'+esc(r[2])+'</td><td class="rt">'+usd(r[4])+u+'</td><td>'+(r[3]==='hour'?'<button type="button" data-code="'+esc(r[0])+'" aria-label="Use '+esc(r[1])+' '+esc(r[0])+' on an equipment line">Use</button>':'')+'</td></tr>'}).join(''):'<tr><td colspan="5">No match. Try a shorter word, or the "All 465 rates" group.</td></tr>';
 $('fMore').hidden=hit.length<=LIM;
}
$('frb').addEventListener('click',ev=>{
 const b=ev.target.closest('button[data-code]');if(!b)return;
 const r=FR.rows.find(x=>x[0]===b.dataset.code);if(!r)return;
 const e=Object.assign(blankEq(),{d:r[1]+' (FEMA 2025 code '+r[0]+')',basis:'fix',r:String(r[4]),f:''});
 const last=st.eq[st.eq.length-1];
 if(st.eq.length&&!last.d&&!num(last.r))st.eq[st.eq.length-1]=e;else st.eq.push(e);
 render('eq');calc();const i=st.eq.indexOf(e);const inp=$('eq'+i+'h');if(inp){inp.focus();inp.scrollIntoView({block:'center'})}
 msg('Added '+r[1]+' at '+usd(r[4])+'/hour to the equipment lines. FEMA rates include fuel and operating cost; leave operating cost at 0.');
});
['fq','fc'].forEach(id=>$(id).addEventListener('input',()=>fema()));
$('fMore').addEventListener('click',()=>{LIM+=25;fema(true)});
fetch('/fema-rates.json').then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).then(d=>{FR=d;$('fMeta').textContent=d.rows.length+' rates loaded; read from FEMA '+d.read+'.';fema()}).catch(()=>{$('frb').innerHTML='<tr><td colspan="5">Could not load the FEMA rates file. Use the FEMA link below.</td></tr>'});

/* ---------- wiring ---------- */
FIELDS.forEach(f=>{const el=$(f);if(el)el.addEventListener('input',()=>{st[f]=el.value;calc()})});
$('addLab').addEventListener('click',()=>{st.lab.push(blankLab());render('lab');calc();$('lab'+(st.lab.length-1)+'c').focus()});
$('addMat').addEventListener('click',()=>{st.mat.push(blankMat());render('mat');calc();$('mat'+(st.mat.length-1)+'d').focus()});
$('addEq').addEventListener('click',()=>{st.eq.push(blankEq());render('eq');calc();$('eq'+(st.eq.length-1)+'d').focus()});
$('bPrint').addEventListener('click',()=>window.print());
$('bCopy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('sheet').innerText);msg('Copied.')}catch(e){msg('Copy failed; select the ticket and copy it.')}});
$('bCsv').addEventListener('click',()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv()],{type:'text/csv'}));a.download='extra-work-'+(st.jDate||'ticket')+'.csv';document.body.appendChild(a);a.click();a.remove();msg('CSV downloaded.')});
$('bSave').addEventListener('click',()=>{const s=store(),k=(st.jDate||'no date')+' · '+(st.jName||'untitled');s[k]=JSON.parse(JSON.stringify(st));try{localStorage.setItem(KEY,JSON.stringify(s));fillSaved();$('saved').value=k;msg('Saved in this browser as "'+k+'".')}catch(e){msg('Could not save (browser storage full or blocked).')}});
$('bLoad').addEventListener('click',()=>{const k=$('saved').value,s=store();if(!k||!s[k]){msg('Nothing to open.');return}st=Object.assign(blank(),s[k]);renderAll();calc();msg('Opened "'+k+'".')});
$('bDel').addEventListener('click',()=>{const k=$('saved').value,s=store();if(!k||!s[k]){msg('Nothing to delete.');return}delete s[k];localStorage.setItem(KEY,JSON.stringify(s));fillSaved();msg('Deleted "'+k+'".')});
$('bNew').addEventListener('click',()=>{st=blank();renderAll();calc();msg('Started a blank ticket.')});
window.B411extra={labAmt,matAmt,eqAmt,subMarkup,ohPerDay,totals};
fillSaved();renderAll();calc();
})();
