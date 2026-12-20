import * as THREE from '../vendor/three.module.js';
import { getLevelConfig } from './progress.js?v=20261219-e';
import { loadWorldProps, worldPropFrame } from './world-props.js?v=20261219-g';
import { SoftwareRenderer } from './software-renderer.js?v=20261219-f';
import { createEffects } from './sound-effects.js?v=20261218-c';
import { arenaTheme,sectorPlan,paintArenaSky,PICKUP_RULES,activeEffects,applyPickup,nextStreak,directionLabel } from './arena-expansion.js?v=20261220-items';
import { createWalkChallenge,visitWalkChallenge,collectWalkDrink,walkChallengeProgress,markerKind,arrivedAtLure } from './arena-walk-challenge.js?v=20261220-a';
import { loadPlayerHands } from './player-hands.js?v=20261218-c';

// The arena grows at levels 4 and 6. Its actors remain capped while the
// random garden adds reachable terraces and stairways from the first round.
const CELL = 7;
const PLAYER_RADIUS = 0.34;
const EYE_HEIGHT = 1.58;
const GRAVITY = 18;
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const random = (a, b) => a + Math.random() * (b - a);
const angleDifference = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

const CSS = `
.dante-arena{position:relative;width:100%;height:100%;min-height:380px;overflow:hidden;border-radius:inherit;background:#141a2b;isolation:isolate;touch-action:none;font-family:inherit;color:#f2dcc6}
.dante-arena>canvas.arena-world{display:block;width:100%;height:100%;outline:none;image-rendering:pixelated;touch-action:none}
.dante-arena .arena-reticle{position:absolute;left:50%;top:50%;width:12px;height:12px;margin:-6px 0 0 -6px;pointer-events:none;z-index:3;filter:drop-shadow(0 1px 1px #65476580)}
.dante-arena .arena-reticle:before,.dante-arena .arena-reticle:after{content:'';position:absolute;background:#fff9ef;box-shadow:0 0 0 1px #79556955;border-radius:1px}
.dante-arena .arena-reticle:before{width:12px;height:2px;top:5px}.dante-arena .arena-reticle:after{width:2px;height:12px;left:5px}
.dante-arena .arena-reticle.is-ready{transform:scale(1.5)}.dante-arena .arena-reticle.is-ready:before,.dante-arena .arena-reticle.is-ready:after{background:#f05b91}
.dante-arena .arena-target-hint{position:absolute;top:calc(50% + 24px);left:50%;transform:translateX(-50%);padding:5px 10px;border-radius:12px;background:#222738ed;color:#f1d2aa;font-size:11px;font-weight:750;white-space:nowrap;pointer-events:none;z-index:3;opacity:0;transition:opacity .15s}
.dante-arena .arena-target-hint.is-visible{opacity:1}
.dante-arena .arena-tool{position:absolute;bottom:-8px;left:50%;width:clamp(82px,15%,150px);height:auto;transform:translateX(-24%);transform-origin:50% 100%;z-index:2;pointer-events:none;image-rendering:pixelated;filter:drop-shadow(0 7px 1px #68435220)}
.dante-arena[data-mode=shoot] .arena-tool{width:clamp(90px,16%,155px);transform:translateX(-50%)}
.dante-arena .arena-tool.is-acting{animation:arena-action .24s ease-out}.dante-arena[data-mode=shoot] .arena-tool.is-acting{animation:arena-shot .18s ease-out}
@keyframes arena-action{0%{translate:0 0;rotate:0deg}45%{translate:-13px -35px;rotate:-7deg}100%{translate:0 0;rotate:0deg}}
@keyframes arena-shot{0%{translate:0 0}35%{translate:0 15px;rotate:-3deg}100%{translate:0 0;rotate:0deg}}
.dante-arena .arena-mini{position:absolute;right:12px;top:12px;display:flex;gap:7px;z-index:7}
.dante-arena .arena-ability{position:absolute;left:12px;top:12px;max-width:min(255px,calc(100% - 108px));display:grid;gap:3px;padding:9px 12px;border:1px solid #705663;border-radius:13px;background:#1c2535ed;color:#f3dec6;box-shadow:0 3px 12px #68445d14;pointer-events:none;z-index:4;line-height:1.3}
.dante-arena .arena-ability strong{font-size:11px;font-weight:850}.dante-arena .arena-ability span{font-size:10px}.dante-arena .arena-ability.is-active{background:#45324af2;border-color:#c4839a;color:#f6d29c}
.dante-arena.has-external-ui .arena-ability{max-width:min(255px,calc(100% - 24px))}
.dante-arena button.arena-icon{all:unset;box-sizing:border-box;display:grid;place-items:center;width:35px;height:35px;border:1px solid #8d788a88;border-radius:12px;background:#242b3bed;color:#f0d9b7;cursor:pointer;font-family:inherit;font-size:16px;box-shadow:0 3px 10px #f0d9b712}
.dante-arena button:focus-visible{outline:3px solid #e4b87c;outline-offset:3px}
.dante-arena .arena-gate{position:absolute;inset:0;z-index:10;display:flex;align-items:center;justify-content:center;padding:24px;background:#080c16a6;backdrop-filter:blur(3px)}
.dante-arena .arena-gate[hidden]{display:none}
.dante-arena .arena-gate-card{width:min(360px,100%);padding:27px 24px;text-align:center;border:1px solid #8d6d78;border-radius:25px;background:#1d2638f5;box-shadow:0 18px 65px #60434d26}
.dante-arena .arena-gate-symbol{font-size:31px;margin-bottom:8px}.dante-arena .arena-gate h3{font:inherit;font-size:23px;font-weight:850;line-height:1.15;color:#f3d6ae;margin:0 0 10px}.dante-arena .arena-gate p{font:inherit;font-size:13px;line-height:1.6;margin:0 0 18px;color:#c3b8c4}
.dante-arena button.arena-start{all:unset;box-sizing:border-box;display:block;width:100%;padding:13px 18px;border-radius:14px;background:#8a415c;color:#fff9f3;font:inherit;font-weight:800;font-size:14px;cursor:pointer;box-shadow:0 4px 0 #54283d}
.dante-arena .arena-banner{position:absolute;top:24%;left:50%;transform:translate(-50%,-6px);background:#272b3bf5;border:2px solid #fff;border-radius:18px;padding:15px 23px;box-shadow:0 12px 30px #67485c20;color:#f2c78b;text-align:center;font-size:18px;font-weight:850;line-height:1.4;z-index:8;opacity:0;transition:opacity .15s,transform .15s;pointer-events:none;white-space:nowrap}.dante-arena .arena-banner.is-visible{opacity:1;transform:translate(-50%,0)}
.dante-arena .arena-look{display:none;position:absolute;inset:0 0 0 35%;z-index:1;touch-action:none}
.dante-arena .arena-stick{display:none;position:absolute;left:23px;bottom:24px;width:108px;height:108px;border:2px solid #fff7ed88;border-radius:50%;background:#1c243880;box-shadow:inset 0 0 20px #7048540d;z-index:5;touch-action:none;user-select:none}
.dante-arena .arena-stick-knob{position:absolute;left:34px;top:34px;width:36px;height:36px;background:#d6b98eaa;border:1px solid #fff6ed;border-radius:50%;box-shadow:0 3px 9px #68445d24;pointer-events:none}
.dante-arena button.arena-touch-button{all:unset;box-sizing:border-box;position:absolute;display:none;place-items:center;border-radius:50%;background:#222d41e8;border:2px solid #9c7d8399;color:#f4d9b1;box-shadow:0 4px 12px #69455d16;z-index:6;touch-action:none;user-select:none;font:inherit;font-size:10px;font-weight:900;text-align:center;cursor:pointer;line-height:1.2}
.dante-arena .arena-touch-button span{display:block;font-size:21px;margin-bottom:3px}.dante-arena button.arena-action{right:22px;bottom:25px;width:74px;height:74px;background:#743e57e8}.dante-arena button.arena-jump{right:105px;bottom:52px;width:59px;height:59px}
.dante-arena.is-touch .arena-look,.dante-arena.is-touch .arena-stick{display:block}.dante-arena.is-touch button.arena-touch-button{display:grid}.dante-arena.is-touch .arena-tool{width:clamp(86px,18%,145px);bottom:-8px}
.dante-arena .arena-flash{position:absolute;inset:0;pointer-events:none;z-index:4;opacity:0;background:#fff8d2;transition:opacity .14s}.dante-arena .arena-flash.is-lit{opacity:.09}
.dante-arena .arena-live{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.dante-arena.has-external-ui{min-height:0}.dante-arena.has-external-ui .arena-mini,.dante-arena.has-external-ui .arena-gate{display:none}
@media(max-width:480px){.dante-arena{min-height:420px}.dante-arena .arena-stick{left:15px;bottom:23px;width:94px;height:94px}.dante-arena .arena-stick-knob{left:27px;top:27px}.dante-arena button.arena-action{right:15px;width:66px;height:66px}.dante-arena button.arena-jump{right:89px;bottom:61px;width:53px;height:53px}.dante-arena .arena-gate-card{padding:22px 18px}.dante-arena .arena-banner{font-size:15px;padding:12px 15px}.dante-arena .arena-mini{top:10px;right:10px;gap:5px}.dante-arena button.arena-icon{width:31px;height:31px}}
.dante-arena .arena-map{position:absolute;right:12px;top:12px;width:120px;background:#182132ee;border:1px solid #83748c;padding:6px;border-radius:10px;z-index:5;box-shadow:0 3px 0 #11162588}
.dante-arena:not(.has-external-ui) .arena-map{top:54px}.dante-arena .arena-map canvas{display:block;width:100%;aspect-ratio:1;image-rendering:pixelated;border-radius:4px}.dante-arena .arena-map strong,.dante-arena .arena-map small{display:block;text-align:center;font:700 9px/1.5 monospace;color:#f2d2bb;margin:2px 0}.dante-arena .arena-map strong{color:#e7a9c3}
.dante-arena button.arena-bait{display:block;width:100%;padding:5px 2px;margin-top:4px;background:#633e53;border:1px solid #c58fa2;border-radius:5px;color:#fff2dc;font:700 10px/1.3 monospace;cursor:pointer}.dante-arena button.arena-bait:disabled{opacity:.45;cursor:default}
.dante-arena .arena-map-toggle{width:100%;margin-top:4px;background:#324654;color:#f7e3ce;border:1px solid #7c829b;border-radius:5px;padding:4px;font:700 9px monospace;cursor:pointer}
.dante-arena .arena-map.is-expanded{width:min(205px,42%)}.dante-arena .arena-map-legend{font:600 9px/1.35 monospace;color:#d7baca;text-align:left;margin:5px 0 0}
.dante-arena .arena-walk{font:600 9px/1.4 monospace;color:#e8c99b;border-top:1px solid #65556d;padding-top:4px;margin-top:2px;max-width:100%;white-space:normal}
@media(max-height:440px){.dante-arena .arena-map.is-expanded{width:min(145px,34%)}}
.dante-arena .arena-ability,.dante-arena.has-external-ui .arena-ability{max-width:min(255px,calc(100% - 152px))}.dante-arena .arena-powerups{color:#eac68d;font:700 9px/1.45 monospace}.dante-arena .arena-banner{max-width:calc(100% - 22px);white-space:normal}
@media(max-width:480px){.dante-arena .arena-map{width:90px;right:7px;top:7px;padding:4px}.dante-arena .arena-map strong,.dante-arena .arena-map small{font-size:7px}.dante-arena button.arena-bait{font-size:9px}.dante-arena .arena-ability,.dante-arena.has-external-ui .arena-ability{left:7px;top:7px;max-width:calc(100% - 110px);padding:6px 8px}}
@media(prefers-reduced-motion:reduce){.dante-arena .arena-tool.is-acting{animation:none}.dante-arena .arena-banner,.dante-arena .arena-target-hint{transition:none}}
`;

function makeNightSky(theme){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;
 const ctx=canvas.getContext('2d');paintArenaSky(ctx,theme,1024,512);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.mapping=THREE.EquirectangularReflectionMapping;texture.magFilter=THREE.NearestFilter;texture.minFilter=THREE.LinearFilter;return texture;
}

/**
 * @param {HTMLElement} container
 * @param {{mode:'grab'|'shoot',profile?:'dante'|'ella',externalUI?:boolean,onUpdate?:Function,onToast?:Function}} options
 * @returns {Promise<{pause:Function,resume:Function,destroy:Function,restart:Function,getState:Function,setMuted:Function}>}
 */
export async function createArenaGame(container, { mode = 'grab', profile = 'dante', externalUI = false, onUpdate, onToast } = {}) {
  const shoot = mode === 'shoot';
  const selectedProfile = profile === 'ella' ? 'ella' : 'dante';
  const maxJumps = selectedProfile === 'dante' ? 2 : 1;
  const damage = selectedProfile === 'ella' ? 2 : 1;
  const grabRange = 2.25 * (selectedProfile === 'ella' ? 1.25 : 1);
  const listeners = [];
  const images = new Map();
  const frameTextures = new Map();
  const materials = new Map();
  const geometries = new Map();
  let atlas = { sheets: {} };
  let playerHands = null;
  let worldAtlas = null;
  let scenery = [];
  let theme=arenaTheme(1,mode),lampLights=0,landmarks=[],visited=new Set(),radarUntil=0,lures=[],bait=2,streak=0,bestStreak=0,lastSuccess=-Infinity,lastMap=-Infinity,lastHud='';
  let walkChallenge=createWalkChallenge(),lastWalkHud='',expandedMap=false;
  let disposed = false;
  let paused = false;
  let started = false;
  let wasPointerLocked = false;
  let dragLookMode = false;
  let touch = matchMedia('(pointer: coarse)').matches;
  let raf = 0;
  let time = 0;
  let lastTime = 0;
  let muted = false;
  const gameSounds = createEffects();
  let lastNpcSound = -10;
  let lastToast = -10;
  let actionCooldown = 0;
  let toolActionUntil = 0;
  let powerFeedbackUntil = 0;
  let powerFeedbackText = '';
  let lastToolFrame = '';
  let transition = 0;
  let bannerUntil = 0;
  let spawnCooldown = 0;
  let supplyCooldown = 0;
  let nextDrinkSpawn = 0;
  let inputFrame = 0;
  let renderDirty = true;
  let level = 1;
  let pointsInLevel = 0;
  let total = 0;
  let ammo = shoot ? 24 : 0;
  let mapSize = getLevelConfig(1).mapSize;
  let worldSide = CELL * mapSize;
  let world = new THREE.Group();
  let obstacles = [];
  let coverObjects = [];
  let npcs = [];
  let pickups = [];
  let effects = [];
  let nav = null;
  let nearestGrab = null;
  let closestSeen = null;
  const keys = new Set();
  const stick = { x: 0, y: 0, id: null };
  const look = { id: null, x: 0, y: 0 };
  const mouseLook = { id: null, x: 0, y: 0, distance: 0 };
  const player = { x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, jumps: 0, grounded: true, boosts:{}, vx: 0, vz: 0 };
  const cameraDirection = new THREE.Vector3();
  const tempPoint = new THREE.Vector3();
  const raycaster = new THREE.Raycaster();
  const screenCenter = new THREE.Vector2(0, 0);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.append(style);
  const root = document.createElement('div');
  root.className = `dante-arena${touch ? ' is-touch' : ''}${externalUI ? ' has-external-ui' : ''}`;
  root.dataset.mode = shoot ? 'shoot' : 'grab';
  root.dataset.profile = selectedProfile;
  root.innerHTML = `
    <div class="arena-look" aria-hidden="true"></div>
    <div class="arena-reticle" aria-hidden="true"></div>
    <div class="arena-target-hint" aria-hidden="true"></div>
    <div class="arena-ability" role="group" aria-label="Poder del personaje"><strong>${selectedProfile === 'dante' ? 'Dante · Doble salto' : shoot ? 'Ella · Fuerza ×2' : 'Ella · Más alcance'}</strong><span></span><div class="arena-powerups"></div><div class="arena-walk" aria-label="Paseo del barrio"></div></div>
    <aside class="arena-map" aria-label="Minimapa"><strong></strong><canvas width="112" height="112" aria-hidden="true"></canvas><small></small><button class="arena-bait" type="button">Coca · 2</button><button class="arena-map-toggle" type="button" aria-expanded="false">Ampliar</button><div class="arena-map-legend" hidden>◆ Dorado: paseo<br>■ Rosa: visible<br>■ Celeste: radar<br>■ Rojo: Coca</div></aside>
    <canvas class="arena-tool" aria-hidden="true"></canvas>
    <div class="arena-mini"><button class="arena-icon arena-sound" type="button" aria-label="Silenciar sonidos" title="Sonidos">♫</button><button class="arena-icon arena-pause" type="button" aria-label="Pausar" title="Pausar">Ⅱ</button></div>
    <div class="arena-stick" role="group" aria-label="Joystick para caminar"><div class="arena-stick-knob"></div></div>
    <button class="arena-touch-button arena-jump" type="button" aria-label="${maxJumps === 2 ? 'Saltar; tocá de nuevo para doble salto' : 'Saltar'}"><div><span>↟</span>SALTO</div></button>
    <button class="arena-touch-button arena-action" type="button" aria-label="${shoot ? 'Disparar' : 'Agarrar'}"><div><span>${shoot ? '✦' : '♡'}</span>${shoot ? 'DISPARO' : 'AGARRAR'}</div></button>
    <div class="arena-banner" aria-hidden="true"></div><div class="arena-flash" aria-hidden="true"></div>
    <div class="arena-gate"><div class="arena-gate-card"><div class="arena-gate-symbol">${shoot ? '✧' : '♡'}</div><h3></h3><p></p><button type="button" class="arena-start">Entrar al jardín</button></div></div>
    <div class="arena-live" aria-live="polite"></div>`;
  container.append(root);
  const $ = selector => root.querySelector(selector);
  const gate = $('.arena-gate');
  const gateTitle = $('.arena-gate h3');
  const gateCopy = $('.arena-gate p');
  const startButton = $('.arena-start');
  const toolCanvas = $('.arena-tool');
  const toolContext = toolCanvas.getContext('2d');
  const reticle = $('.arena-reticle');
  const targetHint = $('.arena-target-hint');
  const ability = $('.arena-ability');
  const abilityDetail=$('.arena-ability span'),mapCanvas=$('.arena-map canvas'),mapCtx=mapCanvas.getContext('2d'),mapTitle=$('.arena-map strong'),mapStatus=$('.arena-map small'),baitButton=$('.arena-bait'),powerups=$('.arena-powerups');
  const banner = $('.arena-banner');
  const flash = $('.arena-flash');
  const live = $('.arena-live');
  const stickElement = $('.arena-stick');
  const knob = $('.arena-stick-knob');
  const lookElement = $('.arena-look');

  const scene = new THREE.Scene();
  let skyTexture=makeNightSky(theme);
  scene.background = skyTexture;
  scene.fog = new THREE.Fog('#20273b', 27, 67);
  const camera = new THREE.PerspectiveCamera(67, 1, 0.08, 95);
  camera.rotation.order = 'YXZ';
  let renderer;
  let renderMode = 'webgl';
  try {
    renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'high-performance' });
  } catch (error) {
    try {
      renderer = new SoftwareRenderer();
      renderMode = 'canvas2d';
    } catch (fallbackError) {
      root.remove();
      style.remove();
      throw new Error('No se pudo iniciar el juego en este navegador.', { cause: fallbackError });
    }
  }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.className = 'arena-world';
  renderer.domElement.tabIndex = 0;
  renderer.domElement.setAttribute('aria-label', `${shoot ? 'Juego de los Dantes: WASD, mouse y clic.' : 'Atrápame: acercate a Dante por atrás y hacé clic para agarrar.'} ${maxJumps === 2 ? 'Doble salto con espacio.' : 'Salto con espacio.'}`);
  root.prepend(renderer.domElement);
  scene.add(new THREE.HemisphereLight('#c6d7ff','#344438',1.85));
  const sunLight = new THREE.DirectionalLight('#f4d4af',1.25);
  sunLight.position.set(-12, 22, 9);
  scene.add(sunLight);
  scene.add(world);

  function listen(target, event, fn, options) {
    target.addEventListener(event, fn, options);
    listeners.push(() => target.removeEventListener(event, fn, options));
  }

  function getState() {
    return { mode: shoot ? 'shoot' : 'grab', profile: selectedProfile, level, pointsInLevel, target: getLevelConfig(level).target, total, ammo, mapSize, started, paused: paused || !started, renderMode,maxJumps,damage,grabRange:grabRange*(powered('reach')?1.36:1),district:theme.name,bait,radar:Math.max(0,radarUntil-time),streak,bestStreak,paseo:walkChallengeProgress(walkChallenge) };
  }

  function emit() {
    if (disposed) return;
    try { onUpdate?.(getState()); } catch (error) { console.warn('No se pudo actualizar el marcador.', error); }
  }

  function toast(message, force = false) {
    if (!force && time - lastToast < 3) return;
    lastToast = time;
    live.textContent = message;
    try { onToast?.(message); } catch { /* A host notification cannot interrupt play. */ }
  }

  function updateAbility() {
    const available = Math.max(0, maxJumps - player.jumps);
    const active = time < powerFeedbackUntil;
    const jumpKey = touch ? 'SALTO' : 'Espacio';
    const detail = active ? powerFeedbackText : maxJumps === 2
      ? `Saltos ${available}/2 · ${player.grounded ? `${jumpKey}, después ${jumpKey}` : available ? `Otro ${jumpKey} te impulsa` : 'Aterrizá para recargarlos'}`
      : `Salto ${available}/1 · ${shoot ? 'Cada tiro quita 2 de resistencia' : 'Alcance de agarre +25%'}`;
    if (abilityDetail.textContent !== detail) abilityDetail.textContent = detail;
    ability.classList.toggle('is-active', active);
    ability.dataset.jumpsAvailable=String(available);
    const details=activeEffects(player.boosts,time).map(e=>(Object.values(PICKUP_RULES).find(r=>r.effect===e.key)?.label||e.key)+' '+e.seconds+'s');
    if(radarUntil>time)details.push('Radar '+Math.ceil(radarUntil-time)+'s');
    if(streak>1&&time-lastSuccess<=11)details.push('Racha ×'+streak);
    else if(bestStreak>1)details.push('Mejor ×'+bestStreak);
    const next=details.join(' · ');if(next!==lastHud){lastHud=next;powerups.textContent=next;}
    const stroll=walkChallengeProgress(walkChallenge);
    const walkText=stroll.complete?'Paseo completado ♡':'Paseo · '+stroll.cells+'/'+stroll.goal+' zonas · '+stroll.places+'/'+stroll.landmarkGoal+' lugares · '+stroll.drinks+'/'+stroll.drinkGoal+' bebidas';
    if(walkText!==lastWalkHud){lastWalkHud=walkText;$('.arena-walk').textContent=walkText;}
    baitButton.disabled=!started||paused||transition>0||!bait||lures.length>=2;
    baitButton.textContent='Coca '+bait+(touch?'':' · Q');
  }

  function powered(key){return (player.boosts[key]||0)>time;}
  function npcVisible(npc){
    if(npc.sprite?.visible===false||Math.hypot(npc.x-player.x,npc.z-player.z)>scene.fog.near+(scene.fog.far-scene.fog.near)*.78)return false;
    // A target must actually lie inside the camera frustum and be unobstructed.
    for(const y of [.65,1.25,1.9]){
      const point=new THREE.Vector3(npc.x,y,npc.z),p=point.clone().project(camera);
      if(p.z>=-1&&p.z<=1&&Math.abs(p.x)<=1&&Math.abs(p.y)<=1&&!blockedBetween(camera.position,point))return true;
    }return false;
  }
  function drawMap(force=false){
    if(!mapCtx||(!force&&time-lastMap<.16))return;lastMap=time;
    const g=mapCtx,n=mapCanvas.width,margin=7,span=n-margin*2,half=worldSide/2,scale=span/worldSide,cell=span/mapSize;
    const project=(x,z)=>[margin+(x+half)*scale,margin+(z+half)*scale];
    const sector=(x,z)=>clamp(Math.floor((z+half)/CELL),0,mapSize-1)*mapSize+clamp(Math.floor((x+half)/CELL),0,mapSize-1);
    const col=clamp(Math.floor((player.x+half)/CELL),0,mapSize-1),row=clamp(Math.floor((player.z+half)/CELL),0,mapSize-1);
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(col+dx>=0&&col+dx<mapSize&&row+dy>=0&&row+dy<mapSize)visited.add((row+dy)*mapSize+col+dx);
    g.fillStyle='#14202d';g.fillRect(0,0,n,n);g.fillStyle=theme.path;g.fillRect(margin,margin,span,span);
    for(let y=0;y<mapSize;y++)for(let x=0;x<mapSize;x++){g.fillStyle=visited.has(y*mapSize+x)?theme.grass:'#273340';g.fillRect(margin+x*cell+1,margin+y*cell+1,Math.max(1,cell-2),Math.max(1,cell-2));}
    for(const o of obstacles)if(o.top>.45&&visited.has(sector(o.x,o.z))){const [x,y]=project(o.x-o.hw,o.z-o.hd);g.fillStyle=theme.stone;g.fillRect(x,y,Math.max(1,o.hw*2*scale),Math.max(1,o.hd*2*scale));}
    const mark=(x,z,c,size=3)=>{const [px,py]=project(x,z);g.fillStyle=c;g.fillRect(px-size/2,py-size/2,size,size);};
    for(const l of landmarks){const [px,py]=project(l.x,l.z);g.fillStyle=walkChallenge.places.has(l.id)?'#a8d9a5':theme.accent;g.beginPath();g.moveTo(px,py-3);g.lineTo(px+3,py);g.lineTo(px,py+3);g.lineTo(px-3,py);g.closePath();g.fill();}
    for(const p of pickups)if(visited.has(sector(p.x,p.z)))mark(p.x,p.z,p.type==='radar'?'#7ce6e4':PICKUP_RULES[p.type]?.color||'#ecca85',3);
    for(const l of lures)mark(l.x,l.z,'#ec746e',4);
    for(const npc of npcs){
      const kind=markerKind(npcVisible(npc),time<radarUntil,Math.hypot(npc.x-player.x,npc.z-player.z));if(kind)mark(npc.x,npc.z,kind==='visible'?'#fa99b8':'#7ce6e4',4);
    }
    const [x,y]=project(player.x,player.z);g.save();g.translate(x,y);g.rotate(-player.yaw);g.fillStyle='#fff4da';g.beginPath();g.moveTo(0,-5);g.lineTo(3,3);g.lineTo(-3,3);g.closePath();g.fill();g.restore();
    if(time<radarUntil){g.strokeStyle='#7ce6e488';g.beginPath();g.arc(x,y,Math.max(2,24*scale*((time%1.4)/1.4)),0,Math.PI*2);g.stroke();}
    g.strokeStyle='#9b8da6';g.strokeRect(margin-.5,margin-.5,span+1,span+1);g.font='6px monospace';g.textAlign='center';g.fillStyle='#f3d9bf';g.fillText('N',n/2,6);
    mapTitle.textContent=theme.short;mapStatus.textContent=directionLabel(player.yaw)+' · '+(time<radarUntil?'RADAR':visited.size+'/'+mapSize*mapSize);
  }
  function toggleMap(){
    if(disposed)return;expandedMap=!expandedMap;
    $('.arena-map').classList.toggle('is-expanded',expandedMap);
    $('.arena-map-toggle').textContent=expandedMap?'Reducir':'Ampliar';
    $('.arena-map-toggle').setAttribute('aria-expanded',String(expandedMap));
    $('.arena-map-legend').hidden=!expandedMap;
    mapCanvas.width=mapCanvas.height=expandedMap?224:112;drawMap(true);
  }
  function rewardWalk(){
    showPower('¡Paseo completado! ♡',2.8);toast('Paseo del barrio completado · regalo sorpresa',true);sound('pickup');
    spawnPickup(shoot?'star':'heart',true);emit();
  }
  function updateWalk(){
    if(walkChallenge.complete)return;
    const half=worldSide/2,col=clamp(Math.floor((player.x+half)/CELL),0,mapSize-1),row=clamp(Math.floor((player.z+half)/CELL),0,mapSize-1);
    const arrived=landmarks.filter(l=>Math.hypot(l.x-player.x,l.z-player.z)<1.7);
    for(const l of arrived)if(!walkChallenge.places.has(l.id)){if(l.marker)l.marker.visible=false;if(l.ring)l.ring.visible=false;toast('Descubriste: '+l.name,true);sound('pickup');}
    if(visitWalkChallenge(walkChallenge,row*mapSize+col,arrived.map(l=>l.id)))rewardWalk();
  }
  function placeCoca(){
    if(!started||paused||transition>0||!bait||lures.length>=2)return;
    if(!player.grounded||player.y>.2){toast('Dejá la Coca en el suelo.');return;}
    const x=player.x-Math.sin(player.yaw)*1.5,z=player.z-Math.cos(player.yaw)*1.5;
    if(isBlocked(x,z,.45)){toast('Necesitás un lugar libre.');return;}
    const group=new THREE.Group();group.position.set(x,0,z);world.add(group);
    const data=asset('bebidas','coca_original');let sprite=null;
    if(data){sprite=new THREE.Sprite(spriteMaterial(data));setSpriteFrame(sprite,data,{height:.75});group.add(sprite);}
    else{mesh('cylinder',0,.31,0,.35,.62,.35,'#bc5369',group);mesh('cylinder',0,.64,0,.33,.06,.33,'#fff0d7',group);mesh('box',0,.32,.18,.25,.21,.02,'#fff0d7',group);}
    const circle=mesh('circle',0,.035,0,2.3,2.3,1,'#ef9da8',group,.18,true);circle.rotation.x=-Math.PI/2;
    lures.push({x,z,group,sprite,until:time+14});bait--;sound('pickup');toast('Coca de señuelo colocada ♡',true);emit();drawMap(true);
  }
  function updateLures(){
    for(let i=lures.length-1;i>=0;i--)if(lures[i].until<=time){world.remove(lures[i].group);lures[i].sprite?.material.dispose();lures.splice(i,1);}
  }
  function showPower(message, seconds = 1.35) {
    powerFeedbackText = message;
    powerFeedbackUntil = time + seconds;
    live.textContent = message;
    updateAbility();
  }

  async function loadAssets() {
    const assetBase = new URL('../', import.meta.url);
    for (const path of ['./assets/atlas.json', './atlas.json']) {
      try {
        const response = await fetch(new URL(path, assetBase), { cache: 'no-cache' });
        if (!response.ok) continue;
        atlas = await response.json();
        break;
      } catch { /* Try the other static-site layout. */ }
    }
    const handsReady = loadPlayerHands(selectedProfile, atlas).then(value => { playerHands = value; });
    const worldReady = loadWorldProps().then(value => { worldAtlas = value; });
    await Promise.all([handsReady, worldReady, ...Object.entries(atlas.sheets || {}).filter(([name]) => name !== 'controles' && name !== 'controles_dante').map(([name, sheet]) => new Promise(resolve => {
      const img = new Image();
      img.onload = () => { images.set(name, img); resolve(); };
      img.onerror = () => resolve();
      img.src = new URL(sheet.image, assetBase).href;
    }))]);
    root.dataset.handProfile = playerHands.profile;
    toolCanvas.dataset.handSource = playerHands.source;
  }

  function asset(sheetName, frameName) {
    const sheet = atlas.sheets?.[sheetName];
    const info = sheet?.frames?.[frameName];
    const img = images.get(sheetName);
    return info && img ? { image: img, frame: info.frame, pivot: info.pivot, key: `${sheetName}/${frameName}` } : null;
  }

  function findAsset(sheets, names) {
    for (const sheet of sheets) for (const name of names) {
      const result = asset(sheet, name);
      if (result) return result;
    }
    return null;
  }

  function textureFor(data) {
    if (!data) return null;
    if (frameTextures.has(data.key)) return frameTextures.get(data.key);
    const { x, y, w, h } = data.frame;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    canvas.getContext('2d').drawImage(data.image, x, y, w, h, 0, 0, w, h);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    texture.generateMipmaps = false;
    frameTextures.set(data.key, texture);
    return texture;
  }

  function spriteMaterial(data, color = '#ffffff') {
    return new THREE.SpriteMaterial({ map: textureFor(data), color, transparent: true, alphaTest: 0.5, depthWrite: true, fog: true });
  }

  function setSpriteFrame(sprite, data, { height = 2.35, keepPixelScale = false } = {}) {
    if (!data) return;
    if (sprite.userData.frame === data.key) return;
    sprite.userData.frame = data.key;
    sprite.material.map = textureFor(data);
    sprite.material.needsUpdate = true;
    const frameHeight = keepPixelScale ? data.frame.h * (2.35 / 497) : height;
    sprite.scale.set(frameHeight * data.frame.w / data.frame.h, frameHeight, 1);
    sprite.center.set(0.5, 0.025);
  }

  function geometry(name) {
    if (!geometries.has(name)) {
      const make = {
        box: () => new THREE.BoxGeometry(1, 1, 1),
        sphere: () => new THREE.SphereGeometry(0.5, 7, 5),
        circle: () => new THREE.CircleGeometry(0.5, 12),
        cylinder: () => new THREE.CylinderGeometry(0.5, 0.5, 1, 7),
        diamond: () => new THREE.OctahedronGeometry(0.5),
      };
      geometries.set(name, make[name]());
    }
    return geometries.get(name);
  }

  function material(color, opacity = 1, lit = false) {
    const key = `${color}/${opacity}/${lit}`;
    if (!materials.has(key)) materials.set(key, new (lit ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial)({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 }));
    return materials.get(key);
  }

  function mesh(shape, x, y, z, sx, sy, sz, color, parent = world, opacity = 1, lit = false) {
    const object = new THREE.Mesh(geometry(shape), material(color, opacity, lit));
    object.position.set(x, y, z);
    object.scale.set(sx, sy, sz);
    parent.add(object);
    return object;
  }

  function addObstacle(x, z, width, depth, height, color, type = 'box') {
    const object = mesh('box', x, height / 2, z, width, height, depth, color);
    const obstacle = { x, z, hw: width / 2, hd: depth / 2, top: height, object, type,
      box: new THREE.Box3(new THREE.Vector3(x - width / 2, 0, z - depth / 2), new THREE.Vector3(x + width / 2, height, z + depth / 2)) };
    obstacles.push(obstacle);
    if (height > 0.9) coverObjects.push(obstacle);
    return obstacle;
  }

  function addLookout(x, z, turns, steps = 6) {
    // Each stair rises only 0.55: the single jump reaches ~1.1 units.
    // The complete footprint stays inside +/-2.35 of its 7-unit sector,
    // leaving at least 2.3 units of connected ground lane between sectors.
    const direction = [[1, 0], [0, 1], [-1, 0], [0, -1]][turns];
    const place = (dx, dz, width, depth, top, color, type) => {
      const [cos, sin] = direction;
      return addObstacle(x + dx * cos - dz * sin, z + dx * sin + dz * cos,
        turns % 2 ? depth : width, turns % 2 ? width : depth, top, color, type);
    };
    const height = steps * 0.55;
    const roof = place(0.775, 0, 3.1, 4.4, height, '#4b455f', 'lookout');
    mesh('box', roof.x, height + 0.025, roof.z, roof.hw * 2, 0.05, roof.hd * 2, '#927485');
    for (let step = 0; step < steps; step++) {
      place(-1.55, (step - (steps - 1) / 2) * 0.78, 1.55, 0.78,
        (step + 1) * 0.55, step % 2 ? '#66596c' : '#776575', 'step');
    }
    return roof;
  }

  function addProp(name, x, z, height, y = 0) {
    if (!worldAtlas || scenery.length >= 96) return null;
    const data = worldPropFrame(worldAtlas, name);
    if (!data) return null;
    const sprite = new THREE.Sprite(spriteMaterial(data));
    setSpriteFrame(sprite, data, { height }); sprite.center.set(.5, 0);
    sprite.position.set(x, y, z); sprite.userData.environmentProp = name;
    world.add(sprite); scenery.push(sprite); return sprite;
  }

  function lampGlow(x, z) {
    const glow = mesh('circle', x, .047, z, 5.4, 5.4, 1, theme.lamp, world, .11, true);
    glow.rotation.x = -Math.PI / 2;
    const inner = mesh('circle', x, .048, z, 2.4, 2.4, 1, theme.lamp, world, .13, true);
    if(renderMode==='webgl'&&lampLights<3){const light=new THREE.PointLight(theme.lamp,10,8,2);light.position.set(x,2.9,z);world.add(light);lampLights++;}
    inner.rotation.x = -Math.PI / 2;
  }

  function addMasonry(obstacle, accent = '#806b79') {
    // Thin stone courses are real geometry, so both renderers show the detail.
    const { x, z, hw, hd, top } = obstacle;
    for (let y = .44; y < top - .15; y += .55) mesh('box', x, y, z, hw * 2 + .025, .035, hd * 2 + .025, accent);
  }

  function clearLevel() {
    for (const prop of scenery) prop.material.dispose();
    scenery = [];
    for (const npc of npcs) npc.sprite.material.dispose();
    for (const pickup of pickups) pickup.sprite?.material.dispose();
    for(const lure of lures)lure.sprite?.material.dispose();
    for (const effect of effects) if (effect.sprite) effect.object.material.dispose();
    npcs = [];
    pickups = [];
    effects = [];
    obstacles = [];
    coverObjects=[];landmarks=[];lampLights=0;visited.clear();lures=[];radarUntil=0;bait=2;streak=0;lastSuccess=-Infinity;lastMap=-Infinity;
    scene.remove(world);
    world.clear();
    world = new THREE.Group();
    scene.add(world);
  }

  function makeGarden() {
    renderDirty = true;
    clearLevel();
    mapSize=getLevelConfig(level).mapSize;
    const plan=sectorPlan(mapSize,level,mode);
    if(theme!==plan.theme){theme=plan.theme;const old=skyTexture;skyTexture=makeNightSky(theme);scene.background=skyTexture;old.dispose();}
    scene.fog.color.set(theme.fog);sunLight.color.set(theme.lamp);
    worldSide=CELL*mapSize;
    const half = worldSide / 2;
    scene.fog.near = worldSide * .42;
    scene.fog.far = worldSide * 1.28;
    camera.far = Math.max(95, worldSide * 1.6);
    camera.updateProjectionMatrix();
    mesh('box', 0, -.3, 0, worldSide + 5, .6, worldSide + 5, theme.grass);
    // The wide slate lanes remain connected around every randomized sector.
    for (let line = 0; line <= mapSize; line++) {
      const p = -half + line * CELL;
      mesh('box', p, .014, 0, 1.8, .025, worldSide, theme.path);
      mesh('box', 0, .016, p, worldSide, .027, 1.8, theme.path);
      mesh('box', p - .87, .029, 0, .08, .018, worldSide, theme.curb);
      mesh('box', 0, .031, p - .87, worldSide, .018, .08, theme.curb);
    }
    for (const [x, z, w, d] of [[0,-half-.6,worldSide+1.2,1.2],[0,half+.6,worldSide+1.2,1.2],[-half-.6,0,1.2,worldSide+1.2],[half+.6,0,1.2,worldSide+1.2]]) {
      mesh('box', x, .4, z, w, .8, d, '#233b36');
      mesh('box', x, .82, z, w + .08, .12, d + .08, '#52655a');
    }

    const {landmark,sectors}=plan;
    // A welcoming landmark gives the first clearing a recognizable silhouette.
    addProp('arch',0,half-7,4.6);landmarks.push({x:0,z:half-7,name:'Entrada de los faroles'});
    addProp('lamp', -2.3, half - 3.9, 3.5); lampGlow(-2.3, half - 3.9);
    addProp('flowers', 2.3, half - 3.7, .95);
    for (let row = 0; row < mapSize; row++) for (let col = 0; col < mapSize; col++) {
      const x = -half + CELL * (col + .5), z = -half + CELL * (row + .5);
      const sector = row * mapSize + col;
      const kind=sectors[sector];
      if (kind === 0 || kind === 3) {
        const h = kind === 0 ? 1.3 : 1.7, offset = random(-.35, .35);
        const box = addObstacle(x + offset, z, 1.8, 1.7, h, kind === 0 ? '#785b50' : '#75515c');
        if (addProp('crate', box.x, z, h + .08)) box.object.visible = false;
        else { mesh('box', box.x, h + .025, z, 1.8, .05, 1.7, '#b18a6a'); addMasonry(box, '#a77f62'); }
        const ledge = addObstacle(x - 1.75, z + .3, 1, 1.2, kind === 0 ? .55 : .85, '#66576a', 'platform');
        mesh('box', ledge.x, ledge.top + .025, ledge.z, 1.05, .05, 1.25, '#9d7c8b');
        if (sector % 5 === 0) addProp('flowers', x + 1.6, z - 1.1, .8);
      } else if (kind === 1) {
        for (let tier = 0; tier < 3; tier++) {
          const side = 4.6 - tier * 1.8, top = (tier + 1) * .75;
          const terrace = addObstacle(x, z, side, side, top, ['#3a5b4c', '#526950', '#7d7a5d'][tier], 'terrace');
          mesh('box', x, top + .025, z, side + .04, .05, side + .04, ['#6c7f63', '#859170', '#b49d75'][tier]);
          if (tier === 0) addMasonry(terrace, '#4c6a58');
        }
        addProp('flowers', x, z, .7, 2.29);
      } else if (kind === 2) {
        const treeHeight = random(3.1, 4.1);
        const trunk = addObstacle(x - .8, z, .45, .45, treeHeight, '#60483d', 'tree');
        if (addProp('tree', x - .8, z, treeHeight + 1.2)) trunk.object.visible = false;
        else {
          mesh('box', x - .8, treeHeight, z, 2.7, 1.8, 2.7, '#214738');
          mesh('box', x - 1.05, treeHeight + 1, z + .15, 1.9, 1.1, 1.9, '#3b5e40');
        }
        const seat = addObstacle(x + 1.2, z + 1.1, 1.6, .75, .65, '#795b4a', 'platform');
        if (addProp('bench', seat.x, seat.z, .95)) seat.object.visible = false;
      } else if (kind === 4) {
        const wall = addObstacle(x, z - .7, 2.7, .7, 1.25, '#3a5849');
        mesh('box', x, 1.3, z - .7, 2.8, .13, .8, '#78916b'); addMasonry(wall, '#54745c');
        addProp('cypress', x, z - .7, 2.7, .35);
        if (sector % 3 === 0) addProp('flowers', x + 1.5, z + 1.5, .85);
      } else if(kind===5){
        const roof=addLookout(x,z,Math.floor(Math.random()*4),sector===landmark?6:4+Math.floor(Math.random()*3));
        if(sector%2===0)addProp('cafe',roof.x,roof.z,2.4,roof.top+.035);
        if(sector===landmark)landmarks.push({x,z,name:'Mirador de la luna'});
      } else if(kind===6){
        addObstacle(x,z,3.5,3.5,.32,theme.stone,'platform');mesh('box',x,.34,z,3.1,.04,3.1,theme.water);
        for(const [dx,dz,w,d]of [[0,-1.64,3.45,.20],[0,1.64,3.45,.20],[-1.64,0,.20,3.45],[1.64,0,.20,3.45]])mesh('box',x+dx,.42,z+dz,w,.17,d,theme.curb);
        addObstacle(x,z,.68,.68,.95,theme.stone,'platform');mesh('box',x,1.03,z,1,.13,1,theme.curb);mesh('diamond',x,1.27,z,.27,.42,.27,theme.water,world,1,true);
        if(!landmarks.some(l=>l.name==='Fuente de los deseos'))landmarks.push({x,z,name:'Fuente de los deseos'});
      } else if(kind===7){
        const stall=addObstacle(x,z,2.8,1.8,1.5,theme.stone,'box');if(addProp('cafe',x,z,2.65))stall.object.visible=false;
        else{mesh('box',x,1.8,z,3,.45,2.05,theme.accent);mesh('box',x,.85,z+.91,1.6,.55,.04,theme.lamp,world,1,true);}
        const step=addObstacle(x,z+1.45,1.45,.70,.46,theme.curb,'platform');mesh('box',step.x,.49,step.z,1.48,.05,.74,theme.accent);
        if(!landmarks.some(l=>l.name==='Café del barrio'))landmarks.push({x,z,name:'Café del barrio'});
      } else {
        mesh('box',x,.027,z,4.25,.045,4.25,theme.path);mesh('box',x,.056,z,3.6,.025,3.6,theme.grass);
        const seat=addObstacle(x-1.15,z+.75,1.5,.65,.55,theme.stone,'platform');if(addProp('bench',seat.x,seat.z,.9))seat.object.visible=false;
        addProp('flowers',x+1.3,z-1.15,1.1);
      }
      // Lamps stand in open corners rather than in the walking lanes.
      if (row % 3 === 1 && col % 3 === 1) {
        if (addProp('lamp', x + 2.45, z + 2.45, 3.6)) lampGlow(x + 2.45, z + 2.45);
      }
    }
    // Small flower clusters remain instanced and bounded as the map grows.
    for (const color of ['#c69661', '#a75b78', '#647f51']) {
      const count = Math.min(48, mapSize * mapSize * 2);
      const flowers = new THREE.InstancedMesh(geometry('sphere'), material(color), count);
      const transform = new THREE.Object3D();
      for (let i = 0; i < count; i++) {
        const col = Math.floor(Math.random() * mapSize), row = Math.floor(Math.random() * mapSize);
        transform.position.set(-half + col * CELL + random(1.1, 1.8), .12, -half + row * CELL + random(1.1, 1.8));
        transform.scale.set(.18, .22, .18); transform.updateMatrix(); flowers.setMatrixAt(i, transform.matrix);
      }
      world.add(flowers);
    }

    const start = findFreePoint({ near: { x: 0, z: half - 2.4 } });
    Object.assign(player, { x: start.x, y: 0, z: start.z, vy: 0, yaw: 0, pitch: -0.04, jumps: 0, grounded: true, vx:0,vz:0,boosts:{} });
    buildNavigation();
    const count = desiredNpcCount();
    for (let i = 0; i < count; i++) spawnNpc(i === 0);
    if (shoot) for (let i = 0; i < 5; i++) spawnPickup('ammo');
    for (let i = 0; i < 2; i++) for (const drink of ['coca_original', 'coca_zero', 'nix_pomelo']) spawnPickup(drink);
    landmarks=landmarks.map((l,id)=>{
      const candidates=[[l.x,l.z],[l.x-CELL/2,l.z],[l.x+CELL/2,l.z],[l.x,l.z-CELL/2],[l.x,l.z+CELL/2]].filter(([x,z])=>!isBlocked(x,z,.7));
      const p=candidates.length?{x:candidates[0][0],z:candidates[0][1]}:findFreePoint({near:l});
      const marker=mesh('diamond',p.x,.65,p.z,.3,.48,.3,theme.accent,world,1,true);
      const ring=mesh('circle',p.x,.041,p.z,1.35,1.35,1,theme.accent,world,.22,true);ring.rotation.x=-Math.PI/2;
      return {...l,...p,id,marker,ring};
    });
    walkChallenge=createWalkChallenge(level,landmarks);lastWalkHud='';
    spawnPickup('radar',true);spawnPickup(shoot?'star':'heart');
    nextDrinkSpawn=time+8;
    spawnCooldown = 0.4;
    supplyCooldown = 0;
    nearestGrab = null;
    reticle.classList.remove('is-ready');
    updateCamera(0);drawMap(true);
  }

  function isBlocked(x, z, radius = 0.4, footY = 0) {
    const half = worldSide / 2 - radius - 0.2;
    if (Math.abs(x) > half || Math.abs(z) > half) return true;
    return obstacles.some(o => footY < o.top - 0.04 && Math.hypot(x - clamp(x, o.x - o.hw, o.x + o.hw), z - clamp(z, o.z - o.hd, o.z + o.hd)) < radius);
  }

  function findFreePoint({ near, away = player, minDistance = 0 } = {}) {
    const half = worldSide / 2 - 1.2;
    if (near && !isBlocked(near.x, near.z, 0.6)) return { x: near.x, z: near.z };
    const safeLane = -worldSide / 2 + CELL * Math.floor(mapSize / 2);
    let best = { x: safeLane, z: safeLane };
    let bestDistance = -1;
    for (let attempt = 0; attempt < 160; attempt++) {
      const p = near && attempt < 50
        ? { x: clamp(near.x + random(-4, 4), -half, half), z: clamp(near.z + random(-4, 4), -half, half) }
        : { x: random(-half, half), z: random(-half, half) };
      if (isBlocked(p.x, p.z, 0.65)) continue;
      if (npcs.some(n => Math.hypot(n.x - p.x, n.z - p.z) < 1.6)) continue;
      const distance = Math.hypot(p.x - away.x, p.z - away.z);
      if (distance > bestDistance) { best = p; bestDistance = distance; }
      if (distance >= minDistance) return p;
    }
    return best;
  }

  function resolveHorizontal(x, z, footY, radius = PLAYER_RADIUS) {
    const half = worldSide / 2 - radius - 0.1;
    x = clamp(x, -half, half);
    z = clamp(z, -half, half);
    for (let pass = 0; pass < 2; pass++) for (const o of obstacles) {
      if (footY >= o.top - 0.055) continue;
      const px = clamp(x, o.x - o.hw, o.x + o.hw);
      const pz = clamp(z, o.z - o.hd, o.z + o.hd);
      const dx = x - px;
      const dz = z - pz;
      const d = Math.hypot(dx, dz);
      if (d >= radius) continue;
      if (d > 0.0001) {
        x += dx / d * (radius - d);
        z += dz / d * (radius - d);
      } else {
        const distances = [Math.abs(x - (o.x - o.hw)), Math.abs(x - (o.x + o.hw)), Math.abs(z - (o.z - o.hd)), Math.abs(z - (o.z + o.hd))];
        const side = distances.indexOf(Math.min(...distances));
        if (side === 0) x = o.x - o.hw - radius;
        if (side === 1) x = o.x + o.hw + radius;
        if (side === 2) z = o.z - o.hd - radius;
        if (side === 3) z = o.z + o.hd + radius;
      }
    }
    return { x, z };
  }

  function buildNavigation() {
    const step = 1.25;
    const side = Math.floor((worldSide - 2) / step) + 1;
    const origin = -(side - 1) * step / 2;
    const valid = new Uint8Array(side * side);
    for (let z = 0; z < side; z++) for (let x = 0; x < side; x++) valid[z * side + x] = isBlocked(origin + x * step, origin + z * step, 0.45) ? 0 : 1;
    nav = { step, side, origin, valid };
  }

  function nearestNode(x, z) {
    const { side, origin, step, valid } = nav;
    const cx = clamp(Math.round((x - origin) / step), 0, side - 1);
    const cz = clamp(Math.round((z - origin) / step), 0, side - 1);
    if (valid[cz * side + cx]) return cz * side + cx;
    for (let r = 1; r < 5; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      const nx = cx + dx;
      const nz = cz + dz;
      if (nx >= 0 && nz >= 0 && nx < side && nz < side && valid[nz * side + nx]) return nz * side + nx;
    }
    return -1;
  }

  function pathTo(x, z, destination) {
    const start = nearestNode(x, z);
    const goal = nearestNode(destination.x, destination.z);
    if (start < 0 || goal < 0) return [destination];
    const { side, valid, step, origin } = nav;
    const previous = new Int32Array(valid.length).fill(-1);
    const queue = new Int32Array(valid.length);
    let read = 0;
    let write = 1;
    queue[0] = start;
    previous[start] = start;
    while (read < write && previous[goal] < 0) {
      const index = queue[read++];
      const ix = index % side;
      const iz = Math.floor(index / side);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = ix + dx;
        const nz = iz + dz;
        const ni = nz * side + nx;
        if (nx < 0 || nz < 0 || nx >= side || nz >= side || !valid[ni] || previous[ni] >= 0) continue;
        previous[ni] = index;
        queue[write++] = ni;
      }
    }
    if (previous[goal] < 0) return [];
    const path = [];
    let current = goal;
    while (current !== start) {
      path.push({ x: origin + current % side * step, z: origin + Math.floor(current / side) * step });
      current = previous[current];
    }
    return path.reverse();
  }

  function blockedBetween(from, to) {
    const vector = new THREE.Vector3(to.x - from.x, to.y - from.y, to.z - from.z);
    const length = vector.length();
    if (length < 0.0001) return false;
    const ray = new THREE.Ray(new THREE.Vector3(from.x, from.y, from.z), vector.multiplyScalar(1 / length));
    for (const obstacle of obstacles) {
      const hit = ray.intersectBox(obstacle.box, tempPoint);
      if (hit && hit.distanceTo(ray.origin) < length - 0.08) return true;
    }
    return false;
  }

  function desiredNpcCount() {
    return Math.min(touch ? 10 : 12, 7 + Math.floor(level / 2), getLevelConfig(level).target - pointsInLevel);
  }

  function spawnNpc(first = false) {
    const point = first
      ? findFreePoint({ near: { x: player.x, z: player.z - 5 }, minDistance: 3 })
      : findFreePoint({ minDistance: 5 });
    // A tougher first target makes Ella's strength observable from round one:
    // she removes its two resistance points with one hit, Dante needs two.
    const maximumHp = level < 4 ? 2 : 3;
    const hp=shoot?(first?2:Math.random()<.55?1:2+Math.floor(Math.random()*(maximumHp-1))):1;
    const personality=first?'distracted':['distracted','curious','runner','sleepy'][Math.floor(Math.random()*4)];
    const data = asset('personajes', 'distraido') || findAsset(['espaldas_coca'], ['espaldas']);
    const sprite = new THREE.Sprite(spriteMaterial(data));
    sprite.position.set(point.x, 0.035, point.z);
    setSpriteFrame(sprite, data, { keepPixelScale: true });
    if (!data) sprite.scale.set(1.1, 2.3, 1);
    world.add(sprite);
    const shadow = mesh('circle', point.x, 0.035, point.z, 1.12, 0.78, 1, '#7a5972', world, 0.16);
    shadow.rotation.x = -Math.PI / 2;
    const badges = new THREE.Group();
    if (hp > 1) for (let i = 0; i < hp; i++) mesh('diamond', (i - (hp - 1) / 2) * 0.22, 2.52, 0, 0.15, 0.2, 0.15, hp === 2 ? '#e8a6ce' : '#a8a2df', badges);
    world.add(badges);
    const npc = {
      ...point,sprite,shadow,badges,personality,baitTarget:null,baitCheckAt:0,hp, maxHp: hp, state: 'idle', stateUntil: time + random(2, 5),
      facing: shoot ? random(-Math.PI, Math.PI) : Math.atan2(point.x - player.x, point.z - player.z),
      hitUntil: 0, path: [], replanAt: 0, soundAt: time + random(5, 10), walkPhase: random(0, 5), stuck: 0,
      color: hp === 3 ? '#e4ddff' : hp === 2 ? '#ffe6f1' : '#ffffff', drinking:personality==='distracted'||Math.random()>.78,
    };
    sprite.material.color.set(npc.color);
    sprite.userData.npc = npc;
    npcs.push(npc);
  }

  function hideDestination(npc) {
    let best = null;
    let bestScore = -Infinity;
    for (const cover of coverObjects) {
      let dx = cover.x - player.x;
      let dz = cover.z - player.z;
      const length = Math.hypot(dx, dz) || 1;
      dx /= length;
      dz /= length;
      const p = { x: cover.x + dx * (Math.max(cover.hw, cover.hd) + 1.0), z: cover.z + dz * (Math.max(cover.hw, cover.hd) + 1.0) };
      if (isBlocked(p.x, p.z, 0.5)) continue;
      const fromNpc = Math.hypot(p.x - npc.x, p.z - npc.z);
      const fromPlayer = Math.hypot(p.x - player.x, p.z - player.z);
      if (fromNpc < 1 || fromPlayer < 3) continue;
      const hidden = blockedBetween({ x: player.x, y: player.y + EYE_HEIGHT, z: player.z }, { ...p, y: 0.8 });
      const score = (hidden ? 9 : 0) - fromNpc * 0.65 + Math.min(fromPlayer, 12) * 0.2 + random(0, 2);
      if (score > bestScore) { best = p; bestScore = score; }
    }
    return best || findFreePoint({ away: player, minDistance: 8 });
  }

  function startFlee(npc) {
    npc.state = 'flee';
    npc.stateUntil = time + 8;
    npc.path = pathTo(npc.x, npc.z, hideDestination(npc));
    npc.replanAt = time + 2.2;
    npc.stuck = 0;
  }

  function updateNpcs(dt) {
    const source = { x: player.x, y: player.y + EYE_HEIGHT, z: player.z };
    for (const npc of npcs) {
      const dx = player.x - npc.x;
      const dz = player.z - npc.z;
      const distance = Math.hypot(dx, dz);
      const facingDot = distance > 0 ? (dx * Math.sin(npc.facing) + dz * Math.cos(npc.facing)) / distance : 1;
      const behind = facingDot < -0.2;
      const seesPlayer=distance<(powered('quiet')?4.8:8)*(npc.personality==='curious'?1.15:npc.personality==='sleepy'?.8:1) && facingDot > 0.45 && !blockedBetween({ x: npc.x, y: 1.45, z: npc.z }, source);
      let moving = false;

      if(['idle','hidden'].includes(npc.state)&&!seesPlayer&&time>=npc.baitCheckAt){
        npc.baitCheckAt=time+1.5;
        const lure=lures.filter(l=>l.until>time&&Math.hypot(l.x-npc.x,l.z-npc.z)<14).sort((a,b)=>Math.hypot(a.x-npc.x,a.z-npc.z)-Math.hypot(b.x-npc.x,b.z-npc.z))[0];
        if(lure){const path=pathTo(npc.x,npc.z,lure);if(path.length||Math.hypot(lure.x-npc.x,lure.z-npc.z)<1.3){npc.baitTarget=lure;npc.state='investigate';npc.path=path;npc.stateUntil=time+10;}}
      }
      if(npc.state==='investigate'){
        if(seesPlayer||!lures.includes(npc.baitTarget)||time>npc.stateUntil){npc.state='idle';npc.path=[];npc.stateUntil=time+.4;}
        else if(!npc.path.length){if(arrivedAtLure(npc,npc.baitTarget)){npc.state='drinking';npc.drinking=true;npc.stateUntil=time+3;npc.facing=Math.atan2(npc.baitTarget.x-npc.x,npc.baitTarget.z-npc.z);sound('sip',.35,npc);}else{npc.state='idle';npc.stateUntil=time+.8;npc.baitTarget=null;}}
      }else if(npc.state==='drinking'&&time>npc.stateUntil){npc.state='idle';npc.stateUntil=time+1.5;npc.baitCheckAt=time+4;npc.drinking=false;npc.baitTarget=null;}
      if ((npc.state === 'idle' || npc.state === 'hidden') && seesPlayer) {
        npc.state = 'alert';
        npc.stateUntil = time + 0.5;
        npc.path = [];
        npc.facing = Math.atan2(dx, dz);
      } else if (npc.state === 'alert' && time > npc.stateUntil) {
        npc.state = 'scream';
        npc.stateUntil = time + 0.45;
        if (distance < 13 && time - lastNpcSound > 0.7) { sound('alert', Math.max(0.15, 1 - distance / 16), npc); lastNpcSound = time; }
      } else if (npc.state === 'scream' && time > npc.stateUntil) {
        startFlee(npc);
      } else if (npc.state === 'flee') {
        if (!npc.path.length || time > npc.stateUntil) {
          npc.state = 'hidden';
          npc.stateUntil = time + random(1.8, 3.5);
          npc.path = [];
        } else if (time > npc.replanAt && seesPlayer) {
          npc.path = pathTo(npc.x, npc.z, hideDestination(npc));
          npc.replanAt = time + 2.6;
        }
      } else if (npc.state === 'hidden' && time > npc.stateUntil) {
        npc.state = 'idle';
        npc.stateUntil = time + random(3, 5);
        npc.facing += random(-1.3, 1.3);
      } else if (npc.state === 'idle' && time > npc.stateUntil) {
        const destination = findFreePoint({ near: { x: npc.x + random(-3, 3), z: npc.z + random(-3, 3) } });
        npc.path = pathTo(npc.x, npc.z, destination).slice(0, 6);
        npc.stateUntil = time + random(3.5, 6.5);
      }

      if (npc.path.length && npc.hitUntil < time && (['idle','flee','investigate'].includes(npc.state))) {
        const destination = npc.path[0];
        const vx = destination.x - npc.x;
        const vz = destination.z - npc.z;
        const length = Math.hypot(vx, vz);
        if (length < 0.19) npc.path.shift();
        else {
          const speed=npc.state==='investigate'?1.75:npc.state==='flee'?Math.min(3,1.65+level*.06)*(npc.personality==='runner'?1.18:npc.personality==='sleepy'?.78:1):.65;
          const movement = Math.min(length, speed * dt);
          const p = resolveHorizontal(npc.x + vx / length * movement, npc.z + vz / length * movement, 0, 0.35);
          const travelled = Math.hypot(p.x - npc.x, p.z - npc.z);
          npc.stuck = travelled < movement * 0.15 ? npc.stuck + dt : 0;
          npc.x = p.x;
          npc.z = p.z;
          npc.facing += angleDifference(Math.atan2(vx, vz), npc.facing) * Math.min(1, dt * 10);
          moving = travelled > 0.001;
          if (npc.stuck > 0.75) { npc.path = []; npc.stuck = 0; }
        }
      }

      if (time > npc.soundAt && distance < 15) {
        if (time - lastNpcSound > 1) { sound(npc.drinking ? 'sip' : 'notice', Math.max(0.12, 0.6 - distance / 30), npc); lastNpcSound = time; }
        npc.soundAt = time + random(5, 9);
      }

      let frame;
      if (npc.hitUntil > time) frame = asset('personajes', 'impacto');
      else if (behind) {
        const backName = moving ? (Math.floor(time * 7 + npc.walkPhase) % 2 ? 'corriendo_1' : 'corriendo_2') : npc.drinking ? 'tomando_coca' : 'espaldas';
        frame = asset('espaldas_coca', backName) || asset('espaldas_coca', 'espaldas');
      }
      if (!frame) {
        const name = npc.state === 'scream' ? 'gritando' : npc.state === 'alert' ? 'alerta' : moving ? 'corriendo' : 'distraido';
        frame = asset('personajes', name) || asset('personajes', 'distraido');
      }
      setSpriteFrame(npc.sprite, frame, { keepPixelScale: frame?.key.startsWith('personajes/') });
      npc.sprite.position.set(npc.x, 0.035 + (moving && !reducedMotion ? Math.sin(time * 13 + npc.walkPhase) * 0.025 : 0), npc.z);
      npc.sprite.material.color.set(npc.hitUntil > time ? '#ffc8dc' : npc.color);
      npc.shadow.position.set(npc.x, 0.035, npc.z);
      npc.badges.position.set(npc.x, 0, npc.z);
      npc.badges.children.forEach((badge, index) => { badge.visible = index < npc.hp; badge.rotation.y += dt; });
    }
  }

  function spawnPickup(type, nearby = false) {
    const point = findFreePoint(nearby ? { near: { x: player.x + 2, z: player.z - 2 } } : { minDistance: 3 });
    const group = new THREE.Group();
    group.position.set(point.x, 0.35, point.z);
    let sprite = null;
    if (type === 'ammo') {
      mesh('box', 0, 0, 0, 0.7, 0.42, 0.5, '#e1b582', group);
      mesh('box', 0, 0.03, 0.256, 0.38, 0.13, 0.025, '#fff4d2', group);
      mesh('box', 0, 0.23, 0, 0.74, 0.09, 0.54, '#f2d1a2', group);
    }else if(['radar','heart','star'].includes(type)){
      const color=type==='radar'?'#7ce6e4':PICKUP_RULES[type].color;
      if(type==='radar'){mesh('box',0,0,0,.57,.67,.27,'#344d60',group);mesh('box',0,.06,.145,.42,.39,.025,color,group,1,true);mesh('box',0,.39,0,.09,.32,.09,'#d9dce3',group);}
      else if(type==='heart'){for(const [x,y,w,h]of [[-.17,.12,.25,.24],[.17,.12,.25,.24],[0,-.03,.52,.20],[0,-.18,.28,.15],[0,-.27,.12,.09]])mesh('box',x,y,0,w,h,.18,color,group,1,true);}
      else{mesh('diamond',0,.03,0,.44,.72,.36,color,group,1,true);mesh('diamond',0,.03,0,.76,.34,.28,color,group,1,true);}
    } else {
      const visualType=type==='coca_zero'?'coca_zero':'coca_original';
      const data=asset('bebidas',visualType)||asset('bebidas','coca_original');
      if (data) {
        sprite = new THREE.Sprite(spriteMaterial(data));
        setSpriteFrame(sprite, data, { height: 0.8 });
        sprite.position.y = -0.25;
        group.add(sprite);
      } else {
        const color=type==='coca_zero'?'#555363':'#bd5266';
        mesh('cylinder', 0, 0, 0, 0.36, 0.65, 0.36, color, group);
        mesh('cylinder', 0, 0.34, 0, 0.34, 0.055, 0.34, '#f3eaf2', group);
        mesh('box', 0, 0.02, 0.185, 0.18, 0.28, 0.02, '#f9f5ed', group);
      }
    }
    const shadow=mesh('circle',0,-.3,0,.9,.9,1,type==='radar'?'#7ce6e4':PICKUP_RULES[type]?.color||'#866078',group,.28,true);
    shadow.rotation.x = -Math.PI / 2;
    world.add(group);
    pickups.push({ ...point, type, group, sprite, phase: random(0, Math.PI * 2) });
  }

  function updatePickups(dt) {
    for (let i = pickups.length - 1; i >= 0; i--) {
      const pickup = pickups[i];
      pickup.group.position.y = 0.45 + Math.sin(time * 2 + pickup.phase) * 0.08;
      pickup.group.rotation.y += dt * 0.6;
      if (Math.hypot(player.x - pickup.x, player.z - pickup.z) > 1.05 || player.y > 1.2) continue;
      world.remove(pickup.group);
      pickup.sprite?.material.dispose();
      pickups.splice(i, 1);
      if (pickup.type === 'ammo') { ammo = Math.min(99, ammo + 14); toast('+14 municiones', true); emit(); }
      else if(pickup.type==='radar'){radarUntil=time+12;showPower('Radar de Dantes · 12s',2);toast('Radar activo: puntos celestes cercanos.',true);}
      else{const rule=applyPickup(player.boosts,pickup.type,time);if(pickup.type==='coca_original'||pickup.type==='coca_zero')bait=Math.min(4,bait+1);if(rule){showPower(rule.name+' · '+rule.label+' '+rule.seconds+'s',2);toast(rule.name+' ♡ '+rule.label,true);}}
      if(collectWalkDrink(walkChallenge,pickup.type))rewardWalk();
      sound(pickup.type === 'ammo' ? 'ammo' : 'pickup');
      burst(pickup.x, 0.7, pickup.z, '#f7d9e8', 6);
    }
    if (shoot) {
      supplyCooldown -= dt;
      const boxes = pickups.filter(p => p.type === 'ammo').length;
      if (ammo === 0 && !pickups.some(p => p.type === 'ammo' && Math.hypot(player.x - p.x, player.z - p.z) < 6)) {
        spawnPickup('ammo', true);
        toast('Apareció una caja de munición cerca tuyo.', true);
      } else if (boxes < 3 && supplyCooldown <= 0) {
        spawnPickup('ammo');
        supplyCooldown = 4;
      }
    }
    if (time > nextDrinkSpawn) {
      const missing = ['coca_original', 'coca_zero', 'nix_pomelo'].filter(type => !pickups.some(p => p.type === type));
      if(missing.length)spawnPickup(missing[Math.floor(Math.random()*missing.length)]);
      if(radarUntil<=time&&!pickups.some(p=>p.type==='radar'))spawnPickup('radar');const special=shoot?'star':'heart';if(!pickups.some(p=>p.type===special))spawnPickup(special);
      nextDrinkSpawn = time + 8;
    }
  }

  function burst(x, y, z, color, count = 8) {
    for (let i = 0; i < count; i++) {
      const object = mesh('box', x, y, z, 0.09, 0.09, 0.09, color);
      effects.push({ object, life: random(0.3, 0.65), vx: random(-1.5, 1.5), vy: random(0.7, 2.3), vz: random(-1.5, 1.5) });
    }
  }

  function removeNpc(npc, captured = false) {
    const index = npcs.indexOf(npc);
    if (index < 0) return;
    npcs.splice(index, 1);
    world.remove(npc.sprite, npc.shadow, npc.badges);
    npc.sprite.material.dispose();
    const data = captured
      ? asset('espaldas_coca', 'agarrado') || asset('espaldas_coca', 'espaldas')
      : asset('eliminado', 'cuerpo') || asset('personajes', 'caido');
    if (data) {
      const body = new THREE.Sprite(spriteMaterial(data));
      setSpriteFrame(body, data, { height: captured ? 2.35 : data.key.startsWith('personajes/') ? 1.05 : 2.15 });
      body.position.set(npc.x, 0.05, npc.z);
      world.add(body);
      effects.push({ object: body, sprite: true, captured, life: captured ? 0.65 : 1.1, maxLife: captured ? 0.65 : 1.1, vx: 0, vy: captured ? 0.3 : 0, vz: 0 });
    }
    burst(npc.x, 1.2, npc.z, captured ? '#ef8fb8' : '#f5d28b');
    streak=nextStreak(streak,lastSuccess,time);lastSuccess=time;bestStreak=Math.max(bestStreak,streak);if(streak>1)showPower('¡Racha ×'+streak+'! ♡',1.5);if(streak%4===0&&pointsInLevel+1<getLevelConfig(level).target){spawnPickup('radar',true);toast('Premio de racha: radar cercano ♡',true);}
    pointsInLevel+=1;total+=1;
    live.textContent = `${pointsInLevel} de ${getLevelConfig(level).target}. Nivel ${level}.`;
    if (pointsInLevel >= getLevelConfig(level).target) {
      transition = 1.15;
      showBanner(`¡Nivel ${level} listo! ♡`, 1.12);
      sound('level');
    } else spawnCooldown = 0.55;
    emit();
  }

  function updateEffects(dt) {
    for (let i = effects.length - 1; i >= 0; i--) {
      const effect = effects[i];
      effect.life -= dt;
      if (effect.life <= 0) {
        world.remove(effect.object);
        if (effect.sprite) effect.object.material.dispose();
        effects.splice(i, 1);
        continue;
      }
      effect.object.position.x += effect.vx * dt;
      effect.object.position.y += effect.vy * dt;
      effect.object.position.z += effect.vz * dt;
      if (effect.sprite) {
        effect.object.material.opacity = Math.min(1, effect.life / effect.maxLife * 2);
        if (!effect.captured) effect.object.material.rotation = Math.min(0.18, (effect.maxLife - effect.life) * 0.2);
      } else {
        effect.vy -= 5 * dt;
        effect.object.rotation.x += dt * 5;
        effect.object.rotation.z += dt * 3;
      }
    }
  }

  function updatePlayer(dt) {
    let forward = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - stick.y;
    let strafe = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) + stick.x;
    const length = Math.hypot(forward, strafe);
    if (length > 1) { forward /= length; strafe /= length; }
    const speed=powered('speed')?6.25:powered('quiet')?4:4.65;
    const vx = (-Math.sin(player.yaw) * forward + Math.cos(player.yaw) * strafe) * speed;
    const vz = (-Math.cos(player.yaw) * forward - Math.sin(player.yaw) * strafe) * speed;
    const smooth = 1 - Math.exp(-dt * 15);
    player.vx += (vx - player.vx) * smooth;
    player.vz += (vz - player.vz) * smooth;
    const xMove = resolveHorizontal(player.x + player.vx * dt, player.z, player.y);
    const zMove = resolveHorizontal(xMove.x, xMove.z + player.vz * dt, player.y);
    player.x = zMove.x;
    player.z = zMove.z;

    const previousY = player.y;
    player.vy -= GRAVITY * dt;
    let nextY = player.y + player.vy * dt;
    let landing = 0;
    for (const o of obstacles) {
      const over = player.x > o.x - o.hw - PLAYER_RADIUS * 0.3 && player.x < o.x + o.hw + PLAYER_RADIUS * 0.3
        && player.z > o.z - o.hd - PLAYER_RADIUS * 0.3 && player.z < o.z + o.hd + PLAYER_RADIUS * 0.3;
      if (over && previousY >= o.top - 0.06 && nextY <= o.top && player.vy <= 0) landing = Math.max(landing, o.top);
    }
    if (nextY <= landing && player.vy <= 0) {
      if (!player.grounded && player.vy < -1) sound('land', Math.min(0.8, Math.abs(player.vy) / 9));
      nextY = landing;
      player.vy = 0;
      player.grounded = true;
      player.jumps = 0;
    } else {
      if (player.grounded && player.jumps === 0) player.jumps = 1;
      player.grounded = false;
    }
    player.y = nextY;
  }

  function updateCamera(dt) {
    const moving = Math.hypot(player.vx, player.vz) > 0.3;
    const bob = moving && player.grounded && !reducedMotion ? Math.sin(time * 10) * 0.023 : 0;
    camera.position.set(player.x, player.y + EYE_HEIGHT + bob, player.z);
    camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
    camera.updateMatrixWorld();
    camera.getWorldDirection(cameraDirection);
    if (dt) toolCanvas.style.marginBottom = `${moving && player.grounded && !reducedMotion ? Math.sin(time * 10) * 3 : 0}px`;
  }

  function jump() {
    if (!started || paused || transition > 0) return;
    if (player.jumps >= maxJumps) {
      showPower(maxJumps === 2 ? 'Aterrizá para recargar los dos saltos.' : shoot ? 'Ella tiene salto simple y doble fuerza.' : 'Ella tiene salto simple y más alcance.');
      return;
    }
    player.vy=player.jumps===0?(powered('jump')?7.45:6.3):6.1;
    player.jumps += 1;
    player.grounded = false;
    sound(player.jumps === 2 ? 'doublejump' : 'jump');
    if (player.jumps === 2) showPower('¡Doble salto! Segundo impulso en el aire.');
    else updateAbility();
  }

  function grabCandidate() {
    let best = null;
    let score = -Infinity;
    closestSeen = null;
    for (const npc of npcs) {
      const dx = player.x - npc.x;
      const dz = player.z - npc.z;
      const distance = Math.hypot(dx, dz);
      if (distance > grabRange*(powered('reach')?1.36:1) || Math.abs(player.y) > 1.35) continue;
      const aim = new THREE.Vector3(npc.x - camera.position.x, 1.1 - camera.position.y, npc.z - camera.position.z).normalize().dot(cameraDirection);
      if (aim < (touch ? 0.68 : 0.74)) continue;
      if (blockedBetween(camera.position, { x: npc.x, y: 1.1, z: npc.z })) continue;
      closestSeen = npc;
      const facingDot = (dx * Math.sin(npc.facing) + dz * Math.cos(npc.facing)) / Math.max(distance, 0.01);
      if (facingDot >= -0.2) continue;
      const candidateScore = aim * 2 - distance * 0.15;
      if (candidateScore > score) { score = candidateScore; best = npc; }
    }
    return best;
  }

  function shootCandidate() {
    scene.updateMatrixWorld(true);
    raycaster.setFromCamera(screenCenter, camera);
    const hits = raycaster.intersectObjects(npcs.map(npc => npc.sprite), false);
    for (const hit of hits) {
      if (hit.distance > 35) break;
      if (!blockedBetween(camera.position, hit.point)) return hit.object.userData.npc;
    }
    // A small touch-only cone compensates for covering the screen with a thumb.
    // It never reaches through a wall and never changes hit points or scores.
    if (touch) {
      let best = null;
      let bestDot = 0.992;
      for (const npc of npcs) {
        const point = new THREE.Vector3(npc.x, 1.25, npc.z);
        const direction = point.clone().sub(camera.position);
        if (direction.length() > 25) continue;
        const dot = direction.normalize().dot(cameraDirection);
        if (dot > bestDot && !blockedBetween(camera.position, point)) { best = npc; bestDot = dot; }
      }
      return best;
    }
    return null;
  }

  function animateTool() {
    toolActionUntil = time + (shoot ? 0.13 : 0.3);
    toolCanvas.classList.remove('is-acting');
    void toolCanvas.offsetWidth;
    toolCanvas.classList.add('is-acting');
  }

  function act() {
    if (disposed || !started || paused || transition > 0 || actionCooldown > 0) return;
    actionCooldown=(shoot?.26:.4)*(powered('quick')?.56:1);
    updateCamera(0);
    animateTool();
    if (!shoot) {
      const npc = grabCandidate();
      if (npc) { sound('grab'); if (selectedProfile === 'ella') showPower('¡Agarrado! Alcance de Ella +25%.'); removeNpc(npc, true); }
      else { sound('miss', 0.3); toast(closestSeen ? 'Rodealo: el agarre es desde atrás ♡' : 'Acercate por atrás y apuntá al jean.'); }
      return;
    }
    if (ammo <= 0) { sound('empty', 0.5); toast('Buscá la cajita dorada para cargar munición.'); return; }
    ammo -= 1;
    emit();
    sound('shoot');
    flash.classList.add('is-lit');
    const npc = shootCandidate();
    if (npc) {
      const removed = Math.min(npc.hp, damage);
      npc.hp -= damage;
      showPower(`${selectedProfile === 'ella' ? 'Fuerza ×2' : 'Impacto'} · −${removed} de resistencia`);
      npc.hitUntil = time + 0.24;
      burst(npc.x, 1.35, npc.z, '#eaa3bd', 4);
      if (npc.hp <= 0) { sound('defeat'); removeNpc(npc); }
      else { npc.state = 'scream'; npc.stateUntil = time + 0.35; sound('hit', 0.5); }
    }
    for (const nearby of npcs) if (Math.hypot(nearby.x - player.x, nearby.z - player.z) < 8 && nearby.state === 'idle') {
      nearby.state = 'alert';
      nearby.stateUntil = time + random(0.35, 0.65);
      nearby.facing = Math.atan2(player.x - nearby.x, player.z - nearby.z);
      nearby.path = [];
    }
  }

  function drawTool() {
    const active = toolActionUntil > time;
    if (!playerHands) return;
    const idle = playerHands.frames[shoot ? 'pistola_reposo' : 'mano_reposo'];
    const action = playerHands.frames[shoot ? 'pistola_disparo' : 'mano_agarrando'];
    const data = active ? action : idle;
    if (lastToolFrame === data.key) return;
    lastToolFrame = data.key;
    toolCanvas.dataset.handFrame = data.key;
    // Keep the same pixel scale and wrist baseline while the pose changes.
    toolCanvas.width = Math.max(idle.w, action.w);
    toolCanvas.height = Math.max(idle.h, action.h);
    toolContext.imageSmoothingEnabled = false;
    toolContext.drawImage(data.image, toolCanvas.width - data.w, toolCanvas.height - data.h);
  }

  function unlockAudio() {
    if (disposed) return;
    gameSounds.setMuted(muted || paused);
    return gameSounds.unlock();
  }

  function sound(name, volume = 1, position = null) {
    if (muted || paused || disposed) return;
    let pan = 0;
    if (position) {
      const dx = position.x - player.x, dz = position.z - player.z;
      pan = (dx * Math.cos(player.yaw) - dz * Math.sin(player.yaw)) / Math.max(0.1, Math.hypot(dx, dz));
    }
    gameSounds.play(name, { intensity: volume, pan });
  }

  function showBanner(message, seconds = 2) {
    banner.textContent = message;
    banner.classList.add('is-visible');
    bannerUntil = time + seconds;
  }

  function clearInput() {
    keys.clear();
    stick.x = 0;
    stick.y = 0;
    stick.id = null;
    look.id = null;
    mouseLook.id = null;
    knob.style.transform = '';
    player.vx = 0;
    player.vz = 0;
  }

  function showGate(isPause = false) {
    if (externalUI) { gate.hidden = true; return; }
    gate.hidden = false;
    gateTitle.textContent = isPause ? 'Una pausita ♡' : shoot ? 'Los Dantes se esconden' : 'Atrápame si podés';
    const objective = shoot ? 'Encontrá a los Dantes. Ellos se esconden y nunca te atacan. Las cajitas doradas recargan tus tiros.' : 'Rodeá a Dante, acercate por atrás y agarralo del jean.';
    const jumpHelp = maxJumps === 2 ? 'dos veces para doble salto' : 'para saltar';
    const controls = touch ? `Joystick para caminar · arrastrá a la derecha para mirar · tocá SALTO ${jumpHelp}.` : `WASD para caminar · mouse para mirar · clic para actuar · espacio ${jumpHelp} · Esc para pausar.`;
    gateCopy.textContent = isPause ? `Seguimos cuando quieras. ${controls}` : `${objective} ${controls}`;
    startButton.textContent = isPause ? 'Seguir jugando' : 'Entrar al jardín';
  }

  function enableDragLook() {
    if (disposed || touch) return;
    const first = !dragLookMode;
    dragLookMode = true;
    if (first) toast('Arrastrá para mirar · clic para actuar · F para pantalla completa.', true);
  }

  function startPlaying() {
    if (disposed) return;
    started = true;
    paused = false;
    gate.hidden = true;
    clearInput();
    unlockAudio();
    renderer.domElement.focus({ preventScroll: true });
    if (!touch && !dragLookMode && document.pointerLockElement !== renderer.domElement) {
      try {
        if (!renderer.domElement.requestPointerLock) enableDragLook();
        else renderer.domElement.requestPointerLock()?.catch?.(enableDragLook);
      } catch { enableDragLook(); }
    }
    emit();
  }

  function pause() {
    if (disposed || paused) return;
    paused = true;
    gameSounds.setMuted(true);
    clearInput();
    if (document.pointerLockElement === renderer.domElement) document.exitPointerLock?.();
    showGate(started);
    emit();
  }

  function resume() {
    if (disposed) return;
    // The host calls this directly from its play/resume click, retaining the
    // activation required by Pointer Lock and AudioContext.
    startPlaying();
  }

  function restart() {
    if (disposed) return;
    clearInput();
    level = 1;
    pointsInLevel = 0;
    total=0;bestStreak=0;
    ammo=shoot?24:0;
    transition = 0;
    actionCooldown = 0;
    bannerUntil = 0;
    toolActionUntil = 0;
    powerFeedbackUntil = 0;
    powerFeedbackText = '';
    banner.classList.remove('is-visible');
    makeGarden();
    started = false;
    paused = false;
    // The external shell immediately resumes after restart. Retain an existing
    // lock so its asynchronous release cannot pause the fresh round afterward.
    if (!externalUI && document.pointerLockElement === renderer.domElement) document.exitPointerLock?.();
    showGate(false);
    emit();
  }

  function resize() {
    if (disposed) return;
    const width = Math.max(1, root.clientWidth);
    const height = Math.max(1, root.clientHeight);
    touch = matchMedia('(pointer: coarse)').matches;
    root.classList.toggle('is-touch', touch);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, touch ? 1.25 : 1.5) * (touch ? 0.82 : 0.92));
    renderer.setSize(width, height, false);
    renderDirty = true;
  }

  function frame(now) {
    if (disposed) return;
    const dt = Math.min(0.04, lastTime ? (now - lastTime) / 1000 : 0.016);
    lastTime = now;
    if (started && !paused) {
      time += dt;
      actionCooldown = Math.max(0, actionCooldown - dt);
      if (transition > 0) {
        transition -= dt;
        updateEffects(dt);
        if (transition <= 0) {
          level += 1;
          pointsInLevel = 0;
          ammo = shoot ? 24 : 0;
          clearInput();
          makeGarden();
          showBanner('Nivel '+level+' · '+theme.name,2.4);
          emit();
        }
      } else {
        // Short substeps keep collision and double-jump stable after a slow frame.
        const steps = Math.max(1, Math.ceil(dt / 0.016));
        for (let i = 0; i < steps; i++) updatePlayer(dt / steps);
        updateCamera(dt);
        updateLures();updateNpcs(dt);
        updatePickups(dt);updateWalk();drawMap();
        updateEffects(dt);
        spawnCooldown -= dt;
        if (spawnCooldown <= 0 && npcs.length < desiredNpcCount()) { spawnNpc(); spawnCooldown = 0.75; }
        if (++inputFrame % 3 === 0) {
          nearestGrab = shoot ? null : grabCandidate();
          const aimed = shoot ? shootCandidate() : nearestGrab;
          reticle.classList.toggle('is-ready', !!aimed);
          targetHint.textContent = shoot && aimed ? `Resistencia ${aimed.hp} · ${Math.ceil(aimed.hp / damage)} ${Math.ceil(aimed.hp / damage) === 1 ? 'tiro' : 'tiros'}` : nearestGrab ? (touch ? '♡ Tocá AGARRAR' : '♡ Clic para agarrar') : !shoot && closestSeen ? 'Por atrás ♡' : '';
          targetHint.classList.toggle('is-visible', !!targetHint.textContent);
        }
      }
      if (time >= bannerUntil) banner.classList.remove('is-visible');
      if (time > toolActionUntil) flash.classList.remove('is-lit');
    }
    if ((started && !paused) || renderDirty) {
      drawTool();
      updateAbility();
      // Canvas may throttle a very recent frame; retain an invalidated scene
      // until it was actually painted. WebGL's void return counts as painted.
      renderDirty = renderer.render(scene, camera) === false;
    }
    raf = requestAnimationFrame(frame);
  }

  listen(startButton,'click',startPlaying);listen(baitButton,'click',placeCoca);listen($('.arena-map-toggle'),'click',toggleMap);
  listen($('.arena-pause'), 'click', pause);
  function setMuted(value) {
    muted = Boolean(value);
    $('.arena-sound').textContent = muted ? '♪̸' : '♫';
    $('.arena-sound').setAttribute('aria-label', muted ? 'Activar sonidos' : 'Silenciar sonidos');
    gameSounds.setMuted(muted || paused);
    if (!muted && started && !paused) unlockAudio();
  }
  listen($('.arena-sound'), 'click', () => setMuted(!muted));
  listen(renderer.domElement, 'pointerdown', event => {
    if (event.pointerType === 'touch') return;
    if (!started || paused) { startPlaying(); return; }
    if (!touch && document.pointerLockElement !== renderer.domElement) {
      if (!dragLookMode) { startPlaying(); return; }
      if (event.button !== 0) return;
      event.preventDefault();
      mouseLook.id = event.pointerId;
      mouseLook.x = event.clientX;
      mouseLook.y = event.clientY;
      mouseLook.distance = 0;
      renderer.domElement.setPointerCapture(event.pointerId);
      return;
    }
    if (event.button === 0) act();
  });
  listen(renderer.domElement, 'pointermove', event => {
    if (mouseLook.id !== event.pointerId || paused || !dragLookMode) return;
    const dx = event.clientX - mouseLook.x;
    const dy = event.clientY - mouseLook.y;
    mouseLook.distance += Math.hypot(dx, dy);
    player.yaw -= dx * 0.0044;
    player.pitch = clamp(player.pitch - dy * 0.0039, -1.15, 1.1);
    mouseLook.x = event.clientX;
    mouseLook.y = event.clientY;
  });
  listen(renderer.domElement, 'pointerup', event => {
    if (mouseLook.id !== event.pointerId) return;
    const tapped = mouseLook.distance < 6;
    mouseLook.id = null;
    if (renderer.domElement.hasPointerCapture(event.pointerId)) renderer.domElement.releasePointerCapture(event.pointerId);
    if (tapped && !paused) act();
  });
  for (const type of ['pointercancel', 'lostpointercapture']) listen(renderer.domElement, type, event => {
    if (mouseLook.id === event.pointerId) mouseLook.id = null;
  });
  listen(window, 'mousemove', event => {
    if (disposed || paused || !started || document.pointerLockElement !== renderer.domElement) return;
    player.yaw -= event.movementX * 0.0022;
    player.pitch = clamp(player.pitch - event.movementY * 0.002, -1.15, 1.1);
  });
  listen(document, 'pointerlockchange', () => {
    const locked = document.pointerLockElement === renderer.domElement;
    if (wasPointerLocked && !locked && started && !disposed) pause();
    wasPointerLocked = locked;
  });
  listen(document, 'pointerlockerror', enableDragLook);
  listen(window, 'keydown', event => {
    if (!started || paused || disposed || /INPUT|TEXTAREA|SELECT/.test(event.target?.tagName || '')) return;
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
      keys.add(event.code);
      if (event.code === 'Space' && !event.repeat) jump();
    }
    if (event.code === 'Escape' && !externalUI) pause();
    if(event.code==='KeyM'&&!event.repeat){event.preventDefault();toggleMap();}
    if(event.code==='KeyQ'&&!event.repeat){event.preventDefault();placeCoca();}
    if(event.code==='KeyE'&&!event.repeat){event.preventDefault();act();}
  });
  listen(window, 'keyup', event => keys.delete(event.code));
  listen(window, 'blur', () => { if (started) pause(); });
  listen(document, 'visibilitychange', () => { if (document.hidden && started) pause(); });
  listen(root, 'contextmenu', event => event.preventDefault());

  function moveStick(event) {
    const bounds = stickElement.getBoundingClientRect();
    const radius = bounds.width * 0.33;
    const dx = event.clientX - (bounds.left + bounds.width / 2);
    const dy = event.clientY - (bounds.top + bounds.height / 2);
    const length = Math.hypot(dx, dy);
    const scale = length > radius ? radius / length : 1;
    stick.x = dx * scale / radius;
    stick.y = dy * scale / radius;
    knob.style.transform = `translate(${dx * scale}px,${dy * scale}px)`;
  }
  listen(stickElement, 'pointerdown', event => {
    if (!started || paused || stick.id !== null) return;
    event.preventDefault();
    stick.id = event.pointerId;
    stickElement.setPointerCapture(event.pointerId);
    moveStick(event);
  });
  listen(stickElement, 'pointermove', event => { if (event.pointerId === stick.id) { event.preventDefault(); moveStick(event); } });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) listen(stickElement, type, event => {
    if (event.pointerId === stick.id) { stick.id = null; stick.x = 0; stick.y = 0; knob.style.transform = ''; }
  });
  listen(lookElement, 'pointerdown', event => {
    if (!started || paused || look.id !== null) return;
    event.preventDefault();
    look.id = event.pointerId;
    look.x = event.clientX;
    look.y = event.clientY;
    lookElement.setPointerCapture(event.pointerId);
  });
  listen(lookElement, 'pointermove', event => {
    if (look.id !== event.pointerId || paused) return;
    event.preventDefault();
    player.yaw -= (event.clientX - look.x) * 0.0044;
    player.pitch = clamp(player.pitch - (event.clientY - look.y) * 0.0039, -1.15, 1.1);
    look.x = event.clientX;
    look.y = event.clientY;
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) listen(lookElement, type, event => { if (event.pointerId === look.id) look.id = null; });
  listen($('.arena-action'), 'pointerdown', event => { event.preventDefault(); act(); });
  listen($('.arena-jump'), 'pointerdown', event => { event.preventDefault(); jump(); });

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(root);
  listen(window, 'resize', resize);

  function destroy() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(raf);
    for (const remove of listeners) remove();
    resizeObserver.disconnect();
    if (document.pointerLockElement === renderer.domElement) document.exitPointerLock?.();
    clearLevel();
    skyTexture.dispose();
    for (const texture of frameTextures.values()) texture.dispose();
    for (const value of geometries.values()) value.dispose();
    for (const value of materials.values()) value.dispose();
    renderer.dispose();
    renderer.forceContextLoss?.();
    gameSounds.dispose();
    root.remove();
    style.remove();
    images.clear();
    frameTextures.clear();
    materials.clear();
    geometries.clear();
  }

  try { await loadAssets(); }
  catch (error) { destroy(); throw error; }
  makeGarden();
  resize();
  showGate(false);
  drawTool();
  emit();
  raf = requestAnimationFrame(frame);
  return { pause, resume, destroy, restart, getState, setMuted };
}
