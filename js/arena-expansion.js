// Arena art direction and independent, testable gameplay rules.
const palettes=[
 ['Plaza de los faroles','FAROLES','#10182d','#293854','#6e445f','#333950','#57506b','#33374c','#304e46','#52536b','#9b8a8f','#695c76','#3e7186','#efbf83','#ffd49a',[0,2,2,4,6,8,8,7,1,3]],
 ['Barrio de los cafés','CAFÉS','#171629','#40304e','#91586a','#503754','#77526e','#49384e','#414b48','#705663','#b09283','#72576c','#557a89','#ffd29a','#ffcc82',[7,7,0,3,8,4,2,6,1,7]],
 ['Jardín de la luna','LUNA','#08192c','#193951','#526b89','#263f5a','#52768e','#2f5064','#28534c','#435d72','#7996a8','#4d647c','#3987a1','#c6e3f0','#c0e5ff',[2,2,6,6,8,4,1,2,0,8]],
 ['Azoteas violetas','AZOTEAS','#100d2b','#352854','#785b85','#3f345c','#6c5d8c','#493858','#3b3e50','#58506e','#9581aa','#635782','#5a6d9a','#e9b5ed','#eac4ff',[1,1,3,3,4,7,0,8,2,6]],
 ['Paseo de las flores','FLORES','#171a32','#3d3655','#9b627c','#514463','#89677e','#4c405a','#415449','#685d70','#c29a9f','#7c697e','#608ca1','#ffd1de','#ffe3ba',[8,8,2,6,2,7,4,1,0,3]]
];
const keys=['name','short','sky','mid','horizon','cloud','cloudLight','fog','grass','path','curb','stone','water','accent','lamp','weights'];
const themes=palettes.map(row=>Object.freeze(Object.fromEntries(keys.map((k,i)=>[k,row[i]]))));
export const arenaTheme=(level,mode='grab')=>themes[(Math.max(1,Math.floor(Number(level)||1))-1+(mode==='shoot'?1:0))%themes.length];
export function sectorPlan(size,level,mode='grab',random=Math.random){
 const theme=arenaTheme(level,mode),count=size*size,landmark=(size-2)*size+Math.floor((size-1)/2);
 const order=Array.from({length:count},(_,i)=>i).filter(i=>i!==landmark);
 for(let i=order.length-1;i>0;i--){const j=Math.min(i,Math.floor(random()*(i+1)));[order[i],order[j]]=[order[j],order[i]];}
 const lookouts=new Set([landmark,...order.slice(0,Math.min(18,Math.max(5,Math.round(count*.13)))-1)]);
 const sectors=Array.from({length:count},(_,i)=>lookouts.has(i)?5:theme.weights[Math.min(theme.weights.length-1,Math.floor(random()*theme.weights.length))]);
 const free=order.filter(i=>!lookouts.has(i));for(const [i,type]of [6,7,8,2,1].entries())if(free[i]!=null)sectors[free[i]]=type;
 return {theme,landmark,sectors,lookouts:[...lookouts]};
}
export const PICKUP_RULES=Object.freeze({
 coca_original:{name:'Coca clásica',effect:'speed',seconds:7,color:'#e98491',label:'Velocidad'},
 coca_zero:{name:'Coca Zero',effect:'quiet',seconds:8,color:'#aaa5e7',label:'Sigilo'},
 nix_pomelo:{name:'Nix pomelo',effect:'jump',extraEffects:['speed'],seconds:8,color:'#d6e58c',label:'Salto alto + velocidad'},
 heart:{name:'Corazón',effect:'reach',seconds:9,color:'#f69fbc',label:'Alcance extra'},
 star:{name:'Estrella',effect:'quick',seconds:8,color:'#f8d58c',label:'Acción rápida'},
 ammo:{name:'Caja dorada',effect:'ammo',seconds:0,color:'#ecca85',label:'Munición'}
});
export function activeEffects(timers,time){return Object.entries(timers).filter(([,end])=>end>time).map(([key,end])=>({key,seconds:Math.ceil(end-time)}));}
export function nextStreak(previous,last,time,window=11){return time-last<=window?previous+1:1;}
export function applyPickup(timers,type,time){const rule=PICKUP_RULES[type];if(!rule||rule.effect==='ammo')return null;for(const effect of [rule.effect,...(rule.extraEffects||[])])timers[effect]=Math.max(timers[effect]||0,time+rule.seconds);return rule;}
export function directionLabel(yaw){return ['N','NE','E','SE','S','SO','O','NO'][((Math.round(-yaw/(Math.PI/4))%8)+8)%8];}
function rng(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296;};}
export function paintArenaSky(ctx,theme,width=1024,height=512){
 const random=rng(9813+theme.name.length*137),s=width/1024;
 const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x*s),Math.round(y*s),Math.max(1,Math.round(w*s)),Math.max(1,Math.round(h*s)));};
 const gradient=ctx.createLinearGradient(0,0,0,height);
 gradient.addColorStop(0,theme.sky);gradient.addColorStop(.31,theme.mid);gradient.addColorStop(.56,theme.horizon);gradient.addColorStop(1,theme.fog);ctx.fillStyle=gradient;ctx.fillRect(0,0,width,height);
 for(let i=0;i<145;i++){const x=Math.floor(random()*1024),y=7+Math.floor(random()*193),n=i%14===0?2:1;rect(x,y,n,n,['#929eba','#e1d4bc','#7086a5'][i%3]);if(i%21===0){rect(x-2,y,5,1,'#d8d3d7');rect(x,y-2,1,5,'#d8d3d7');}}
 const moonX=745,moonY=133;
 for(let k=0;k<3;k++){ctx.globalAlpha=[.055,.075,.09][k];const radius=53-k*10;for(let y=-radius;y<=radius;y+=3){const half=Math.sqrt(Math.max(0,radius*radius-y*y));rect(moonX-half,moonY+y,half*2,3,theme.lamp);}}
 ctx.globalAlpha=1;
 for(let y=-23;y<=23;y+=2){const half=Math.floor(Math.sqrt(Math.max(0,24*24-y*y)));rect(moonX-half,moonY+y,half*2,2,y>12?'#b9b5ad':'#e7dbc0');}
 for(const [dx,dy,w,h]of [[-9,-9,7,5],[6,4,8,5],[-5,13,5,3],[9,-12,4,4]])rect(moonX+dx,moonY+dy,w,h,'#c6bdad');
 for(let layer=0;layer<2;layer++)for(let i=0;i<7;i++){
  const x=i*158+Math.floor(random()*64)-32,y=151+layer*39+Math.floor(random()*39),w=75+Math.floor(random()*65),h=12+Math.floor(random()*17);
  for(const shift of [-1024,0,1024]){
   ctx.globalAlpha=layer?.82:.60;
   rect(x+shift,y+Math.floor(h*.35),w,h*.62,theme.cloud);rect(x+shift+w*.10,y+h*.15,w*.77,h*.75,theme.cloud);rect(x+shift+w*.27,y,w*.38,h*.78,theme.cloud);
   rect(x+shift+w*.27,y,w*.38,2,theme.cloudLight);rect(x+shift+w*.1,y+h*.15,w*.17,1,theme.cloudLight);rect(x+shift+w*.65,y+h*.15,w*.22,1,theme.cloudLight);
  }
 }
 ctx.globalAlpha=1;
 for(let layer=0;layer<3;layer++){
  const step=[47,37,27][layer],base=[295,320,352][layer];
  for(let x=-step,i=0;x<1024+step;x+=step,i++){
   const h=18+Math.floor(random()*[45,56,58][layer]),color=layer===0?theme.fog:layer===1?theme.sky:'#172735';
   rect(x,base-h,step-2,h+200,color);rect(x+2,base-h-4,step-6,5,color);
   if(i%4===0)rect(x+step*.68,base-h-11,3,11,color);
   if(layer<2)for(let wx=x+7;wx<x+step-5;wx+=10)for(let wy=base-h+8;wy<base-4;wy+=12)if(random()<.34){ctx.globalAlpha=.60;rect(wx,wy,3,5,theme.lamp);ctx.globalAlpha=1;}
  }
 }
}
