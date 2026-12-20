// Small rotating challenges reward variety, never invalid actions or repeated claims.
export function createBuddyChallenge(index=0,unlocked=0){
 const templates=[{id:'mix',label:'Probá 2 herramientas distintas',goal:2},{id:'streak',label:'Encadená 5 acciones',goal:5},{id:'toys',label:'Conseguí 3 rebotes o burbujas',goal:3},{id:'mix',label:'Probá 3 herramientas distintas',goal:3}];
 let t=templates[index%templates.length];
 if(t.id==='toys'&&unlocked<5)t=templates[0];
 if(t.id==='mix'&&t.goal===3&&unlocked<5)t=templates[0];
 return {...t,index,progress:0,seen:[],done:false};
}
export function advanceBuddyChallenge(challenge,source,combo,unlocked){
 let state=challenge;
 if(state.done)state=createBuddyChallenge(state.index+1,unlocked);
 if(state.id==='mix'){if(!state.seen.includes(source))state.seen.push(source);state.progress=Math.min(state.goal,state.seen.length);}
 else if(state.id==='streak')state.progress=Math.min(state.goal,Math.max(state.progress,combo));
 else if(state.id==='toys'&&['pelota','resorte','burbujas'].includes(source))state.progress=Math.min(state.goal,state.progress+1);
 const reward=state.progress===state.goal&&!state.done?3:0;
 if(reward)state.done=true;
 return {state,reward};
}
