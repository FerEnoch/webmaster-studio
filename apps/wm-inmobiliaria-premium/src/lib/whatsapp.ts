// Required by the kit snapshots checked in scripts/deployment.test.mjs.
// The demo uses its own layout and never imports these contact links.
export function waLink(phone: string, text: string): string {
  const digits = phone.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
