const {snapshot}=require('./data.js'),{replay}=require('./app.js'),{strict:assert}=require('node:assert');
let input={balance:75,usd:4800,fee:30,slide:20,fixed:.05,days:7};
let b=replay(snapshot,input);
assert.equal(b.length,28);
assert.deepEqual([0,1,2].map(i=>b.filter(w=>w[i].ok).length),[25,22,18]);
for(const w of b)for(const r of w){
 assert(Math.abs(r.fills.reduce((s,f)=>s+f.size,0)-75)<1e-8);
 assert(Math.abs(r.gross*.997*.998-r.fills.length*.05-r.net)<1e-7);
 assert(r.fills.every(f=>f.t<=r.t))
}
let flat=Array.from({length:169},(_,i)=>[i*3600,100,0,[100,10000000,0]]);
assert(replay(flat,{...input,fee:0,slide:0,fixed:0})[0].every(r=>r.net===7500));
assert(replay(flat,{...input,balance:9000})[0].every(r=>!r.valid&&!r.ok));
assert(replay(flat.map(r=>[r[0],120,...r.slice(2)]),input)[0].every(r=>!r.valid));
console.log('Passed historical counts, size conservation, fee attribution, timing, flat prices and risk holds.');

const stress=replay(flat,{...input,fee:0,slide:0,fixed:0,drop:25})[0];
assert.equal(stress[0].net,7500);
assert.equal(stress[2].net,5625);
assert(Math.abs(stress[1].net-7500*(1+6*.75)/7)<1e-8);
assert.equal(stress[2].fills[0].observedClose,100);
assert.equal(stress[2].fills[0].close,75);
console.log('Verified historical and hypothetical fills.');
