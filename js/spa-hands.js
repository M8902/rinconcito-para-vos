// Dedicated pixel-art Spa hand atlas. Every pose has a contact anchor.
const CELL=64;
export const SPA_HANDS=Object.freeze({
 hover:{cell:0,x:51.3,y:30.1,w:50},point:{cell:1,x:49.1,y:25.1,w:46},
 open:{cell:2,x:43.1,y:30.1,w:42},pinch:{cell:3,x:40.7,y:30.4,w:43},
 side:{cell:4,x:43.1,y:29,w:40},pair:{cell:5,x:30.1,y:29.7,w:58,top:20},
 peel:{cell:6,x:37.8,y:24,w:52},swipe:{cell:7,x:38.5,y:20.2,w:55},
 wipe:{cell:8,x:42.1,y:22.3,w:44},massage:{cell:9,x:38.9,y:19.8,w:48},
 brush:{cell:10,x:44.2,y:18.4,w:48},dye:{cell:11,x:51.3,y:14.5,w:56}
});
let promise;
export function loadSpaHands(){
 if(!promise)promise=new Promise((resolve,reject)=>{
  const image=new Image();
  image.onload=()=>{if(image.naturalWidth!==256||image.naturalHeight!==192){reject(Error('La hoja de manos del Spa tiene dimensiones incorrectas.'));return;}resolve({image,source:'spa-hands-bordo.png'});};
  image.onerror=()=>reject(Error('No se pudieron cargar las manos del Spa.'));
  image.src=new URL('../assets/spa-hands-bordo.png?v=20261220-a',import.meta.url).href;
 }).catch(error=>{promise=null;throw error;});
 return promise;
}
export const easePressure=value=>{const t=Math.max(0,Math.min(1,Number(value)||0));return t*t*(3-2*t);};
export function squeezePose(progress,twoHands){
 const p=Math.max(0,Math.min(1,progress));
 return {frame:twoHands?(p<.25?'point':p<.72?'side':p<.88?'pinch':'pair'):(p<.32?'open':p<.7?'side':'pinch'),pressure:easePressure(p),gap:1+(1-easePressure(p))*11};
}
export function drawSpaHand(ctx,atlas,name,x,y,width,{flip=false,rotation=0,alpha=1,flatten=1}={}){
 const f=SPA_HANDS[name];if(!f||!atlas?.image||width<=0)return;
 const scale=width/f.w,top=f.top||0,sx=(f.cell%4)*CELL,sy=Math.floor(f.cell/4)*CELL+top;
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalAlpha*=alpha;
 ctx.translate(Math.round(x),Math.round(y));if(rotation)ctx.rotate(rotation);ctx.scale(flip?-1:1,flatten);
 ctx.drawImage(atlas.image,sx,sy,CELL,CELL-top,-Math.round(f.x*scale),Math.round((top-f.y)*scale),Math.round(CELL*scale),Math.round((CELL-top)*scale));ctx.restore();
}
