// Pixel-art tools cut from the custom burgundy manicure atlas.
const CELL=40;
export const BEAUTY_TOOLS=Object.freeze({
 loop:{cell:0,x:35,y:13,name:'Extractor de puntos negros'},
 tweezer:{cell:1,x:36,y:13,name:'Pinza'},
 cotton:{cell:2,x:29,y:19,name:'Disco de algodón'},
 serum:{cell:3,x:32,y:31,name:'Gotero de sérum'},
 peel:{cell:4,x:23,y:13,name:'Mascarilla'},
 lip:{cell:5,x:29,y:5,name:'Labial'},
 freckles:{cell:6,x:31,y:13,name:'Lápiz de pecas'},
 glitter:{cell:7,x:28,y:15,name:'Borla de glitter'},
 blush:{cell:8,x:28,y:10,name:'Brocha de rubor'},
 liner:{cell:9,x:30,y:6,name:'Delineador'},
 mascara:{cell:10,x:32,y:9,name:'Máscara de pestañas'},
 dye:{cell:11,x:29,y:11,name:'Brocha de tinte'},
 gloss:{cell:5,x:29,y:5,name:'Aplicador de gloss',custom:true},
 shadow:{cell:8,x:28,y:10,name:'Esponjita de sombras',custom:true},
 highlight:{cell:8,x:28,y:10,name:'Brocha de iluminador'}
});
let promise;
export function loadBeautyTools(){
 if(!promise)promise=new Promise((resolve,reject)=>{
  const img=new Image();
  img.onload=()=>img.naturalWidth===160&&img.naturalHeight===120?resolve(img):reject(Error('Dimensiones incorrectas del atlas de maquillaje'));
  img.onerror=()=>reject(Error('No se pudieron cargar las herramientas'));
  img.src=new URL('../assets/spa-tools-bordo.png?v=20261220-tools',import.meta.url).href;
 }).catch(e=>{promise=null;throw e});return promise;
}
export function beautyToolFor(stage,target){
 if(stage==='makeup')return BEAUTY_TOOLS[target?.kind]?target.kind:'blush';
 if(stage==='clean')return target?.name?.includes('Sérum')?'serum':'cotton';
 if(stage==='hair')return 'dye';
 if(stage==='tool')return 'loop';
 if(stage==='peel')return 'peel';
 return null;
}
export function drawBeautyTool(g,img,name,x,y,size,{flip=false,rotation=0}={}){
 const f=BEAUTY_TOOLS[name];if(!img||!f)return false;
 const scale=size/CELL;
 g.save();g.imageSmoothingEnabled=false;g.translate(Math.round(x),Math.round(y));if(rotation)g.rotate(rotation);if(flip)g.scale(-1,1);
 g.drawImage(img,f.cell%4*CELL,Math.floor(f.cell/4)*CELL,CELL,CELL,-f.x*scale,-f.y*scale,size,size);g.restore();return true;
}
export function beautyToolStyle(name){
 const f=BEAUTY_TOOLS[name];if(!f)return '';
 return 'background-image:url("./assets/spa-tools-bordo.png?v=20261220-tools");background-size:400% 300%;background-position:'+(f.cell%4/3*100)+'% '+(Math.floor(f.cell/4)/2*100)+'%;image-rendering:pixelated';
}
// Additional contact-point sprites: small eyeshadow sponge and doe-foot gloss wand.
// These use the existing pinching hand, instead of misusing the mascara sprite.
export function drawPrecisionProduct(g,name,x,y,size,color,flip=false,rotation=0){
 const u=size/40;
 g.save();g.translate(Math.round(x),Math.round(y));if(flip)g.scale(-1,1);g.rotate(-.53+rotation);g.scale(u,u);
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
 if(name==='gloss'){
  rect(-2,1,4,19,'#352934');rect(-1,3,2,16,'#f1d2c5');rect(-4,18,8,13,'#713b58');rect(-3,19,2,11,'#d191ad');
  rect(-3,-5,6,9,'#4c303d');rect(-2,-4,4,7,color);rect(-1,-3,2,2,'#ffe3cf');
 }else{
  rect(-2,2,4,25,'#44303f');rect(-1,3,2,23,'#d7a1b4');rect(-3,21,6,8,'#694b61');
  rect(-4,-3,8,8,'#594355');rect(-3,-4,6,8,color);rect(-2,-3,3,2,'#f5d8c9');
 }g.restore();
}
