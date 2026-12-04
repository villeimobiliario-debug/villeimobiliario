import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {calculateFinancing,percentDown} from '../public/painel/financing-math.js';
const base={priceCents:30000000,downCents:6000000,months:360,annualRate:11};
for(const system of ['SAC','PRICE'])test(system+' amortiza completamente o saldo e reconcilia centavos',()=>{
 const r=calculateFinancing({...base,system});
 assert.equal(r.rows.length,360);assert.equal(r.rows.at(-1).balance,0);
 assert.equal(r.rows.reduce((s,x)=>s+x.amortization,0),24000000);
 assert.equal(r.total,r.principal+r.totalInterest);
 assert.ok(r.rows.every(x=>x.balance>=0&&x.payment===x.amortization+x.interest));
 if(system==='SAC')assert.ok(r.first>r.last);
 else assert.ok(Math.abs(r.first-r.rows[1].payment)<=1);
 const zero=calculateFinancing({...base,annualRate:0,system});assert.equal(zero.total,24000000);assert.equal(zero.totalInterest,0);
});
test('SAC e Price conhecidos com 1% mensal',()=>{
 const annualRate=(Math.pow(1.01,12)-1)*100;
 const p={priceCents:1000000,downCents:0,months:12,annualRate};
 const sac=calculateFinancing({...p,system:'SAC'}),price=calculateFinancing({...p,system:'PRICE'});
 assert.equal(sac.first,93333);assert.equal(price.first,88849);
 assert.ok(Math.abs(price.monthlyRate-.01)<1e-12);
});
test('Validação de entradas e percentuais',()=>{
 assert.equal(percentDown(30000000,20),6000000);
 assert.throws(()=>percentDown(100,100));
 for(const change of [{months:0},{months:421},{annualRate:-1},{downCents:30000000},{priceCents:0}])assert.throws(()=>calculateFinancing({...base,system:'SAC',...change}));
});
test('Simulador integrado somente ao painel interno',()=>{
 const panel=readFileSync(new URL('../public/painel/app.js',import.meta.url),'utf8');
 const publicSite=readFileSync(new URL('../public/vitrine/app.js',import.meta.url),'utf8');
 assert.match(panel,/\['financing','Simulador de financiamento'\]/);
 assert.match(panel,/createFinancingScreen\(\{/);assert.doesNotMatch(publicSite,/createFinancingScreen|financing-math/);
});
