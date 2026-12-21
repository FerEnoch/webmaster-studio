export function initEnfoqueCanvas(section: HTMLElement) {
  const band = section.querySelector<HTMLElement>(".video-band");
  const video = band?.querySelector("video");
  if (!band || !video || typeof IntersectionObserver !== "function" ||
      typeof video.requestVideoFrameCallback !== "function" ||
      typeof video.cancelVideoFrameCallback !== "function") return;

  // Match the homepage's 900px breakpoint, without opting in touch-only devices.
  const desktop = matchMedia("(width > 900px) and (any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)");
  let inView = false;
  let failed = false;
  let frameId: number | undefined;
  let generation = 0;
  let context: CanvasRenderingContext2D | undefined;

  // The homepage still owns video.play(), pause() and the native poster.
  const canRender = () => !failed && desktop.matches && inView &&
    document.visibilityState === "visible" && !video.paused && !video.error;

  function stopRendering() {
    band!.classList.remove("is-canvas-active");
    context?.canvas.remove();
    if (frameId === undefined) return;
    const pending = frameId;
    frameId = undefined;
    generation++;
    try {
      video!.cancelVideoFrameCallback(pending);
    } catch {
      failed = true;
    }
  }

  function fallBack() {
    failed = true;
    stopRendering();
    context = undefined;
  }

  function drawFrame() {
    const { videoWidth: width, videoHeight: height } = video!;
    if (!width || !height) return;
    if (!context) {
      const canvas = document.createElement("canvas");
      canvas.className = "enfoque-frame";
      canvas.width = width;
      canvas.height = height;
      const drawContext = canvas.getContext("2d", { alpha: false });
      if (!drawContext) {
        fallBack();
        return;
      }
      canvas.addEventListener("contextlost", fallBack, { once: true });
      context = drawContext;
    }
    const { canvas } = context;
    // Keep the source aspect ratio; CSS handles the same cover crop as video,
    // including on resize, without layout reads or per-frame reallocations.
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    if (context.isContextLost?.()) {
      fallBack();
      return;
    }
    context.drawImage(video!, 0, 0, width, height);
    if (!canvas.isConnected) {
      // Nothing takes the place of the native video until a draw has succeeded.
      video!.after(canvas);
      band!.classList.add("is-canvas-active");
    }
  }

  function scheduleFrame() {
    if (frameId !== undefined || !canRender()) return;
    const requestedGeneration = generation;
    try {
      frameId = video!.requestVideoFrameCallback(() => {
        if (requestedGeneration !== generation) return;
        frameId = undefined;
        if (!canRender()) {
          stopRendering();
          return;
        }
        try {
          drawFrame();
        } catch {
          fallBack();
        }
        scheduleFrame();
      });
    } catch {
      fallBack();
    }
  }

  function syncRenderer() {
    if (canRender()) scheduleFrame();
    else stopRendering();
  }

  const viewport = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    syncRenderer();
  });
  viewport.observe(section);
  desktop.addEventListener("change", syncRenderer);
  document.addEventListener("visibilitychange", syncRenderer);
  video.addEventListener("playing", syncRenderer);
  video.addEventListener("pause", syncRenderer);
  video.addEventListener("emptied", stopRendering);
  video.addEventListener("error", stopRendering);
}
