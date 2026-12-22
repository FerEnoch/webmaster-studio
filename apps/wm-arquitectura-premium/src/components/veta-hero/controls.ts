import { defaults, families, finishes, readReference, remember, sample, type Family, type Palette } from "@lib/project";
import { layers, roomById, rooms, stages, type Layer, type State, type View } from "./model";
import type { Action, mountScene } from "./scene";

let introduced = false;

export function boot() {
  const root = document.querySelector<HTMLElement>("[data-veta-hero]");
  if (!root || root.dataset.vetaBooted) return;
  const hero = root;
  hero.dataset.vetaBooted = "true";
  const one = <E extends HTMLElement = HTMLElement>(selector: string) => hero.querySelector<E>(selector)!;
  const all = (selector:string) => Array.from(hero.querySelectorAll<HTMLElement>(selector));
  const canvas=one<HTMLCanvasElement>("[data-veta-canvas]");
  const eventScope = new AbortController();
  const {signal} = eventScope;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const reference=readReference(rooms.map(r=>r.id));
  const linkedRoom=rooms.find(room=>location.hash===`#plan-${room.id}`);
  let state:State = {
    stage:0,view:"general",room:linkedRoom?.id ?? reference?.room ?? "estar", focus:false,layer:null,cut:1.65,
    palette:reference?.palette ?? {...defaults}, light:reference?.light ?? 2,
  };
  let api:ReturnType<typeof mountScene> | undefined;
  let tool="", family:Family="facade", snapshot:Palette|undefined, draft=state.palette, variant="B";
  let wheelDistance=0, lastWheel=0, holdUntil=0, touched=false;
  function save() {
    remember({model:"patio-v1",room:state.room,light:state.light,palette:state.palette});
  }
  function pressed(selector:string, attr:string, id:string) {
    all(selector).forEach(el=>el.setAttribute("aria-pressed",String(el.getAttribute(attr)===id)));
  }
  function reflect() {
    const {stage,view,layer,room,light,palette}=state;
    const current=stages[stage];
    hero.dataset.vetaCurrent=current.id;
    hero.dataset.vetaCurrentRoom=room;
    hero.dataset.view=view;
    hero.dataset.tool=tool;
    pressed("[data-veta-stage]","data-veta-stage",current.id);
    pressed("[data-veta-room-btn]","data-veta-room-btn",room);
    pressed("[data-space]","data-space",room);
    pressed("[data-select]","data-select",room);
    pressed("[data-view]","data-view",view);
    pressed("[data-layer]","data-layer",layer??"");
    pressed("[data-light]","data-light",String(light));
    pressed("[data-family]","data-family",family);
    pressed("[data-variant]","data-variant",variant);
    all("[data-sun]").forEach(el=>el.dataset.active=String(el.dataset.sun===String(light)));
    one("[data-top]").setAttribute("aria-pressed",String(view==="top"));
    const status=one("[data-veta-status]");
    const description=`Etapa ${stage+1} de 4 · ${current.name}`;
    if (description!==status.textContent) status.textContent=description;
    one("[data-veta-caption-title]").textContent=current.title;
    one("[data-pin]").dataset.label=`${roomById(room).nombre} · ${roomById(room).m2} m²`;
    canvas.setAttribute("aria-label",`Casa Patio en 3D · ${current.name}. Ambiente: ${roomById(room).nombre}.`);
    all("[data-veta-panel]").forEach(el=>{
      const active=el.dataset.vetaPanel===current.id;
      el.parentElement!.hidden=!active;
      if (active && el.parentElement!.previousElementSibling) one("[data-veta-panels]").prepend(el.parentElement!);
    });
    all("[data-veta-room-info]").forEach(el=>el.hidden=el.dataset.vetaRoomInfo!==room);
    all("[data-vt-plan]").forEach(el=>{
      const active=el.dataset.vtPlan===room;
      el.dataset.active=String(active);
      if (active) el.setAttribute("aria-current","true"); else el.removeAttribute("aria-current");
      el.querySelector("div")!.hidden=!active;
    });
    all("[data-tool]").filter(el=>el.tagName==="BUTTON").forEach(el=>el.setAttribute("aria-expanded",String(el.dataset.tool===tool)));
    one(".options").hidden=!tool;
    all("[data-tool-panel]").forEach(el=>el.hidden=el.dataset.toolPanel!==tool);
    one("[data-layers]").hidden=view!=="exploded";
    one("[data-layer-copy]").textContent=layers.find(l=>l[0]===layer)?.[2] ?? "Las guías indican cómo se ensamblan las piezas.";
    one("[data-cut-label]").hidden=view!=="cut";
    const height=`${state.cut.toFixed(2).replace(".",",")} m`;
    one("[data-cut-value]").textContent=height;
    one("[data-cut]").setAttribute("aria-valuetext",height);
    one("[data-view-hint]").hidden=["cut","exploded"].includes(view);
    all("[data-samples]").forEach(el=>el.hidden=el.dataset.samples!==family);
    all("[data-finish]").forEach(el=>el.setAttribute("aria-pressed",String(el.dataset.finish===palette[family])));
    all("[data-variant]").forEach(el=>el.hidden=!snapshot);
    one("[data-save]").textContent=snapshot?"Actualizar A":"Guardar A";
    const changes=families.filter(f=>snapshot && snapshot[f]!==draft[f]).map(f=>finishes[f].label);
    one("[data-difference]").textContent=!snapshot ? "Guardar A permite comparar esta combinación con otra. Los acabados no modifican los honorarios." :
      changes.length?`Cambios entre A y B: ${changes.join(", ")}. La consulta incluye la opción ${variant}.`:"A y B tienen los mismos acabados. Elegir otra muestra modifica B.";
    const poster=one("[data-veta-poster]");
    poster.style.setProperty("--interior",stage<2?"#f7f4ed":sample("floor",palette).hex);
    poster.style.setProperty("--perimeter",stage<2?"#354238":sample("frame",palette).hex);
    poster.style.setProperty("--cladding",sample("facade",palette).hex);
    poster.style.setProperty("--ceiling",sample("roof",palette).hex);
  }
  function change(patch:Partial<State>, action:Action) {
    touched=true;
    state={...state,...patch};
    if (state.view!=="exploded") state.layer=null;
    reflect();
    api?.set(state,action);
    save();
  }
  function stageAt(stage:number,wheel=false) {
    tool="";
    holdUntil=wheel && stage===3 && !reduced.matches ? performance.now()+2100:0;
    change({stage,view:stage===2?"cut":"general",focus:false},"stage");
  }
  function select(room:string) {
    if (!rooms.some(r=>r.id===room)) return;
    const view=state.view==="top" || state.stage===0?state.view:room==="patio" && state.stage===3?"general":"open";
    change({room,view,focus:true},"room");
  }
  function viewAt(view:View) {
    const built = view==="exploded" || view==="front" || (state.stage===0 && (view==="open" || view==="general" && state.view!=="top"));
    change({view,stage:built?3:state.stage===0 && view==="cut"?2:state.stage,focus:false,layer:null},"view");
  }
  function chooseFamily(id: Family) {
    family=id;
    const view=id==="floor"?"cut":"general";
    if (!api) {
      const stage=id==="floor" || id==="frame"?2:3;
      change({stage,view:"top",focus:false},"stage");
    } else if (api && (state.view!==view || state.stage<2 || state.focus)) {
      change({stage:Math.max(2,state.stage),view,focus:false},"view");
    } else reflect();
  }
  function closeTool() {
    const previous=tool;
    tool="";
    reflect();
    if (previous) one(`button[data-tool="${previous}"]`).focus({preventScroll:true});
  }
  hero.addEventListener("click",e=>{
    const el=(e.target as Element).closest<HTMLElement>("button, a, [data-space]");
    if (!el) return;
    const d=el.dataset;
    if (d.vetaStage) stageAt(stages.findIndex(s=>s.id===d.vetaStage));
    const room=d.space ?? d.vetaRoomBtn ?? d.select ?? d.focus;
    if (room) select(room);
    if (d.camera) api?.command(d.camera);
    if (d.top!==undefined) viewAt(state.view==="top"?"general":"top");
    if (d.close!==undefined) closeTool();
    if (d.tool) {
      if (tool===d.tool) return closeTool();
      tool=d.tool;
      if (tool==="palette") { api?.showSamples(); chooseFamily(family); }
      else if (tool==="sun" && state.stage===0) change({stage:3,view:"general",focus:false},"stage");
      else reflect();
    }
    if (d.view) viewAt(d.view as View);
    if (d.layer) change({layer:state.layer===d.layer?null:d.layer as Layer},"detail");
    if (d.light) change({light:Number(d.light)},"light");
    if (d.family) chooseFamily(d.family as Family);
    if (d.finish || d.default!==undefined) {
      draft=d.finish ? {...draft,[family]:d.finish} : {...defaults};
      variant="B";
      change({palette:draft},"finish");
    }
    if (d.save!==undefined) { snapshot={...state.palette}; draft={...snapshot}; variant="B"; reflect(); }
    if (d.variant && snapshot) {
      variant=d.variant;
      change({palette:variant==="A"?snapshot:draft},"finish");
    }
  },{signal});
  document.querySelectorAll("[data-inquire]").forEach(el=>el.addEventListener("click",save,{signal}));
  window.addEventListener("hashchange",()=>{
    const linked=rooms.find(room=>location.hash===`#plan-${room.id}`);
    if (linked && linked.id!==state.room) select(linked.id);
  },{signal});
  one<HTMLInputElement>("[data-cut]").addEventListener("input",e=>{
    change({cut:Number((e.target as HTMLInputElement).value)/100},"detail");
  },{signal});
  hero.addEventListener("keydown",e=>{
    if (e.key==="Escape" && tool) { closeTool(); return; }
    const el=e.target as HTMLElement;
    if (el.hasAttribute("data-space") && ["Enter"," "].includes(e.key)) {
      e.preventDefault(); select(el.dataset.space!); return;
    }
    const group=el.closest("[role=group]");
    if (!group || el.tagName!=="BUTTON") return;
    const buttons=Array.from(group.querySelectorAll("button"));
    const index=buttons.indexOf(el as HTMLButtonElement);
    const next=({"ArrowRight":index+1,"ArrowLeft":index-1,"ArrowDown":index+1,"ArrowUp":index-1,"Home":0,"End":buttons.length-1} as Record<string,number>)[e.key];
    if (next===undefined) return;
    e.preventDefault();
    const button=buttons[(next+buttons.length)%buttons.length];
    button.focus({preventScroll:true}); button.click();
  },{signal});
  canvas.addEventListener("wheel",e=>{
    if (!e.cancelable || e.ctrlKey || Math.abs(e.deltaY)<=Math.abs(e.deltaX)) return;
    const box=one("[data-window]").getBoundingClientRect();
    if (e.clientX<box.left || e.clientX>=box.right || e.clientY<box.top || e.clientY>=box.bottom) return;
    const dir=Math.sign(e.deltaY);
    if (!stages[state.stage+dir]) {
      wheelDistance=0;
      if (dir>0 && performance.now()<holdUntil) e.preventDefault();
      return;
    }
    e.preventDefault();
    if (e.timeStamp-lastWheel>180 || dir!==Math.sign(wheelDistance)) wheelDistance=0;
    lastWheel=e.timeStamp;
    wheelDistance+=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?box.height:1);
    if (Math.abs(wheelDistance)>=100) { wheelDistance=0; stageAt(state.stage+dir,true); }
  },{signal,passive:false});
  reflect();
  let generation=0;
  function fallback() {
    generation++;
    api?.dispose(); api=undefined;
    hero.dataset.vetaFallback="true";
    delete hero.dataset.vetaReady;
    canvas.hidden=true;
    one("[data-pin]").hidden=true;
    one("[data-veta-controls]").hidden=true;
    one("[data-veta-poster]").hidden=false;
    if (tool!=="palette") { tool=""; reflect(); }
  }
  async function mount() {
    const version=++generation;
    try {
      const {mountScene}=await import("./scene");
      if (signal.aborted || version!==generation) return;
      api=mountScene(hero,state,select,!introduced && !touched,()=>{
        introduced=true;
        if(tool==="palette") api?.showSamples();
        canvas.hidden=false;
        one("[data-veta-controls]").hidden=false;
        one("[data-veta-poster]").hidden=true;
        delete hero.dataset.vetaFallback;
        hero.dataset.vetaReady="true";
      });
    } catch { if (!signal.aborted && version===generation) fallback(); }
  }
  canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();fallback();},{signal});
  canvas.addEventListener("webglcontextrestored",mount,{signal});
  const io=new IntersectionObserver(([entry])=>{
    if (entry.isIntersecting) { io.disconnect(); void mount(); }
  },{rootMargin:"240px"});
  io.observe(one("[data-veta-frame]"));
  document.addEventListener("astro:before-swap",()=>{
    eventScope.abort(); io.disconnect(); api?.dispose();
  },{once:true});
}
