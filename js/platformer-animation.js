// Consistent 48x64 frames, feet aligned to row 62; all poses face right.
export const ELLA_FRAME_SIZE=Object.freeze({w:48,h:64,columns:4,rows:3,pivot:Object.freeze({x:.5,y:62/64})});
export const ELLA_POSES=Object.freeze({idle:[0,1],run:[2,3,4,5,6,7],rise:8,fall:9,land:10,power:11});
export function ellaFrameEntry(index){
 if(!Number.isInteger(index)||index<0||index>=12)throw new RangeError('Invalid Ella frame');
 const {w,h,columns,pivot}=ELLA_FRAME_SIZE;
 return {frame:{x:index%columns*w,y:Math.floor(index/columns)*h,w,h},pivot};
}
export function createRunnerAnimation(runner){return {profile:runner.profile,grounded:!!runner.grounded,land:0,stride:0,idle:0,moving:false};}
export function updateRunnerAnimation(animation,runner,dt){
 dt=Math.max(0,Math.min(.1,Number(dt)||0));
 if(animation.profile!==runner.profile)Object.assign(animation,createRunnerAnimation(runner));
 const moving=!!runner.grounded&&Math.abs(runner.vx)>15;
 animation.land=Math.max(0,animation.land-dt);
 if(!animation.grounded&&runner.grounded)animation.land=.12;
 if(!runner.grounded)animation.land=0;
 if(moving){
  if(!animation.moving)animation.stride=0;
  animation.stride=(animation.stride+Math.min(260,Math.abs(runner.vx))*dt/15)%6;animation.idle=0;
 }else{animation.idle=(animation.idle+dt)%3;animation.stride=0;}
 animation.moving=moving;animation.grounded=!!runner.grounded;
 return animation;
}
export function ellaAnimationFrame(runner,animation,reducedMotion=false){
 if(runner.powerTime>0)return ELLA_POSES.power;
 if(!runner.grounded)return runner.vy< -18?ELLA_POSES.rise:ELLA_POSES.fall;
 if(animation.land>0&&!reducedMotion)return ELLA_POSES.land;
 if(Math.abs(runner.vx)>15)return ELLA_POSES.run[Math.floor(animation.stride)%ELLA_POSES.run.length];
 return ELLA_POSES.idle[!reducedMotion&&animation.idle>2.35?1:0];
}
