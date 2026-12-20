// Personal spa: cosmetic stations and reusable art, independent of the extraction state machine.
export const BEAUTY_STAGES=Object.freeze(['clean','makeup','hair','care']);
export const BEAUTY_PALETTES=Object.freeze({makeup:['#bc637c','#e3a0b1','#b481d1','#9f624c','#bf425d','#e3c5ad'],hair:['#a15d43','#ebc27a','#d77ba5','#9b77c8','#63a9c6','#4e403c'],care:['#b5d8a4','#e7c5b1','#c1c0ee']});
export function createBeauty(){
 const points=(stage,arr)=>arr.map(([name,x,y],i)=>({id:stage+'-'+i,name,x,y,progress:0,done:false,color:null,duration:stage==='hair'?540:360}));
 return {
 clean:points('clean',[['Frente',.50,.445],['Mejilla izquierda',.35,.615],['Mejilla derecha',.65,.615],['Mentón',.50,.775]]),
 makeup:points('makeup',[['Rubor izquierdo',.345,.62],['Rubor derecho',.655,.62],['Sombra izquierda',.386,.48],['Sombra derecha',.614,.48],['Labial',.50,.714]]),
 hair:points('hair',[['Mechón izquierdo',.22,.30],['Mechón superior izquierdo',.36,.16],['Mechón central',.50,.22],['Mechón superior derecho',.65,.17],['Mechón derecho',.79,.30],['Flequillo',.52,.365],['Costado izquierdo',.19,.49],['Costado derecho',.81,.49]]),
 care:points('care',[['Frente',.50,.445],['Masaje izquierdo',.35,.62],['Masaje derecho',.65,.62]])};
}
export function createSalonArt(portrait,bodySheet){
 const cache=new Map(),canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
 // Preserve the exact tattoo, discarding the rectangular atlas background.
 const torso=canvas(188,86),tg=torso.getContext('2d',{willReadFrequently:true});
 tg.imageSmoothingEnabled=false;tg.drawImage(bodySheet,646,213,188,86,0,0,188,86);
 const data=tg.getImageData(0,0,188,86),p=data.data;
 // Flood the dark background only from the outer edges; interior ink stays intact.
 const seen=new Uint8Array(188*86),queue=[];
 function push(i){if(i<0||i>=seen.length||seen[i])return;seen[i]=1;const j=i*4;if(p[j]>125||p[j+1]>95)return;queue.push(i);}
 for(let x=0;x<188;x++){push(x);push(85*188+x);}
 for(let y=0;y<86;y++){push(y*188);push(y*188+187);}
 for(let i=0;i<queue.length;i++){const q=queue[i];p[q*4+3]=0;if(q%188)push(q-1);if(q%188<187)push(q+1);push(q-188);push(q+188);}
 tg.putImageData(data,0,0);
 function tintedHair(color){
  if(cache.has(color))return cache.get(color);
  const c=canvas(192,192),g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=false;g.drawImage(portrait,0,0,192,192);
  const img=g.getImageData(0,0,192,192),rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
  for(let y=0;y<192;y++)for(let x=0;x<192;x++){
   const i=(y*192+x)*4,px=x/192,py=y/192,R=img.data[i],G=img.data[i+1],B=img.data[i+2];
   if(!((py<.435||(py<.69&&(px<.295||px>.705)))&&R<175&&G<100&&B<112&&R-G<100)){img.data[i+3]=0;continue;}
   const light=.36+(R*.55+G*.3+B*.15)/180;for(let k=0;k<3;k++)img.data[i+k]=Math.min(255,Math.round(rgb[k]*light));
  }
  g.putImageData(img,0,0);cache.set(color,c);return c;
 }
 function style(g,p,state){
  for(const hair of state.beauty?.hair||[]){
   if(!hair.color||!hair.progress)continue;
   g.save();g.globalAlpha=Math.min(1,hair.progress*1.2);g.beginPath();g.ellipse(p.x+hair.x*p.size,p.y+hair.y*p.size,p.size*.20,p.size*.16,0,0,Math.PI*2);g.clip();g.drawImage(tintedHair(hair.color),p.x,p.y,p.size,p.size);g.restore();
  }
  const rect=(x,y,w,h,c,a)=>{g.globalAlpha=a;g.fillStyle=c;g.fillRect(Math.round(p.x+x*p.size),Math.round(p.y+y*p.size),Math.max(1,Math.round(w*p.size)),Math.max(1,Math.round(h*p.size)));};
  for(const [i,point]of (state.beauty?.makeup||[]).entries()){
   if(!point.color||!point.progress)continue;const a=point.progress;
   if(i<2){rect(point.x-.047,point.y-.017,.094,.034,point.color,a*.44);rect(point.x-.035,point.y-.025,.07,.05,point.color,a*.38);}
   else if(i<4){rect(point.x-.052,point.y-.012,.104,.022,point.color,a*.72);rect(point.x-.036,point.y-.023,.072,.014,point.color,a*.50);}
   else{rect(.424,.702,.152,.020,point.color,a*.8);rect(.447,.722,.106,.023,point.color,a*.83);rect(.475,.706,.056,.006,'#f8d6ca',a*.5);}
  }g.globalAlpha=1;
 }
 function bust(g,p,state,ouch=false,styled=true){
  const s=p.size,x=p.x+s*.5,y=p.y+s*.04,w=s*1.06,h=s*1.28;
  // Top-down treatment bed: raised frame, mattress, padded pillow and folded towel.
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));};
  rect(x-w*.54,y-8,w*1.08,h+16,'#18232e');rect(x-w*.51,y-4,w*1.02,h+8,'#65576d');rect(x-w*.47,y,w*.94,h,'#c4b8ca');
  rect(x-w*.43,y+5,w*.86,h*.79,'#aaa0b4');rect(x-w*.40,y+8,w*.80,h*.71,'#d9c9d3');rect(x-w*.38,y+11,w*.76,h*.65,'#f1e0df');rect(x-w*.39,y+h*.67,w*.78,3,'#bfadb9');
  // Only shoulders and tattoo, with the lower torso covered.
  const dw=s*.77,dh=dw*86/188;g.imageSmoothingEnabled=false;g.drawImage(torso,p.x+(s-dw)/2,p.y+s*.87,dw,dh);
  g.drawImage(portrait,p.x,p.y,s,s);if(styled)style(g,p,state);
  if(ouch){const pixel=(x,y,w,h,c)=>rect(p.x+x*s,p.y+y*s,w*s,h*s,c);
   for(const x of [.326,.553]){pixel(x,.485,.119,.054,'#e5a17e');pixel(x+.012,.512,.091,.012,'#39232b');pixel(x+.024,.501,.068,.012,'#39232b');}pixel(.432,.704,.13,.035,'#4a2930');pixel(.45,.733,.094,.025,'#b45c63');
  }
  const tx=p.x+s*.05,ty=p.y+s*1.13,tw=s*.90;
  rect(tx,ty,tw,s*.19,'#54465f');rect(tx+2,ty+2,tw-4,s*.17,'#a887a5');rect(tx+2,ty+2,tw-4,s*.025,'#d6b2cb');
  for(let i=1;i<7;i++)rect(tx+tw*i/7,ty+s*.06,s*.009,s*.10,'#886d94');
 }
 return {bust};
}
