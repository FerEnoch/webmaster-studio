import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { DEMO_GALLERY, DEMO_MEDIA } from "../apps/wm-portfolio/src/content/demo-gallery.ts";
import { CONTRAPESO_FAMILIES } from "../apps/wm-portfolio/src/lib/contrapeso.ts";
import { getRubroGroups, RUBROS } from "../packages/webmaster-kit/rubros.ts";

const publicRoot = new URL("../apps/wm-portfolio/public/", import.meta.url);

function checkImage({ src, width, height }) {
  assert.match(src, /^\/media\/portfolio-demos\/[a-z0-9-]+\/[a-z0-9-]+\.webp$/);
  const bytes = readFileSync(new URL(src.slice(1), publicRoot));
  assert.equal(bytes.toString("ascii", 0, 4), "RIFF", src);
  assert.equal(bytes.readUInt32LE(4) + 8, bytes.length, src);
  assert.equal(bytes.toString("ascii", 8, 12), "WEBP", src);
  const chunk = bytes.toString("ascii", 12, 16);
  // VP8X stores canvas dimensions minus one; the simple VP8 frame uses 14-bit sizes.
  if (chunk === "VP8X") {
    assert.equal(width, bytes.readUIntLE(24, 3) + 1, src);
    assert.equal(height, bytes.readUIntLE(27, 3) + 1, src);
  } else {
    assert.equal(chunk, "VP8 ", src);
    assert.equal(width, bytes.readUInt16LE(26) & 0x3fff, src);
    assert.equal(height, bytes.readUInt16LE(28) & 0x3fff, src);
  }
}

test("the six desktop stops per family follow the approved mix of canonical demos", () => {
  const groups = getRubroGroups();
  const variants = {
    multiservicios: [0, 1, 0, 1, 0, 0],
    inmobiliaria: [1, 0, 1, 0, 1, 1],
    "estudios-profesionales": [0, 1, 0, 1, 0, 1],
    "locales-y-tiendas": [0, 1, 0, 1, 0, 1],
  };
  assert.deepEqual(DEMO_GALLERY.map(({ key }) => key), CONTRAPESO_FAMILIES.map(({ key }) => key));
  assert.equal(DEMO_GALLERY.length, 7);
  for (const [i, { key, shots }] of DEMO_GALLERY.entries()) {
    const { demos } = groups.find(({ id }) => id === CONTRAPESO_FAMILIES[i].groupId);
    const order = variants[key] ?? [0, 0, 0, 0, 0, 0];
    assert.deepEqual(shots.map(({ slug }) => slug), order.map((index) => demos[index].slug), key);
    assert.equal(new Set(shots.map(({ feature }) => feature)).size, 6);
    for (const shot of shots) {
      assert.ok(shot.feature.trim() && shot.alt.trim());
      assert.ok(!("caption" in shot));
      assert.ok(shot.src.startsWith(`/media/portfolio-demos/${shot.slug}/`));
    }
  }
  const campus = DEMO_GALLERY.find(({ key }) => key === "institucional").shots[0];
  assert.equal(campus.feature, "Recorrida virtual por las instalaciones");
});

test("every demo has its own scrollable phone preview and hero background", () => {
  assert.deepEqual(Object.keys(DEMO_MEDIA).sort(), RUBROS.map(({ slug }) => slug).sort());
  for (const { slug } of RUBROS) {
    const { phone, hero } = DEMO_MEDIA[slug];
    assert.equal(phone.src, `/media/portfolio-demos/${slug}/phone.webp`);
    assert.ok(phone.alt.trim());
    assert.equal(phone.width, 390);
    assert.equal(phone.height, 2532);
    assert.equal(hero.src, `/media/portfolio-demos/${slug}/hero.webp`);
  }
});

test("Universidad Alta uses its photographic campus hero and describes the new previews", () => {
  const { hero, phone } = DEMO_MEDIA.universidad;
  const demoHero = new URL("../apps/wm-universidad/public/images/campus/galeria-1440.webp", import.meta.url);
  assert.deepEqual([hero.width, hero.height], [1440, 960]);
  assert.ok(readFileSync(new URL(hero.src.slice(1), publicRoot)).equals(readFileSync(demoHero)),
    "the cover must use the actual opening photograph from the university demo");
  assert.match(hero.alt, /galería.*campus/i);
  assert.match(phone.alt, /fotografía.*campus.*atlas/i);
  const { shots } = DEMO_GALLERY.find(({ key }) => key === "institucional");
  assert.match(shots[0].alt, /recorrido guiado.*biblioteca/i);
  assert.doesNotMatch(shots.map(({ alt }) => alt).join(" "), /maqueta|mapa ilustrado/i);
});

test("the gallery and covers point to distinct local WebPs at their intrinsic sizes", () => {
  const images = [
    ...DEMO_GALLERY.flatMap(({ shots }) => shots),
    ...Object.values(DEMO_MEDIA).flatMap(({ phone, hero }) => [phone, hero]),
  ];
  assert.equal(new Set(images.map(({ src }) => src)).size, 64);
  images.forEach(checkImage);
});
