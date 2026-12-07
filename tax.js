// Bore411 sales tax estimator (tax.html). Runs in the browser only; nothing saved or sent.
(function(){
var $=function(i){return document.getElementById(i)};
var KINDS=[["m","Material you buy"],["r","Equipment rental payment(s)"],["d","Owner direct purchase ($0 to you)"]];
var n=0;
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function money(x){return "$"+x.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}
function r2(x){return Math.round(x*100+1e-9)/100}
function addLine(d,a,k,q){
  n++;var i=n,w=document.createElement("div");w.className="ln";w.id="ln"+i;
  w.innerHTML='<div class="d"><label for="d'+i+'">Description</label><input id="d'+i+'" type="text" value="'+esc(d||"")+'" placeholder="e.g. 2 in. HDPE conduit, 3,000 ft"></div>'+
  '<div><label for="a'+i+'">Amount ($, before tax)</label><input id="a'+i+'" type="number" min="0" step="0.01" inputmode="decimal" value="'+(a==null?"":a)+'"></div>'+
  '<div class="k"><label for="k'+i+'">Kind</label><select id="k'+i+'">'+KINDS.map(function(x){return '<option value="'+x[0]+'"'+(x[0]==(k||"m")?" selected":"")+'>'+x[1]+'</option>'}).join("")+'</select></div>'+
  '<div><label for="q'+i+'">Separate items</label><input id="q'+i+'" type="number" min="1" step="1" inputmode="numeric" value="'+(q||1)+'"></div>'+
  '<div><button type="button" aria-label="Remove line" data-rm="'+i+'">&times;</button></div>';
  $("lines").appendChild(w);
}
function rate(){var v=$("tCo").value;if(v==="")return 0;if(v==="x"){var t=parseFloat($("tRate").value);return isFinite(t)&&t>=0?t:0}return parseFloat(v)}
function coName(){var s=$("tCo");return s.value==="x"?"Other county ("+rate()+"% surtax)":(s.selectedIndex<0?"(pick a county)":s.options[s.selectedIndex].text)}
function calc(){
  var R=rate(),rows=[],T={a:0,s:0,c:0,t:0,ex:0};
  Array.prototype.forEach.call($("lines").children,function(w){
    var i=w.id.slice(2),a=parseFloat($("a"+i).value),k=$("k"+i).value,q=Math.max(1,Math.floor(parseFloat($("q"+i).value)||1)),d=$("d"+i).value.trim()||"(no description)";
    if(!isFinite(a)||a<=0)return;
    var st=0,su=0,base=0,note="";
    if(k==="d"){note="owner direct purchase: owner pays supplier, $0 tax to you (Rule 12A-1.094(4))";T.ex+=a}
    else{st=r2(a*0.06);base=Math.min(a/q,5000)*q;su=r2(base*R/100);
      if(base<a)note="surtax on "+money(r2(base))+" ("+q+(k==="r"?" payment":" item")+(q>1?"s":"")+" × first $5,000)";}
    rows.push({d:d,a:a,st:st,su:su,t:r2(st+su),note:note,k:k});
    T.a+=a;T.s+=st;T.c+=su;
  });
  T.a=r2(T.a);T.s=r2(T.s);T.c=r2(T.c);T.t=r2(T.s+T.c);
  var o=$("tOut");
  if(!rows.length){o.innerHTML='<p class="mut">Type an amount on at least one line.</p>';$("tTxt").hidden=true;return null}
  var taxed=r2(T.a-T.ex),eff=taxed>0?(T.t/taxed*100):0;
  var h='<p style="margin:0 0 8px">Delivered to: <b>'+esc(coName())+'</b>. State 6% + surtax '+R+'%.</p><div class="tbl"><table><caption>Estimated sales tax you pay to suppliers and rental houses</caption><thead><tr><th scope="col">Line</th><th scope="col">Amount</th><th scope="col">State 6%</th><th scope="col">Surtax</th><th scope="col">Tax</th></tr></thead><tbody>';
  rows.forEach(function(r){h+='<tr><td>'+esc(r.d)+(r.note?'<br><span class="mut" style="font-size:.85rem">'+esc(r.note)+'</span>':'')+'</td><td>'+money(r.a)+'</td><td>'+money(r.st)+'</td><td>'+money(r.su)+'</td><td>'+money(r.t)+'</td></tr>'});
  h+='<tr><th scope="row">Total</th><th>'+money(T.a)+'</th><th>'+money(T.s)+'</th><th>'+money(T.c)+'</th><th>'+money(T.t)+'</th></tr></tbody></table></div>';
  h+='<p class="big" style="margin:10px 0 4px">'+money(T.t)+'</p><p class="mut" style="margin:0">Estimated tax to carry in your price'+(taxed>0?': '+eff.toFixed(2)+'% of the '+money(taxed)+' you buy or rent':'')+(T.ex>0?'; '+money(r2(T.ex))+' owner direct purchase left out':'')+'. Estimate only.</p>';
  o.innerHTML=h;
  return {R:R,rows:rows,T:T,eff:eff,taxed:taxed};
}
function text(){
  var c=calc();if(!c)return "";
  var L=["Sales tax estimate (Bore411, "+new Date().toLocaleDateString("en-US")+")","Delivered to: "+coName()+". State 6% + surtax "+c.R+"%.",""];
  c.rows.forEach(function(r){L.push(r.d+": "+money(r.a)+" -> state "+money(r.st)+" + surtax "+money(r.su)+" = "+money(r.t)+(r.note?" ("+r.note+")":""))});
  L.push("","Total tax: "+money(c.T.t)+" on "+money(c.taxed)+" bought or rented"+(c.taxed>0?" ("+c.eff.toFixed(2)+"%)":"")+".");
  L.push("Estimate for pricing, not tax advice. Rules: Rule 12A-1.051 and 12A-1.094, F.A.C.; F.S. 212.054; 2027 county rates (EDR, Nov 30, 2026). bore411.com/tax.html");
  return L.join("\n");
}
document.addEventListener("DOMContentLoaded",function(){
  addLine("2 in. HDPE conduit, one invoice",6000,"m",1);
  addLine("Bentonite and polymer, one invoice",1200,"m",1);
  addLine("Rig rental, 1 month",9000,"r",1);
  $("tAdd").addEventListener("click",function(){addLine("",null,"m",1);calc();var l=$("lines").lastElementChild;l.querySelector("input").focus()});
  $("lines").addEventListener("input",calc);$("lines").addEventListener("change",calc);
  $("lines").addEventListener("click",function(e){var b=e.target.closest("[data-rm]");if(b){$("ln"+b.getAttribute("data-rm")).remove();calc()}});
  $("tCo").addEventListener("change",function(){$("tOther").hidden=$("tCo").value!=="x";calc()});
  $("tRate").addEventListener("input",calc);
  $("tCopy").addEventListener("click",function(){var t=text();if(!t)return;var x=$("tTxt");x.textContent=t;x.hidden=false;
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(function(){$("tMsg").textContent="Copied."},function(){$("tMsg").textContent="Select the text below to copy."})}else{$("tMsg").textContent="Select the text below to copy."}});
  calc();
});
})();
