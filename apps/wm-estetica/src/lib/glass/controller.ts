type Scene = ReturnType<typeof import("./scene").createScene>;

export function mountGlass(hero: HTMLElement) {
  const art = hero.querySelector<HTMLElement>(".sculpture")!;
  const canvas = art.querySelector("canvas")!;
  const pause = hero.querySelector<HTMLButtonElement>("[data-motion]")!;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const abort = new AbortController();
  const { signal } = abort;
  let scene: Scene | undefined;
  let gl: WebGL2RenderingContext | null = null;
  let visible = false;
  let paused = false;
  let frame = 0;
  let last = 0;
  let generation = 0;
  let started = false;
  let pending = 0;

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
  }
  function fallback() {
    generation++;
    clearTimeout(pending);
    stop();
    art.dataset.render = "poster";
    pause.hidden = true;
    scene?.destroy();
    scene = undefined;
  }
  function render(now: number) {
    if (!scene || !visible || document.hidden) return;
    const still = reduce.matches || paused;
    const delta = now - last;
    if (!last || still || delta >= scene.interval - 1) {
      try {
        if (!scene.draw(last ? Math.min(delta / 1000, 0.09) : 0, still)) return fallback();
        if (art.dataset.render !== "glass") art.dataset.render = "glass";
        if (pause.hidden !== reduce.matches) pause.hidden = reduce.matches;
      } catch {
        return fallback();
      }
      last = now;
    }
    if (!still) frame = requestAnimationFrame(render);
  }
  function refresh() {
    clearTimeout(pending);
    stop();
    if (!visible || document.hidden || signal.aborted) return;
    // Keep the poster on screen for brief visits. Let the first paint and
    // navigation settle before allocating a context and requesting Three.js.
    if (!started) pending = window.setTimeout(init, 350);
    else if (scene) frame = requestAnimationFrame(render);
  }
  async function init() {
    if (signal.aborted || !visible || document.hidden) return;
    const current = ++generation;
    started = true;
    try {
      gl = canvas.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "low-power" });
      if (!gl) return fallback();
      const { createScene } = await import("./scene");
      if (signal.aborted || current !== generation) return;
      scene = createScene(canvas, gl, hero);
      scene.resize();
      refresh();
    } catch {
      fallback();
    }
  }
  const view = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && entry.intersectionRatio > 0;
    refresh();
  }, { threshold: [0, .01] });
  const resize = new ResizeObserver(() => {
    scene?.resize();
    refresh();
  });
  view.observe(art);
  resize.observe(art);
  canvas.addEventListener("webglcontextlost", event => {
    event.preventDefault();
    fallback();
  }, { signal });
  canvas.addEventListener("webglcontextrestored", () => {
    started = false;
    refresh();
  }, { signal });
  document.addEventListener("visibilitychange", refresh, { signal });
  reduce.addEventListener("change", refresh, { signal });
  hero.addEventListener("pointermove", event => {
    if (event.pointerType !== "mouse" || !scene || !visible || reduce.matches || paused) return;
    scene.pointer.x = event.clientX / innerWidth * 2 - 1;
    scene.pointer.y = event.clientY / innerHeight * 2 - 1;
  }, { signal });
  hero.addEventListener("pointerleave", () => {
    if (scene) scene.pointer.x = scene.pointer.y = 0;
  }, { signal });
  pause.addEventListener("click", () => {
    paused = !paused;
    pause.setAttribute("aria-label", paused ? "Reanudar movimiento" : "Pausar movimiento");
    pause.dataset.paused = String(paused);
    if (paused) stop();
    else refresh();
  }, { signal });
  const controls = hero.querySelectorAll<HTMLButtonElement>("[data-light]");
  controls.forEach(control => control.addEventListener("click", () => {
    hero.dataset.tone = control.dataset.light;
    controls.forEach(item => item.setAttribute("aria-pressed", String(item === control)));
    if (paused || reduce.matches) refresh();
  }, { signal }));
  return () => {
    abort.abort();
    view.disconnect();
    resize.disconnect();
    fallback();
    if (gl && !gl.isContextLost()) gl.getExtension("WEBGL_lose_context")?.loseContext();
  };
}
