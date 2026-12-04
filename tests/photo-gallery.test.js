import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {galleryIndex,swipeDirection} from '../public/vitrine/photo-gallery.js';
test('Galeria navega a partir da foto selecionada e circula nos extremos',()=>{
 assert.equal(galleryIndex(2,1,4),3);assert.equal(galleryIndex(3,1,4),0);assert.equal(galleryIndex(0,-1,4),3);assert.equal(galleryIndex(0,1,1),0);assert.equal(galleryIndex(2,1,0),0);
});
test('Gestos horizontais navegam sem confundir pequenos toques e movimento vertical',()=>{
 assert.equal(swipeDirection(-100,10),1);assert.equal(swipeDirection(80,20),-1);assert.equal(swipeDirection(20,0),0);assert.equal(swipeDirection(70,90),0);
});
test('Vitrine abre galeria pelo cartão e detalhes, com foto inteira e diálogo nativo',()=>{
 const app=readFileSync(new URL('../public/vitrine/app.js',import.meta.url),'utf8');
 const css=readFileSync(new URL('../public/vitrine/styles.css',import.meta.url),'utf8');
 const gallery=readFileSync(new URL('../public/vitrine/photo-gallery.js',import.meta.url),'utf8');
 assert.match(app,/photoGalleryTrigger\(p,photos,0,/);
 assert.match(app,/photoGalleryTrigger\(p,photos,index,/);
 assert.match(app,/openPhotoGallery\(\{photos,title:p.title,index:i,trigger:thumb\}\)/);
 assert.match(gallery,/dialog.showModal\(\)/);assert.match(gallery,/ArrowLeft/);assert.match(gallery,/touchend/);assert.match(gallery,/trigger.focus/);
 assert.match(css,/\.photo-lightbox-image\{[^}]*object-fit:contain/);
});
