import {SPA_HANDS,squeezePose,drawSpaHand,easePressure} from '../js/spa-hands.js';
const assert=(condition,msg)=>{if(!condition)throw Error(msg);};
assert(Object.keys(SPA_HANDS).length===12,'all 12 poses');
for(const f of Object.values(SPA_HANDS))assert(f.cell>=0&&f.cell<12&&f.x>=0&&f.x<64&&f.y>=0&&f.y<64,'valid anchor');
for(const paired of [false,true]){let previous=Infinity;for(let i=0;i<=100;i++){const p=squeezePose(i/100,paired);assert(SPA_HANDS[p.frame]&&p.gap<=previous+1e-8,'pressure closes');previous=p.gap;}}
assert(squeezePose(0,false).frame==='open','open');assert(squeezePose(1,false).frame==='pinch','closed');assert(squeezePose(1,true).frame==='pair','pair');
assert(easePressure(0)===0&&easePressure(1)===1,'ease endpoints');
let draws=0,stack=0;
const ctx={globalAlpha:1,save(){stack++;},restore(){stack--;this.globalAlpha=1;},translate(){},rotate(){},scale(){},drawImage(img,sx,sy,sw,sh,dx,dy,dw,dh){assert([sx,sy,sw,sh,dx,dy,dw,dh].every(Number.isFinite),'finite image rect');assert(sx>=0&&sy>=0&&sx+sw<=256&&sy+sh<=192,'inside atlas');assert(dw>0&&dh>0,'positive dimensions');draws++;}};
for(const name of Object.keys(SPA_HANDS))for(const w of [29,42,51,90])drawSpaHand(ctx,{image:{}},name,50,70,w,{flip:w%2===0});
assert(draws===48&&stack===0,'all poses render with balanced canvas state');
const handsResult={poses:12,drawChecks:draws,pressureChecks:202};
console.log('Spa hands tests passed',handsResult);
