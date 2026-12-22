import * as T from "three";
import { gsap } from "gsap";
import { families, sample } from "@lib/project";
import { poseFor, frameCamera } from "./camera";
import { house, type Assembly } from "./house";
import { lights, sunPath } from "./light";
import { roomById, type State } from "./model";

function assembly(s: State): Assembly {
  const plan = s.stage===0, white = s.stage===1;
  const closed = !plan && (s.view==="general" || s.view==="front" || s.view==="exploded");
  return {
    height: s.view==="cut" ? s.cut : plan ? 1.22 : s.view==="top"?1.4:3.51,
    roof: closed?1:0, shade: closed?1:0, color:white?0:1, dress: white || s.stage===2 ? 0:1,
    garden: (plan || s.stage===3) && s.view!=="top" ? 1:0, expansion:s.view==="exploded"?1:0, rise:1, emphasis:s.focus?1:.32,
  };
}
export type Action = "stage" | "view" | "room" | "light" | "finish" | "detail" | "reset";
export function mountScene(hero: HTMLElement, initial: State, pick: (room:string)=>void, intro: boolean, onReady:()=>void) {
  const canvas = hero.querySelector<HTMLCanvasElement>("[data-veta-canvas]")!;
  const frame = hero.querySelector<HTMLElement>("[data-veta-frame]")!;
  const space = hero.querySelector<HTMLElement>("[data-window]")!;
  const note = hero.querySelector<HTMLElement>("[data-pin]")!;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const quality = matchMedia("(max-width: 700px), (pointer: coarse)").matches ? 0 :
    navigator.hardwareConcurrency < 8 || innerWidth<1200 ? 1 : 2;
  const context = canvas.getContext("webgl2",{alpha:true,antialias:true,powerPreference:"low-power"});
  if (!context) throw new Error("WebGL 2 unavailable");
  const renderer = new T.WebGLRenderer({ canvas, context, alpha:true, antialias:true });
  renderer.setClearColor(0,0);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.NeutralToneMapping;
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-10,10,10,-10,.1,100);
  const light = lights(scene,renderer,quality);
  const model = house(scene,quality);
  const ray = new T.Raycaster();
  const pointer = new T.Vector2();
  const marker = new T.Vector3();
  const events = new AbortController();
  const opt = {signal:events.signal};
  const pose = poseFor(initial), a = assembly(initial), sun = {...sunPath[initial.light]};
  let state=initial, visible=false, active=false, ready=false, disposed=false;
  let bounds = frame.getBoundingClientRect(), windowBox=space.getBoundingClientRect();
  let frameId=0, dirty=true;
  const animations = new Map<string,gsap.core.Animation>();
  function stop(name:string) {
    animations.get(name)?.kill();
    animations.delete(name);
  }
  function paint() {
    frameId=0;
    if (!active || disposed) return;
    if (dirty) {
      model.update(state,a);
      light.apply(sun);
      renderer.shadowMap.needsUpdate=true;
      dirty=false;
    }
    frameCamera(camera,pose,bounds,windowBox,a.expansion);
    renderer.render(scene,camera);
    if (!ready) { ready=true; onReady(); }
    const room = roomById(state.room);
    const hidden = state.view==="exploded" || state.view==="front" || (!state.focus && state.stage!==0);
    note.hidden=hidden;
    if (!hidden) {
      marker.set(room.cx,.32,room.cz).project(camera);
      const x=(marker.x+1)*bounds.width/2, y=(1-marker.y)*bounds.height/2;
      note.hidden = x<windowBox.left-bounds.left+28 || x>windowBox.right-bounds.left-35 || y<windowBox.top-bounds.top+36 || y>windowBox.bottom-bounds.top;
      note.style.transform=`translate3d(${x}px,${y}px,0)`;
    }
  }
  function redraw(change=true) {
    dirty ||= change;
    if (!active || disposed || frameId) return;
    if (reduced.matches) paint();
    else frameId=requestAnimationFrame(paint);
  }
  function animate(name:string, target:object, properties:object, duration:number, delay=0) {
    stop(name);
    if (!duration || reduced.matches) {
      Object.assign(target,properties);
      return;
    }
    animations.set(name,gsap.to(target,{...properties, duration,delay,ease:"power2.inOut",paused:!active,
      onUpdate:()=>redraw(name!=="camera"), onComplete:()=>{ animations.delete(name); },
    }));
  }
  function syncVisibility() {
    active=visible && !document.hidden && !disposed;
    animations.forEach(t => active?t.resume():t.pause());
    if (!active) { cancelAnimationFrame(frameId); frameId=0; }
    else resize();
  }
  function resize() {
    if (!active) return;
    bounds=frame.getBoundingClientRect();
    windowBox=space.getBoundingClientRect();
    // Preserve the full-size canvas while keeping manual zoom inside the drawing.
    const margins=[windowBox.top-bounds.top, bounds.right-windowBox.right, bounds.bottom-windowBox.bottom, windowBox.left-bounds.left];
    canvas.style.clipPath=`inset(${margins.map(value=>`${Math.max(0,value-5)}px`).join(" ")})`;
    const dpr=Math.min(devicePixelRatio,[1.25,1.5,1.75][quality],Math.sqrt(3900000/(bounds.width*bounds.height)));
    renderer.setPixelRatio(dpr);
    renderer.setSize(bounds.width,bounds.height,false);
    redraw();
  }
  function set(next: State, action: Action) {
    const previous=state;
    state=next;
    if (action==="room" || action==="view" || action==="stage" || action==="reset") {
      const p=poseFor(state);
      // Choose the shortest arc after any number of manual revolutions.
      pose.azimuth -= Math.round((pose.azimuth-p.azimuth)/(2*Math.PI))*2*Math.PI;
      animate("camera",pose,p,action==="reset"?0:.88);
      delete canvas.dataset.manual;
    }
    const target=assembly(state);
    if (action!=="light" && action!=="finish") {
      const {roof,shade,...rest}=target;
      const duration = action==="detail" || action==="reset"?0:state.view==="exploded" || previous.view==="exploded"?1.05:.73;
      animate("structure",a,rest,duration);
      animate("upper",a,{roof,shade},duration*.74,roof && !a.roof?duration*.36:0);
    }
    if (previous.light!==state.light || action==="reset") {
      animate("sun",sun,sunPath[state.light],action==="reset"?0:.64);
    }
    for (const family of families) {
      const to = model.library[state.palette[family]];
      if (previous.palette[family]!==state.palette[family] || action==="reset") {
        const from=model.library[previous.palette[family]].color;
        stop(family);
        to.color.copy(from);
        const {r,g,b}=new T.Color(sample(family,state.palette).hex);
        animate(family,to.color,{r,g,b},action==="reset"?0:.38);
      }
    }
    redraw();
  }
  function orbit(dx:number,dy:number,zoom=1) {
    stop("camera");
    canvas.dataset.manual="true";
    pose.azimuth+=dx;
    pose.altitude=T.MathUtils.clamp(pose.altitude+dy,.105,Math.PI/2);
    pose.zoom=T.MathUtils.clamp(pose.zoom*zoom,.76,1.67);
    redraw(false);
  }
  function command(name:string) {
    if (name==="reset") set(state,"reset");
    if (name==="left") orbit(.24,0);
    if (name==="right") orbit(-.24,0);
    if (name==="up") orbit(0,.13);
    if (name==="down") orbit(0,-.13);
    if (name==="in") orbit(0,0,1.14);
    if (name==="out") orbit(0,0,1/1.14);
  }
  function select(e:PointerEvent) {
    if (state.view==="exploded") return;
    const box=canvas.getBoundingClientRect();
    pointer.set(2*(e.clientX-box.left)/box.width-1,1-2*(e.clientY-box.top)/box.height);
    ray.setFromCamera(pointer,camera);
    const hits=ray.intersectObjects(model.rayTargets.filter(m=>m.visible && m.parent?.visible),false);
    for (const {object,instanceId,point} of hits) {
      if (instanceId===undefined) continue;
      if (object.parent?.name==="roof" && point.x>7.6) { pick(point.z<4?"cocina":"dormitorio"); return; }
      const room=object.userData.pieces[instanceId].room;
      if (room) { pick(room); return; }
    }
  }
  let drag: {id:number;x:number;y:number;moved:boolean}|undefined;
  canvas.addEventListener("pointerdown",e=>{
    if (!e.isPrimary || e.button!==0) return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
    canvas.setPointerCapture(e.pointerId);
  },opt);
  canvas.addEventListener("pointermove",e=>{
    if (!drag || drag.id!==e.pointerId) return;
    const dx=e.clientX-drag.x, dy=e.pointerType==="touch"?0:e.clientY-drag.y;
    if (!drag.moved && Math.hypot(dx,dy)<5) return;
    drag.moved=true; drag.x=e.clientX; drag.y=e.clientY;
    orbit(-dx*.008,dy*.006);
  },opt);
  canvas.addEventListener("pointerup",e=>{
    if (drag?.id===e.pointerId && !drag.moved) select(e);
    drag=undefined;
  },opt);
  canvas.addEventListener("lostpointercapture",()=>{drag=undefined;},opt);
  canvas.addEventListener("pointercancel",()=>{drag=undefined;},opt);
  canvas.addEventListener("keydown",e=>{
    const keys: Record<string,string> = {ArrowLeft:"left",ArrowRight:"right",ArrowUp:"up",ArrowDown:"down",Home:"reset","+":"in","=":"in","-":"out"};
    if (Object.hasOwn(keys,e.key)) { e.preventDefault(); command(keys[e.key]); }
  },opt);
  reduced.addEventListener("change",()=>{ if (reduced.matches) set(state,"reset"); },opt);
  document.addEventListener("visibilitychange",syncVisibility,opt);
  const observer=new ResizeObserver(resize);
  observer.observe(frame); observer.observe(space);
  const io = new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;syncVisibility();});
  io.observe(frame);
  renderer.shadowMap.autoUpdate=false;
  if (intro && !reduced.matches) {
    const final={...pose};
    pose.azimuth-=.29; pose.altitude+=.32;
    a.rise=.08;
    sun.x-=5;
    animate("camera",pose,final,1.18);
    animate("structure",a,{rise:1},.85);
    animate("sun",sun,sunPath[state.light],1.18);
  }
  let samplesReady=false;
  return { set, command, showSamples() {
    if (!samplesReady) { model.paintSamples(hero); samplesReady=true; }
  }, dispose() {
    disposed=true;
    cancelAnimationFrame(frameId);
    io.disconnect(); observer.disconnect(); events.abort();
    animations.forEach(t=>t.kill()); animations.clear();
    model.destroy(); light.dispose(); renderer.dispose();
    if (!context.isContextLost()) renderer.forceContextLoss();
  }};
}
