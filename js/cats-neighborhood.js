export const CAT_DISTRICTS=Object.freeze([
 {name:'Barrio de los faroles',parkChance:.34,road:['#303849','#343c4b'],grass:['#223c36','#26463c'],park:'#335247'},
 {name:'Plaza de las patitas',parkChance:.57,road:['#3a4550','#414c58'],grass:['#2c5141','#365e47'],park:'#46664b'},
 {name:'Cafecitos de medianoche',parkChance:.24,road:['#493846','#503e49'],grass:['#3c4840','#485347'],park:'#4a6250'},
 {name:'Jardín de la luna',parkChance:.48,road:['#293d52','#33475e'],grass:['#294742','#315650'],park:'#365d5d'},
 {name:'Paseo de las flores',parkChance:.43,road:['#454055','#51475c'],grass:['#344c3f','#3f5846'],park:'#4b6752'}
]);
const names={naranja:['Michi','Mandarina','Tostadito','Canela','Durazno','Sol'],gris:['Nube','Humo','Luna','Grisito','Mora','Niebla'],carey:['Trufa','Galletita','Miel','Chispa','Manchita','Lulú']};
export const neighborhoodTheme=(generation,level=1)=>CAT_DISTRICTS[(Math.max(1,generation)+Math.max(1,level)-2)%CAT_DISTRICTS.length];
export function catName(type,index,generation){const list=names[type]||names.gris;return list[(Math.floor(index/3)+generation-1)%list.length];}
export function neighborhoodMission(cats,yarns){
 const greeted=cats.filter(c=>c.met).length,cared=cats.filter(c=>c.careUsed>=8).length,collected=yarns.filter(y=>y.collected).length;
 const checks=[{name:'Saludá a 3 gatitos',count:Math.min(3,greeted),goal:3},{name:'Dale 8 mimos a uno',count:Math.min(1,cared),goal:1},{name:'Encontrá un ovillo',count:Math.min(1,collected),goal:1}];
 return {checks,complete:checks.every(c=>c.count>=c.goal),greeted,cared,collected};
}
export function claimNeighborhoodMission(mission,cats,yarns){if(mission.rewarded||!neighborhoodMission(cats,yarns).complete)return 0;mission.rewarded=true;return 5;}
export const needsNewBlock=cats=>cats.length>0&&cats.every(c=>c.exhausted);
