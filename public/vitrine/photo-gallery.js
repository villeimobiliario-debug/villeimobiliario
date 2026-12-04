// Galeria de fotos em tela cheia, sem bibliotecas e sem novas requisições de autorização.
export function galleryIndex(index,delta,count){
 if(!Number.isInteger(count)||count<1)return 0;
 const current=Number.isInteger(index)?index:0,step=Number.isInteger(delta)?delta:0;
 return ((current+step)%count+count)%count;
}
export function swipeDirection(dx,dy){
 return Math.abs(dx)>=50&&Math.abs(dx)>Math.abs(dy)*1.4?(dx<0?1:-1):0;
}
let activeGallery=null;
export function openPhotoGallery({photos,title,index=0,trigger=document.activeElement}){
 const sources=Array.isArray(photos)?photos.filter(src=>typeof src==='string'&&src):[];
 if(!sources.length||activeGallery)return;
 const make=(tag,cls,label)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(label!==undefined)node.textContent=label;return node;};
 const dialog=make('dialog','photo-lightbox');dialog.setAttribute('aria-label','Galeria de fotos: '+(title||'Imóvel'));
 const header=make('header','photo-lightbox-header'),name=make('div','photo-lightbox-title',title||'Imóvel');
 const button=(cls,text,label,fn)=>{const b=make('button',cls,text);b.type='button';b.setAttribute('aria-label',label);b.addEventListener('click',fn);return b;};
 const close=button('photo-lightbox-close','×','Fechar galeria',()=>dialog.close());
 header.append(name,close);
 const stage=make('div','photo-lightbox-stage'),image=make('img','photo-lightbox-image'),error=make('p','photo-lightbox-error','Não foi possível carregar esta foto.');
 image.draggable=false;image.referrerPolicy='no-referrer';error.hidden=true;
 let current=galleryIndex(index,0,sources.length);
 const previous=button('photo-lightbox-arrow photo-lightbox-prev','‹','Foto anterior',()=>move(-1));
 const next=button('photo-lightbox-arrow photo-lightbox-next','›','Próxima foto',()=>move(1));
 previous.hidden=next.hidden=sources.length===1;
 stage.append(image,error,previous,next);
 const footer=make('footer','photo-lightbox-footer'),counter=make('span','photo-lightbox-counter');
 counter.setAttribute('aria-live','polite');footer.append(counter);
 dialog.append(header,stage,footer);
 function render(){
  error.hidden=true;image.hidden=false;
  image.alt=(title||'Imóvel')+' — foto '+(current+1)+' de '+sources.length;
  image.src=sources[current];
  counter.textContent=(current+1)+' / '+sources.length;
 }
 function move(delta){if(sources.length<2)return;current=galleryIndex(current,delta,sources.length);render();}
 image.addEventListener('error',()=>{image.hidden=true;error.hidden=false;});
 dialog.addEventListener('keydown',e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1);}
 });
 let start=null;
 stage.addEventListener('touchstart',e=>{if(e.touches.length===1&&!e.target.closest('button'))start={x:e.touches[0].clientX,y:e.touches[0].clientY};else start=null;},{passive:true});
 stage.addEventListener('touchend',e=>{if(!start)return;const t=e.changedTouches[0],d=t?swipeDirection(t.clientX-start.x,t.clientY-start.y):0;start=null;if(d)move(d);},{passive:true});
 stage.addEventListener('touchcancel',()=>{start=null;},{passive:true});
 dialog.addEventListener('close',()=>{
  activeGallery=null;dialog.remove();document.body.classList.remove('photo-lightbox-open');
  if(trigger?.isConnected)trigger.focus({preventScroll:true});
 },{once:true});
 document.body.append(dialog);activeGallery=dialog;
 try{dialog.showModal();document.body.classList.add('photo-lightbox-open');render();close.focus();}catch{activeGallery=null;dialog.remove();document.body.classList.remove('photo-lightbox-open');}
}
