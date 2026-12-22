import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import type { APIRoute } from "astro";

// Keep the photo contract's original directory. An explicit extension also
// keeps Astro's trailingSlash policy from treating image URLs as directories.
const media = join(process.cwd(), "public", "media");

export function getStaticPaths() {
  return readdirSync(media, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(".webp"))
    .map(({ name }) => ({ params: { file: name.slice(0, -5) }, props: { name } }));
}

// Only use the enumerated filename, not an arbitrary incoming request path.
export const GET: APIRoute = ({ props }) =>
  new Response(new Uint8Array(readFileSync(join(media, props.name))), {
    headers: { "Content-Type": "image/webp" },
  });
