import {calculateFinancing,percentDown,financingDisclaimer} from './financing-math.js';

export function createFinancingScreen({appState,el,money,moneyInput,toCents,loadAgencyMedia,whatsappUrl}){
 const page=el('section','financing-page'),head=el('div','page-title');head.append(el('h1','','Simulador de financiamento'));page.append(head);
 const columns=el('div','financing-columns'),editor=el('section','panel financing-editor'),form=el('form','financing-form');
 editor.append(el('h2','','Dados da simulação'),form);columns.append(editor);page.append(columns);
 const field=(label,input)=>{const wrap=el('label','field');wrap.append(el('span','',label),input);return wrap;};
 const control=(type,placeholder='',value='')=>{const input=el('input');input.type=type;input.placeholder=placeholder;input.value=value;return input;};
 const select=options=>{const input=el('select');for(const [value,label] of options){const opt=el('option','',label);opt.value=value;input.append(opt);}return input;};
 const properties=appState.data.properties.filter(p=>['sale','both'].includes(p.purpose)&&Number(p.sale_price_cents)>0);
 const property=select([['','Informar valor manualmente'],...properties.map(p=>[p.id,p.title+(p.city?' — '+p.city:'')])]);
 const price=control('text','Ex.: 300000,00');price.inputMode='decimal';price.required=true;
 const mode=select([['percent','Porcentagem (%)'],['value','Valor (R$)']]),down=control('text','20','20');down.inputMode='decimal';down.required=true;
 const months=control('number','','360');months.min='1';months.max='420';months.step='1';months.required=true;
 const rate=control('text','Ex.: 11,00');rate.inputMode='decimal';rate.required=true;
 const system=select([['SAC','SAC — parcelas decrescentes'],['PRICE','Price — parcelas aproximadamente fixas']]);
 const customer=control('text','Nome do interessado (opcional)');customer.maxLength=120;
 const phone=control('tel','WhatsApp com DDD (opcional)');phone.maxLength=30;
 const grid=el('div','financing-fields');
 const propertyField=field('Imóvel cadastrado',property),priceField=field('Valor do imóvel (R$)',price),modeField=field('Tipo de entrada',mode),downField=field('Entrada (%)',down);
 propertyField.classList.add('wide');priceField.classList.add('wide');
 grid.append(propertyField,priceField,modeField,downField,field('Prazo (meses)',months),field('Juros efetivos ao ano (%)',rate),field('Amortização',system));
 const contact=el('div','financing-fields');contact.append(field('Cliente',customer),field('WhatsApp do cliente',phone));
 const calculate=el('button','primary','Calcular financiamento');calculate.type='submit';
 const feedback=el('p','financing-feedback');feedback.setAttribute('role','status');
 form.append(grid,el('h3','','Identificação opcional'),contact,calculate,feedback);
 const result=el('section','panel financing-result');result.append(el('h2','','Resultado'),el('p','helper','Preencha os valores e a taxa de juros para calcular.'));columns.append(result);
 const schedule=el('section','panel financing-schedule');schedule.hidden=true;page.append(schedule);
 let current=null,previousMode=mode.value;
 const decimal=value=>{const raw=String(value).trim();if(!/^\d+([,.]\d{1,6})?$/.test(raw))throw Error('Informe números válidos, usando vírgula para decimais.');return Number(raw.replace(',','.'));};
 const selected=()=>properties.find(p=>p.id===property.value);
 function invalidate(){current=null;result.replaceChildren(el('h2','','Resultado'),el('p','helper','Calcule novamente para atualizar a simulação.'));schedule.hidden=true;feedback.textContent='';}
 property.addEventListener('change',()=>{const p=selected();if(p)price.value=moneyInput(p.sale_price_cents);invalidate();});
 mode.addEventListener('change',()=>{
  try{
   const value=toCents(price.value),number=decimal(down.value);
   if(value>0&&previousMode==='percent'&&mode.value==='value')down.value=moneyInput(percentDown(value,number));
   else if(value>0&&previousMode==='value'&&mode.value==='percent')down.value=(toCents(down.value)/value*100).toFixed(4).replace('.',',');
  }catch{down.value='';}
  previousMode=mode.value;downField.querySelector('span').textContent=mode.value==='percent'?'Entrada (%)':'Entrada (R$)';invalidate();
 });
 [price,down,months,rate,system].forEach(x=>{x.addEventListener('input',invalidate);x.addEventListener('change',invalidate);});
 price.addEventListener('input',()=>{if(selected()&&price.value!==moneyInput(selected().sale_price_cents))property.value='';});
 function details(data){
  const {calc,priceCents,downCents,term,annual,method}=data;
  return [['Valor do imóvel',money(priceCents)],['Entrada',money(downCents)],['Valor financiado',money(calc.principal)],['Sistema',method],['Prazo',term+' meses'],['Juros anuais efetivos',annual.toLocaleString('pt-BR')+'%'],['Juros mensais equivalentes',(calc.monthlyRate*100).toLocaleString('pt-BR',{maximumFractionDigits:4})+'%'],['Primeira parcela',money(calc.first)],['Última parcela',money(calc.last)],['Total de juros',money(calc.totalInterest)],['Total de parcelas',money(calc.total)],['Custo total com entrada',money(calc.total+downCents)]];
 }
 const agencyName=()=>appState.data.website?.site_name||appState.tenant.name;
 function share(data){
  const name=customer.value.trim(),p=selected(),lines=['SIMULAÇÃO DE FINANCIAMENTO — '+agencyName(),...(name?['Cliente: '+name]:[]),...(p?['Imóvel: '+p.title]:[]),...details(data).map(([k,v])=>k+': '+v),'',financingDisclaimer];
  const message=lines.join('\n');const number=phone.value.trim();
  const url=number?whatsappUrl(number,message):'https://wa.me/?text='+encodeURIComponent(message);
  if(!url){feedback.textContent='Informe um WhatsApp válido com DDD ou deixe o campo vazio.';return;}
  window.open(url,'_blank','noopener,noreferrer');
 }
 async function printReport(data,button){
  button.disabled=true;
  const report=el('section','financing-print'),brand=el('div','financing-print-brand');
  const heading=el('div');heading.append(el('strong','',agencyName()),el('p','','Simulação de financiamento · '+new Date().toLocaleDateString('pt-BR')));brand.append(heading);
  const path=appState.data.website?.logo_path;let image=null;
  if(path){image=el('img');image.alt='Logomarca da imobiliária';brand.prepend(image);}
  report.append(brand,el('h1','','Simulação de financiamento'));
  const p=selected();if(p)report.append(el('p','','Imóvel: '+p.title));
  if(customer.value.trim())report.append(el('p','','Cliente: '+customer.value.trim()));
  const summary=el('dl','financing-print-summary');
  for(const [k,v] of details(data)){const item=el('div');item.append(el('dt','',k),el('dd','',v));summary.append(item);}
  report.append(summary,el('p','financing-print-note',financingDisclaimer));
  document.body.append(report);
  if(image){
   await Promise.race([loadAgencyMedia(image,path).then(()=>image.decode?.()).catch(()=>{image.remove();}),new Promise(resolve=>setTimeout(resolve,3500))]);
   if(!image.complete||!image.naturalWidth)image.remove();
  }
  const cleanup=()=>{document.body.classList.remove('financing-printing');report.remove();button.disabled=false;window.removeEventListener('afterprint',cleanup);};
  window.addEventListener('afterprint',cleanup,{once:true});document.body.classList.add('financing-printing');
  try{window.print();}finally{cleanup();}
 }
 function render(data){
  const {calc}=data;result.replaceChildren(el('h2','','Resultado estimado'));
  const main=el('div','financing-highlight');main.append(el('span','','Primeira parcela'),el('strong','',money(calc.first)),el('small','',data.method+' · '+data.term+' meses'));result.append(main);
  const metrics=el('div','financing-metrics');
  for(const [k,v] of [['Valor financiado',money(calc.principal)],['Última parcela',money(calc.last)],['Total de juros',money(calc.totalInterest)],['Total com entrada',money(calc.total+data.downCents)]]){const item=el('div','financing-metric');item.append(el('span','',k),el('strong','',v));metrics.append(item);}
  result.append(metrics,el('p','financing-disclaimer',financingDisclaimer));
  const actions=el('div','financing-actions'),pdf=el('button','secondary','Salvar / imprimir PDF'),wa=el('button','primary','Compartilhar no WhatsApp');pdf.type=wa.type='button';pdf.addEventListener('click',()=>printReport(data,pdf));wa.addEventListener('click',()=>share(data));actions.append(pdf,wa);result.append(actions);
  schedule.hidden=false;schedule.replaceChildren();
  const detail=el('details','financing-amortization'),summary=el('summary','','Ver todas as '+data.term+' parcelas');detail.append(summary);
  const scroll=el('div','financing-table-scroll'),table=el('table','financing-table'),thead=el('thead'),hr=el('tr');
  ['Mês','Parcela','Amortização','Juros','Saldo devedor'].forEach(x=>hr.append(el('th','',x)));thead.append(hr);table.append(thead);
  const tbody=el('tbody');for(const row of calc.rows){const tr=el('tr');[row.month,money(row.payment),money(row.amortization),money(row.interest),money(row.balance)].forEach(x=>tr.append(el('td','',x)));tbody.append(tr);}table.append(tbody);scroll.append(table);detail.append(scroll);schedule.append(detail);
 }
 form.addEventListener('submit',e=>{
  e.preventDefault();feedback.textContent='';
  try{
   const priceCents=toCents(price.value),downCents=mode.value==='percent'?percentDown(priceCents,decimal(down.value)):toCents(down.value);
   const term=Number(months.value),annual=decimal(rate.value),method=system.value;
   const calc=calculateFinancing({priceCents,downCents,months:term,annualRate:annual,system:method});
   current={calc,priceCents,downCents,term,annual,method};render(current);
  }catch(e){invalidate();feedback.textContent=e.message;}
 });
 return page;
}
