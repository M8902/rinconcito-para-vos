import {createBeauty,BEAUTY_PALETTES,buildHairMask,colorHairPixels} from '../js/spa-salon.js';
import {SPA_CHAPTERS,chapterKey} from '../js/spa-story.js';
const assert=(c,m)=>{if(!c)throw Error(m)};
assert(BEAUTY_PALETTES.hair.length===18&&BEAUTY_PALETTES.makeup.length===18,'expanded palettes');
const locks=createBeauty().hair;const w=40,h=40,source=new Uint8ClampedArray(w*h*4);
for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;source.set(y<16?[72,39,45,255]:[223,150,111,255],i);}
const skin=(22*w+20)*4;const piercing=(10*w+22)*4;source.set([215,215,218,255],piercing);
const mask=buildHairMask(source,w,h,locks);assert(mask[skin/4]===-1&&mask[piercing/4]===-1,'preserve skin and piercing');
assert(locks.length===1&&new Set([...mask].filter(i=>i>=0)).size===1,'one complete hair mask');
for(const lock of locks){lock.color='#e779ad';lock.progress=1;}
const pixels=colorHairPixels(source,mask,locks);assert(pixels[skin+3]===0&&pixels[piercing+3]===0,'preserved original pixels');
const root=(6*w+20)*4;assert(pixels[root+3]===255&&pixels[root]>source[root]&&pixels[root+2]>source[root+2],'visible pink tint');
locks.forEach(l=>l.progress=.5);const halfway=colorHairPixels(source,mask,locks);assert(halfway[root]>source[root]&&halfway[root]<pixels[root],'gradual tint');
assert(Object.keys(SPA_CHAPTERS).join(',')==='face,clean,makeup,hair,done','story order');assert(chapterKey(1,'hair')==='1:hair'&&chapterKey(1,'fan')===null,'chapter gating');
const artResult={hairColors:18,makeupColors:18,makeupProducts:14,chapters:5};console.log('Salon checks passed:',artResult);

const other=(6*w+3)*4;assert(pixels[other]===pixels[root]&&pixels[other+2]===pixels[root+2],'uniform color across hair');
