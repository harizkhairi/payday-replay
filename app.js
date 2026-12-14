const $=s=>document.getElementById(s),sum=a=>a.reduce((a,b)=>a+b,0),mean=a=>sum(a)/a.length;
const q=(a,p)=>{let b=[...a].sort((a,b)=>a-b);const x=(b.length-1)*p;return b[Math.floor(x)]+(b[Math.ceil(x)]-b[Math.floor(x)])*(x%1)};
const median=a=>q(a,.5),cash=(n,d=0)=>n.toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:d,maximumFractionDigits:d}),short=n=>n>=1e6?'$'+(n/1e6).toFixed(2)+'M':n>=1000?'$'+(n/1e3).toFixed(1)+'k':cash(n,2);
const dt=(s,clock=true)=>new Date(s*1000).toISOString().slice(0,clock?16:10).replace('T',' ');
const signed=(n,d=1)=>(n>0?'+':'')+n.toFixed(d);
let rows=typeof snapshot==='undefined'?[]:snapshot,busy=false;
const dateText=()=>'Through '+dt(rows.at(-1)[0])+' UTC';
function download(name,txt,type='text/plain'){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function showSources(){
 $('sourceText').innerHTML='<h2>Data & method</h2><p>'+dateText()+'. 840 consecutive hourly observations. All times are UTC unless you change the clock.</p><p><a href="'+priceURL+'" target="_blank" rel="noreferrer">CoinGecko · SOL market chart</a></p>'+pools.slice(0,feedCount).map(([n,a],i)=>'<p><a href="'+urlFor(i)+'" target="_blank" rel="noreferrer">'+n+' · SOL/USDC hourly candles</a><br><code>'+a+'</code></p>').join('')+'<p>Each CoinGecko observation is paired with the preceding closed pool hour. We exclude the partial hour. USD pool volume measures activity, not available liquidity. Sources can differ in timing and pricing methodology.</p>'+method;
 $('sources').showModal()
}
async function update(){
 if(busy)return;busy=true;$('refresh').disabled=true;$('when').textContent='Checking both sources…';
 try{
 const json=async url=>{const res=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(16000)});if(!res.ok)throw Error('API '+res.status);return res.json()};
 const [cg,...ps]=await Promise.all([priceURL,...Array.from({length:feedCount},(_,i)=>urlFor(i))].map(json));
 const next=joinData(cg,ps);
 if(next.at(-1)[0]<rows.at(-1)[0]||Date.now()/1000-next.at(-1)[0]>7500)throw Error('Delayed data');
 rows=next;$('when').textContent='Checked · '+dateText();render(true)
 }catch(err){$('when').textContent='Refresh unavailable · '+dateText();if(typeof missed==='function')missed()}
 finally{busy=false;$('refresh').disabled=false}
}
function init(){
 $('when').textContent='Saved · '+dateText();$('refresh').onclick=update;$('method').onclick=showSources;$('close').onclick=()=>$('sources').close();render()
}



const method='<p>The stress test multiplies the observed CoinGecko and Orca prices by the same factor from hour 24 onward. The first sale is unchanged for immediate and daily schedules. USD turnover and cost assumptions stay fixed. The resulting size screen can change. A shock is hypothetical and persists until payday.</p><p>Each replay starts at 04:00 UTC in the supplied sample. After refresh, the hour matches the newest observation. We move the start by 24 hours per scenario. Neighbouring windows overlap and are not independent. Hit rates are historical fractions, never estimated odds.</p><p>All strategies sell the full reserve. Now sells at the first hour, due date at the last. Daily divides it equally across the start and each subsequent day before the deadline. USD proceeds earn no interest. Unsold SOL is not counted. There is no borrowing.</p><p>For each sale, gross = SOL × the Orca SOL/USDC hourly close in USD. Net = gross × (1 − fee/10,000) × (1 − slippage/10,000) − fixed cost. Each result also uses CoinGecko’s hourly SOL/USD series as a cross-market benchmark. Venue gap = pool gross minus that benchmark. Held scenarios include any sale over 1% of the prior pool hour’s USD volume or with a closing mark more than 100 bp from the benchmark, or nonpositive net proceeds. This conservative screen is not a depth model. Held windows count as uncovered.</p><p>We ignore taxes, actual order-book depth, intra-hour execution, FX and changes in USDC redemption value. Fixed fees and slippage are user inputs, not quotes. We show USD equivalents to cents and compute with unrounded intermediate sums.</p>';
function replay(data,params){
 const {balance,usd,days,fee,slide,fixed}=params,out=[];
 for(let end=data.length-1;end>=days*24;end-=24){
  const first=end-days*24;
  const choices=[[first],Array.from({length:days},(_,j)=>first+j*24),[end]];
  out.unshift(choices.map(indices=>{
   const size=balance/indices.length;
   const fills=indices.map(i=>{
    const [t,observedRef,,[observedClose,vol]]=data[i],factor=i>=first+24?1-(params.drop||0)/100:1;
    const ref=observedRef*factor,close=observedClose*factor,gross=size*close,mark=size*ref,net=gross*(1-fee/10000)*(1-slide/10000)-fixed;
    const reasons=[gross>vol*.01?'size':'',Math.abs(close/ref-1)>.01?'price gap':'',net<=0?'cost':''].filter(Boolean);
    return {t,ref,close,observedRef,observedClose,vol,size,gross,mark,net,reasons}
   });
   const total=k=>fills.reduce((s,f)=>s+f[k],0),net=total('net'),valid=fills.every(f=>!f.reasons.length);
   return {t:data[end][0],fills,mark:total('mark'),gross:total('gross'),net,gap:net-usd,valid,ok:valid&&net>=usd}
  }))
 }
 return out
}
if(typeof module!=='undefined')module.exports={replay};
if(typeof document!=='undefined'){
const names=['Sell now','Equal daily','On due date'],defaults={balance:75,usd:4800,days:7,fee:30,slide:20,fixed:.05};
let index=1,book,day,baseline;
function render(){
 const bad=Object.keys(defaults).some(k=>!$(k).value.trim()||!$(k).checkValidity());
 $('results').hidden=bad;$('csv').disabled=bad;$('error').textContent=bad?'Enter valid positive reserve and bill amounts, and nonnegative costs within the input limits.':'';
 if(bad)return;
 const params=Object.fromEntries(Object.keys(defaults).map(k=>[k,+$(k).value]));
 baseline=replay(rows,params);
 book=+$('drop').value?replay(rows,{...params,drop:+$('drop').value}):baseline;
 day=book.length-1;draw()
}
function draw(){
 const drop=+$('drop').value;
 $('size').textContent=drop?'−'+drop+'%':'0%';
 document.querySelectorAll('[data-cut]').forEach(b=>b.setAttribute('aria-pressed',drop===+b.dataset.cut));
 const covered=a=>a.filter(r=>r[index].ok).length;
 $('impact').textContent=drop?names[index]+' covered '+covered(book)+' bills under stress, compared with '+covered(baseline)+' historically. Both prices fall from hour 24. Observed USD volume stays fixed.':'Historical prices. Move the slider to reduce every SOL price from hour 24 until payday.';
 $('summary').innerHTML=names.map((name,j)=>{
  const a=book.map(row=>row[j]),count=a.filter(s=>s.ok).length,held=a.filter(s=>!s.valid).length;
  return '<button data-n="'+j+'" aria-pressed="'+(j===index)+'">'+name+'<strong>'+count+' / '+a.length+'</strong><small>Bills covered · '+held+' held</small></button>'
 }).join('');
 document.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{index=+b.dataset.n;draw()});
 const a=book.map(r=>r[index]),gaps=a.map(r=>r.gap),max=Math.max(1,...gaps.map(Math.abs));
 const space=790/a.length,x=i=>i*space+space/2+10;
 $('date').max=a.length-1;$('date').value=day;
 $('from').textContent=dt(a[0].t,false);$('to').textContent=dt(a.at(-1).t,false);
 $('chartName').textContent=names[index]+' · cash after payroll';
 $('context').textContent='Above zero = surplus · Below = shortfall · Stripes = held';
 $('curve').innerHTML='<svg viewBox="0 0 810 180" role="img" aria-label="Historical surplus above zero and shortfalls below zero"><defs><pattern id="held" patternUnits="userSpaceOnUse" width="6" height="6"><rect width="6" height="6" fill="#b5c0d0"/><path d="M0 6L6 0" stroke="#455672" stroke-width="2"/></pattern></defs><path d="M5 90 H805" stroke="#7283a1"/>'+gaps.map((g,i)=>{
  const b=Math.max(1,Math.abs(g)*78/max);
  return '<g data-date="'+i+'" style="cursor:pointer"><rect x="'+(x(i)-space*.46)+'" y="1" width="'+space*.92+'" height="178" rx="5" fill="'+(i===day?'#e2e9fa':'transparent')+'"/><rect x="'+(x(i)-space*.34)+'" y="'+(g>0?90-b:90)+'" width="'+space*.68+'" height="'+b+'" rx="2" fill="'+(!a[i].valid?'url(#held)':g>=0?'#345be0':'#e36d54')+'"/><title>'+dt(a[i].t,false)+' · '+cash(g,2)+'</title></g>'
 }).join('')+'</svg>';
 document.querySelectorAll('[data-date]').forEach(b=>b.onclick=()=>{day=+b.dataset.date;draw()});
 const u=a[day],valid=a.filter(r=>r.valid),lo=valid.length?Math.min(...valid.map(r=>r.gap)):null;
 $('drill').disabled=!valid.length;
 $('buffer').textContent=lo===null?'Every window was held. Reduce the sale size or check costs.':(lo>=0?'All eligible bills covered. Smallest surplus '+cash(lo,2):'Largest eligible shortfall '+cash(-lo,2))+' · '+(a.length-valid.length)+' held outside this comparison.';
 $('date').setAttribute('aria-valuetext',dt(u.t)+' UTC '+(u.valid?cash(u.gap,2):'held'));
 $('evidence').innerHTML='<div class="row"><h3>Due '+dt(u.t)+' UTC</h3><strong class="'+(u.ok?'good':'bad')+'">'+(u.valid?(u.ok?'Surplus ':'Shortfall '):'Held · indicative gap ')+cash(u.valid?Math.abs(u.gap):u.gap,2)+'</strong></div><div id="metrics">'+[['CoinGecko mark',u.mark],['Venue gap',u.gross-u.mark],['Costs',u.gross-u.net],['Net proceeds',u.net]].map(([k,v])=>'<div>'+k+'<strong>'+cash(v,2)+'</strong></div>').join('')+'</div><details><summary>Audit '+u.fills.length+' sale'+(u.fills.length===1?'':'s')+' · sizes, marks and checks</summary><div class="scroll"><table><thead><tr><th>UTC</th><th>SOL</th><th>Reference</th><th>Orca</th><th>Net</th><th>Check</th></tr></thead><tbody>'+u.fills.map(f=>'<tr><td>'+dt(f.t).slice(5)+'</td><td>'+round(f.size,4)+'</td><td>'+cash(f.ref,4)+'</td><td>'+cash(f.close,4)+'</td><td>'+cash(f.net,2)+'</td><td>'+(f.reasons.join(', ')||'Pass')+'</td></tr>').join('')+'</tbody></table></div></details>'
}
function applyDrop(){
 const old=day;render();if(old!=null&&old<book.length){day=old;draw()}
}
$('drop').oninput=applyDrop;
document.querySelectorAll('[data-cut]').forEach(b=>b.onclick=()=>{$('drop').value=b.dataset.cut;applyDrop()});
$('drill').onclick=()=>{const arr=book.map(s=>s[index].valid?s[index].gap:Infinity);day=arr.indexOf(Math.min(...arr));draw();$('evidence').querySelector('details').open=true};
$('date').oninput=e=>{day=+e.target.value;draw()};
for(let k of Object.keys(defaults))$(k).oninput=()=>render();
$('reset').onclick=()=>{for(let k of Object.keys(defaults))$(k).value=defaults[k];index=1;$('drop').value=0;render()};
$('csv').onclick=()=>download('payday.csv','Due UTC,Policy,Sale UTC,SOL,Observed CG USD,Observed Orca USD,Drop percent from hour 24,Scenario CG USD,Scenario Orca USD,Volume USD,Fee bp,Slip bp,Fixed USD,Net USD,Bill USD,Hold reason,Window covered\n'+book.flatMap(r=>r.flatMap((p,j)=>p.fills.map(f=>[dt(p.t),names[j],dt(f.t),f.size,f.observedRef,f.observedClose,$('drop').value,f.ref,f.close,f.vol,$('fee').value,$('slide').value,$('fixed').value,f.net,$('usd').value,f.reasons.join(' '),p.ok].join(',')))).join('\n'),'text/csv');
init()
}
