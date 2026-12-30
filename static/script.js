const $=s=>document.querySelector(s), form=$('#form'), F=form.elements;
const options={person_home_ownership:{RENT:'Rent',OWN:'Own',MORTGAGE:'Mortgage',OTHER:'Other'},
loan_intent:{PERSONAL:'Personal',EDUCATION:'Education',MEDICAL:'Medical',VENTURE:'Business venture',HOMEIMPROVEMENT:'Home improvement',DEBTCONSOLIDATION:'Debt consolidation'},
loan_grade:{A:'A',B:'B',C:'C',D:'D',E:'E',F:'F',G:'G'},cb_person_default_on_file:{N:'No',Y:'Yes'}};
for(const [n,o] of Object.entries(options)){F[n].add(new Option('Choose',''));for(const [v,t] of Object.entries(o))F[n].add(new Option(t,v))}
const keys=[...form.querySelectorAll('[name]')].map(e=>e.name);
const samples=[[35,90000,'MORTGAGE',10,'EDUCATION','A',5000,7.5,'N',10],[23,20000,'RENT',1,'MEDICAL','E',12000,17,'Y',2]];
const fill=v=>{keys.forEach((k,i)=>F[k].value=v[i]);share()};
function share(){const r=F.loan_amnt.value/F.person_income.value;$('#share').value=isFinite(r)&&r>0?(r*100).toFixed(0)+'%':'Calculated for you'}
form.oninput=()=>{share();$('#result').hidden=true;$('#empty').hidden=false;$('#error').textContent=''};
form.onreset=()=>setTimeout(form.oninput);
document.querySelectorAll('[data-sample]').forEach(b=>b.onclick=()=>{form.oninput();fill(samples[b.dataset.sample])});
let log=[];try{log=JSON.parse(localStorage.getItem('checks'))||[]}catch{}
const save=()=>{try{localStorage.setItem('checks',JSON.stringify(log))}catch{}};
const pct=n=>(n*100).toFixed(1)+'%';
function show(c){const high=c.p>=c.t;
$('#verdict').textContent=high?'High risk':'Low risk';$('#verdict').className=high?'high':'low';
$('#ruler').style.color=high?'var(--bad)':'var(--good)';
$('#marker').style.left=pct(c.p);$('#cut').style.left=pct(c.t);
$('#prob').textContent=pct(c.p);$('#limit').textContent=pct(c.t);
$('#ratio').textContent=pct(c.v[6]/c.v[1]);
$('#result').hidden=false;$('#empty').hidden=true}
function list(){const body=$('tbody');body.textContent='';
log.forEach(c=>{const tr=body.insertRow();
[c.time,c.v[6],c.v[5],pct(c.p),c.p>=c.t?'High risk':'Low risk'].forEach(x=>tr.insertCell().textContent=x);
const b=document.createElement('button');b.textContent='View';b.onclick=()=>{fill(c.v);show(c);$('aside').scrollIntoView()};tr.insertCell().append(b)});
$('table').hidden=!log.length;$('#none').hidden=!!log.length;$('#csv').hidden=$('#wipe').hidden=!log.length}
form.onsubmit=async e=>{e.preventDefault();
const data=Object.fromEntries(new FormData(form));
for(const k of keys)if(!(k in options))data[k]=Number(data[k]);
data.loan_percent_income=Math.round(data.loan_amnt/data.person_income*100)/100;
const go=$('#go');go.disabled=true;go.textContent='Checking…';$('#error').textContent='';
try{const res=await fetch('/predict',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
if(!res.ok)throw new Error(res.status===422?'Some values are outside the allowed range. Check the form and try again.':'The server could not check this application. Try again.');
const r=await res.json();
const c={time:new Date().toLocaleString(),v:keys.map(k=>data[k]),p:r.default_probability,t:r.threshold};
show(c);log=[c,...log].slice(0,10);save();list();if(innerWidth<800)$('aside').scrollIntoView()}
catch(err){$('#error').textContent=err instanceof TypeError?'Cannot reach the server. Check that it is running.':err.message}
go.disabled=false;go.textContent='Check risk'};
$('#wipe').onclick=()=>{log=[];save();list()};
$('#csv').onclick=()=>{const rows=[['time',...keys,'probability','threshold'],...log.map(c=>[c.time,...c.v,c.p,c.t])];
const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([rows.map(r=>r.map(x=>`"${x}"`).join(',')).join('\n')]));a.download='risk-checks.csv';a.click()};
function theme(t){document.documentElement.dataset.theme=t;$('#theme').textContent=t==='dark'?'Light mode':'Dark mode';try{localStorage.setItem('theme',t)}catch{}}
let t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';try{t=localStorage.getItem('theme')||t}catch{}
theme(t);$('#theme').onclick=()=>theme(document.documentElement.dataset.theme==='dark'?'light':'dark');
list();