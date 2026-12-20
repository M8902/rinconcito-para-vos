// Optional neighborhood walks, independent of the main round objective.
export function createWalkChallenge(level=1,landmarks=[]){return {goal:Math.min(12,5+Math.floor(level/2)),drinkGoal:2,landmarkGoal:Math.min(3,landmarks.length),cells:new Set(),places:new Set(),drinks:0,complete:false};}
function check(c){if(c.complete||c.cells.size<c.goal||c.places.size<c.landmarkGoal||c.drinks<c.drinkGoal)return false;c.complete=true;return true;}
export function visitWalkChallenge(c,cell,places=[]){if(c.complete)return false;c.cells.add(cell);for(const place of places)c.places.add(place);return check(c);}
export function collectWalkDrink(c,type){if(c.complete||!['coca_original','coca_zero','nix_pomelo'].includes(type))return false;c.drinks++;return check(c);}
export function walkChallengeProgress(c){return {cells:Math.min(c.cells.size,c.goal),goal:c.goal,places:Math.min(c.places.size,c.landmarkGoal),landmarkGoal:c.landmarkGoal,drinks:Math.min(c.drinks,c.drinkGoal),drinkGoal:c.drinkGoal,complete:c.complete};}
export function markerKind(visible,radarActive,distance){return visible?'visible':radarActive&&distance<24?'radar':null;}
export function arrivedAtLure(npc,lure){return !!lure&&Math.hypot(npc.x-lure.x,npc.z-lure.z)<1.65;}
