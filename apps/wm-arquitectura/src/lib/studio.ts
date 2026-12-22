import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { compare, paper, processDrawing, reduced } from "./drawing";
import { archive, gallery } from "./archive";

gsap.registerPlugin(ScrollTrigger);

function navigation(signal: AbortSignal) {
  const menu = document.querySelector<HTMLElement>("#menu")!;
  const toggle = document.querySelector<HTMLButtonElement>(".menu-button")!;
  const open = (value: boolean) => {
    menu.dataset.open = String(value);
    toggle.setAttribute("aria-expanded", String(value));
    toggle.setAttribute("aria-label", value ? "Cerrar menú" : "Abrir menu");
  };
  toggle.addEventListener("click", () => open(menu.dataset.open !== "true"), { signal });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && menu.dataset.open === "true") {
      open(false);
      toggle.focus();
    }
  }, { signal });
  document.addEventListener("click", e => {
    if (!toggle.contains(e.target as Node)) open(false);
  }, { signal });
  document.addEventListener("focusin", e => {
    if (!(e.target as Element).closest(".site-head")) open(false);
  }, { signal });
  matchMedia("(min-width: 901px)").addEventListener("change", () => open(false), { signal });
  document.querySelector("[data-clear]")?.addEventListener("click", e => {
    document.dispatchEvent(new Event("trazo:reset"));
    (e.currentTarget as HTMLElement).nextElementSibling!.textContent = "Simulación borrada en este dispositivo.";
  }, { signal });
}

function messages(form: HTMLFormElement, signal: AbortSignal) {
  const topic = form.querySelector<HTMLSelectElement>("[data-topic]")!;
  const channel = form.querySelector("select")!;
  const reply = form.querySelector<HTMLElement>("[role=status]")!;
  form.addEventListener("submit", event => {
    event.preventDefault();
    reply.textContent = `${channel.value} · ${topic.selectedOptions[0].dataset.answer} No se envió ningún mensaje.`;
  }, { signal });
  form.addEventListener("change", () => { reply.textContent = ""; }, { signal });
  document.addEventListener("trazo:reset", () => { form.reset(); reply.textContent = ""; }, { signal });
}

function activity(node: HTMLElement, signal: AbortSignal) {
  const { min, max, interval } = node.dataset;
  const value = node.querySelector<HTMLElement>("[data-wm-live-value]")!;
  let timer: number | undefined;
  const observer = new IntersectionObserver(([entry]) => {
    clearInterval(timer);
    if (!entry.isIntersecting || reduced()) return;
    timer = window.setInterval(() => {
      if (document.hidden || reduced()) return;
      const delta = Math.random() > .5 ? 1 : -1;
      value.textContent = String(Math.min(Number(max), Math.max(Number(min), Number(value.textContent) + delta)));
    }, Number(interval));
  });
  observer.observe(node);
  signal.addEventListener("abort", () => { observer.disconnect(); clearInterval(timer); }, { once: true });
}

function materials(root: HTMLElement, signal: AbortSignal) {
  const buttons = root.querySelectorAll<HTMLButtonElement>("[data-sample]");
  const figures = root.querySelectorAll<HTMLElement>("[data-material]");
  let change: gsap.core.Tween | undefined;
  figures.forEach((fig, i) => { fig.hidden = i !== 0; });
  root.toggleAttribute("data-ready", true);
  buttons.forEach((button, index) => button.addEventListener("click", () => {
    change?.progress(1).kill();
    buttons.forEach((item, i) => item.setAttribute("aria-pressed", String(i === index)));
    figures.forEach((fig, i) => { fig.hidden = i !== index; });
    if (!reduced()) change = gsap.from(figures[index].querySelector("img"), {
      clipPath: "inset(0 0 0 38%)", opacity: .4, duration: .44, ease: "power2.out", clearProps: "clipPath,opacity",
    });
  }, { signal }));
  signal.addEventListener("abort", () => change?.kill(), { once: true });
}

function film(node: HTMLElement, signal: AbortSignal) {
  const video = node.querySelector("video")!;
  const button = node.querySelector("button")!;
  let paused = false;
  const update = () => {
    button.setAttribute("aria-pressed", String(!video.paused));
    button.setAttribute("aria-label", video.paused ? "Reproducir video" : "Pausar video");
  };
  video.addEventListener("play", update, { signal });
  video.addEventListener("pause", update, { signal });
  matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", event => {
    if (event.matches) video.pause();
  }, { signal });
  const play = () => video.play().catch(update);
  button.addEventListener("click", () => {
    paused = !video.paused;
    if (paused) video.pause();
    else void play();
  }, { signal });
  // A single short excerpt, with a still poster and a manual replay control.
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) video.pause();
    else if (!paused && !video.ended && (!reduced() || node.closest(".page-intro"))) void play();
  });
  observer.observe(node);
  signal.addEventListener("abort", () => { observer.disconnect(); video.pause(); }, { once: true });
}

export function initStudio() {
  const controller = new AbortController();
  const { signal } = controller;
  navigation(signal);
  document.querySelectorAll<HTMLFormElement>("[data-message]").forEach(form => messages(form, signal));
  paper();
  document.querySelectorAll<HTMLElement>("[data-materials]").forEach(node => materials(node, signal));
  document.querySelectorAll<HTMLElement>(".film").forEach(node => film(node, signal));
  document.querySelectorAll<HTMLElement>("[data-archive]").forEach(node => archive(node, signal));
  document.querySelectorAll<HTMLElement>("[data-gallery]").forEach(node => gallery(node, signal));
  document.querySelectorAll<HTMLElement>("[data-compare]").forEach(node => compare(node, signal));
  document.querySelectorAll<HTMLElement>("[data-process]").forEach(node => processDrawing(node, signal));
  document.querySelectorAll<HTMLElement>("[data-wm-live]").forEach(node => activity(node, signal));
  const mm = gsap.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    document.querySelectorAll("[data-print]").forEach(node => {
      gsap.from(node, {
        clipPath: "inset(0 14% 0 0)", duration: .68, ease: "power2.out",
        scrollTrigger: { trigger: node, start: "top 88%", once: true },
      });
    });
  });
  return () => { controller.abort(); mm.revert(); };
}
