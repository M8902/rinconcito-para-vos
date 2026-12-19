export const GAME_NAMES = Object.freeze({
  grab: 'Mano larga simulator',
  shoot: 'Caga a tiros al novio',
  buddy: 'Desquitate con el novio',
  cats: 'Acaricia al gatito',
  platform: 'Plataformero 2D',
  spa: 'Sacale los puntos negros'
});

const PREFIX = 'rinconcito-record-v1:';
const memory = new Map();
const PROFILE_NAMES = Object.freeze({ dante: 'Dante', ella: 'Ella' });

function validGame(gameId) {
  if (!Object.hasOwn(GAME_NAMES, gameId)) throw new TypeError('Juego desconocido');
}
function recordKey(gameId, profile) {
  validGame(gameId);
  if (!Object.hasOwn(PROFILE_NAMES, profile)) throw new TypeError('Personaje desconocido');
  return `${profile}:${gameId}`;
}
function integer(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(Number.MAX_SAFE_INTEGER, Math.max(0, Math.floor(number))) : fallback;
}
function cleanRecord(record) {
  return { score: integer(record?.score), level: Math.max(1, integer(record?.level, 1)) };
}
export function getRecord(gameId, profile = 'dante') {
  const key = recordKey(gameId, profile);
  try {
    const saved = globalThis.localStorage?.getItem(PREFIX + key);
    if (saved) {
      const record = cleanRecord(JSON.parse(saved));
      memory.set(key, record);
      return { ...record };
    }
  } catch { /* Se conserva la partida aunque el navegador no permita guardar. */ }
  return { ...(memory.get(key) || { score: 0, level: 1 }) };
}
export function recordResult(gameId, state, profile = 'dante') {
  const key = recordKey(gameId, profile);
  const previous = getRecord(gameId, profile);
  const candidate = cleanRecord({ score: state?.total, level: state?.level });
  const improved = candidate.score > previous.score ||
    (candidate.score === previous.score && candidate.level > previous.level);
  if (!improved) return previous;
  memory.set(key, candidate);
  try { globalThis.localStorage?.setItem(PREFIX + key, JSON.stringify(candidate)); } catch { }
  return { ...candidate };
}
export function getShareMessage(gameId, record, profile = 'dante') {
  recordKey(gameId, profile);
  const clean = cleanRecord(record ?? getRecord(gameId, profile));
  const characters = gameId === 'platform' ? 'Jugando con Dante y Ella' : `Jugando como ${PROFILE_NAMES[profile]}`;
  return `Llegué a ${clean.score} puntos en ${GAME_NAMES[gameId]} y alcancé el nivel ${clean.level} 😎 ${characters}. ¡Este es mi récord, Dante!`;
}
export function getShareURL(gameId, record, profile = 'dante') {
  return `https://wa.me/?text=${encodeURIComponent(getShareMessage(gameId, record, profile))}`;
}
export function getLevelConfig(level) {
  const n = Math.max(1, integer(level, 1));
  return { level: n, target: n * 10, mapSize: n <= 3 ? 8 : n <= 5 ? 10 : 12 };
}

