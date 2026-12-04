// Simulação nominal em reais, sem seguros, tarifas, TR, IPCA ou CET.
export const financingDisclaimer='Simulação estimativa, sem seguros, tarifas, correções monetárias ou CET. Não representa proposta ou aprovação bancária.';
export function calculateFinancing({priceCents,downCents,months,annualRate,system}){
 if(!Number.isSafeInteger(priceCents)||priceCents<=0||priceCents>100000000000)throw Error('Informe um valor de imóvel válido.');
 if(!Number.isSafeInteger(downCents)||downCents<0||downCents>=priceCents)throw Error('A entrada deve ser menor que o valor do imóvel.');
 if(!Number.isInteger(months)||months<1||months>420)throw Error('O prazo deve ser de 1 a 420 meses.');
 if(!Number.isFinite(annualRate)||annualRate<0||annualRate>100)throw Error('Informe uma taxa anual de 0% a 100%.');
 if(!['SAC','PRICE'].includes(system))throw Error('Sistema de amortização inválido.');
 const principal=priceCents-downCents;
 const rate=Math.expm1(Math.log1p(annualRate/100)/12);
 const fixed=rate===0?principal/months:principal*rate/(-Math.expm1(-months*Math.log1p(rate)));
 let balance=principal,total=0,totalInterest=0;const rows=[];
 for(let month=1;month<=months;month++){
  const interest=Math.round(balance*rate);
  const amortization=month===months?balance:Math.min(balance,Math.max(0,Math.round(system==='SAC'?principal/months:fixed-interest)));
  const payment=amortization+interest;balance-=amortization;total+=payment;totalInterest+=interest;
  rows.push({month,amortization,interest,payment,balance});
 }
 return {principal,monthlyRate:rate,first:rows[0].payment,last:rows.at(-1).payment,total,totalInterest,rows};
}
export function percentDown(priceCents,percent){
 if(!Number.isFinite(percent)||percent<0||percent>=100)throw Error('Informe uma entrada de 0% até menos de 100%.');
 return Math.round(priceCents*percent/100);
}
