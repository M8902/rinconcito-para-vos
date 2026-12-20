// Personal spa: cosmetic stations and reusable art, independent of the extraction state machine.
export const BEAUTY_STAGES=Object.freeze(['makeup','hair','clean','care']);
const collections={
 makeup:[['Bordó','#96364e'],['Cereza','#bf425d'],['Rosa viejo','#bc637c'],['Rosa bebé','#e3a0b1'],['Fucsia','#ec5f9b'],['Coral','#eb9079'],['Durazno','#e8b092'],['Nude','#c79779'],['Canela','#9f624c'],['Chocolate','#71454d'],['Lavanda','#b481d1'],['Violeta','#8062bd'],['Azul cielo','#75b7e3'],['Turquesa','#59c7bb'],['Dorado','#d8b66c'],['Champagne','#f3dfbd'],['Perla','#f4ebed'],['Negro','#362632']],
 hair:[['Castaño cobrizo','#a15d43'],['Rubio miel','#ebc27a'],['Rosa chicle','#e779ad'],['Lavanda','#9b77c8'],['Celeste','#63a9c6'],['Chocolate','#4e403c'],['Rubio platinado','#e9e2c9'],['Rojo cereza','#c63450'],['Bordó','#8f2948'],['Naranja fuego','#ef844a'],['Azul eléctrico','#4d6cda'],['Verde menta','#75d1af'],['Verde esmeralda','#39a779'],['Violeta intenso','#9553dd'],['Blanco perla','#e6e9ed'],['Negro azulado','#313247'],['Fucsia neón','#e34aa3'],['Gris plata','#aab9cc']],
 care:[['Aloe','#b5d8a4'],['Rosas','#e7c5b1'],['Lavanda','#c1c0ee'],['Pepino','#c7e6b8'],['Vainilla','#f0dbb3'],['Agua termal','#b6dbeb']]
};
export const BEAUTY_PALETTES=Object.freeze(Object.fromEntries(Object.entries(collections).map(([k,v])=>[k,Object.freeze(v.map(x=>x[1]))])));
export const BEAUTY_COLOR_NAMES=Object.freeze(Object.fromEntries(Object.values(collections).flat().map(([name,color])=>[color,name])));
export function createBeauty(){
 const points=(stage,arr)=>arr.map(([name,x,y,kind],i)=>({id:stage+'-'+i,name,x,y,kind,progress:0,done:false,color:null,duration:stage==='hair'?540:stage==='care'?600:390}));
 return {
 makeup:points('makeup',[
  ['Rubor izquierdo',.36,.623,'blush'],['Rubor derecho',.64,.623,'blush'],
  ['Sombra izquierda',.382,.486,'shadow'],['Sombra derecha',.618,.486,'shadow'],
  ['Delineado izquierdo',.32,.515,'liner'],['Delineado derecho',.68,.515,'liner'],
  ['Labial',.50,.722,'lip'],['Gloss',.50,.749,'gloss'],
  ['Glitter izquierdo',.313,.563,'glitter'],['Glitter derecho',.687,.563,'glitter'],
  ['Pecas izquierdas',.411,.565,'freckles'],['Pecas derechas',.589,.565,'freckles'],
  ['Iluminador de nariz',.50,.595,'highlight'],['Iluminador de frente',.50,.459,'highlight']]),
 hair:points('hair',[['Rulos izquierdos',.22,.30],['Raíz izquierda',.36,.16],['Rulos del centro',.50,.22],['Raíz derecha',.65,.17],['Rulos derechos',.79,.30],['Flequillo',.52,.365],['Patilla izquierda',.19,.59],['Patilla derecha',.81,.59]]),
 clean:points('clean',[['Agua termal en la frente',.50,.445],['Agua termal en la mejilla izquierda',.35,.615],['Agua termal en la mejilla derecha',.65,.615],['Sérum en el mentón',.50,.775]]),
 care:points('care',[['Crema en la frente',.50,.445],['Masaje izquierdo',.35,.62],['Masaje derecho',.65,.62],['Mimos en la sien izquierda',.31,.53],['Mimos en la sien derecha',.69,.53]])};
}
// Mask only the warm, dark hair colors of the original portrait. Keep skin, eyes,
// piercing and beard intact. Nearest-lock regions cover the entire hair silhouette.
export function buildHairMask(pixels,w,h,locks=createBeauty().hair){
 const mask=new Int8Array(w*h);mask.fill(-1);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=(y*w+x)*4,px=(x+.5)/w,py=(y+.5)/h,R=pixels[i],G=pixels[i+1],B=pixels[i+2];
  const fringe=py<.415||(py<.477&&(px<.35||px>.65||Math.abs(px-.5)<.09));
  const sides=py<.755&&(px<.303||px>.697);
  if(pixels[i+3]<100||!(fringe||sides)||R>175||G>110||B>125||R-G>100||Math.max(R,G,B)-Math.min(R,G,B)<7&&R>65)continue;
  let best=Infinity,region=-1;
  for(const [k,lock] of locks.entries()){const d=(px-lock.x)**2+(py-lock.y)**2*1.15;if(d<best){best=d;region=k;}}
  mask[y*w+x]=region;
 }
 return mask;
}
export function colorHairPixels(source,mask,locks){
 const out=new Uint8ClampedArray(source.length);
 const colors=locks.map(lock=>lock.color&&lock.progress>0?{rgb:[1,3,5].map(i=>parseInt(lock.color.slice(i,i+2),16)),amount:Math.min(1,lock.progress)}:null);
 for(let p=0;p<mask.length;p++){
  const color=colors[mask[p]];if(!color)continue;
  const i=p*4,R=source[i],G=source[i+1],B=source[i+2];
  const value=R*.57+G*.28+B*.15;
  const light=value<30?.27+value*.007:.43+value*.0063;
  for(let k=0;k<3;k++){const tint=Math.min(255,color.rgb[k]*light);out[i+k]=Math.round(source[i+k]*(1-color.amount)+tint*color.amount);}
  out[i+3]=source[i+3];
 }
 return out;
}
export function createSalonArt(portrait){
 const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
 const size=320,sourceCanvas=canvas(size,size),sourceCtx=sourceCanvas.getContext('2d',{willReadFrequently:true});
 sourceCtx.imageSmoothingEnabled=false;sourceCtx.drawImage(portrait,0,0,size,size);
 const source=sourceCtx.getImageData(0,0,size,size).data,mask=buildHairMask(source,size,size),tinted=canvas(size,size),tintCtx=tinted.getContext('2d');
 let previous='';
 function tintedHair(locks){
  const key=locks.map(l=>(l.color||'')+':'+Math.round(l.progress*20)).join('|');
  if(previous!==key){
   const img=tintCtx.createImageData(size,size);
   img.data.set(colorHairPixels(source,mask,locks.map(l=>({...l,progress:Math.round(l.progress*20)/20}))));
   tintCtx.putImageData(img,0,0);previous=key;
  }
  return tinted;
 }
 function style(g,p,state){
  const hair=state.beauty?.hair||[];
  if(hair.some(l=>l.color&&l.progress>0))g.drawImage(tintedHair(hair),p.x,p.y,p.size,p.size);
  const unit=p.size/160;
  const rect=(x,y,w,h,c,a)=>{g.globalAlpha=Math.max(0,Math.min(1,a));g.fillStyle=c;g.fillRect(Math.round(p.x+x*p.size),Math.round(p.y+y*p.size),Math.max(1,Math.round(w*p.size)),Math.max(1,Math.round(h*p.size)));};
  function oval(x,y,w,h,c,a){
   const rows=5;
   for(let i=0;i<rows;i++){const f=[.52,.86,1,.86,.52][i];rect(x-w*f/2,y-h/2+i*h/rows,w*f,h/rows,c,a*(i===0||i===4?.7:1));}
  }
  function spark(x,y,c,a){rect(x-.008,y-.002,.016,.004,c,a);rect(x-.002,y-.008,.004,.016,c,a);}
  // Layer products in a stable order so gloss always stays above lipstick.
  for(const point of state.beauty?.makeup||[]){
   if(!point.color||!point.progress)continue;
   const {x,y,color:c,kind}=point,a=point.progress,side=x<.5?-1:1;
   switch(kind){
    case 'blush':oval(x,y,.119,.048,c,a*.48);oval(x,y-.005,.083,.031,c,a*.23);break;
    case 'shadow':oval(x,y-.008,.112,.028,c,a*.85);rect(x-.046,y-.022,.092,.012,c,a*.53);break;
    case 'liner':{
     rect(x+(side<0?-.006:-.052),.500,.057,.009,c,a*.95);
     for(let j=0;j<4;j++)rect(x+side*(j*.008),.500-j*.005,.011,.008,c,a*.96);
     break;}
    case 'lip':oval(.50,.719,.143,.044,c,a*.83);rect(.454,.709,.092,.009,c,a*.85);break;
    case 'gloss':rect(.459,.725,.070,.006,c,a*.65);rect(.479,.731,.036,.007,'#fff0e3',a*.90);break;
    case 'glitter':for(const [dx,dy] of [[-.021,-.012],[.014,-.018],[.032,.008],[-.03,.014],[.001,.011]]){spark(x+dx,y+dy,c,a*.95);rect(x+dx,y+dy,.004,.004,'#fff5dc',a*.9);}break;
    case 'freckles':for(const [dx,dy] of [[-.037,.011],[-.020,-.012],[.002,.005],[.023,-.008],[.035,.014]])rect(x+dx,y+dy,.006,.006,c,a*.85);break;
    case 'highlight':oval(x,y,.042,.025,c,a*.36);rect(x-.012,y-.004,.024,.008,'#fff3dc',a*.55);break;
   }
  }g.globalAlpha=1;
 }
 function head(g,p,state,ouch=false,styled=true){
  const s=p.size,cx=p.x+s*.5,cy=p.y+s*.46;
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));};
  // Head resting on a pillow; no torso.
  g.save();g.beginPath();g.roundRect(cx-s*.47,cy-s*.43,s*.94,s*.92,s*.085);g.fillStyle='#766781';g.fill();g.translate(0,-s*.025);g.fillStyle='#d3c4d1';g.fill();g.restore();
  g.save();g.beginPath();g.roundRect(cx-s*.43,cy-s*.42,s*.86,s*.86,s*.065);g.fillStyle='#ead9dd';g.fill();g.strokeStyle='#b6a3b5';g.lineWidth=Math.max(1,s*.012);g.stroke();g.restore();
  rect(cx-s*.36,cy+s*.36,s*.72,s*.012,'#c4b1bf');
  g.imageSmoothingEnabled=false;g.save();g.beginPath();g.rect(p.x,p.y,s,s*.925);g.clip();
  g.drawImage(portrait,p.x,p.y,s,s);if(styled)style(g,p,state);
  if(ouch){const pixel=(x,y,w,h,c)=>rect(p.x+x*s,p.y+y*s,w*s,h*s,c);
   for(const x of [.326,.553]){pixel(x,.485,.119,.054,'#e5a17e');pixel(x+.012,.512,.091,.012,'#39232b');pixel(x+.024,.501,.068,.012,'#39232b');}pixel(.432,.704,.13,.035,'#4a2930');pixel(.45,.733,.094,.025,'#b45c63');
  }g.restore();
 }
 return {head,style};
}
