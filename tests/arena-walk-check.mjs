import assert from 'node:assert/strict';
import {createWalkChallenge,visitWalkChallenge,collectWalkDrink,walkChallengeProgress,markerKind,arrivedAtLure} from '../js/arena-walk-challenge.js';
for(let level=1;level<=40;level++){
 const c=createWalkChallenge(level,[0,1,2,3]);
 for(let i=0;i<c.goal;i++)assert.equal(visitWalkChallenge(c,i,[0,1,2]),false);
 assert.equal(visitWalkChallenge(c,0,[0]),false);
 assert.equal(collectWalkDrink(c,'ammo'),false);
 assert.equal(collectWalkDrink(c,'coca_original'),false);
 assert.equal(collectWalkDrink(c,'nix_pomelo'),true);
 assert.equal(collectWalkDrink(c,'coca_zero'),false);
 assert.equal(walkChallengeProgress(c).complete,true);
}
assert.equal(markerKind(false,false,1),null);
assert.equal(markerKind(false,true,24),null);
assert.equal(markerKind(false,true,23.9),'radar');
assert.equal(markerKind(true,false,50),'visible');
assert.equal(arrivedAtLure({x:0,z:0},{x:2,z:0}),false);
assert.equal(arrivedAtLure({x:0,z:0},{x:1,z:0}),true);
console.log('40 optional walks; reward once; hidden markers; lure arrival: OK');
