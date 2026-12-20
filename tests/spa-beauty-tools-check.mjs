import {BEAUTY_TOOLS,beautyToolFor,drawBeautyTool,drawPrecisionProduct} from '../js/spa-beauty-tools.js';
import {createBeauty} from '../js/spa-salon.js';
const assert=(x,m)=>{if(!x)throw Error(m)};
let draws=0,stack=0,pixels=0;
const ctx={save(){stack++},restore(){stack--},translate(){},rotate(){},scale(){},fillRect(){pixels++},drawImage(img,x,y,w,h){assert(x>=0&&y>=0&&x+w<=160&&y+h<=120,'atlas crop');draws++}};
for(const target of createBeauty().makeup){const name=beautyToolFor('makeup',target);assert(BEAUTY_TOOLS[name],'mapped '+target.kind);if(BEAUTY_TOOLS[name].custom)drawPrecisionProduct(ctx,name,100,100,55,'#bc637c');else assert(drawBeautyTool(ctx,{},name,100,100,55),'draw');}
assert(beautyToolFor('makeup',{kind:'lip'})==='lip','lipstick');assert(beautyToolFor('makeup',{kind:'freckles'})==='freckles','pencil');assert(beautyToolFor('makeup',{kind:'glitter'})==='glitter','powder');
assert(new Set(['lip','freckles','glitter','blush','liner'].map(k=>BEAUTY_TOOLS[k].cell)).size===5,'distinct art');
assert(draws===11&&pixels>0&&stack===0,'all makeup tools and balanced canvas state');console.log('Beauty tool checks passed',14);
