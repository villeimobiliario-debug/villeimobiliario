// VILLE: importador assistido local (CSV e XLSX), com revisão antes de gravar.
// Nenhum arquivo é enviado a servidores externos. Só registros validados são criados.
import {findPropertyDuplicates} from './property-assist.js';
const fold=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 .toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'');
const pick=(row,...keys)=>{for(const k of keys)if(row[k]!=null&&String(row[k]).trim()!=='')return String(row[k]).trim();return '';};
const digits=x=>String(x||'').replace(/\D/g,'');
const maxRows=150;
export function parseCsv(text){
 text=String(text||'').replace(/^\uFEFF/,'');
 const header=text.slice(0,6000);
 let counts=[0,0,0],quote=false;
 for(let i=0;i<header.length;i++){
  const c=header[i];
  if(c==='"'){if(header[i+1]==='"'){i++;continue;}quote=!quote;continue;}
  if(!quote&&c==='\n')break;
  if(!quote){if(c===';')counts[0]++;if(c===',')counts[1]++;if(c==='\t')counts[2]++;}
 }
 const delimiter=[';',',','\t'][counts.indexOf(Math.max(...counts))];
 const rows=[],row=[];let field='',inside=false;
 for(let i=0;i<text.length;i++){
  const ch=text[i];
  if(ch==='"'){if(inside&&text[i+1]==='"'){field+='"';i++;}else inside=!inside;continue;}
  if(!inside&&ch===delimiter){row.push(field);field='';continue;}
  if(!inside&&(ch==='\n'||ch==='\r')){
   if(ch==='\r'&&text[i+1]==='\n')i++;
   row.push(field);field='';
   if(row.some(x=>String(x).trim()))rows.push([...row]);
   row.length=0;continue;
  }
  field+=ch;
 }
 if(inside)throw Error('Há aspas sem fechamento na planilha CSV.');
 row.push(field);if(row.some(x=>String(x).trim()))rows.push(row);
 return rows;
}
// Leitura enxuta de arquivos XLSX: ZIP local, sem dependências de terceiros.
export async function parseXlsx(arrayBuffer){
 const data=new Uint8Array(arrayBuffer);
 if(data.length>4*1024*1024)throw Error('A planilha XLSX deve ter até 4 MB.');
 const view=new DataView(data.buffer,data.byteOffset,data.byteLength);
 const val=(offset)=>view.getUint16(offset,true);
 const val32=(offset)=>view.getUint32(offset,true);
 let end=-1;
 for(let i=data.length-22;i>=Math.max(0,data.length-65557);i--){
  if(val32(i)===0x06054b50){end=i;break;}
 }
 if(end<0)throw Error('Arquivo Excel inválido: estrutura ZIP não identificada.');
 const entries=new Map();const total=val(end+10);let cursor=val32(end+16);
 if(total>2000)throw Error('Planilha contém arquivos internos em excesso.');
 for(let i=0;i<total;i++){
  if(cursor+46>data.length||val32(cursor)!==0x02014b50)throw Error('Diretório do XLSX incompleto.');
  const method=val(cursor+10),compressed=val32(cursor+20),uncompressed=val32(cursor+24);
  const len=val(cursor+28),extra=val(cursor+30),comment=val(cursor+32);
  const filename=new TextDecoder().decode(data.subarray(cursor+46,cursor+46+len));
  if(filename.startsWith('xl/')&&uncompressed<=3*1024*1024)
   entries.set(filename,{method,compressed,uncompressed,offset:val32(cursor+42)});
  cursor+=46+len+extra+comment;
 }
 const read=async filename=>{
  const entry=entries.get(filename);
  if(!entry)return null;
  const at=entry.offset;
  if(at+30>data.length||val32(at)!==0x04034b50)throw Error('Arquivo interno XLSX corrompido.');
  const start=at+30+val(at+26)+val(at+28);
  if(start+entry.compressed>data.length)throw Error('Arquivo XLSX incompleto.');
  const bytes=data.slice(start,start+entry.compressed);
  let result;
  if(entry.method===0)result=bytes;
  else if(entry.method===8){
   if(typeof DecompressionStream==='undefined')throw Error('Este navegador não abre XLSX. Salve a planilha como CSV e tente novamente.');
   const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
   const reader=stream.getReader(),chunks=[];let size=0;
   try{
    while(true){
     const {value,done}=await reader.read();if(done)break;
     size+=value.length;
     if(size>3*1024*1024)throw Error('Conteúdo da planilha excede o limite.');
     chunks.push(value);
    }
   }finally{reader.releaseLock();}
   result=new Uint8Array(size);let offset=0;
   for(const part of chunks){result.set(part,offset);offset+=part.length;}
  }else throw Error('Tipo de compressão do arquivo Excel não suportado.');
  return new TextDecoder('utf-8').decode(result);
 };
 const parseXml=xml=>{
  const doc=new DOMParser().parseFromString(xml,'application/xml');
  if(doc.getElementsByTagName('parsererror').length)throw Error('XML inválido no arquivo XLSX.');
  return doc;
 };
 const children=(element,name)=>[...element.getElementsByTagNameNS('*',name)];
 const stringsXml=await read('xl/sharedStrings.xml');
 const shared=stringsXml?children(parseXml(stringsXml),'si').map(si=>
  children(si,'t').map(t=>t.textContent||'').join('')):[];
 let sheetName='xl/worksheets/sheet1.xml';
 const workbookXml=await read('xl/workbook.xml'),relsXml=await read('xl/_rels/workbook.xml.rels');
 if(workbookXml&&relsXml){
  const sheet=children(parseXml(workbookXml),'sheet')[0];
  const id=sheet?.getAttribute('r:id')||sheet?.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id');
  const relationship=children(parseXml(relsXml),'Relationship').find(x=>x.getAttribute('Id')===id);
  const target=relationship?.getAttribute('Target')||'';
  const path=target.startsWith('/')?target.replace(/^\/+/, ''):'xl/'+target.replace(/^\.?\//,'');
  if(path.startsWith('xl/worksheets/')&&!path.includes('..'))sheetName=path;
 }
 if(!entries.has(sheetName)){
  const fallback=[...entries.keys()].find(x=>/^xl\/worksheets\/sheet\d+\.xml$/.test(x));
  if(!fallback)throw Error('Não foi encontrada uma aba válida no XLSX.');
  sheetName=fallback;
 }
 const xml=await read(sheetName);const doc=parseXml(xml);
 const rows=[];
 const indexOfColumn=ref=>{
  const col=(String(ref||'').match(/^[A-Z]+/i)||[])[0]||'A';
  let index=0;for(const c of col.toUpperCase())index=index*26+c.charCodeAt(0)-64;
  return index-1;
 };
 for(const row of children(doc,'row')){
  const record=[];
  for(const cell of children(row,'c')){
   const idx=indexOfColumn(cell.getAttribute('r'));if(idx>80)continue;
   const t=cell.getAttribute('t');
   let value='';
   if(t==='inlineStr')value=children(cell,'is')[0]?.textContent||'';
   else{
    const raw=children(cell,'v')[0]?.textContent||'';
    value=t==='s'?shared[Number(raw)]||'':raw;
   }
   record[idx]=value;
  }
  if(record.some(x=>String(x??'').trim()))rows.push(record);
  if(rows.length>maxRows+1)break;
 }
 return rows;
}
const moneyCents=value=>{
 const raw=String(value??'').trim();
 if(!raw)return null;
 let cleaned=raw.replace(/R\$/gi,'').replace(/\s/g,'');
 if(cleaned.includes(','))cleaned=cleaned.replace(/\./g,'').replace(',','.');
 else if(/^(\d{1,3}\.){1,3}\d{3}$/.test(cleaned))cleaned=cleaned.replace(/\./g,'');
 if(!/^\d+(\.\d{1,2})?$/.test(cleaned))throw Error('Preço inválido: '+raw);
 const [whole,dec='']=cleaned.split('.'),cents=Number(whole)*100+Number(dec.padEnd(2,'0'));
 if(!Number.isSafeInteger(cents)||cents>100000000000)throw Error('Preço fora do limite.');
 return cents;
};
const propType=x=>{
 const v=fold(x);
 return ({casa:'house',apartamento:'apartment',terreno:'land',comercial:'commercial',rural:'rural',outro:'other',
 house:'house',apartment:'apartment',land:'land',commercial:'commercial',other:'other'})[v]||'house';
};
const purpose=(x,row)=>{
 const v=fold(x);
 if(['rent','aluguel','alugar','locacao'].includes(v))return 'rent';
 if(['both','ambos','venda_e_aluguel'].includes(v))return 'both';
 if(['sale','venda','comprar'].includes(v))return 'sale';
 return pick(row,'preco_aluguel','aluguel')?(pick(row,'preco_venda','venda')?'both':'rent'):'sale';
};
export function importPreview(matrix,kind,existing=[]){
 if(!Array.isArray(matrix)||!matrix.length)throw Error('A planilha está vazia.');
 if(matrix.length>maxRows+1)throw Error('Importe até 150 linhas de cada vez.');
 const headers=matrix[0].map(fold);
 if(new Set(headers).size!==headers.length)throw Error('A planilha possui colunas repetidas no cabeçalho.');
 const has=(...names)=>names.some(k=>headers.includes(k));
 if(kind==='contacts'&&!has('nome','nome_completo','cliente','full_name'))
  throw Error('Informe uma coluna Nome para importar contatos.');
 if(kind==='properties'&&(!has('titulo','nome','imovel','title')||!has('cidade','city')))
  throw Error('Para imóveis, use as colunas Título/Nome e Cidade.');
 const existingList=[...existing],rows=[];
 for(let i=1;i<matrix.length;i++){
  const raw=Object.fromEntries(headers.map((name,col)=>[name,String(matrix[i][col]??'').trim()]));
  if(!Object.values(raw).some(Boolean))continue;
  try{
   let data,duplicate=false,summary='';
   if(kind==='contacts'){
    const full_name=pick(raw,'nome','nome_completo','cliente','full_name');
    if(full_name.length<2||full_name.length>160)throw Error('Nome precisa ter de 2 a 160 caracteres.');
    const email=pick(raw,'email','e_mail').toLowerCase()||null;
    if(email&&(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>250))throw Error('E-mail inválido.');
    const phone=digits(pick(raw,'telefone','whatsapp','celular','phone'))||null;
    if(phone&&(phone.length<10||phone.length>15))throw Error('Telefone deve conter DDD válido.');
    const kindMap={interessado:'lead',lead:'lead',comprador:'buyer',buyer:'buyer',proprietario:'owner',owner:'owner',locatario:'tenant',tenant:'tenant',outro:'other',other:'other'};
    const type=kindMap[fold(pick(raw,'perfil','tipo'))]||'lead';
    data={full_name,kind:type,email,phone,notes:pick(raw,'observacoes','observacao','notes')||null};
    const same=existingList.find(x=>(email&&x.email?.toLowerCase()===email)||
      (phone&&digits(x.phone)===phone)||
      (!email&&!phone&&fold(x.full_name)===fold(full_name)));
    duplicate=!!same;summary=full_name;
   }else{
    const title=pick(raw,'titulo','nome','imovel','title'),city=pick(raw,'cidade','city');
    if(title.length<3||title.length>160)throw Error('Título deve ter de 3 a 160 caracteres.');
    if(city.length<2||city.length>100)throw Error('Cidade inválida.');
    const sale_price_cents=moneyCents(pick(raw,'preco_venda','valor_venda','venda','sale_price'));
    const rental_price_cents=moneyCents(pick(raw,'preco_aluguel','valor_aluguel','aluguel','rent_price'));
    const mode=purpose(pick(raw,'finalidade','purpose'),raw);
    if((mode==='sale'||mode==='both')&&sale_price_cents==null)throw Error('Preço de venda obrigatório.');
    if((mode==='rent'||mode==='both')&&rental_price_cents==null)throw Error('Preço do aluguel obrigatório.');
    const postal=digits(pick(raw,'cep','postal_code'))||null;
    if(postal&&postal.length!==8)throw Error('CEP precisa ter oito dígitos.');
    const numeric=(...keys)=>{
     const value=pick(raw,...keys);if(!value)return 0;
     if(!/^\d+$/.test(value)||Number(value)>100)return NaN;
     return Number(value);
    };
    const bedrooms=numeric('quartos','dormitorios','bedrooms'),
      bathrooms=numeric('banheiros','bathrooms'),parking_spaces=numeric('vagas','parking');
    if([bedrooms,bathrooms,parking_spaces].some(x=>!Number.isInteger(x)))throw Error('Quartos, banheiros e vagas inválidos.');
    const listing_code=pick(raw,'codigo','codigo_de_referencia','referencia','listing_code').toUpperCase()||null;
    if(listing_code&&!/^[A-Z0-9][A-Z0-9-]{2,29}$/.test(listing_code))throw Error('Código inválido. Use letras, números e hífens.');
    const neighborhood=pick(raw,'bairro','neighborhood')||null;
    const property_type=propType(pick(raw,'tipo','tipo_de_imovel','property_type'));
    const area=pick(raw,'area','area_m2');const area_m2=area?Number(area.replace(',','.')):null;
    if(area_m2!=null&&(!Number.isFinite(area_m2)||area_m2<0))throw Error('Área inválida.');
    data={title,city,neighborhood,listing_code,postal_code:postal,property_type,
      purpose:mode,status:'available',published:false,
      sale_price_cents,rental_price_cents,bedrooms,bathrooms,parking_spaces,area_m2,
      description:pick(raw,'descricao','description')||null};
    duplicate=findPropertyDuplicates(data,existingList).length>0;
    summary=title+' · '+city;
   }
   rows.push({line:i+1,status:duplicate?'duplicate':'valid',data,summary,
    reason:duplicate?'Possível duplicidade com imóvel/contato existente.':'Pronto para importar'});
   if(!duplicate)existingList.push(data);
  }catch(error){
   rows.push({line:i+1,status:'invalid',summary:'Linha '+(i+1),
    reason:error.message,data:null});
  }
 }
 return rows;
}
const template={
 contacts:'Nome;Perfil;Telefone;Email;Observações',
 properties:'Título;Tipo;Finalidade;Cidade;Bairro;CEP;Código;Preço venda;Preço aluguel;Quartos;Banheiros;Vagas;Área;Descrição'
};
export function downloadImportTemplate(kind){
 const content='\uFEFF'+(template[kind]||template.contacts)+'\r\n';
 const blob=new Blob([content],{type:'text/csv;charset=utf-8;'});
 const link=document.createElement('a');
 const href=URL.createObjectURL(blob);
 link.href=href;link.download='ville-modelo-'+(kind==='properties'?'imoveis':'contatos')+'.csv';
 document.body.append(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(href),2000);
}
export function openImportWizard(ctx,kind){
 const {el,appState}=ctx;
 if(kind==='properties'&&!['owner','manager'].includes(appState.member.role))return;
 const overlay=el('div','overlay'),dialog=el('div','dialog import-dialog');
 dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');
 const header=el('header'),intro=el('div');
 const heading=el('h2','','Importar '+(kind==='properties'?'imóveis':'clientes'));
 heading.id='import-title';dialog.setAttribute('aria-labelledby','import-title');
 intro.append(heading,el('p','helper','Revise os registros antes de cadastrar. Não altera dados já existentes.'));
 const close=el('button','close','×');close.type='button';close.setAttribute('aria-label','Fechar');
 let busy=false;
 close.addEventListener('click',()=>{if(!busy)overlay.remove();});
 header.append(intro,close);dialog.append(header);
 const instructions=el('p','import-instructions','Aceita CSV (Excel) e XLSX, até 150 registros por vez. Os registros repetidos serão ignorados.');
 const help=el('button','secondary','Baixar modelo CSV');help.type='button';
 help.addEventListener('click',()=>downloadImportTemplate(kind));
 const file=el('input','import-file');file.type='file';file.accept='.csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
 file.setAttribute('aria-label','Selecionar arquivo CSV ou XLSX');
 const feedback=el('p','import-feedback');feedback.setAttribute('role','status');
 const stats=el('div','import-stats'),preview=el('div','import-preview');
 const save=el('button','primary','Importar');save.type='button';save.disabled=true;
 dialog.append(instructions,help,file,feedback,stats,preview,save);
 overlay.append(dialog);document.body.append(overlay);
 let records=[];
 const render=()=>{
  stats.replaceChildren();preview.replaceChildren();
  const valid=records.filter(x=>x.status==='valid').length,
   duplicate=records.filter(x=>x.status==='duplicate').length,
   invalid=records.filter(x=>x.status==='invalid').length;
  for(const [label,count] of [['Prontos',valid],['Duplicados',duplicate],['Inválidos',invalid]]){
   const item=el('span','import-stat',label+': '+count);stats.append(item);
  }
  if(records.length)for(const record of records.slice(0,35)){
   const row=el('div','import-row');
   row.append(el('strong','',String(record.line)+' · '+record.summary),
    el('small','',record.reason));row.dataset.status=record.status;
   preview.append(row);
  }
  if(records.length>35)preview.append(el('p','helper','Mostrando apenas as primeiras 35 linhas; todas serão validadas.'));
  save.disabled=valid===0;save.textContent='Importar '+valid+' registro(s) válido(s)';
 };
 file.addEventListener('change',async()=>{
  records=[];save.disabled=true;feedback.textContent='Lendo planilha...';
  try{
   const selected=file.files?.[0];if(!selected)return;
   if(selected.size>4*1024*1024)throw Error('O arquivo deve ter até 4 MB.');
   const raw=await selected.arrayBuffer();
   let rows;
   if(/\.xlsx$/i.test(selected.name))rows=await parseXlsx(raw);
   else if(/\.csv$/i.test(selected.name)){
    let text;
    try{text=new TextDecoder('utf-8',{fatal:true}).decode(raw);}
    catch{text=new TextDecoder('windows-1252').decode(raw);}
    rows=parseCsv(text);
   }else throw Error('Selecione um CSV ou XLSX. Para arquivos XLS antigos, salve como XLSX ou CSV.');
   records=importPreview(rows,kind,appState.data[kind]);
   feedback.textContent='Revise o resultado abaixo. Nenhuma informação foi cadastrada ainda.';
  }catch(error){feedback.textContent=error.message;records=[];}
  render();
 });
 save.addEventListener('click',async()=>{
  if(busy)return;
  const valid=records.filter(x=>x.status==='valid');if(!valid.length)return;
  if(!window.confirm('Cadastrar '+valid.length+' registro(s) na imobiliária? Os dados já existentes não serão modificados.'))return;
  busy=true;save.disabled=true;file.disabled=true;help.disabled=true;close.disabled=true;
  let ok=0,failed=0;const errors=[];
  for(const record of valid){
   feedback.textContent='Importando '+(ok+failed+1)+' de '+valid.length+'...';
   try{
    await ctx.mutate(kind,record.data);
    record.status='imported';record.reason='Importado com sucesso';ok++;
   }catch(error){
    record.status='failed';record.reason=error.message||'Falha ao importar';failed++;
    errors.push('Linha '+record.line+': '+record.reason);
   }
  }
  busy=false;file.disabled=false;help.disabled=false;close.disabled=false;save.disabled=true;
  feedback.textContent=ok+' registro(s) importado(s) · '+failed+' falha(s). '+(failed?'Confira os erros abaixo.':'Importação concluída.');
  render();save.disabled=true;
  if(errors.length){const errList=el('div','import-errors');for(const error of errors.slice(0,20))errList.append(el('p','',error));preview.prepend(errList);}
  appState.feedback='Importação: '+ok+' cadastrado(s), '+failed+' não importado(s).';
  try{await ctx.reloadData();ctx.renderSection();}catch{feedback.textContent+=' Recarregue o painel para atualizar a lista.';}
 });
 overlay.addEventListener('click',e=>{if(e.target===overlay&&!busy)overlay.remove();});
 overlay.addEventListener('keydown',e=>{if(e.key==='Escape'&&!busy)overlay.remove();});
 close.focus();
}
