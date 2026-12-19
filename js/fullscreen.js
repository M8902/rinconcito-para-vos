// Native fullscreen for the game only. The layout fallback remains available
// on browsers that do not expose element fullscreen.
export function createGameFullscreen({ element, button, onLayout = () => {}, onExit = () => {}, onUnavailable = () => {} }) {
  const doc = element.ownerDocument || document;
  let mode = 'off', wanted = false, pending = false, disposed = false, generation = 0, suppressExit = false;
  const activeElement = () => doc.fullscreenElement || doc.webkitFullscreenElement || null;
  const request = element.requestFullscreen || element.webkitRequestFullscreen;
  const nativeExit = async () => {
    const exit = doc.exitFullscreen || doc.webkitExitFullscreen;
    if (exit) await exit.call(doc);
  };
  function render() {
    const active = mode !== 'off';
    element.dataset.fullscreen = mode;
    button.disabled = pending;
    button.setAttribute('aria-pressed', String(active));
    const label = mode === 'native' ? 'Salir de pantalla completa' : mode === 'fallback' ? 'Salir de vista ampliada' : 'Pantalla completa';
    button.setAttribute('aria-label', label);
    button.title = `${label} · F`;
    onLayout(active, mode === 'native');
  }
  function sync() {
    if (disposed) return;
    const native = activeElement() === element;
    const previouslyNative = mode === 'native';
    if (native && !wanted) { void nativeExit().catch(() => {}); return; }
    if (native) mode = 'native';
    else if (previouslyNative) { mode = 'off'; wanted = false; }
    render();
    if (previouslyNative && !native) {
      const shouldPause = !suppressExit;
      suppressExit = false;
      if (shouldPause) onExit();
    }
  }
  async function enter() {
    if (disposed || pending || mode === 'native') return;
    wanted = true; suppressExit = false;
    const token = ++generation;
    if (!request) {
      mode = 'fallback'; render();
      onUnavailable('Este navegador no permite pantalla completa para juegos. Activé la vista ampliada.');
      return;
    }
    pending = true; render();
    try {
      // Must stay in the original click handler's user activation.
      const result = element.requestFullscreen
        ? request.call(element, { navigationUI: 'hide' })
        : request.call(element);
      await result;
      if (disposed || token !== generation || !wanted) {
        if (activeElement() === element) await nativeExit();
        return;
      }
      sync();
    } catch {
      if (!disposed && token === generation && wanted) {
        mode = 'fallback'; render();
        onUnavailable('No se pudo activar la pantalla completa. Quedó la vista ampliada; podés salir y volver a intentarlo.');
      }
    } finally {
      pending = false;
      if (!disposed) render();
    }
  }
  async function exit() {
    if (disposed) return;
    ++generation; wanted = false; suppressExit = true;
    try {
      if (activeElement() === element) await nativeExit();
      if (disposed) return;
      mode = 'off'; render();
    } catch {
      if (disposed) return;
      suppressExit = false;
      if (activeElement() === element) { wanted = true; mode = 'native'; render(); onUnavailable('Presioná Escape para salir de pantalla completa.'); }
    }
  }
  function toggle() { return mode !== 'off' ? exit() : enter(); }
  function destroy() {
    if (disposed) return;
    void exit(); disposed = true; ++generation;
    doc.removeEventListener('fullscreenchange', sync);
    doc.removeEventListener('webkitfullscreenchange', sync);
  }
  doc.addEventListener('fullscreenchange', sync);
  doc.addEventListener('webkitfullscreenchange', sync);
  render();
  return { toggle, exit, getState: () => ({ mode, pending }), destroy };
}
