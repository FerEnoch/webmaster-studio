// The car stays in the HTML. Only the suds and the small coverage sample
// are ever painted to canvas, so the mask does not depend on photo CORS.
function foam(ctx: CanvasRenderingContext2D) {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 320;
  const paint = tile.getContext("2d")!;
  paint.fillStyle = "#a4d5eb99";
  paint.fillRect(0, 0, 320, 320);
  for (let i = 0; i < 2600; i++) {
    const r = 1 + Math.random() ** 5 * 10;
    const x = Math.random() * (320 - 2 * r) + r;
    const y = Math.random() * (320 - 2 * r) + r;
    paint.beginPath();
    paint.arc(x, y, r, 0, Math.PI * 2);
    paint.fillStyle = "#ffffff40";
    paint.fill();
    paint.strokeStyle = "#5f96b34f";
    paint.stroke();
    paint.beginPath();
    paint.arc(x, y, r * .8, Math.PI, Math.PI * 1.55);
    paint.strokeStyle = "#ffffffcc";
    paint.stroke();
  }
  const { width, height } = ctx.canvas;
  ctx.fillStyle = ctx.createPattern(tile, "repeat")!;
  ctx.fillRect(0, 0, width, height);
  // Irregular banks of foam, with runs down the glass.
  for (let i = 0; i < 78; i++) {
    const x = Math.random() * width;
    const y = Math.random() * height;
    const r = height * (.04 + Math.random() * .22);
    const cloud = ctx.createRadialGradient(x, y, 0, x, y, r);
    cloud.addColorStop(0, "#ffffff99");
    cloud.addColorStop(1, "#efffff00");
    ctx.fillStyle = cloud;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.beginPath();
    ctx.lineCap = "round";
    ctx.lineWidth = r * .08;
    ctx.strokeStyle = "#ffffff66";
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + r * .86);
    ctx.stroke();
  }
  // Thin the foam over the headlights so the shape of the car reads before the first stroke.
  const x = width * .42, y = height * .56;
  const glass = ctx.createRadialGradient(x, y, 0, x, y, height * .56);
  glass.addColorStop(0, "#0006");
  glass.addColorStop(1, "transparent");
  ctx.globalCompositeOperation = "destination-out";
  ctx.fillStyle = glass;
  ctx.fillRect(0, 0, width, height);
}

export function setupWash(root: HTMLElement, signal: AbortSignal) {
  const canvas = root.querySelector("canvas")!;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const action = root.querySelector("button")!;
  action.hidden = false;
  const status = root.querySelector<HTMLElement>('[role="status"]')!;
  const sample = document.createElement("canvas");
  sample.width = 64;
  sample.height = 44;
  const meter = sample.getContext("2d", { willReadFrequently: true })!;
  let visible = false;
  let done = false;
  let frame = 0;
  let last: { x: number; y: number } | undefined;
  let initialized = false;

  function stop() {
    last = undefined;
    cancelAnimationFrame(frame);
    frame = 0;
  }

  function setResult(clean: boolean) {
    stop();
    done = clean;
    root.classList.toggle("done", done);
    root.style.setProperty("--progress", done ? "1" : "0");
    status.textContent = done ? "Superficie limpia" : "";
    action.textContent = done ? "Volver a lavar" : "Ver el resultado";
    if (!clean) {
      // On a short screen the replay button can be visible without the canvas.
      if (!visible || document.hidden) {
        initialized = false;
        return;
      }
      ctx!.globalCompositeOperation = "source-over";
      ctx!.clearRect(0, 0, canvas.width, canvas.height);
      foam(ctx!);
    }
  }

  function resize() {
    if (!visible || document.hidden) return;
    const scale = Math.min(devicePixelRatio, 1.5, 1200 / canvas.clientWidth);
    const w = Math.round(canvas.clientWidth * scale);
    const h = Math.round(canvas.clientHeight * scale);
    if (!w || !h || (initialized && w === canvas.width && h === canvas.height)) return;
    const previous = document.createElement("canvas");
    if (initialized && !done) {
      previous.width = canvas.width;
      previous.height = canvas.height;
      previous.getContext("2d")!.drawImage(canvas, 0, 0);
    }
    canvas.width = w;
    canvas.height = h;
    last = undefined;
    if (!initialized) {
      if (!done) setResult(false);
      initialized = true;
    } else if (!done) ctx!.drawImage(previous, 0, 0, w, h);
  }

  function measure() {
    frame = 0;
    meter.clearRect(0, 0, sample.width, sample.height);
    meter.drawImage(canvas, 0, 0, sample.width, sample.height);
    const pixels = meter.getImageData(0, 0, sample.width, sample.height).data;
    let clean = 0;
    for (let i = 3; i < pixels.length; i += 4) if (pixels[i] < 80) clean++;
    const progress = clean / (sample.width * sample.height * .55);
    if (progress >= 1) setResult(true);
    else root.style.setProperty("--progress", String(progress));
  }

  const brush = document.createElement("canvas");
  brush.width = brush.height = 128;
  const tip = brush.getContext("2d")!;
  const edge = tip.createRadialGradient(64, 64, 41, 64, 64, 64);
  edge.addColorStop(0, "#000");
  edge.addColorStop(1, "transparent");
  tip.fillStyle = edge;
  tip.fillRect(0, 0, 128, 128);

  function wipe(event: PointerEvent) {
    if (!visible || !initialized || done || document.hidden || !event.isPrimary) return;
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * canvas.width / rect.width;
    const y = (event.clientY - rect.top) * canvas.height / rect.height;
    const radius = canvas.height * .145;
    const start = last ?? { x, y };
    const dx = x - start.x, dy = y - start.y;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (radius * .3)));
    ctx!.globalCompositeOperation = "destination-out";
    for (let i = 1; i <= steps; i++) {
      ctx!.drawImage(brush, start.x + dx * i / steps - radius, start.y + dy * i / steps - radius, 2 * radius, 2 * radius);
    }
    last = { x, y };
    if (!frame) frame = requestAnimationFrame(measure);
  }

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) resize();
    else stop();
  });
  const size = new ResizeObserver(resize);
  observer.observe(canvas);
  size.observe(canvas);
  document.addEventListener("visibilitychange", () => document.hidden ? stop() : resize(), { signal });
  action.addEventListener("click", () => setResult(!done), { signal });
  canvas.addEventListener("pointerdown", wipe, { signal });
  canvas.addEventListener("pointermove", wipe, { signal });
  for (const type of ["pointerleave", "pointerup", "pointercancel"]) {
    canvas.addEventListener(type, () => { last = undefined; }, { signal });
  }
  signal.addEventListener("abort", () => {
    stop();
    size.disconnect();
    observer.disconnect();
  });
}
