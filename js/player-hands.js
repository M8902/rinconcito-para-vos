const ASSETS = new URL('../assets/', import.meta.url);
const SOURCES = {
  dante: {
    sheet: 'controles_dante', file: 'controles-dante-8bit.png',
    frames: {
      mano_reposo: { x: 161, y: 168, w: 401, h: 385 },
      mano_agarrando: { x: 788, y: 193, w: 363, h: 360 },
      pistola_reposo: { x: 240, y: 780, w: 322, h: 400 },
      pistola_disparo: { x: 750, y: 663, w: 406, h: 517 }
    }
  },
  ella: {
    sheet: 'controles', file: 'controles-ella-8bit.png',
    frames: {
      mano_reposo: { x: 161, y: 140, w: 396, h: 413 },
      mano_agarrando: { x: 785, y: 182, w: 377, h: 371 },
      pistola_reposo: { x: 223, y: 768, w: 334, h: 412 },
      pistola_disparo: { x: 718, y: 664, w: 441, h: 516 }
    }
  }
};
const pending = new Map();
let atlasPromise;

function readAtlas() {
  atlasPromise ??= fetch(new URL('atlas.json', ASSETS), { cache: 'no-cache' })
    .then(response => response.ok ? response.json() : null).catch(() => null);
  return atlasPromise;
}

function imageAt(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('No se pudo cargar la imagen de la mano.'));
    image.src = url.href;
  });
}

function validFrame(frame, image) {
  return frame && ['x', 'y', 'w', 'h'].every(key => Number.isFinite(frame[key])) &&
    frame.w > 0 && frame.h > 0 && frame.x >= 0 && frame.y >= 0 &&
    frame.x + frame.w <= image.naturalWidth && frame.y + frame.h <= image.naturalHeight;
}

// These are crops of the supplied personal sprite sheets, never drawn substitutes.
export function loadPlayerHands(profile = 'dante', suppliedAtlas = null) {
  const id = profile === 'ella' ? 'ella' : 'dante';
  if (pending.has(id)) return pending.get(id);
  const task = (async () => {
    const source = SOURCES[id];
    const atlas = suppliedAtlas || await readAtlas();
    const sheet = atlas?.sheets?.[source.sheet];
    const url = new URL(source.file, ASSETS);
    url.searchParams.set('v', 'personal-hands-2');
    let image;
    try { image = await imageAt(url); }
    catch {
      url.searchParams.set('retry', String(Date.now()));
      try { image = await imageAt(url); }
      catch { throw new Error(`No se pudieron cargar las manos de ${id === 'ella' ? 'Ella' : 'Dante'}. Volvé a intentar la partida.`); }
    }
    const frames = {};
    for (const [name, original] of Object.entries(source.frames)) {
      const proposed = sheet?.frames?.[name]?.frame;
      const frame = validFrame(proposed, image) ? proposed : original;
      if (!validFrame(frame, image)) throw new Error('La hoja de manos no coincide con sus recortes. Volvé a cargar el sitio.');
      const canvas = document.createElement('canvas');
      canvas.width = frame.w; canvas.height = frame.h;
      const context = canvas.getContext('2d', { willReadFrequently: true });
      context.imageSmoothingEnabled = false;
      context.drawImage(image, frame.x, frame.y, frame.w, frame.h, 0, 0, frame.w, frame.h);
      const pixels = context.getImageData(0, 0, frame.w, frame.h);
      for (let i = 3; i < pixels.data.length; i += 4) pixels.data[i] = pixels.data[i] < 128 ? 0 : 255;
      context.putImageData(pixels, 0, 0);
      frames[name] = { image: canvas, w: frame.w, h: frame.h, key: `${id}/${name}`, sourceFrame: { ...frame } };
    }
    return { profile: id, source: source.file, sheet: source.sheet, frames };
  })().catch(error => { pending.delete(id); throw error; });
  pending.set(id, task);
  return task;
}
