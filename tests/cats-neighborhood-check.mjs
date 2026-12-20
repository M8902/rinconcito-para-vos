import {neighborhoodTheme,catName,neighborhoodMission,claimNeighborhoodMission,needsNewBlock} from '../js/cats-neighborhood.js';
const assert=(v,m)=>{if(!v)throw Error(m)};
const cats=Array.from({length:7},(_,i)=>({met:i<3,careUsed:i===0?8:0,exhausted:i===0}));
const yarns=[{collected:false},{collected:false}],mission={rewarded:false};
assert(!neighborhoodMission(cats,yarns).complete&&claimNeighborhoodMission(mission,cats,yarns)===0,'incomplete');
yarns[0].collected=true;assert(neighborhoodMission(cats,yarns).complete&&claimNeighborhoodMission(mission,cats,yarns)===5,'reward');
assert(claimNeighborhoodMission(mission,cats,yarns)===0,'no duplicate');assert(!needsNewBlock(cats),'still awake');cats.forEach(c=>c.exhausted=true);assert(needsNewBlock(cats),'renew exhausted map');
for(let generation=1;generation<20;generation++){const types=['naranja','gris','carey'];const names=Array.from({length:13},(_,i)=>catName(types[(i+generation)%3],i,generation));assert(new Set(names).size===names.length,'unique cat names');}
assert(new Set(Array.from({length:5},(_,i)=>neighborhoodTheme(i+1).name)).size===5,'five districts');
const result={districts:5,goals:3,uniqueNames:true,oneTimeReward:true,renewal:true};console.log('Neighborhood checks passed:',result);