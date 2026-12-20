import {BEAUTY_TOOLS,loadBeautyTools,beautyToolFor,drawBeautyTool,beautyToolStyle,drawPrecisionProduct} from './spa-beauty-tools.js?v=1';
import {SPA_CHAPTERS,chapterKey} from './spa-story.js?v=20261220-order';
import {BEAUTY_STAGES,BEAUTY_PALETTES,BEAUTY_COLOR_NAMES,createSalonArt} from './spa-salon.js?v=20261220-uniform';
import { loadSpaHands,drawSpaHand,squeezePose,easePressure } from './spa-hands.js?v=20261220-a';
import { createSpaAudio } from './spa-audio.js?v=20261220-c';
import { loadWorldProps, drawWorldProp } from './world-props.js?v=20261219-g';
import { SPA_STAGES, setBeautyColor, skipBeautyStation, beginSpaRetouch,recolorSpaTarget,endSpaRetouch, closestSpaTarget, isSpaTap, MASK_GRID, clamp, createSpaSession, spaTargets, selectSpaTarget, paintMask, skipDrying, peelMask, nextSpaRoutine, stepSpa, spaProgress, maskCoverage } from './nose-spa-model.js?v=20261220-uniform';

const PORTRAIT_URL = new URL('../assets/dante-spa-8bit.png', import.meta.url).href;
// Portrait-relative overlay geometry, aligned to the custom sprite.
const NOSE = { x: .414, y: .555, w: .176, h: .093 };
const COMPLAINTS=['¡Ay, me dolió!','¡Pará, amor!','¡Suaveee!','¡Sacá la mano!','¡Bo, despacito!'];
const RELIEF=['Ta, uno menos.','Bueno, ese salió.','Qué satisfacción…','Bueno, seguí, pero suave.'];
const COPY = Object.freeze({
  face: { name: 'Granitos de Dante', short: 'Granitos', hint: 'Hacé clic en un granito o mantené apretado. Si Dante protesta, volvé a tocarlo.', action: 'Presionar', tool: 'Tus dedos', icon: 'fingers' },
  apply: { name: 'Aplicá la mascarilla', short: 'Aplicar', hint: 'Pintá la nariz con el pincel hasta cubrirla.', action: 'Aplicar', tool: 'Mascarilla', icon: 'brush' },
  fan: { name: 'Un poquito de aire', short: 'Ventilar', hint: 'Mové el abanico o mantené para ventilar.', action: 'Ventilar', tool: 'Abanico', icon: 'fan' },
  wait: { name: 'A esperar que se seque', short: 'Esperar', hint: 'Podés adelantar los 10 minutos con el botón.', action: 'Saltar 10 minutos', tool: 'Reloj', icon: 'clock' },
  peel: { name: 'Despegá la mascarilla', short: 'Despegar', hint: 'Agarrá un borde y tirá hacia afuera. Mirá lo que queda pegado.', action: 'Despegar', tool: 'Mascarilla seca', icon: 'mask' },
  tool: { name: 'Ahora, la herramienta', short: 'Herramienta', hint: 'Tocá o mantené sobre un punto. Algunos son más tercos.', action: 'Extraer', tool: 'Herramienta', icon: 'loop' },
  fingers: { name: 'Los últimos, con los dedos', short: 'Dedos', hint: 'Tocá el punto o mantené para juntar los dedos.', action: 'Apretar', tool: 'Tus dedos', icon: 'fingers' },
  clean:{name:'Skincare suave',short:'Skincare',hint:'Pasá el algodón con agua termal y sérum por cada zona.',action:'Cuidar',tool:'Algodón y sérum',icon:'brush'},
  makeup:{name:'Maquillá a Dante',short:'Makeup',hint:'Elegí colores para rubor, sombras, delineado, labios, pecas, glitter e iluminador.',action:'Maquillar',tool:'Maquillaje',icon:'brush'},
  hair:{name:'Salón de pelo',short:'Pelo',hint:'Elegí un color y tocá el pelo o el botón Teñir. Todo el pelo cambia de color a la vez.',action:'Teñir',tool:'Tinte',icon:'brush'},
  care:{name:'Masaje y crema',short:'Mimos',hint:'Aplicá crema y masajeá cada zona para terminar.',action:'Masajear',tool:'Crema',icon:'fingers'},
  done: { name: 'Rutina completa', short: 'Listo', hint: 'Mirá cómo quedó Dante. Otra ronda cuando quieras.', action: 'Otra ronda', tool: '¡Listo!', icon: 'spark' }
});

const ICONS = {
  brush: '<path d="m11 17 12-13 5 5-13 12Z" fill="#b9c9b6"/><path d="M7 16 16 24l-6 6-8-2 1-8Z" fill="#66566f"/><path d="m9 18 5 5" stroke="#c7b8d2" stroke-width="2"/>',
  fan: '<path d="m16 27-14-14C3 0 29 0 30 13Z" fill="#e6a6bb"/><path d="m16 27-7-19m7 19V5m0 22 7-19" stroke="#fff0e7" stroke-width="2"/><path d="m16 26-1 6" stroke="#aa7692" stroke-width="4"/>',
  clock: '<circle cx="16" cy="17" r="12" fill="#f1d9b0"/><circle cx="16" cy="17" r="9" fill="#fff9ef"/><path d="M16 10v8l5 3M12 2h8" fill="none" stroke="#9c718c" stroke-width="2.5"/>',
  mask: '<path d="m2 12 8-4 6 3 6-3 8 4-3 12-11 4-11-4Z" fill="#544a60"/><path d="m8 14 5 2m6 2 5-2M12 23h8" stroke="#d8c9ba" stroke-width="2"/>',
  loop: '<path d="m17 18 10 12" stroke="#a0a6b7" stroke-width="5"/><ellipse cx="12" cy="11" rx="6" ry="8" transform="rotate(-40 12 11)" fill="none" stroke="#a0a6b7" stroke-width="3"/><path d="m19 22 5 6" stroke="#e1e9ec" stroke-width="2"/>',
  fingers: '<path d="m1 21 8-7 6 2-1 5-8 8-5-3Zm30 0-8-7-6 2 1 5 8 8 5-3Z" fill="#efbfa4"/><path d="m7 16 4-3 4 3-4 3Zm18 0-4-3-4 3 4 3Z" fill="#b96388"/>',
  spark: '<path d="m16 1 4 11 11 4-11 4-4 11-4-11-11-4 11-4Z" fill="#e5b872"/><path d="m27 1 1 4 4 1-4 1-1 4-1-4-4-1 4-1Z" fill="#eaa8bc"/>'
};
const icon = name => `<svg viewBox="0 0 32 34" aria-hidden="true">${ICONS[name]}</svg>`;

const CSS = `
.spa-game .spa-tool span.has-product{width:46px;height:46px;flex:0 0 46px;background-repeat:no-repeat;background-color:transparent;border-radius:0;box-shadow:none}

 .spa-game{position:relative;display:grid;grid-template-rows:auto minmax(0,1fr);width:100%;height:100%;min-height:0;overflow:hidden;background:#1b2733;color:#eadcd1;font:inherit;isolation:isolate;touch-action:none}
.spa-game *{box-sizing:border-box}.spa-game [hidden]{display:none!important}
.spa-game .spa-heading{padding:12px 15px 10px;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:7px 12px;background:#1b2233;border-bottom:1px solid #46505c}
.spa-game .spa-heading h2{font:600 19px/1.2 Georgia,serif;letter-spacing:-.25px;margin:0;color:#f1dfcc}.spa-game .spa-hint{font-size:10px;line-height:1.45;margin:0;grid-column:1/-1;color:#c5b7be;min-height:15px}
.spa-game .spa-round{align-self:center;padding:5px 8px;border-radius:20px;background:#35413e;font-size:9px;white-space:nowrap}
.spa-game .spa-steps{display:flex;gap:4px;grid-column:1/-1;align-items:center}.spa-game .spa-step{height:5px;flex:1;border-radius:4px;background:#3c414f;transition:background .2s}.spa-game .spa-step.is-done{background:#87a28b}.spa-game .spa-step.is-current{background:#cd8b9e}
.spa-game .spa-body{display:grid;grid-template-columns:minmax(0,1fr) 136px;min-height:0;gap:0;overflow:hidden}
.spa-game .spa-scene{position:relative;min-width:0;min-height:0;overflow:hidden;background:#1e3037}
.spa-game canvas{width:100%;height:100%;display:block;image-rendering:pixelated;touch-action:none;cursor:crosshair;outline:none}.spa-game .spa-scene>canvas{position:absolute;inset:0;z-index:0}
.spa-game canvas:focus-visible{outline:3px solid #b686ab;outline-offset:-4px}
.spa-game .spa-tray{display:flex;flex-direction:column;align-items:stretch;gap:9px;min-width:0;min-height:0;padding:13px 12px 12px;background:#222d39;border-left:1px solid #42525b;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}
.spa-game .spa-tool{display:grid;place-items:center;border-radius:17px;background:#2a3541;border:1px solid #4b5260;padding:11px 4px 9px;gap:7px;box-shadow:0 3px 0 #111b29}
.spa-game .spa-tool svg{width:39px;height:41px}.spa-game .spa-tool strong{font-size:10px;text-align:center;line-height:1.3}
.spa-game .spa-progress-label{font-size:9px;font-weight:700;line-height:1.4;text-align:center;min-height:13px}
.spa-game .spa-progress{height:6px;border-radius:7px;background:#3c414f;overflow:hidden;flex:none}.spa-game .spa-progress>span{display:block;height:100%;background:#c7869a;border-radius:inherit;width:0}
.spa-game .spa-targets{position:absolute;top:10px;left:10px;display:flex;gap:6px;justify-content:flex-start;flex-wrap:wrap}.spa-game .spa-target{width:44px;min-height:44px;display:grid;place-items:center;border:1px solid #626276;border-radius:9px;color:#dec7d2;background:#293143;font-family:inherit;font-size:11px;font-weight:600;line-height:1;cursor:pointer}.spa-game .spa-target[aria-pressed=true]{border-color:#d69bab;background:#674050;color:#fff0da}.spa-game .spa-target:disabled{border-color:#677e70;background:#344d40;color:#c5dcc1;opacity:1}
.spa-game .spa-action{margin-top:auto;min-height:46px;flex:none;padding:9px 7px;border:1px solid #c2879b;border-radius:12px;background:#92506c;color:#fffaf4;font-family:inherit;font-size:11px;font-weight:650;line-height:1.35;box-shadow:0 3px 0 #4a2e46;cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none}
.spa-game .spa-action.is-working{background:#a45a76;box-shadow:0 1px 0 #42283b;transform:translateY(2px)}.spa-game .spa-action:disabled{opacity:.5;cursor:default}.spa-game button:focus-visible{outline:3px solid #a278b3;outline-offset:2px}
.spa-game .spa-access-hint{font-size:8px;line-height:1.4;color:#bda9b9;text-align:center;margin:2px 0 0}
.spa-game .spa-dialog{position:absolute;inset:0;z-index:4;display:grid;place-items:center;padding:14px;background:#0f172bd1;backdrop-filter:blur(2px)}
.spa-game .spa-dialog-card{max-width:280px;padding:23px 19px;text-align:center;border:1px solid #655265;border-radius:23px;background:#252a3bf5;box-shadow:0 8px 0 #070b1626}.spa-game .spa-dialog-card svg{width:42px;height:44px}.spa-game .spa-dialog-card h3{font:600 23px/1.1 Georgia,serif;margin:10px 0;color:#f1d9c1}.spa-game .spa-dialog-card p{font-size:11px;line-height:1.6;color:#cab8c5;margin:8px 0 15px}.spa-game .spa-dialog-card .spa-skip{border:1px solid #bd829a;border-radius:12px;min-height:46px;background:#9c536f;color:#fffaf4;padding:11px 16px;font-family:inherit;font-size:11px;font-weight:600;line-height:1.3;cursor:pointer}.spa-game .spa-dialog-card{max-height:100%;overflow:auto;overscroll-behavior:contain;touch-action:pan-y}
.spa-game .spa-retouch-options{margin-top:12px;padding-top:9px;border-top:1px solid #655265;display:flex;gap:5px;flex-wrap:wrap;justify-content:center}
.spa-game .spa-retouch-options small{flex-basis:100%;font-size:10px;color:#d4b4c8}
.spa-game .spa-retouch{min-height:35px;padding:5px 10px;border:1px solid #8c728c;border-radius:9px;background:#344452;color:#f1ddca;font:600 10px inherit;cursor:pointer}
.spa-game .spa-clock{font:600 30px/1 Georgia,serif;letter-spacing:2px;color:#e8c8a1}
.spa-game .spa-caption{position:absolute;left:10px;bottom:10px;max-width:calc(100% - 20px);padding:5px 9px;border-radius:14px;background:#21293ce8;font-size:9px;color:#d3b1c3;pointer-events:none;line-height:1.3}
.spa-game .spa-live{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.spa-game.is-compact .spa-heading{padding:9px 9px 8px;gap:6px}.spa-game.is-compact .spa-heading h2{font-size:16px}.spa-game.is-compact .spa-round{font-size:8px;padding:4px 6px}.spa-game.is-compact .spa-hint{font-size:9px;line-height:1.45;min-height:26px}.spa-game.is-compact .spa-body{grid-template-columns:minmax(0,1fr) 71px}.spa-game.is-compact .spa-tray{padding:9px 5px;gap:8px}.spa-game.is-compact .spa-tool{border-radius:12px;padding:9px 3px;gap:5px}.spa-game.is-compact .spa-tool svg{width:29px;height:31px}.spa-game.is-compact .spa-tool strong{font-size:8px;line-height:1.35;overflow-wrap:anywhere}.spa-game.is-compact .spa-progress-label{font-size:8px}.spa-game.is-compact .spa-action{font-size:9px;padding:8px 3px;border-radius:10px;min-height:48px}.spa-game.is-compact .spa-targets{gap:4px;top:8px;left:8px}.spa-game.is-compact .spa-target{width:44px;min-height:44px;font-size:10px}.spa-game.is-compact .spa-access-hint{font-size:7px}.spa-game.is-compact .spa-caption{font-size:8px;left:7px;bottom:8px;max-width:calc(100% - 14px);padding:5px 7px}.spa-game.is-compact .spa-dialog{padding:8px}.spa-game.is-compact .spa-dialog-card{padding:16px 11px;border-radius:18px}.spa-game.is-compact .spa-dialog-card h3{font-size:20px}.spa-game.is-compact .spa-dialog-card p{font-size:10px}.spa-game.is-compact .spa-dialog-card .spa-skip{padding:10px 11px;font-size:10px}.spa-game.is-compact .spa-clock{font-size:27px}
.spa-game.is-short .spa-heading{padding-top:7px;padding-bottom:6px}.spa-game.is-short .spa-hint{min-height:0}.spa-game.is-short .spa-tool{padding:5px 3px;gap:3px}.spa-game.is-short .spa-tool svg{width:24px;height:26px}.spa-game.is-short .spa-tray{gap:6px;padding-top:7px}.spa-game.is-short .spa-access-hint{display:none}.spa-game.is-short .spa-dialog-card{padding:12px 15px}.spa-game.is-short .spa-dialog-card svg{display:none}.spa-game.is-short .spa-dialog-card h3{margin:4px 0;font-size:20px}.spa-game.is-short .spa-dialog-card p{margin:6px 0 9px}
.spa-game .spa-targets{max-width:calc(100% - 20px);flex-wrap:nowrap;overflow-x:auto;scrollbar-width:thin;touch-action:pan-x;padding-bottom:4px}
.spa-game .spa-target{flex:0 0 36px;min-height:36px;width:36px}
.spa-game .spa-speech{position:absolute;bottom:12px;left:8px;z-index:2;max-width:calc(100% - 94px);padding:8px 10px;color:#fff0d9;background:#473143;border:2px solid #d6a1b4;box-shadow:3px 3px 0 #161c2b;border-radius:5px;font:700 12px/1.4 monospace;pointer-events:none}
.spa-game.is-compact .spa-target{width:32px;min-height:32px;flex-basis:32px}
.spa-game.is-compact .spa-speech{font-size:10px;padding:7px 8px}
.spa-game .spa-finale{width:100%;height:auto;max-height:110px;aspect-ratio:240/100;margin:2px auto 8px;cursor:default}
.spa-game .spa-dialog-card{max-height:100%;overflow:auto;overscroll-behavior:contain}
.spa-game.is-short .spa-finale{max-height:64px}
.spa-game .spa-colors{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}.spa-game .spa-color{min-width:0;min-height:30px;border:2px solid #777185;border-radius:7px;background:var(--swatch);cursor:pointer}.spa-game .spa-color[aria-pressed=true]{border-color:#fff5dc;outline:2px solid #d0a0bd;outline-offset:1px}.spa-game .spa-omit{font-size:10px;min-height:32px;background:#293444;border:1px solid #76677e;border-radius:8px;color:#e9d2da;cursor:pointer}.spa-game.is-compact .spa-colors{grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}.spa-game.is-compact .spa-color{min-height:25px}.spa-game .spa-speech{max-width:calc(100% - 16px)}.spa-game[data-paused=true] canvas{cursor:default}
.spa-game .spa-targets,.spa-game.is-compact .spa-targets{position:static;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));max-width:100%;gap:4px;overflow:visible;padding:0;flex:none}
.spa-game .spa-target,.spa-game.is-compact .spa-target{width:100%;min-width:0;min-height:30px;flex:none;font-size:10px}
.spa-game.is-compact .spa-targets{grid-template-columns:repeat(2,minmax(0,1fr))}.spa-game .spa-tray{touch-action:pan-y}
.spa-game .spa-targets:empty{display:none}.spa-game .spa-dialog-card .spa-finale{position:static}
.spa-game .spa-story{position:absolute;inset:0;z-index:12;display:grid;place-items:center;padding:12px;overflow:auto;touch-action:pan-y;background:radial-gradient(ellipse at 50% 15%,#654257ef,#202639fa 70%);isolation:isolate}
.spa-game .spa-story::before{content:'';position:absolute;inset:0;pointer-events:none;opacity:.14;background-image:linear-gradient(45deg,transparent 48%,#f3d2c2 49%,#f3d2c2 51%,transparent 52%);background-size:38px 38px;z-index:-1}
.spa-game .spa-story-card{width:min(100%,490px);max-height:100%;overflow:auto;text-align:center;padding:clamp(14px,4vw,34px);border:1px solid #a9819c;border-radius:18px;background:#282435f7;box-shadow:0 5px 0 #121827,0 0 0 4px #c89bae20;touch-action:pan-y}
.spa-game .spa-story-kicker{font:700 10px/1.45 monospace;letter-spacing:1.7px;color:#e3afc3;text-transform:uppercase}
.spa-game .spa-story-heart{width:40px;height:35px;margin:10px auto;background:#d28ba6;clip-path:polygon(0 14%,14% 0,36% 0,50% 14%,64% 0,86% 0,100% 14%,100% 44%,50% 100%,0 44%)}
.spa-game .spa-story h3{font:700 clamp(27px,5.3vw,48px)/1.08 Georgia,serif;letter-spacing:-1px;color:#ffe4c9;margin:12px 0}
.spa-game .spa-story p{font-size:clamp(12px,2.7vw,15px);line-height:1.62;color:#dfcbd7;margin:12px 0}
.spa-game .spa-story blockquote{margin:16px 0;padding:12px;border:1px solid #805b76;border-radius:10px;background:#443044;color:#f6d6d9;font:italic 600 clamp(12px,2.8vw,15px)/1.5 Georgia,serif}
.spa-game .spa-story-next{width:100%;min-height:44px;padding:10px 13px;border:1px solid #d8a0b6;border-radius:10px;background:#98576e;color:#fff5e5;font:700 12px/1.4 inherit;cursor:pointer;box-shadow:0 3px 0 #593447}
.spa-game .spa-story-next:disabled{opacity:.5}.spa-game .spa-color-name{font-size:10px;color:#f4d4c6;line-height:1.4;text-align:center;overflow-wrap:anywhere}
.spa-game .spa-product{font-size:10px;color:#ddc0d2;line-height:1.4;text-align:center;overflow-wrap:anywhere}
.spa-game .spa-dye-all{padding:7px 4px;min-height:36px;border:1px solid #ad86a7;border-radius:8px;background:#59415e;color:#fff1dd;font:700 10px/1.3 inherit;cursor:pointer}
.spa-game .spa-dye-all:disabled{opacity:.45}.spa-game.is-compact .spa-color-name,.spa-game.is-compact .spa-product{font-size:8px}
.spa-game.is-short .spa-story-heart{display:none}.spa-game.is-short .spa-story-card{padding:12px}.spa-game.is-short .spa-story h3{font-size:24px;margin:6px 0}.spa-game.is-short .spa-story p,.spa-game.is-short .spa-story blockquote{margin:6px 0;font-size:11px;padding:6px}
@media(prefers-reduced-motion:reduce){.spa-game .spa-step{transition:none}}
`;

const loadImage = src => new Promise((resolve, reject) => { const image = new Image(); image.onload = () => resolve(image); image.onerror = () => reject(new Error('No se pudo cargar la cara de Dante para este juego.')); image.src = src; });

/** Pixel spa: one pausable clock, direct gestures and equivalent accessible actions. */
export async function createNoseSpaGame(container, { onUpdate = () => {}, onToast = () => {} } = {}) {
  const [portrait,hands,worldProps,beautyTools]=await Promise.all([loadImage(PORTRAIT_URL),loadSpaHands(),loadWorldProps(),loadBeautyTools()]);
  const root = document.createElement('section'); root.className = 'spa-game'; root.dataset.paused = 'true'; root.dataset.profile = 'ella'; root.dataset.handSource = hands.source;
  root.setAttribute('aria-label', 'Spa de Dante');
  root.innerHTML = `<style>${CSS}</style><header class="spa-heading"><h2></h2><span class="spa-round"></span><div class="spa-steps" aria-label="Etapas de la rutina">${SPA_STAGES.filter(stage=>stage!=='done').map((stage, i) => `<span class="spa-step" data-step="${stage}" title="${i + 1}. ${COPY[stage].short}"></span>`).join('')}</div><p class="spa-hint"></p></header><div class="spa-body"><div class="spa-scene"><canvas tabindex="0" role="application" aria-label="Cara de Dante. Mantené o arrastrá sobre los puntos marcados. Con teclado: flechas para elegir un punto y mantener Espacio o Enter para actuar. También podés usar los botones laterales."></canvas><span class="spa-caption"></span><span class="spa-speech" hidden></span><div class="spa-dialog" hidden><div class="spa-dialog-card"><div class="spa-dialog-icon"></div><h3></h3><div class="spa-clock">10:00</div><canvas class="spa-finale" width="240" height="100" aria-label="Dante y su nariz antes y después" hidden></canvas><p></p><button class="spa-skip" type="button">Saltar 10 minutos</button><div class="spa-retouch-options" hidden><small>¿Otro look? Tocador libre ♡</small><button type="button" class="spa-retouch" data-style="makeup">Maquillaje</button><button type="button" class="spa-retouch" data-style="hair">Pelo</button></div></div></div></div><aside class="spa-tray" aria-label="Herramienta de esta etapa"><div class="spa-tool"><span></span><strong></strong></div><div class="spa-progress-label"></div><div class="spa-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-label="Progreso de la etapa"><span></span></div><div class="spa-targets" role="group" aria-label="Elegir un punto"></div><div class="spa-product" hidden></div><div class="spa-color-name" hidden></div><div class="spa-colors" role="group" aria-label="Colores" hidden></div><button class="spa-dye-all" type="button" hidden>Todo el pelo</button><button class="spa-omit" type="button" hidden>Omitir</button><button type="button" class="spa-action"></button><p class="spa-access-hint">Tocá el botón o usá la cara.</p></aside></div><div class="spa-story" role="dialog" aria-modal="true" aria-labelledby="spa-story-title" hidden><div class="spa-story-card"><div class="spa-story-kicker"></div><div class="spa-story-heart" aria-hidden="true"></div><h3 id="spa-story-title"></h3><p></p><blockquote></blockquote><button class="spa-story-next" type="button"></button></div></div><span class="spa-live" role="status" aria-live="polite"></span>`;
  container.append(root);
  const $ = selector => root.querySelector(selector), canvas = $('canvas'), scene = $('.spa-scene'), ctx = canvas.getContext('2d');
  const title = $('.spa-heading h2'), hint = $('.spa-hint'), roundLabel = $('.spa-round'), toolArt = $('.spa-tool span'), toolName = $('.spa-tool strong'), progressLabel = $('.spa-progress-label'), progressBar = $('.spa-progress'), progressFill = $('.spa-progress>span'), targetList = $('.spa-targets'), action = $('.spa-action'), dialog = $('.spa-dialog'), dialogTitle = $('.spa-dialog h3'), dialogText = $('.spa-dialog p'), dialogIcon = $('.spa-dialog-icon'), clock = $('.spa-clock'), skipButton = $('.spa-skip'), live = $('.spa-live'), caption = $('.spa-caption'),speech=$('.spa-speech'),finale=$('.spa-finale'),colors=$('.spa-colors'),omit=$('.spa-omit'),art=createSalonArt(portrait),story=$('.spa-story'),storyNext=$('.spa-story-next'),product=$('.spa-product'),colorName=$('.spa-color-name'),dyeAllButton=$('.spa-dye-all');
  const listeners = new AbortController(), audio = createSpaAudio({ muted: true });
  const on = (element, event, handler, options = {}) => element.addEventListener(event, handler, { ...options, signal: listeners.signal });
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let state = createSpaSession(), paused = true, started = false, destroyed = false, muted = false;
  let width = 500, height = 370, screenScale = 1, portraitRect = { x: 0, y: 0, size: 300 }, noseRect = { x: 0, y: 0, w: 100, h: 70 };
  let raf = 0, lastTime = 0, clockTime = 0, renderStage = '', renderRound = 0, lastPercent = -1, pointer = null, hold = null, keyboardHeld = false, targetButtons = [], particles = [], pointerVisibleUntil=0,maskReceipt=0,reaction=null,complaintIndex=0,pops=[],storyOpen=false,shownChapters=new Set(),dyeAll=false;
  const getState = () => ({ mode: 'spa', profile: 'ella', started, paused, level: state.level, total: state.total, pointsInLevel: state.pointsInLevel, target: state.target, ammo: null, mapSize: 1, round: state.round, retouch:state.retouch, stage: state.stage, stageName: COPY[state.stage].name, stageProgress: spaProgress(state), maskCoverage: maskCoverage(state), routinePoints:state.routinePoints,routineGoal:state.routineGoal,extracted:state.extracted,selectedTarget: state.selected, remainingTargets: spaTargets(state).filter(point => !point.done).length });
  const publish = () => { if (!destroyed) onUpdate(getState()); };
  const unlock = () => { if (!muted && !paused && !destroyed) Promise.resolve(audio.unlock()).catch(() => {}); };
  const say = message => { live.textContent = message; };
  const beauty=()=>BEAUTY_STAGES.includes(state.stage),fullPortrait=stage=>['face','done',...BEAUTY_STAGES].includes(stage);
  function showChapter(){
    if(state.retouch)return false;
    const key=chapterKey(state.round,state.stage);if(!started||paused||!key||shownChapters.has(key)||storyOpen)return false;
    const chapter=SPA_CHAPTERS[state.stage];shownChapters.add(key);storyOpen=true;dyeAll=false;releaseHold();pointer=null;
    $('.spa-story-kicker').textContent='Capítulo '+chapter.number+' · '+chapter.label;
    $('.spa-story h3').textContent=chapter.title;$('.spa-story p').textContent=chapter.body;$('.spa-story blockquote').textContent='«'+chapter.quote+'»';
    storyNext.textContent=chapter.button;storyNext.disabled=false;story.hidden=false;$('.spa-body').inert=true;storyNext.focus({preventScroll:true});say(chapter.title+'. '+chapter.body+' '+chapter.quote);return true;
  }
  function closeChapter(){
    storyOpen=false;story.hidden=true;$('.spa-body').inert=false;lastTime=performance.now();updateLabels(true);draw();publish();canvas.focus({preventScroll:true});
  }
  on(storyNext,'click',()=>{if(!paused&&!destroyed&&storyOpen){unlock();audio.play('tap');closeChapter();}});
  on(story,'keydown',event=>{if(event.key==='Tab'){event.preventDefault();storyNext.focus();}else if(event.key==='Escape'){event.preventDefault();}});


  function releaseHold() {
    const previous = hold; hold = null; keyboardHeld = false;
    for(const id of [previous?.pointerId,previous?.secondId])if(id!=null&&canvas.hasPointerCapture?.(id))canvas.releasePointerCapture(id);
    action.classList.remove('is-working');
  }
  function targetPosition(point, stage = state.stage) {
    return fullPortrait(stage) ? { x: portraitRect.x + point.x * portraitRect.size, y: portraitRect.y + point.y * portraitRect.size }
      : { x: noseRect.x + point.x * noseRect.w, y: noseRect.y + point.y * noseRect.h };
  }
  function updateGeometry() {
    const noseStage=!fullPortrait(state.stage),size=noseStage?Math.min(width*4.05,height*4.4):Math.min(width*.94,height*.89);
    portraitRect = noseStage ? { x: width * .5 - size * (NOSE.x + NOSE.w * .5), y: height*.43-size*(NOSE.y+NOSE.h*.5),size }
      : {x:(width-size)/2,y:(height-size)/2,size};
    noseRect = { x: portraitRect.x + NOSE.x * size, y: portraitRect.y + NOSE.y * size, w: NOSE.w * size, h: NOSE.h * size };
  }
  function resize() {
    if (destroyed) return;
    const outer = root.getBoundingClientRect();
    root.classList.toggle('is-compact', outer.width < 530); root.classList.toggle('is-short', outer.height < 330);
    const bounds = scene.getBoundingClientRect(); width = Math.max(100, bounds.width || 500); height = Math.max(120, bounds.height || 370);
    // A bounded backing canvas keeps the pixel art crisp on mobile and large displays.
    screenScale = Math.min(1, 740 / Math.max(width, height));
    canvas.width = Math.max(1, Math.round(width * screenScale)); canvas.height = Math.max(1, Math.round(height * screenScale));
    ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0); ctx.imageSmoothingEnabled = false;
    updateGeometry(); draw();
  }
  function updateLabels(force = false) {
    const changed = renderStage !== state.stage || renderRound !== state.round;
    if (changed) {
      renderStage = state.stage; renderRound = state.round; root.dataset.stage = state.stage;
      const copy = COPY[state.stage]; title.textContent = state.retouch?'Tocador libre · '+copy.name:copy.name; hint.textContent = state.retouch?(state.stage==='hair'?'Elegí otro color y aplicalo a todo el pelo.':'Elegí un color y tocá una zona. Podés cambiarlo las veces que quieras.'):copy.hint; roundLabel.textContent = `Ronda ${state.round}`;
      toolArt.innerHTML = icon(copy.icon); toolName.textContent = copy.tool; action.textContent = state.retouch?'Aplicar color':copy.action; action.setAttribute('aria-label', `${copy.action}: ${copy.hint}`);
      root.querySelectorAll('.spa-step').forEach((element, index) => { const at = SPA_STAGES.indexOf(state.stage); element.classList.toggle('is-done', index < at); element.classList.toggle('is-current', index === at); if (index === at) element.setAttribute('aria-current', 'step'); else element.removeAttribute('aria-current'); });
      targetList.replaceChildren();
      targetButtons = spaTargets(state).map((point, i) => { const button = document.createElement('button'); button.type = 'button'; button.className = 'spa-target'; button.dataset.target = String(i); button.textContent = String(i + 1); button.setAttribute('aria-label', `Elegir ${point.name.toLowerCase()}`); targetList.append(button); return button; });
      targetList.hidden = targetButtons.length === 0 || state.stage==='hair';
      colors.hidden=!BEAUTY_PALETTES[state.stage];colorName.hidden=colors.hidden;product.hidden=!beauty();dyeAllButton.hidden=true;if(state.stage!=='hair')dyeAll=false;omit.hidden=!beauty();omit.textContent=state.retouch?'Volver al resultado':'Omitir';colors.replaceChildren();for(const color of BEAUTY_PALETTES[state.stage]||[]){const b=document.createElement('button');b.type='button';b.className='spa-color';b.dataset.color=color;b.style.setProperty('--swatch',color);const name=BEAUTY_COLOR_NAMES[color]||color;b.title=name;b.setAttribute('aria-label',name);colors.append(b);}
      dialog.hidden = !['wait', 'done'].includes(state.stage);$('.spa-retouch-options').hidden=state.stage!=='done';
      dialogTitle.textContent = state.stage === 'done' ? 'Rutina completa' : 'Que se seque…';
      dialogIcon.innerHTML = icon(state.stage === 'done' ? 'spark' : 'clock');
      dialogText.textContent=state.stage==='done'?`¡+${state.routinePoints} puntos! ${state.extracted+state.maskPlugs.length} impurezas menos. Dante sobrevivió ♡`:'Adelantá el reloj y la mascarilla va a quedar seca.';
      finale.hidden=state.stage!=='done';if(!finale.hidden)drawFinale();
      clock.hidden = state.stage !== 'wait'; skipButton.textContent = state.stage === 'done' ? 'Otra ronda' : 'Saltar 10 minutos';
      caption.textContent = state.stage === 'face' ? 'Ella cuida a Dante ♡' : state.stage === 'apply' ? 'Cubriendo la nariz…' : state.stage === 'fan' ? 'Airecito para la mascarilla' : state.stage === 'peel' ? 'Arrastrá hacia afuera ↗' : state.stage === 'tool' ? 'Herramienta sobre el puntito' : state.stage === 'fingers' ? 'Un punto a la vez' : '';
      updateGeometry();showChapter();
    }
    const targets = spaTargets(state), percent = Math.round(spaProgress(state) * 100);
    if (lastPercent !== percent || changed || force) { progressFill.style.width = `${percent}%`; progressBar.setAttribute('aria-valuenow', String(percent)); progressBar.setAttribute('aria-valuetext', `${COPY[state.stage].short}: ${percent} %`); lastPercent = percent; }
    progressLabel.textContent = state.retouch?'Sin límite ♡':state.stage==='hair'?percent+' % del pelo':targets.length ? `${targets.filter(point => point.done).length} de ${targets.length}` : state.stage === 'wait' ? '10 minutos' : state.stage === 'done' ? `+${state.routinePoints} puntos` : `${percent} %`;
    for (let i = 0; i < targetButtons.length; i++) { targetButtons[i].disabled = paused || (targets[i].done&&!state.retouch); targetButtons[i].textContent = targets[i].done&&!state.retouch ? '✓' : String(i + 1); targetButtons[i].setAttribute('aria-pressed', String(i === state.selected && (!targets[i].done||state.retouch))); }
    action.disabled=paused||storyOpen||state.stage==='wait'||state.elapsed<state.flinchUntil;skipButton.disabled=paused||storyOpen;storyNext.disabled=paused;
    action.classList.toggle('is-working', Boolean(hold));for(const b of colors.children){b.disabled=paused;b.setAttribute('aria-pressed',String(state.beautyColor[state.stage]===b.dataset.color));}omit.disabled=paused||storyOpen;dyeAllButton.disabled=paused||storyOpen||state.stage!=='hair';dyeAllButton.textContent=dyeAll?'Parar teñido':'Todo el pelo';
    if(beauty()){product.textContent=targets[state.selected]?.name||'';colorName.textContent=BEAUTY_COLOR_NAMES[state.beautyColor[state.stage]]||'';}
    const currentTool=beautyToolFor(state.stage,targets[state.selected]),toolId=currentTool||'';
    if(toolId!==toolArt.dataset.product||changed){toolArt.dataset.product=toolId;toolArt.style.cssText=currentTool?beautyToolStyle(currentTool):'';toolArt.classList.toggle('has-product',!!currentTool);toolArt.innerHTML=currentTool?'':icon(COPY[state.stage].icon);toolName.textContent=currentTool?BEAUTY_TOOLS[currentTool].name:COPY[state.stage].tool;}
  }
  function spray(x, y, type = 'point') {
    const count = reducedMotion ? 3 : type === 'complete' ? 20 : 9;
    for (let i = 0; i < count; i++) particles.push({ x, y, vx: (Math.random() - .5) * 75, vy: -25 - Math.random() * 70, life: 600 + Math.random() * 400, age: 0, bornAt: state.elapsed, kind: i % 3 === 0 ? 'heart' : 'spark', color: ['#d18ba8', '#ead19c', '#bdc9a9'][i % 3] });
    if (particles.length > 60) particles.splice(0, particles.length - 60);
  }
  function vibrate(pattern){if(!muted&&!reducedMotion)try{navigator.vibrate?.(pattern);}catch{}}
  function react(kind,message,at,ms){reaction={kind,text:message,at,stage:state.stage,born:state.elapsed,until:state.elapsed+ms};say(message);}
  function consumeEvents(){
   const events=state.events.splice(0);
   for(const e of events){
    if(e.type==='flinch'){
     react('ouch',COMPLAINTS[complaintIndex++%COMPLAINTS.length],targetPosition(e.target,e.part),1750);
     audio.play('complain');vibrate([18,28,15]);releaseHold();pointer=null;pointerVisibleUntil=0;
    }else if(e.type==='points'){
     if(BEAUTY_STAGES.includes(e.part)){const at=targetPosition(e.target,e.part);audio.play('brush');spray(at.x,at.y);vibrate(10);react('relief',e.part==='hair'?'¡Mirá ese color!':e.part==='makeup'?'¿Cómo me queda, amor?':'Qué rico…',at,1100);releaseHold();if(dyeAll&&state.stage==='hair')hold={accessible:true,stage:'hair',target:state.selected};continue;}
     const mask=e.part==='mask',deep=!mask&&e.target.kind==='stubborn';
     audio.play(mask?'peel':deep?'popDeep':'pop');vibrate(mask?[12,24,22]:deep?[22,20,12]:15);
     if(mask){maskReceipt=state.elapsed+8500;spray(width*.65,height*.58);react('relief','¡Ta, salió toda!',null,1800);}
     else{const at=targetPosition(e.target,e.part);spray(at.x,at.y);pops.push({...at,stage:e.part,length:e.target.length,born:state.elapsed,life:850});if(pops.length>10)pops.shift();
      if(!reaction||reaction.kind!=='ouch'||reaction.until<state.elapsed)react('relief',RELIEF[(state.extracted-1)%RELIEF.length],at,1050);}
     releaseHold();
    }else if(e.type==='stage'){releaseHold();audio.play('stage');if(!reaction||reaction.until<state.elapsed)say(COPY[e.stage].hint);}
    else if(e.type==='skip'){audio.play('skip');say('Pasaron los 10 minutos. La mascarilla ya está seca.');}
    else if(e.type==='complete'){audio.play('complete');spray(width*.5,height*.35,'complete');react('relief','¡Viste que me dejaste lindo!',null,2500);}
    else if(e.type==='routine'){maskReceipt=0;particles=[];pops=[];reaction=null;onToast('Ronda '+state.round+' · Nivel '+state.level);}
   }
   if(events.length){updateLabels(true);publish();}
  }
  function pointAt(event) {
    const bounds = canvas.getBoundingClientRect();
    return { x: (event.clientX - bounds.left) * width / Math.max(1, bounds.width), y: (event.clientY - bounds.top) * height / Math.max(1, bounds.height) };
  }
  function targetRadius(){
    return fullPortrait(state.stage)?clamp(portraitRect.size*.105,30,54):clamp(noseRect.w*.17,26,44);
  }
  function targetAt(position) {
    if(state.stage==='hair'){const p=portraitRect,x=(position.x-p.x)/p.size,y=(position.y-p.y)/p.size,point=spaTargets(state)[0];if(point&&(!point.done||state.retouch)&&x>=.08&&x<=.92&&y>=.01&&(y<=.43||(y<=.72&&(x<.30||x>.70))))return 0;}
    return closestSpaTarget(spaTargets(state),position,target=>targetPosition(target),targetRadius(),state.retouch);
  }
  const inNose = position => position.x >= noseRect.x - 16 && position.x <= noseRect.x + noseRect.w + 16 && position.y >= noseRect.y - 18 && position.y <= noseRect.y + noseRect.h + 18;
  function paintStroke(from, to) {
    const distance = Math.hypot(to.x - from.x, to.y - from.y), steps = Math.min(40, Math.max(1, Math.ceil(distance / Math.max(3, noseRect.w * .06))));
    let painted = false;
    for (let step = 0; step <= steps && state.stage === 'apply'; step++) {
      const f = step / steps, x = from.x + (to.x - from.x) * f, y = from.y + (to.y - from.y) * f;
      painted = paintMask(state, (x - noseRect.x) / noseRect.w, (y - noseRect.y) / noseRect.h) || painted;
    }
    if (painted) audio.play('brush'); consumeEvents(); updateLabels();
  }
  function beginPointer(event) {
    if(paused||destroyed||storyOpen||event.button!==0||['wait','done'].includes(state.stage))return;
    if(hold?.tap)releaseHold();
    if(hold){
      if(event.pointerType==='touch'&&['face','fingers'].includes(state.stage)&&hold.pointerId!=null&&hold.pointerId!==event.pointerId&&hold.secondId==null){
        const next=pointAt(event),center=targetPosition(spaTargets(state)[state.selected]);
        if(Math.hypot(next.x-center.x,next.y-center.y)>70)return;
        event.preventDefault();hold.secondId=event.pointerId;hold.secondary=next;hold.primary=pointer||hold.start;
        hold.pinchStart=Math.max(8,Math.hypot(hold.primary.x-next.x,hold.primary.y-next.y));hold.intensity=1;canvas.setPointerCapture?.(event.pointerId);
      }return;
    }
    event.preventDefault(); unlock(); canvas.focus({ preventScroll: true }); pointer = pointAt(event); pointerVisibleUntil = clockTime + 1800;
    const target = targetAt(pointer);
    if (spaTargets(state).length && target < 0) { say('Mantené sobre uno de los puntitos marcados.'); draw(); return; }
    if(state.retouch){if(target>=0&&recolorSpaTarget(state,target)){audio.play('brush');spray(pointer.x,pointer.y);say('¡Color cambiado!');updateLabels();draw();publish();}return;}
    if (['apply', 'peel'].includes(state.stage) && !inNose(pointer)) { say('La mascarilla va sobre la nariz.'); return; }
    if (target >= 0) selectSpaTarget(state, target);
    const peelSide=state.peelSide||(pointer.x<noseRect.x+noseRect.w/2?1:-1);
    if(state.stage==='peel'){
      const edge=noseRect.x+noseRect.w*(peelSide===1?state.peel:1-state.peel);
      if(Math.abs(pointer.x-edge)>Math.max(24,noseRect.w*.28)){say('Agarrá el borde claro de la mascarilla.');return;}
    }
    hold={pointerId:event.pointerId,stage:state.stage,target,accessible:false,start:{...pointer},last:{...pointer},furthest:0,peelSide,intensity:1,began:performance.now()};
    try{canvas.setPointerCapture?.(event.pointerId);}catch{}
    if (state.stage === 'apply') paintStroke(pointer, pointer);
    updateLabels(); draw();
  }
  function movePointer(event){
    if(paused||destroyed||storyOpen)return;
    const next=pointAt(event),previous=pointer||next;
    if(hold?.secondId!=null&&[hold.pointerId,hold.secondId].includes(event.pointerId)){
      event.preventDefault();if(event.pointerId===hold.secondId)hold.secondary=next;else hold.primary=next;
      const a=hold.primary,b=hold.secondary;pointer={x:(a.x+b.x)/2,y:(a.y+b.y)/2};pointerVisibleUntil=clockTime+1400;
      hold.intensity=clamp(1+(hold.pinchStart-Math.hypot(a.x-b.x,a.y-b.y))/35,.7,1.6);
      const at=targetPosition(spaTargets(state)[state.selected]);hold.target=Math.hypot(pointer.x-at.x,pointer.y-at.y)<48?state.selected:-1;
      draw();return;
    }
    if(hold&&event.pointerId!==hold.pointerId)return;
    pointer=next;pointerVisibleUntil=clockTime+1400;
    if(hold?.pointerId!==event.pointerId){draw();return;}
    event.preventDefault();
    if(state.stage==='apply')paintStroke(previous,next);
    else if(state.stage==='peel'){
      const outward=(hold.start.x-next.x)*hold.peelSide,vertical=Math.abs(next.y-hold.start.y)*.35;
      const pull=Math.max(0,outward+vertical)/Math.max(26,Math.min(noseRect.w*.72,height*.39));
      const delta=Math.max(0,pull-hold.furthest);hold.furthest=Math.max(hold.furthest,pull);
      if(delta){peelMask(state,delta,hold.peelSide);audio.play('peel');consumeEvents();updateLabels();}
    }else if(spaTargets(state).length){
      const index=targetAt(next),selected=spaTargets(state)[state.selected];
      if(beauty()&&index>=0){hold.target=index;selectSpaTarget(state,index);}
      else if(selected&&!selected.done){const at=targetPosition(selected);hold.target=Math.hypot(next.x-at.x,next.y-at.y)<=targetRadius()*1.55?state.selected:-1;}
    }
    if(hold)hold.last=next;draw();
  }
  function endPointer(e){
    if(!hold||![hold.pointerId,hold.secondId].includes(e.pointerId))return;
    e.preventDefault();const previous=hold,point=spaTargets(state)[previous.target];
    const tap=e.type==='pointerup'&&previous.stage===state.stage&&point&&!point.done&&isSpaTap(previous,pointAt(e),performance.now());
    releaseHold();
    if(tap&&selectSpaTarget(state,previous.target))hold={accessible:true,tap:true,stage:state.stage,target:previous.target,intensity:1};
    updateLabels();draw();
  }
  on(canvas,'pointerdown',beginPointer);on(canvas,'pointermove',movePointer);on(canvas,'pointerup',endPointer);on(canvas,'pointercancel',endPointer);
  on(canvas,'lostpointercapture',e=>{if(hold&&[hold.pointerId,hold.secondId].includes(e.pointerId)){releaseHold();updateLabels();}});
  on(canvas, 'contextmenu', event => event.preventDefault());
  on(canvas, 'pointerleave', () => { if (!hold) { pointer = null; draw(); } });
  function accessibleAction() {
    if(paused||destroyed||storyOpen||state.elapsed<state.flinchUntil)return;
    unlock();
    if(state.retouch){if(recolorSpaTarget(state)){const p=spaTargets(state)[state.selected],at=targetPosition(p);audio.play('brush');spray(at.x,at.y);updateLabels();draw();publish();}return;}
    if (state.stage === 'wait') { skipDrying(state); consumeEvents(); draw(); return; }
    if (state.stage === 'done') { nextSpaRoutine(state); consumeEvents(); draw(); return; }
    if (hold?.accessible) { releaseHold(); updateLabels(); return; }
    releaseHold(); hold = { accessible: true, stage: state.stage, target: state.selected };
    updateLabels();
  }
  on(action, 'click', accessibleAction);
  on(colors,'click',e=>{const b=e.target.closest('[data-color]');if(paused||storyOpen||!b)return;dyeAll=false;releaseHold();if(setBeautyColor(state,b.dataset.color)){audio.play('tap');updateLabels();draw();}});
  on(dyeAllButton,'click',()=>{if(paused||storyOpen||state.stage!=='hair')return;if(state.retouch){recolorSpaTarget(state,state.selected,true);audio.play('brush');updateLabels();draw();publish();return;}const next=!dyeAll;releaseHold();dyeAll=next;if(dyeAll){unlock();hold={accessible:true,stage:'hair',target:state.selected};}updateLabels();draw();});
  on(omit,'click',()=>{if(paused||storyOpen||!beauty())return;dyeAll=false;releaseHold();if(state.retouch)endSpaRetouch(state);else skipBeautyStation(state);consumeEvents();draw();});
  on(targetList, 'click', event => { const button = event.target.closest?.('[data-target]'); if (!button || paused || destroyed || storyOpen) return; const index = Number(button.dataset.target); if (selectSpaTarget(state, index)) { releaseHold(); audio.play('tap'); updateLabels(); draw(); canvas.focus({ preventScroll: true }); } });
  root.querySelectorAll('.spa-retouch').forEach(button=>on(button,'click',()=>{if(paused||storyOpen||destroyed)return;unlock();releaseHold();if(beginSpaRetouch(state,button.dataset.style)){consumeEvents();draw();canvas.focus({preventScroll:true});}}));
  on(skipButton, 'click', () => { if (paused || destroyed || storyOpen) return; unlock(); if (state.stage === 'wait') skipDrying(state); else if (state.stage === 'done') nextSpaRoutine(state); consumeEvents(); draw(); canvas.focus({ preventScroll: true }); });
  on(canvas, 'keydown', event => {
    if (paused || destroyed || storyOpen) return;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
      event.preventDefault(); if (event.repeat) return; releaseHold();
      const targets = spaTargets(state), direction = ['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : 1;
      for (let offset = 1; offset <= targets.length; offset++) { const next = (state.selected + offset * direction + targets.length * 2) % targets.length; if (selectSpaTarget(state, next)) break; }
      updateLabels(); draw();
    } else if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault(); if (event.repeat || keyboardHeld) return;
      if (state.retouch||state.stage === 'wait' || state.stage === 'done') accessibleAction();
      else { releaseHold(); keyboardHeld = true; unlock(); hold = { accessible: true, stage: state.stage, target: state.selected, keyboard: true }; updateLabels(); }
    }
  });
  on(window, 'keyup', event => { if (keyboardHeld && (event.key === ' ' || event.key === 'Enter')) { releaseHold(); updateLabels(); } });
  on(window, 'blur', () => { releaseHold(); pointer = null; draw(); });
  on(canvas, 'blur', () => { if (keyboardHeld) { releaseHold(); draw(); } });

  function roundedRect(x, y, w, h, radius, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x, y, Math.max(1, w), Math.max(1, h), radius); ctx.fill(); }
  function heart(x, y, size, color) { ctx.fillStyle = color; const unit = size / 7; for (const [row, cells] of ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'].entries()) for (let col = 0; col < cells.length; col++) if (cells[col] === '1') ctx.fillRect(Math.round(x + col * unit - size / 2), Math.round(y + row * unit - size / 2), Math.ceil(unit), Math.ceil(unit)); }
  function drawRoom() {
    const pixel=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));};
    pixel(0,0,width,height,'#1c3037');
    const tile=Math.max(29,Math.min(48,width/8));
    for(let row=0;row<height/tile;row++)for(let col=-1;col<width/tile+1;col++){
      const x=col*tile+(row%2)*tile/2,y=row*tile;
      pixel(x+1,y+1,tile-2,tile-2,(row+col)%4===0?'#2a4145':'#22393d');pixel(x+3,y+3,tile-7,1,'#355050');
    }
    pixel(0,height*.84,width,height*.16,'#3d3033');pixel(0,height*.84,width,5,'#8d6a52');
    for(let x=0;x<width;x+=53)pixel(x,height*.87,1,height*.13,'#594039');
    ctx.save();ctx.translate(width/2,height*.51);ctx.scale(1,1.1);
    ctx.fillStyle='#29313c';ctx.beginPath();ctx.ellipse(0,0,width*.43,Math.max(height*.42,width*.45),0,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#9c7a5a';ctx.lineWidth=7;ctx.stroke();ctx.strokeStyle='#d0aa73';ctx.lineWidth=2;ctx.stroke();ctx.restore();
    for(const side of [.06,.94]){
      const x=width*side,y=height*.23;
      ctx.save();ctx.globalAlpha=.07;for(let i=3;i>0;i--)pixel(x-18*i,y-25*i,36*i,50*i,'#f0bd75');ctx.restore();
      pixel(x-3,y-2,6,40,'#9c7754');pixel(x-9,y-16,18,25,'#c18e58');pixel(x-6,y-13,12,18,'#f0c88a');pixel(x-3,y-11,5,14,'#ffe7b3');
    }
    drawWorldProp(ctx,worldProps,'flowers',width*.08,height*.91,Math.min(85,width*.25));
    const shelfY=height*.78,shelfX=width*.81,shelfW=width*.16;
    pixel(shelfX,shelfY,shelfW,5,'#9b7657');
    for(let i=0;i<3;i++){const bx=shelfX+3+i*shelfW/3;pixel(bx,shelfY-21-i%2*6,Math.max(7,shelfW/4),21+i%2*6,['#7d4662','#4f716d','#8b7355'][i]);pixel(bx+2,shelfY-25-i%2*6,Math.max(3,shelfW/4-4),5,'#c8b499');pixel(bx+2,shelfY-12,Math.max(3,shelfW/4-4),5,'#ded0b5');}
    for(const [x,y]of[[.12,.18],[.86,.14],[.89,.81]]){pixel(width*x,height*y,2,9,'#d9b985');pixel(width*x-3,height*y+3,8,2,'#d9b985');}
  }
  function drawPortrait(){
    const p=portraitRect,ouch=reaction?.kind==='ouch'&&state.elapsed<reaction.until;
    if(fullPortrait(state.stage))art.head(ctx,p,state,ouch);else ctx.drawImage(portrait,p.x,p.y,p.size,p.size);
  }
  function drawCharacterCard(){
    const active=reaction&&reaction.until>state.elapsed;speech.hidden=!active||['done','wait'].includes(state.stage);caption.hidden=!speech.hidden;
    if(!speech.hidden&&speech.textContent!==reaction.text)speech.textContent=reaction.text;
    if(fullPortrait(state.stage)||['wait','done'].includes(state.stage))return;
    const h=Math.max(45,Math.min(94,height*.24)),w=h*.88,x=width-w-7,y=height-h-7;
    roundedRect(x,y,w,h,5,'#202637ed');ctx.save();ctx.beginPath();ctx.rect(x+3,y+3,w-6,h-6);ctx.clip();art.head(ctx,{x:x+4,y:y+5,size:w-8},state,active&&reaction.kind==='ouch');ctx.restore();
  }
  function drawFinale(){
    const g=finale.getContext('2d');if(!g)return;g.imageSmoothingEnabled=false;g.clearRect(0,0,240,100);
    for(const [i,x]of [25,145].entries()){
      g.save();g.beginPath();g.rect(x-7,1,84,80);g.clip();art.head(g,{x,y:2,size:67},state,false,!!i);g.restore();
      if(!i){g.fillStyle='#6f484c';for(const p of state.maskPlugs)g.fillRect(x+67*(NOSE.x+p.x*NOSE.w),2+67*(NOSE.y+p.y*NOSE.h),2,2);}
      g.fillStyle='#f0c9d5';g.font='bold 10px monospace';g.textAlign='center';g.fillText(i?'DESPUÉS':'ANTES',x+34,94);
    }
  }
  const removed=p=>state.peelSide===-1?p.x>1-state.peel:p.x<state.peel;
  function poreSize(p,face){return face?clamp(portraitRect.size*.022,3,8):clamp(noseRect.w*.025,3,7)*(p.kind==='stubborn'?1.2:1);}
  function drawPores(){
    if(beauty())return;
   let points=spaTargets(state),face=state.stage==='face',extraction=points.length>0;
   if(['apply','fan','wait','peel'].includes(state.stage))points=state.maskPlugs.filter(p=>state.stage!=='peel'||!removed(p));
   for(let i=0;i<points.length;i++){
    const p=points[i],at=targetPosition(p,face?'face':'tool'),s=poreSize(p,face),progress=p.progress||0;
    if(p.done){ctx.fillStyle='#efb9a4';ctx.fillRect(Math.round(at.x-s*.55),Math.round(at.y-s*.32),Math.ceil(s*1.1),Math.ceil(s*.64));continue;}
    ctx.fillStyle=face?'#c9767e':'#b57e70';ctx.fillRect(Math.round(at.x-s),Math.round(at.y-s*.72),Math.ceil(s*2),Math.ceil(s*1.44));
    ctx.fillStyle=face?'#e5a09a':'#d39a83';ctx.fillRect(Math.round(at.x-s*.7),Math.round(at.y-s*.55),Math.ceil(s*1.4),Math.ceil(s*.45));
    ctx.fillStyle=face?'#f7d9ad':'#4a3038';ctx.fillRect(Math.round(at.x-s*.43),Math.round(at.y-s*.4),Math.max(2,Math.ceil(s*.86)),Math.max(2,Math.ceil(s*(.8-progress*.27))));
    if(extraction&&i===state.selected){
     ctx.strokeStyle=p.kind==='stubborn'?'#e5b36e':'#fff1dc';ctx.lineWidth=1.6;ctx.setLineDash([3,4]);ctx.beginPath();ctx.arc(at.x,at.y,s+8,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
     if(progress){ctx.strokeStyle='#db9bb1';ctx.lineWidth=3;ctx.beginPath();ctx.arc(at.x,at.y,s+11,-Math.PI/2,-Math.PI/2+Math.PI*2*progress);ctx.stroke();}
    }
   }
  }
  function plugArt(x,y,length,unit,alpha=1){
   ctx.save();ctx.globalAlpha=alpha;const step=Math.max(2,Math.round(unit)),count=Math.max(1,Math.round(length/step));
   for(let i=0;i<count;i++){
    const f=i/Math.max(1,count-1),px=Math.round(x+Math.sin(f*2.15)*length*.20-step*.55),py=Math.round(y-i*step*.81);
    ctx.fillStyle=i===count-1?'#51383f':'#c9a079';ctx.fillRect(px,py,step+1,step+1);
    if(i!==count-1){ctx.fillStyle='#fae0ac';ctx.fillRect(px,py,Math.max(1,step-1),step);}
   }ctx.restore();
  }
  function drawExtrusions(){
    if(beauty())return;
   for(const p of spaTargets(state)){if(p.done||p.progress<.16)continue;const face=state.stage==='face',at=targetPosition(p,face?'face':'tool'),s=poreSize(p,face);
    plugArt(at.x,at.y,Math.max(2,(p.progress-.16)/.84*(s*2.5+p.length*s*2.9)),Math.max(2,Math.round(s*.62)));}
  }
  function drawMask(){
   if(!['apply','fan','wait','peel'].includes(state.stage))return;
   const {x,y,w,h}=noseRect,peel=state.stage==='peel'?state.peel:0,side=state.peelSide||1,dry=['wait','peel'].includes(state.stage)||state.fan>.8;
   if(state.stage==='apply'){ctx.save();ctx.strokeStyle='#e6c4ab';ctx.lineWidth=1.5;ctx.setLineDash([4,5]);ctx.beginPath();ctx.ellipse(x+w/2,y+h/2,w*.5,h*.52,0,0,Math.PI*2);ctx.stroke();ctx.restore();}
   const cw=w/MASK_GRID.columns,ch=h/MASK_GRID.rows;
   for(const cell of state.mask){
    if(!cell.painted||(peel>0&&removed(cell)))continue;
    const ix=Math.floor(cell.x*MASK_GRID.columns),iy=Math.floor(cell.y*MASK_GRID.rows),colors=dry?['#25242b','#303038','#3c3942']:['#1b2028','#272c34','#41404d'];
    const shade=(ix*13+iy*7)%11===0?2:iy<4?1:0,cx=Math.floor(x+cell.x*w-cw/2),cy=Math.floor(y+cell.y*h-ch/2);
    ctx.fillStyle=colors[shade];ctx.fillRect(cx,cy,Math.ceil(cw+.5),Math.ceil(ch+.5));
    if(!dry&&iy===3&&ix%3!==0){ctx.fillStyle='#62616c';ctx.fillRect(cx,cy,Math.ceil(cw),1.5);}
   }
   if(state.stage!=='peel')return;
   const edge=x+w*(side===1?peel:1-peel),lip=Math.min(w*.64,w*peel*.84+7);
   if(peel>.015){
    ctx.save();ctx.translate(edge,y+h*.5);ctx.scale(side,1);
    ctx.fillStyle='#151a23';ctx.beginPath();ctx.moveTo(0,-h*.35);ctx.lineTo(-lip,-h*.47);ctx.lineTo(-lip*.88,h*.42);ctx.lineTo(0,h*.34);ctx.closePath();ctx.fill();
    ctx.fillStyle='#46434b';ctx.beginPath();ctx.moveTo(0,-h*.32);ctx.lineTo(-lip+2,-h*.42);ctx.lineTo(-lip*.88+2,h*.36);ctx.lineTo(0,h*.29);ctx.closePath();ctx.fill();
    ctx.fillStyle='#8a7884';ctx.fillRect(-2,-h*.31,3,h*.62);
    for(const p of state.maskPlugs.filter(removed)){const d=(side===1?p.x:1-p.x)/Math.max(.02,peel);plugArt(-lip*(1-d*.87),(p.y-.5)*h*.65,Math.max(3,p.length*5),2);}ctx.restore();
   }
   if(!hold)for(const ex of peel>0?[edge]:[x+5,x+w-5]){ctx.fillStyle='#e4ccb2';ctx.fillRect(Math.round(ex-3),Math.round(y+h*.4),6,Math.max(6,h*.2));}
  }
  function drawTool(x, y, active) {
    if(beauty()){ctx.save();ctx.translate(x,y);ctx.rotate(-.45);roundedRect(-3,3,7,38,2,'#bda4bd');ctx.fillStyle=state.beautyColor[state.stage]||'#f3e7cf';ctx.fillRect(-9,-8,18,16);ctx.fillStyle='#f4e3d5';ctx.fillRect(-6,-6,4,10);ctx.restore();}
    else if (state.stage === 'apply') {
      ctx.save(); ctx.translate(x, y); ctx.rotate(-.5); roundedRect(-4, 0, 8, 42, 3, '#b1c2a8'); ctx.fillStyle = '#473d52'; ctx.fillRect(-10, -10, 20, 20); ctx.fillStyle = '#8e7b99'; ctx.fillRect(-7, -8, 4, 16); ctx.restore();
    } else if (state.stage === 'tool') {
      ctx.save(); ctx.translate(x, y); ctx.rotate(-.45); ctx.strokeStyle = '#a3adbe'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(0, 0, 9, 13, 0, 0, Math.PI * 2); ctx.stroke(); ctx.strokeStyle = '#d6dfdf'; ctx.lineWidth = 2; ctx.stroke(); ctx.strokeStyle = '#a3adbe'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, 14); ctx.lineTo(0, 57); ctx.stroke(); ctx.restore();
    } else if (state.stage === 'fan') {
      ctx.save(); ctx.translate(x, y); ctx.rotate(active && !reducedMotion ? Math.sin(clockTime * .018) * .36 : -.15); ctx.fillStyle = '#dca0b8'; ctx.beginPath(); ctx.moveTo(0, 30); ctx.arc(0, 0, 34, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#fbe3d7'; ctx.lineWidth = 2; for (let angle = -2.75; angle < -.3; angle += .48) { ctx.beginPath(); ctx.moveTo(0, 30); ctx.lineTo(Math.cos(angle) * 31, Math.sin(angle) * 31); ctx.stroke(); } ctx.strokeStyle = '#b38099'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 30); ctx.lineTo(0, 48); ctx.stroke(); ctx.restore();
      if (active) { ctx.strokeStyle = '#fff6e9'; ctx.lineWidth = 3; for (let i = 0; i < 3; i++) { const wave = reducedMotion ? 0 : Math.sin(clockTime * .008 + i) * 6; ctx.beginPath(); ctx.moveTo(x - 55, y - 24 + i * 15); ctx.quadraticCurveTo(x - 30, y - 35 + i * 15 + wave, x - 5, y - 25 + i * 15); ctx.stroke(); } }
    }
  }
  function drawHands(){
    if(storyOpen||paused||['wait','done'].includes(state.stage))return;
    const stage=state.stage,targets=spaTargets(state),target=targets[state.selected];
    const active=Boolean(hold),desktop=matchMedia('(pointer: fine)').matches;
    const handSize=desktop?clamp(width*.087,29,51):clamp(width*.15,34,54);
    const hand=(name,x,y,w=handSize,options={})=>drawSpaHand(ctx,hands,name,x,y,w,options);
    const isPinch=stage==='face'||stage==='fingers',twoHands=stage==='fingers';
    const opposite=x=>x<width*.42;
    const drawSqueeze=(at,progress,withdraw=0)=>{
      const pose=squeezePose(progress,twoHands),motion=reducedMotion?0:withdraw;
      const spread=pose.gap+motion*25,down=motion*17;
      // Anchor the fingertips, rather than the wrist, to the targeted pore.
      if(twoHands&&pose.frame==='pair'&&motion<.08){
        hand('pair',at.x,at.y+3,handSize*1.78,{flatten:1-.07*pose.pressure});return;
      }
      if(twoHands){
        const frame=pose.frame==='pair'?'pinch':pose.frame;
        for(const dir of [-1,1])hand(frame,at.x+dir*spread,at.y+3+down,handSize*.84,{flip:dir===1,rotation:dir*(.08+motion*.14),alpha:1-motion*.7,flatten:1-.09*pose.pressure});
      }else{
        const flip=opposite(at.x),dir=flip?1:-1;
        hand(pose.frame,at.x+dir*(spread*.45),at.y+1+down,handSize,{flip,rotation:dir*motion*.16,alpha:1-motion*.7,flatten:1-.08*pose.pressure});
      }
    };
    const retreat=reaction?.kind==='ouch'&&reaction.stage===stage&&reaction.at&&state.elapsed-reaction.born<430;
    if(retreat&&isPinch){drawSqueeze(reaction.at,.48,easePressure((state.elapsed-reaction.born)/430));return;}
    const lastPop=pops.at(-1),popAge=lastPop?state.elapsed-lastPop.born:Infinity;
    if(!active&&isPinch&&lastPop?.stage===stage&&popAge<270){drawSqueeze(lastPop,1,easePressure(Math.max(0,popAge-45)/225));return;}
    const validHold=active&&target&&!target.done&&hold.target===state.selected&&state.elapsed>=state.flinchUntil;
    const position=validHold?targetPosition(target):pointer&&pointerVisibleUntil>clockTime?pointer:null;
    if(isPinch){
      if(validHold){drawSqueeze(position,target.progress);return;}
      if(position){const i=targetAt(position),at=i>=0?targetPosition(targets[i]):position;
        hand(i>=0?'point':'hover',at.x+(opposite(at.x)?6:-6),at.y+5,handSize*.88,{flip:opposite(at.x),alpha:.92});}
      return;
    }
    let at=position;
    if(active&&hold.accessible&&!target){
      if(stage==='apply'){const cell=state.mask.find(p=>!p.painted);at=cell?{x:noseRect.x+cell.x*noseRect.w,y:noseRect.y+cell.y*noseRect.h}:null;}
      else at={x:noseRect.x+noseRect.w*.5,y:noseRect.y+noseRect.h*.55};
    }
    if(stage==='peel'){
      const side=state.peelSide||hold?.peelSide||1;
      const edge=noseRect.x+noseRect.w*(side===1?state.peel:1-state.peel);
      const lip=state.peel>.015?Math.min(noseRect.w*.64,noseRect.w*state.peel*.84+7):0;
      if(active)drawBeautyTool(ctx,beautyTools,'peel',edge-side*lip*.84,noseRect.y+noseRect.h*.42,handSize*1.3,{flip:side===-1,rotation:side*-.10});
      else if(at)hand('open',at.x,at.y,handSize*.9,{flip:opposite(at.x)});
      return;
    }
    if(!at)return;
    const flip=opposite(at.x),dir=flip?-1:1,oscillate=active&&!reducedMotion?Math.sin(clockTime*.018):0;
    if(stage==='tool'){drawBeautyTool(ctx,beautyTools,'loop',at.x,at.y,handSize*1.25,{flip,rotation:oscillate*.055});return;}
    if(stage==='fan'){drawTool(at.x,at.y,active);hand('pinch',at.x+4,at.y+41,handSize*.78,{rotation:-.1});return;}
    if(stage==='apply'){drawTool(at.x,at.y,active);hand('pinch',at.x+13,at.y+28,handSize*.75,{rotation:-.08});return;}
    if(stage==='clean'){const kind=beautyToolFor(stage,target);drawBeautyTool(ctx,beautyTools,kind,at.x+oscillate*2,at.y+1,handSize*1.25,{flip,rotation:oscillate*.06});return;}
    if(stage==='makeup'){const hovered=targetAt(at),selected=validHold?target:hovered>=0?targets[hovered]:target,kind=beautyToolFor(stage,selected),precise=['lip','gloss','freckles','liner','shadow'].includes(kind),x=at.x+oscillate*(precise?1.4:3),y=at.y+(kind==='glitter'&&active?oscillate*2:0);if(BEAUTY_TOOLS[kind].custom){hand('pinch',x+(flip?-14:14),y+24,handSize*.72,{flip,rotation:dir*.05});drawPrecisionProduct(ctx,kind,x,y,handSize*1.12,state.beautyColor.makeup,flip,oscillate*.04);}else drawBeautyTool(ctx,beautyTools,kind,x,y,handSize*(precise?1.1:kind==='highlight'?.96:1.24),{flip,rotation:dir*oscillate*(precise?.035:.085)});return;}
    if(stage==='hair'){const x=validHold?portraitRect.x+portraitRect.size*(.49+Math.sin(clockTime*.005)*.22):at.x,y=validHold?portraitRect.y+portraitRect.size*(.22+Math.cos(clockTime*.006)*.09):at.y;drawBeautyTool(ctx,beautyTools,'dye',x,y,handSize*1.36,{flip,rotation:dir*oscillate*.06});return;}
    if(stage==='care'){
      const phase=clockTime*.013,dx=active&&!reducedMotion?Math.cos(phase)*4:0,dy=active&&!reducedMotion?Math.sin(phase)*3:0;
      hand(active?'massage':'swipe',at.x+dx,at.y+dy,handSize*1.03,{flip,rotation:oscillate*.07});return;
    }
    hand('hover',at.x,at.y,handSize,{flip});
  }
    function drawBeauty(){
    if(!beauty())return;for(const [i,p]of spaTargets(state).entries()){const at=targetPosition(p),selected=i===state.selected;
      if(p.done&&!state.retouch){if(state.stage==='clean'||state.stage==='care'){ctx.fillStyle='#f6e5bb';ctx.fillRect(at.x-4,at.y,9,1);ctx.fillRect(at.x,at.y-4,1,9);}continue;}
      ctx.strokeStyle=selected?'#fff0cf':'#e6a0bb';ctx.lineWidth=1.5;ctx.setLineDash([3,4]);ctx.beginPath();ctx.arc(at.x,at.y,selected?12:7,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
      if(p.progress&&!state.retouch){ctx.strokeStyle='#c3e0ad';ctx.lineWidth=3;ctx.beginPath();ctx.arc(at.x,at.y,15,-Math.PI/2,-Math.PI/2+Math.PI*2*p.progress);ctx.stroke();}
      if(state.stage==='clean'){ctx.fillStyle='#d3b6a28f';ctx.fillRect(at.x-4,at.y-3,8,6);}
      if(state.stage==='care'&&p.progress){ctx.fillStyle=state.beautyColor.care;ctx.globalAlpha=.65;ctx.fillRect(at.x-6,at.y-4,12,8);ctx.globalAlpha=1;}
    }
  }
  function drawReceipt(){
   if(maskReceipt<=state.elapsed||!['tool','fingers'].includes(state.stage)||!speech.hidden)return;
   const w=Math.min(116,width*.42),h=48,x=8,y=height-h-8;
   roundedRect(x,y,w,h,5,'#f4e3d4ee');ctx.fillStyle='#41383f';ctx.fillRect(x+5,y+4,w-10,25);
   for(const p of state.maskPlugs)plugArt(x+7+p.x*(w-14),y+9+p.y*17,p.length*5,2);
   ctx.fillStyle='#704b61';ctx.font='bold 8px monospace';ctx.textAlign='center';ctx.fillText(state.maskPlugs.length+' de la máscara',x+w/2,y+40);
  }
  function draw(){
   if(destroyed)return;
   ctx.clearRect(0,0,width,height);drawRoom();drawPortrait();drawPores();drawMask();drawBeauty();
   for(const p of particles){ctx.globalAlpha=Math.max(0,1-p.age/p.life);if(p.kind==='heart')heart(p.x,p.y,10,p.color);else{ctx.fillStyle=p.color;ctx.fillRect(p.x-4,p.y-1,8,2);ctx.fillRect(p.x-1,p.y-4,2,8);}}
   ctx.globalAlpha=1;drawHands();drawExtrusions();
    if(pointer&&!hold){const i=targetAt(pointer);if(i>=0){const at=targetPosition(spaTargets(state)[i]);ctx.strokeStyle='#fff1d6';ctx.lineWidth=2;ctx.beginPath();ctx.arc(at.x,at.y,12,0,Math.PI*2);ctx.stroke();}}
   for(const p of pops){const t=clamp((state.elapsed-p.born)/p.life,0,1);if(t>=1||p.stage!==state.stage)continue;const rise=reducedMotion?12:12+42*t;
    plugArt(p.x+Math.sin(t*3)*9,p.y-rise,7+p.length*6,3,1-t);ctx.globalAlpha=1-t;ctx.fillStyle='#fff0cb';ctx.font='bold 12px monospace';ctx.textAlign='center';ctx.fillText('+1',p.x+18,p.y-rise-6);ctx.globalAlpha=1;}
   drawCharacterCard();drawReceipt();
  }
  function tick(now) {
    if (paused || destroyed) return;
    if(storyOpen){lastTime=now;raf=requestAnimationFrame(tick);return;}
    const elapsed = Math.min(1500, Math.max(0, now - lastTime)), visualStep = Math.min(50, elapsed);
    lastTime = now; clockTime += elapsed;
    const sounds = new Set();
    // Keep real interaction time when a browser renders slowly. Event handling
    // between bounded steps releases the gesture before another target or stage.
    for (let remaining = elapsed; remaining > 0;) {
      const dt = Math.min(50, remaining);
      if (hold && state.stage === 'fan') sounds.add('fan');
      if (hold?.accessible && state.stage === 'apply') sounds.add('brush');
      if (hold?.accessible && state.stage === 'peel') sounds.add('peel');
      stepSpa(state,dt,{held:Boolean(hold),accessible:Boolean(hold?.accessible),target:hold?.target??-1,intensity:hold?.intensity??1});
      consumeEvents();
      remaining -= dt;
    }
    for (const sound of sounds) audio.play(sound);
    for (const particle of particles) {
      const previousAge = particle.age;
      particle.age = Math.max(0, state.elapsed - particle.bornAt);
      const dt = Math.min(visualStep, Math.max(0, particle.age - previousAge));
      if (!reducedMotion) { particle.x += particle.vx * dt / 1000; particle.y += particle.vy * dt / 1000; particle.vy += dt * .04; }
    }
    particles=particles.filter(p=>p.age<p.life);pops=pops.filter(p=>state.elapsed-p.born<p.life);
    updateLabels(); draw(); raf = requestAnimationFrame(tick);
  }
  function pause() { if (destroyed) return; paused = true;dyeAll=false;root.dataset.paused = 'true'; cancelAnimationFrame(raf); releaseHold(); pointer = null; audio.setMuted(true); updateLabels(); draw(); publish(); }
  function resume() { if (destroyed || !paused) return; paused = false; started = true; root.dataset.paused = 'false'; audio.setMuted(muted); unlock(); lastTime = performance.now(); updateLabels();showChapter();if(storyOpen)storyNext.focus({preventScroll:true});else canvas.focus({preventScroll:true});raf = requestAnimationFrame(tick); publish(); }
  function restart() { if (destroyed) return; audio.setMuted(true); releaseHold(); state = createSpaSession(); state.events = [];storyOpen=false;shownChapters.clear();story.hidden=true;$('.spa-body').inert=false;dyeAll=false;clockTime = 0; pointer = null; particles=[];pops=[];reaction=null;complaintIndex=0;maskReceipt=0;renderStage=''; audio.setMuted(muted || paused); updateLabels(true); draw(); publish(); }
  function setMuted(value) { muted = Boolean(value); audio.setMuted(muted || paused); }
  function destroy() { if (destroyed) return; destroyed = true; cancelAnimationFrame(raf); releaseHold(); listeners.abort(); observer.disconnect(); audio.dispose(); root.remove(); particles = []; pointer = null; }
  const observer = new ResizeObserver(resize); observer.observe(root); observer.observe(scene);
  state.events = []; updateLabels(true); resize(); draw(); publish();
  return { pause, resume, restart, destroy, getState, setMuted };
}
