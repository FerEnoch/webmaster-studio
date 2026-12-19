export function openLegalFragment(id: string) {
  const target = document.getElementById(id);
  const legal = target?.closest<HTMLDetailsElement>("details#legal");
  if (!legal) return null;
  legal.open = true;
  return target;
}

export function scrollToFragment(target?: Element | null) {
  target?.scrollIntoView({ block: "start", behavior: "instant" });
}
