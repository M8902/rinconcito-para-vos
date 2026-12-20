// The platformer's world and physics are independent of rendering and input devices.
// Coordinates are logical pixels; y grows downwards.
export const PHYSICS = Object.freeze({ gravity: 1450, speed: 205, jump: 470, doubleJump: 640, floor: 480, playerWidth: 26, playerHeight: 52 });
export const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
export const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
export const runnerBox = p => ({ x: p.x - p.w / 2, y: p.y - p.h, w: p.w, h: p.h });

// Each map contains distinct small neighborhoods, with safe optional side routes.
export const PLATFORM_DISTRICTS=Object.freeze([
 {name:'Paseo de los faroles',sky:['#111727','#151b2d','#1a2033','#20253a','#282940','#302c44'],cloud:'#34364d',light:'#414259',accent:'#e5bd80',kind:'lantern'},
 {name:'Jardín de las luciérnagas',sky:['#0d202c','#132d36','#1b3c42','#284b48','#3b5b4d','#546b55'],cloud:'#304d50',light:'#55796d',accent:'#c7e1a1',kind:'garden'},
 {name:'Café de medianoche',sky:['#20182c','#2e2038','#422b43','#5b384d','#754753','#96616a'],cloud:'#654056',light:'#8a6678',accent:'#ffcb92',kind:'cafe'},
 {name:'Terrazas de la luna',sky:['#10172c','#172b43','#243d58','#304b68','#405e77','#526e8a'],cloud:'#3c5673',light:'#66829d',accent:'#b9dffa',kind:'roof'},
 {name:'Camino de los recuerdos',sky:['#17162d','#28203e','#3a2b52','#4c3867','#654b78','#835b87'],cloud:'#594769',light:'#846c93',accent:'#e4b6df',kind:'memory'}
]);
export function platformDistrict(level){return PLATFORM_DISTRICTS[(Math.max(1,Math.floor(Number(level)||1))-1)%PLATFORM_DISTRICTS.length];}
export function districtAt(world,x){return world.districts[Math.max(0,Math.min(world.districts.length-1,Math.floor(x/680)))];}

/** Ground routes and low ledges are traversable with a single jump. The first
 * gate teaches each power: Dante clears it in the air; Ella breaks it.
 * Later low ledges offer alternatives. High roofs never hold required hearts.
 */
export function generatePlatformWorld(level = 1, random = Math.random) {
  const n = Math.max(1, Math.floor(Number(level) || 1));
  const sections = n <= 3 ? 5 : n <= 5 ? 7 : 9;
  const width = sections * 680 + 240, floor = PHYSICS.floor;
  const world = { level: n, width, height: 760, floor, sections, platforms: [], gates: [], crates: [], coins: [], gaps: [], checkpoints: [{ x: 80, y: floor }], decorations: [], districts: [], postcards: [], springs: [], postcardBonus:false, theme:platformDistrict(n), portal: { x: width - 110, y: floor - 82, w: 55, h: 82 }, seed: Math.floor(random() * 1e6) };
  for (let i = 0; i < sections; i++) {
    const origin = i * 680 + 70 + Math.floor(random() * 5) * 8 - 16, variation = Math.floor(random() * 4) * 8;
    const district=PLATFORM_DISTRICTS[(n-1+i)%PLATFORM_DISTRICTS.length];
    world.districts.push({id:i,name:district.name,kind:district.kind,accent:district.accent,x:i*680});
    // Keep the introductory power wall; later blocks alternate open gardens,
    // roof shortcuts, cafe crates and the familiar walls.
    if(i===0||district.kind==='lantern'||district.kind==='roof'||district.kind==='memory')
      world.gates.push({x:origin+240,y:floor-120,w:34+Math.floor(random()*3)*7,h:120,broken:false,id:i});
    if(i===0||district.kind!=='garden')
      world.crates.push({x:origin+398+Math.floor(random()*3)*8,y:floor-42,w:42,h:42,vx:0,vy:0,heavy:true,id:i});
    if (i > 0) world.platforms.push({ x: origin + 76, y: floor - (56 + Math.floor(random() * 4) * 4), w: 102 + variation, h: 15, kind: 'flower' });
    world.platforms.push({ x: origin + 207, y: floor - (164 + Math.floor(random() * 3) * 8), w: 104 + variation, h: 16, kind: 'roof' });
    // An optional staircase of balconies climbs into a pocket roof garden.
    // Every rise is within a normal jump, so either leader can explore it.
    // Its entrance is after the gate: the first wall still teaches the powers.
    world.platforms.push({ x: origin + 346, y: floor - 56, w: 88, h: 16, kind: 'flower' });
    world.platforms.push({ x: origin + 433, y: floor - 116, w: 88, h: 16, kind: 'balcony' });
    world.platforms.push({ x: origin + 519, y: floor - 176, w: 90, h: 16, kind: 'balcony' });
    world.platforms.push({ x: origin + 605, y: floor - 236, w: 106, h: 18, kind: 'garden' });
    // Optional terraces never remove a required ground route.
    if(district.kind==='garden'||district.kind==='memory')world.platforms.push({x:origin+34,y:floor-48,w:72,h:14,kind:'flower'});
    if(district.kind==='cafe')world.platforms.push({x:origin+129,y:floor-108,w:90,h:16,kind:'balcony'});
    if(district.kind==='roof')world.platforms.push({x:origin+265,y:floor-222,w:79,h:15,kind:'roof'});
    if(i%2===0)world.springs.push({x:origin+357,y:floor-56,w:30,h:8,id:i});
    // Three optional memory postcards, reachable with either character.
    if(i===1||i===Math.floor(sections/2)+1||i===sections-1){
      world.postcards.push({id:world.postcards.length,x:origin+390,y:floor-84,collected:false,value:3,label:['Una vuelta juntos','Un ratito para nosotros','Nuestro rinconcito'][world.postcards.length]});
    }
    // A gap is narrow enough for either character's normal jump at full speed.
    if (i > 0 || n > 1) world.gaps.push({ x: origin + 510, w: 66 + Math.floor(random() * 3) * 4 });
    world.checkpoints.push({ x: origin + 330, y: floor });
    world.decorations.push({ x: origin + 25, type: i % 2 ? 'tree-wine' : 'tree' }, { x: origin + 165, type: 'lamp' }, { x: origin + 363, type: 'flowers' }, { x: origin + 610, type: i % 2 ? 'bench' : 'vending' });
  }
  let from = 0;
  for (const gap of world.gaps) { world.platforms.push({ x: from, y: floor, w: gap.x - from, h: world.height - floor, kind: 'ground' }); from = gap.x + gap.w; }
  world.platforms.push({ x: from, y: floor, w: width - from, h: world.height - floor, kind: 'ground' });
  const target = n * 10, count = Math.min(54, Math.max(sections * 5, target + 3)), value = Math.max(1, Math.ceil(target / (count - 2)));
  // All points needed for a round are on the base route. Distribution is bounded
  // even at very high levels; hearts become worth more, rather than thousands of entities.
  for (let i = 0; i < count; i++) {
    let x = 155 + (width - 400) * i / Math.max(1, count - 1);
    const blocked = candidate => world.gaps.some(g => candidate > g.x - 24 && candidate < g.x + g.w + 24) ||
      world.gates.some(g => candidate > g.x - 32 && candidate < g.x + g.w + 32) ||
      world.crates.some(c => candidate > c.x - 24 && candidate < c.x + c.w + 24) ||
      world.platforms.some(p => p.kind !== 'ground' && p.y > floor - 100 && candidate > p.x - 28 && candidate < p.x + p.w + 28);
    for (let attempt = 0; attempt < 45 && blocked(x); attempt++) x += 12;
    x = Math.min(width - 145, x);
    world.coins.push({ x, y: floor - 29, value, collected: false, id: i, high: false });
  }
  for (const platform of world.platforms.filter(p => p.kind === 'roof' || p.kind === 'garden')) world.coins.push({ x: platform.x + platform.w / 2, y: platform.y - 27, value: 2 * value, collected: false, id: world.coins.length, high: true });
  return world;
}

export function createRunner(profile = 'dante', x = 80, y = PHYSICS.floor) {
  return { profile: profile === 'ella' ? 'ella' : 'dante', x, y, w: PHYSICS.playerWidth, h: PHYSICS.playerHeight, vx: 0, vy: 0, facing: 1, grounded: true, jumps: 0, coyote: .1, jumpBuffer: 0, cooldown: 0, powerTime: 0, airTrail: 0, checkpoint: { x, y }, checkpointIndex: 0, respawnTime: 0 };
}

const companionPose = p => ({ x: p.x, y: p.y, vx: p.vx, vy: p.vy, facing: p.facing, grounded: p.grounded, airTrail: p.airTrail || 0, respawnTime: p.respawnTime || 0 });
function clearCompanionPose(world, pose, leader) {
  const body = runnerBox({ ...pose, w: leader.w, h: leader.h });
  return body.x >= 0 && body.x + body.w <= world.width &&
    !world.gates.some(g => !g.broken && overlap(body, g)) &&
    !world.crates.some(c => c.x > -500 && overlap(body, c));
}
function companionStandingSpot(world, leader) {
  if (!leader.grounded) return null;
  const surfaces = [...world.platforms, ...world.gates.filter(g => !g.broken), ...world.crates.filter(c => c.x > -500)];
  for (const distance of [52, 44, 36, 28, 20, 12, 4, 0]) {
    const pose = { ...companionPose(leader), x: leader.x - leader.facing * distance, vx: 0, vy: 0, grounded: true, airTrail: 0 };
    if (clearCompanionPose(world, pose, leader) && surfaces.some(s => Math.abs(s.y - pose.y) < 2 && pose.x + leader.w / 2 > s.x + 4 && pose.x - leader.w / 2 < s.x + s.w - 4)) return pose;
  }
  return null;
}

/** A companion replays the leader's route without collecting items or moving
 * obstacles. A short, bounded trail lets either sprite follow double jumps.
 * The single authoritative runner remains unchanged when their roles switch.
 */
export function createCompanion(world, leader) {
  const first = companionStandingSpot(world, leader) || companionPose(leader), end = companionPose(leader);
  const distance = Math.hypot(end.x - first.x, end.y - first.y);
  return { ...first, profile: leader.profile === 'ella' ? 'dante' : 'ella', w: leader.w, h: leader.h, powerTime: 0, distance, trail: [{ ...first, distance: 0 }, { ...end, distance }], leaderPose: end };
}

export function stepCompanion(companion, world, leader, dt) {
  const previous = companion.leaderPose, moved = Math.hypot(leader.x - previous.x, leader.y - previous.y);
  if (moved > 300 || leader.y > world.height) { Object.assign(companion, createCompanion(world, leader)); return; }
  if (moved > .01) {
    companion.distance += moved;
    companion.trail.push({ ...companionPose(leader), distance: companion.distance });
    while (companion.trail.length > 2 && (companion.trail.length > 256 || companion.trail[1].distance < companion.distance - 180)) companion.trail.shift();
  }
  companion.leaderPose = companionPose(leader);
  const wanted = companion.distance - 52, trail = companion.trail;
  let target = trail[0];
  for (let i = 1; i < trail.length; i++) {
    if (trail[i].distance >= wanted) {
      const a = trail[i - 1], b = trail[i], t = clamp((wanted - a.distance) / Math.max(.01, b.distance - a.distance), 0, 1);
      target = { ...b, x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }; break;
    }
    target = trail[i];
  }
  // Finish a jump when the leader stops on a ledge, rather than leaving the
  // delayed sprite hanging in the air. The spot needs actual floor support.
  const standing = companionStandingSpot(world, leader);
  if (standing && (Math.abs(leader.vx) < 20 || (target.grounded && Math.abs(target.y - leader.y) < 2) || Math.hypot(target.x - leader.x, target.y - leader.y) < 75)) target = standing;
  if (!clearCompanionPose(world, target, leader)) {
    target = standing || [...trail].reverse().find(p => clearCompanionPose(world, p, leader)) || companionPose(leader);
  }
  const blend = 1 - Math.exp(-16 * Math.max(0, dt)), x = companion.x + (target.x - companion.x) * blend, y = companion.y + (target.y - companion.y) * blend;
  const next = clearCompanionPose(world, { x, y }, leader) ? { x, y } : { x: target.x, y: target.y };
  const oldX = companion.x, oldY = companion.y;
  Object.assign(companion, companionPose(target), next, { profile: leader.profile === 'ella' ? 'dante' : 'ella', powerTime: 0 });
  companion.vx = dt > 0 ? (companion.x - oldX) / dt : 0;
  companion.vy = dt > 0 ? (companion.y - oldY) / dt : 0;
  if (Math.abs(companion.vx) > 10) companion.facing = Math.sign(companion.vx);
  else if (leader.grounded) companion.facing = leader.facing;
}

export function jumpRunner(player) {
  const grounded = player.grounded || player.coyote > 0;
  if (grounded) {
    player.vy = -PHYSICS.jump; player.jumps = 1; player.grounded = false; player.coyote = 0; player.jumpBuffer = 0;
    return 'jump';
  }
  if (player.profile === 'dante' && player.jumps < 2) {
    player.vy = -PHYSICS.doubleJump; player.jumps = 2; player.airTrail = .42; player.jumpBuffer = 0;
    return 'doublejump';
  }
  return null;
}

export function useRunnerPower(world, player) {
  if (player.profile === 'dante') {
    if (player.grounded || player.coyote > 0) return [{ type: 'hint', message: 'Primero saltá. En el aire, volvé a saltar para impulsarte más alto.' }];
    const jump = jumpRunner(player); return jump ? [{ type: jump, x: player.x, y: player.y }] : [];
  }
  if (player.cooldown > 0) return [];
  player.cooldown = .48; player.powerTime = .28;
  const reach = { x: player.facing > 0 ? player.x : player.x - 92, y: player.y - player.h - 6, w: 92, h: player.h + 16 };
  const events = [{ type: 'force', x: player.x + player.facing * 38, y: player.y - 27, direction: player.facing }];
  for (const gate of world.gates) if (!gate.broken && overlap(reach, gate)) { gate.broken = true; events.push({ type: 'break', x: gate.x + gate.w / 2, y: gate.y + gate.h / 2, value: 2 }); }
  for (const crate of world.crates) if (overlap(reach, crate)) { crate.vx = player.facing * 340; crate.vy = -100; events.push({ type: 'push', x: crate.x + crate.w / 2, y: crate.y + crate.h / 2 }); }
  return events;
}

function moveCrate(world, crate, dt) {
  crate.vx *= Math.max(0, 1 - 2.5 * dt); crate.vy += PHYSICS.gravity * dt;
  crate.x = clamp(crate.x + crate.vx * dt, 0, world.width - crate.w);
  for (const gate of world.gates) if (!gate.broken && overlap(crate, gate)) { crate.x = crate.vx > 0 ? gate.x - crate.w : gate.x + gate.w; crate.vx = 0; }
  const bottom = crate.y + crate.h; crate.y += crate.vy * dt;
  if (crate.vy >= 0) for (const platform of world.platforms) if (bottom <= platform.y + 1 && crate.y + crate.h >= platform.y && crate.x + crate.w > platform.x && crate.x < platform.x + platform.w) { crate.y = platform.y - crate.h; crate.vy = 0; }
  if (crate.y > world.height + 100) { crate.x = -1000; crate.vx = 0; crate.vy = 0; crate.y = world.height + 101; }
}

function respawn(player) {
  player.x = player.checkpoint.x; player.y = player.checkpoint.y; player.vx = 0; player.vy = 0; player.grounded = true; player.jumps = 0; player.coyote = .1; player.jumpBuffer = 0; player.respawnTime = .8;
}

/** Fixed substeps avoid tunnelling through narrow gates or platforms. */
export function stepRunner(world, player, input, elapsed) {
  const events = [], dt = clamp(Number(elapsed) || 0, 0, .05), steps = Math.max(1, Math.ceil(dt / (1 / 120))), step = dt / steps;
  if (input.jump) player.jumpBuffer = .12;
  if (Number(input.move)) player.facing = Math.sign(Number(input.move));
  if (input.power) events.push(...useRunnerPower(world, player));
  for (let k = 0; k < steps; k++) {
    const move = clamp(Number(input.move) || 0, -1, 1), acceleration = move ? 1550 : 1850, desired = move * PHYSICS.speed;
    player.vx += clamp(desired - player.vx, -acceleration * step, acceleration * step);
    if (move) player.facing = Math.sign(move);
    player.cooldown = Math.max(0, player.cooldown - step); player.powerTime = Math.max(0, player.powerTime - step); player.airTrail = Math.max(0, player.airTrail - step); player.respawnTime = Math.max(0, player.respawnTime - step);
    player.jumpBuffer = Math.max(0, player.jumpBuffer - step);
    if (player.jumpBuffer > 0) {
      const spring=player.grounded&&world.springs?.find(p=>Math.abs(player.y-p.y)<2&&player.x>=p.x-5&&player.x<=p.x+p.w+5);
      const type=jumpRunner(player);
      if(type){
        if(spring&&type==='jump'){player.vy=-650;player.airTrail=.42;events.push({type:'spring',x:player.x,y:player.y});}
        else events.push({type,x:player.x,y:player.y});
      }
    }
    player.coyote = player.grounded ? .1 : Math.max(0, player.coyote - step);
    for (const crate of world.crates) if (crate.x > -500) moveCrate(world, crate, step);
    player.x = clamp(player.x + player.vx * step, player.w / 2, world.width - player.w / 2);
    for (const gate of world.gates) if (!gate.broken && overlap(runnerBox(player), gate)) { player.x = player.vx >= 0 ? gate.x - player.w / 2 : gate.x + gate.w + player.w / 2; player.vx = 0; }
    for (const crate of world.crates) if (overlap(runnerBox(player), crate)) {
      if (player.profile === 'ella' && move) {
        const trial = { ...crate, x: crate.x + move * 125 * step };
        if (!world.gates.some(g => !g.broken && overlap(trial, g))) crate.x = clamp(trial.x, 0, world.width - crate.w);
      }
      player.x = player.vx >= 0 || move > 0 ? crate.x - player.w / 2 : crate.x + crate.w + player.w / 2; player.vx = 0;
    }
    const oldFeet = player.y; player.vy = Math.min(820, player.vy + PHYSICS.gravity * step); player.y += player.vy * step;
    const wasGrounded = player.grounded; player.grounded = false;
    if (player.vy >= 0) {
      const surfaces = [...world.platforms, ...world.gates.filter(g => !g.broken), ...world.crates.filter(c => c.x > -500)];
      let landing = Infinity;
      for (const surface of surfaces) if (oldFeet <= surface.y + 1 && player.y >= surface.y && player.x + player.w / 2 > surface.x && player.x - player.w / 2 < surface.x + surface.w) landing = Math.min(landing, surface.y);
      if (Number.isFinite(landing)) { player.y = landing; player.vy = 0; player.grounded = true; player.jumps = 0; player.coyote = .1; if (!wasGrounded) events.push({ type: 'land', x: player.x, y: player.y }); }
    }
    for (let i = player.checkpointIndex + 1; i < world.checkpoints.length; i++) { const checkpoint = world.checkpoints[i]; if (player.x >= checkpoint.x && player.y <= world.floor + 4) { player.checkpoint = { ...checkpoint }; player.checkpointIndex = i; events.push({ type: 'checkpoint', x: checkpoint.x, y: checkpoint.y }); } }
    if (player.y > world.height) { respawn(player); events.push({ type: 'respawn', x: player.x, y: player.y }); }
    const box = runnerBox(player);
    for (const coin of world.coins) if (!coin.collected && overlap(box, { x: coin.x - 12, y: coin.y - 12, w: 24, h: 24 })) { coin.collected = true; events.push({ type: 'coin', x: coin.x, y: coin.y, value: coin.value }); }
    for(const card of world.postcards||[])if(!card.collected&&overlap(box,{x:card.x-14,y:card.y-11,w:28,h:22})){
      card.collected=true;events.push({type:'memory',x:card.x,y:card.y,value:card.value,label:card.label});
      if(!world.postcardBonus&&world.postcards.every(c=>c.collected)){world.postcardBonus=true;events.push({type:'album',x:card.x,y:card.y,value:5});}
    }
  }
  return events;
}
