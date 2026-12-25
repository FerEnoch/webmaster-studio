import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { createHash } from "node:crypto";
import { createServer } from "node:net";
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import test from "node:test";
import { APPS } from "../packages/webmaster-kit/rubros.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
const slugs = APPS.map((app) => app.id);
const run = (cwd, script, args = [], env = {}) => spawnSync(process.execPath, [join(cwd, "scripts", script), ...args], {
  cwd, encoding: "utf8", env: { ...process.env, ...env },
});
const put = (root, path, text) => {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
};
function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), "wm-deployment-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, "scripts"));
  for (const name of readdirSync(join(root, "scripts")).filter((name) => name.endsWith(".mjs") && !name.endsWith(".test.mjs"))) {
    cpSync(join(root, "scripts", name), join(dir, "scripts", name));
  }
  cpSync(join(root, "packages/webmaster-kit"), join(dir, "packages/webmaster-kit"), { recursive: true });
  // A fake package runner exercises the public aggregate command without dependencies.
  put(dir, "bin/pnpm", `#!${process.execPath}
const fs = require('node:fs');
const path = require('node:path');
const slug = process.argv[3].slice(3);
if (process.env.FAIL_APP === slug) { console.error('simulated app failure'); process.exit(7); }
const out = process.env.WM_BUILD_DIR;
fs.mkdirSync(path.join(out, '_astro'), { recursive: true });
fs.writeFileSync(path.join(out, 'index.html'), slug);
fs.writeFileSync(path.join(out, '_astro', 'same.js'), slug);
if (slug === 'portfolio') {
 fs.mkdirSync(path.join(out, 'soluciones'), { recursive: true });
 fs.writeFileSync(path.join(out, 'soluciones/index.html'), 'catalogue');
 fs.mkdirSync(path.join(out, 'demos'), { recursive: true });
 fs.writeFileSync(path.join(out, 'demos/index.html'), 'catalogue alias');
 fs.writeFileSync(path.join(out, '404.html'), 'Not found');
 if (process.env.COLLISION) {
  fs.mkdirSync(path.join(out, 'demos/concesionario'), { recursive: true });
  fs.writeFileSync(path.join(out, 'demos/concesionario/index.html'), 'collision');
 }
}
`);
  const result = spawnSync(process.execPath, ["--input-type=module", "-e", "import {chmodSync} from 'node:fs'; chmodSync(process.argv[1], 0o755)", join(dir, "bin/pnpm")]);
  assert.equal(result.status, 0);
  return { dir, env: { PATH: `${join(dir, "bin")}:${process.env.PATH}`, PUBLIC_SITE_URL: "https://studio.example" } };
}

test(`aggregate build publishes ${APPS.length} isolated apps without replacing the catalogue`, (t) => {
  const { dir, env } = fixture(t);
  const result = run(dir, "build-site.mjs", [], env);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, `Built ${APPS.length} apps into dist/.\nCache: built ${APPS.length}, reused 0. Report: .build-cache/build-report.json\n`);
  assert.equal(result.stderr, "");
  assert.equal(readFileSync(join(dir, "dist/soluciones/index.html"), "utf8"), "catalogue");
  assert.equal(readFileSync(join(dir, "dist/demos/index.html"), "utf8"), "catalogue alias");
  for (const slug of slugs) {
    const base = slug === "portfolio" ? "" : `demos/${slug}/`;
    assert.equal(readFileSync(join(dir, `dist/${base}index.html`), "utf8"), slug);
    assert.equal(readFileSync(join(dir, `dist/${base}_astro/same.js`), "utf8"), slug);
  }
  // A subsequent complete build replaces the previous full output.
  const again = run(dir, "build-site.mjs", [], env);
  assert.equal(again.status, 0, again.stderr);
  assert.equal(again.stderr, "");
  assert.equal(existsSync(join(dir, "dist/404.html")), true);
});

test("site checker requires the new catalogue canonical, the old alias destination, and every demo link", async (t) => {
  const { dir, env } = fixture(t);
  const demos = APPS.filter(({ id }) => id !== "portfolio");
  const page = (canonical, body = "") => [
    `<link rel="canonical" href="${env.PUBLIC_SITE_URL}${canonical}">`,
    `<meta property="og:url" content="${env.PUBLIC_SITE_URL}${canonical}">`,
    body,
  ].join("\n");
  const solutionLinks = (entries) => entries.map(({ demoUrl }) => `<a href="${demoUrl}" data-astro-reload>Demo</a>`).join("\n");
  const aliasLink = '<a href="/soluciones/">Ir a Soluciones</a>';
  put(dir, "dist/index.html", page("/"));
  put(dir, "dist/404.html", "Not found");
  for (const { demoUrl } of demos) {
    put(dir, `dist${demoUrl}index.html`, page(demoUrl));
    put(dir, `dist${demoUrl}nested/index.html`, page(demoUrl + "nested/"));
  }
  for (const [name, catalogue, alias, exit, stderr] of [
    ["valid routes", page("/soluciones/", solutionLinks(demos)), page("/soluciones/", aliasLink), 0, ""],
    ["wrong catalogue canonical", page("/demos/", solutionLinks(demos)), page("/soluciones/", aliasLink), 1, /^Error: Canonical: \/soluciones\//],
    ["wrong alias canonical", page("/soluciones/", solutionLinks(demos)), page("/demos/", aliasLink), 1, /^Error: Canonical: \/demos\//],
    ["wrong alias link", page("/soluciones/", solutionLinks(demos)), page("/soluciones/", '<a href="/">Ir a Soluciones</a>'), 1, "Error: Catalogue alias link: /demos/ -> /soluciones/\n"],
    ["missing demo link", page("/soluciones/", solutionLinks(demos.slice(1))), page("/soluciones/", aliasLink), 1, `Error: Catalogue link: ${demos[0].demoUrl}\n`],
  ]) {
    await t.test(name, () => {
      put(dir, "dist/soluciones/index.html", catalogue);
      put(dir, "dist/demos/index.html", alias);
      const result = run(dir, "check-site.mjs", [], env);
      assert.equal(result.status, exit, result.stderr);
      if (stderr instanceof RegExp) assert.match(result.stderr, stderr);
      else assert.equal(result.stderr, stderr);
      assert.equal(result.stdout, exit ? "" : `Checked ${APPS.length} roots, ${2 * demos.length + 3} pages, 0 JS/CSS assets and ${demos.length + 1} links/anchors; canonical origin ${env.PUBLIC_SITE_URL}; unknown routes return 404.\n`);
    });
  }
});

test("failed app build preserves the last complete output and leaves no partial output", (t) => {
  const { dir, env } = fixture(t);
  put(dir, "dist/previous.txt", "last complete build");
  const result = run(dir, "build-site.mjs", [], { ...env, FAIL_APP: "estetica" });
  assert.equal(result.status, 1);
  assert.equal(result.stdout, "");
  assert.equal(result.stderr, "simulated app failure\nError: Build failed: wm-estetica (exit 7).\n");
  assert.deepEqual(readdirSync(join(dir, "dist")), ["previous.txt"]);
  assert.equal(readFileSync(join(dir, "dist/previous.txt"), "utf8"), "last complete build");
  assert.deepEqual(readdirSync(dir).filter((name) => name.startsWith(".dist-")), []);
});

test("failed first build and failed assembly never publish partial output", (t) => {
  const { dir, env } = fixture(t);
  const failure = run(dir, "build-site.mjs", [], { ...env, FAIL_APP: "estetica" });
  assert.equal(failure.status, 1);
  assert.equal(failure.stdout, "");
  assert.equal(failure.stderr, "simulated app failure\nError: Build failed: wm-estetica (exit 7).\n");
  assert.equal(existsSync(join(dir, "dist")), false);
  put(dir, "dist/previous.txt", "complete");
  const collision = run(dir, "build-site.mjs", [], { ...env, COLLISION: "1" });
  assert.equal(collision.status, 1);
  assert.equal(collision.stdout, "");
  assert.match(collision.stderr, /^Error: Output collision: .*\/demos\/concesionario\/index.html\n$/);
  assert.deepEqual(readdirSync(join(dir, "dist")), ["previous.txt"]);
  assert.equal(readFileSync(join(dir, "dist/previous.txt"), "utf8"), "complete");
  assert.deepEqual(readdirSync(dir).filter((name) => name.startsWith(".dist-")), []);
});

test("invalid production origins and unsupported build arguments fail before generating output", (t) => {
  const { dir, env } = fixture(t);
  for (const origin of ["not a URL", "https://studio.example/path", "https://user:password@studio.example", "ftp://studio.example", "https://studio.example/?x=1", "https://studio.example/#x"]) {
    const result = run(dir, "build-site.mjs", [], { ...env, PUBLIC_SITE_URL: origin });
    assert.equal(result.status, 1, origin);
    assert.equal(result.stdout, "");
    assert.equal(result.stderr, "Error: PUBLIC_SITE_URL must be an http(s) origin without credentials, path, query or fragment.\n");
    assert.equal(existsSync(join(dir, "dist")), false);
  }
  const result = run(dir, "build-site.mjs", ["--unknown"], env);
  assert.equal(result.status, 1);
  assert.equal(result.stdout, "");
  assert.equal(result.stderr, "Error: Unknown argument: --unknown. Use --help.\n");
  assert.equal(existsSync(join(dir, "dist")), false);
});

test("scaffolding preserves names, ports, no-overwrite and read-only dry-run while copying deployment helpers", (t) => {
  const { dir, env } = fixture(t);
  const before = readdirSync(dir);
  const dry = run(dir, "new-app.mjs", ["new-demo", "--port", "3030", "--dry-run"], env);
  assert.equal(dry.status, 0, dry.stderr);
  assert.equal(dry.stderr, "");
  assert.match(dry.stdout, /Puerto: 3030/);
  assert.match(dry.stdout, /src\/lib\/urls.ts/);
  assert.deepEqual(readdirSync(dir), before);
  const created = run(dir, "new-app.mjs", ["new-demo", "--port", "3030"], env);
  assert.equal(created.status, 0, created.stderr);
  assert.equal(created.stderr, "");
  const app = join(dir, "apps/wm-new-demo");
  assert.equal(JSON.parse(readFileSync(join(app, "package.json"))).name, "wm-new-demo");
  assert.match(readFileSync(join(app, "package.json"), "utf8"), /3030/);
  assert.equal(readFileSync(join(app, "src/lib/urls.ts"), "utf8"), readFileSync(join(dir, "packages/webmaster-kit/urls.ts"), "utf8"));
  assert.equal(existsSync(join(app, "public/404.html")), true);
  const snapshot = readFileSync(join(app, "astro.config.mjs"), "utf8");
  const repeat = run(dir, "new-app.mjs", ["new-demo", "--port", "3030"], env);
  assert.equal(repeat.status, 1);
  assert.equal(repeat.stdout, "");
  assert.equal(repeat.stderr, "\n  Error: El destino ya existe: apps/wm-new-demo\n  No se pisa nada. Borralo a mano si querés regenerarlo (o usá otra app).\n\n");
  assert.equal(readFileSync(join(app, "astro.config.mjs"), "utf8"), snapshot);
  const invalid = run(dir, "new-app.mjs", ["../bad", "--port", "3030"], env);
  assert.equal(invalid.status, 1);
  assert.equal(invalid.stdout, "");
  assert.equal(invalid.stderr, '\n  Error: Nombre de app invalido: "../bad". Debe ser tipo "wm-lavadero".\n\n');
});

test("scaffolding rejects invalid origins before creating a destination or printing a dry-run plan", (t) => {
  const { dir, env } = fixture(t);
  const before = readdirSync(dir);
  for (const origin of ["not a URL", "https://studio.example/path", "https://user:password@studio.example", "ftp://studio.example", "https://studio.example/?x=1", "https://studio.example/#x"]) {
    for (const flags of [[], ["--dry-run"]]) {
      const result = run(dir, "new-app.mjs", ["new-demo", "--port", "3030", ...flags], { ...env, PUBLIC_SITE_URL: origin });
      assert.deepEqual({
        exit: result.status,
        stdout: result.stdout,
        stderr: result.stderr,
        destinationExists: existsSync(join(dir, "apps/wm-new-demo")),
        entries: readdirSync(dir),
      }, {
        exit: 1,
        stdout: "",
        stderr: "\n  Error: PUBLIC_SITE_URL must be an http(s) origin without credentials, path, query or fragment.\n\n",
        destinationExists: false,
        entries: before,
      }, `${origin} ${flags.join(" ")}`);
    }
  }
});

test("deployment help is read-only", (t) => {
  const { dir, env } = fixture(t);
  const before = readdirSync(dir);
  for (const script of ["build-site.mjs", "preview-site.mjs", "check-site.mjs", "new-app.mjs"]) {
    const result = run(dir, script, ["--help"], env);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, "");
    assert.ok(result.stdout.includes("--help"));
  }
  assert.deepEqual(readdirSync(dir), before);
});

// These are source contracts, not a scan of whatever survived a build. Only
// AUTOPISTA and ESQUINA BRILLO retired components from the original five.
const retiredUi = {
  concesionario: ["BaseLayout.astro", "Nav.astro", "Footer.astro", "RubroCard.astro", "PageHero.astro"],
  lavadero: ["RubroCard.astro", "PageHero.astro"],
};
const localSignals = ["concesionario", "lavadero", "arquitectura", "arquitectura-premium"];
const kitTypes = ["lavadero", "lavadero-premium", "estetica", "universidad", "inmobiliaria-premium"];
const kitWhatsapp = ["lavadero-premium", "universidad", "portfolio"];

// Studio-owned since El Contrapeso (239030c favicon link / 18aaf33 satellite
// hero / 7ceb759 mark + dot). Update these pins only for approved changes.
const portfolioPins = {
  "BaseLayout.astro": "a47337a3794714c4fa75c029dd26e8d9f5538753caca6c9f1465299595533da2",
  "Nav.astro": "b69616ab4ba4fa9ed796fcdc5666eeb73db0feb2425639941800df0bde21b194",
  "Footer.astro": "6437b8f2fc38b6dbdffde47de9213ceb63b586e1e60158675d1c2684e8351efa",
  "PageHero.astro": "179e337e21c09f7303db106d8fef20c81150e3b6a3d8d540512a00062a06116e",
};

function checkAutopista(source) {
  // Identity now lives in the content consumed by Base, with the deployment
  // route supplied by the shared catalogue through appConfig.
  const content = source("src/content/concesionario.ts");
  assert.match(content, /export const brand = "AUTOPISTA"/);
  assert.match(content, /export const concesionario = \{\s*id: "concesionario",\s*brand,/);
  assert.doesNotMatch(content, /(?:import|export).*rubros/);
  assert.match(source("astro.config.mjs"), /\.\.\.appConfig\("concesionario"\)/);
  const layout = source("src/layouts/Base.astro");
  assert.match(layout, /import \{ concesionario, notice \} from "\.\.\/content\/concesionario"/);
  assert.match(layout, /content = concesionario,/);
  assert.match(layout, /<nav aria-label="Principal">[\s\S]*?content\.nav\.map/);
  assert.match(layout, /<footer\b[\s\S]*?AUTOPISTA[\s\S]*?<\/footer>/);
  const home = source("src/pages/index.astro");
  assert.match(home, /import Base from "\.\.\/layouts\/Base\.astro"/);
  assert.match(home, /<Base>\s*<Cover client:load/);
  assert.match(source("src/components/Cover.tsx"), /<h1\b[^>]*>\{nameOf\(car\)\}/);
  assert.match(home, /<AutoCard auto=\{auto\}/);
  assert.match(source("src/components/AutoCard.astro"), /<Car auto=\{auto\}/);
  const notFound = source("src/pages/404.astro");
  assert.match(notFound, /import Base from "\.\.\/layouts\/Base\.astro"/);
  assert.match(notFound, /<Base title="Página no encontrada · AUTOPISTA">/);
  assert.match(notFound, /Error 404<\/div>\s*<h1>Página no encontrada<\/h1>/);
  assert.match(notFound, /href=\{appUrl\("\/"\)\}>Volver a AUTOPISTA/);
}

function checkEsquinaBrillo(source) {
  const services = source("src/pages/servicios.astro");
  assert.match(services, /import PageHead from "\.\.\/components\/PageHead\.astro"/);
  assert.match(services, /<PageHead kicker="Servicios" title="Lavados y precios"/);
  assert.match(source("src/components/PageHead.astro"), /<h1\b[^>]*>\{title\}<\/h1>/);
  assert.match(services, /import PriceList from "\.\.\/components\/PriceList\.astro"/);
  assert.match(services, /<PriceList \/>/);
  assert.match(source("src/components/PriceList.astro"), /servicios\.map\([\s\S]*?\{service\.title\}/);
}

test("copied kit sources, local identities and approved retirements match the deployment inventory", async (t) => {
  assert.deepEqual([...slugs].sort(), [
    "arquitectura", "arquitectura-premium", "concesionario", "estetica", "inmobiliaria", "inmobiliaria-premium",
    "lavadero", "lavadero-premium", "locales-catalogo", "portfolio", "tiendas-ecommerce", "universidad",
  ]);
  for (const { id: slug, demoUrl, port } of APPS) {
    await t.test(slug, async () => {
      const app = join(root, `apps/wm-${slug}`);
      const source = (file) => readFileSync(join(app, file), "utf8");
      const retired = (file) => assert.throws(() => lstatSync(join(app, file)), { code: "ENOENT" }, file);
      const copy = (file, upstream) => assert.deepEqual(
        readFileSync(join(app, file)), readFileSync(join(root, "packages/webmaster-kit", upstream)), file,
      );
      assert.equal(demoUrl, slug === "portfolio" ? "/" : `/demos/${slug}/`);
      copy("src/lib/urls.ts", "urls.ts");
      if (kitTypes.includes(slug)) copy("src/lib/types.ts", "types.ts");
      if (kitWhatsapp.includes(slug)) copy("src/lib/whatsapp.ts", "whatsapp.ts");
      if (localSignals.includes(slug)) {
        assert.match(source("src/components/ui/LiveNow.astro"), /data-wm-live-value>\{signal\.count\}/);
      } else {
        copy("src/components/ui/LiveNow.astro", "components/LiveNow.astro");
      }
      for (const file of ["BaseLayout.astro", "Nav.astro", "Footer.astro", "RubroCard.astro", "PageHero.astro"]) {
        const path = `src/components/ui/${file}`;
        if (retiredUi[slug]?.includes(file)) {
          retired(path);
        } else if (slug === "portfolio" && file !== "RubroCard.astro") {
          assert.equal(createHash("sha256").update(readFileSync(join(app, path))).digest("hex"), portfolioPins[file], file);
        } else {
          copy(path, `components/${file}`);
        }
      }
      if (slug === "concesionario") {
        retired("src/lib/rubros.ts");
        retired("src/lib/whatsapp.ts");
        retired("public/404.html");
        checkAutopista(source);
      } else {
        copy("public/404.html", "app-template/public/404.html");
        const registry = source("src/lib/rubros.ts");
        if (slug === "portfolio") {
          assert.match(registry, /export \* from "\.\.\/\.\.\/\.\.\/\.\.\/packages\/webmaster-kit\/rubros\.ts"/);
        } else {
          // Resolve the app's own entry: a matching URL on another record in a
          // multi-demo snapshot must not count as a valid deployment route.
          assert.doesNotMatch(registry, /(?:import|export).*from|^\s*import\b/m);
          assert.ok(registry.includes(`id: "${slug}"`));
          assert.ok(registry.includes(`demoUrl: "${demoUrl}"`));
          assert.match(registry, /export function requireRubro/);
          const { requireRubro } = await import(pathToFileURL(join(app, "src/lib/rubros.ts")));
          const local = requireRubro(slug);
          assert.equal(local.id, slug);
          assert.equal(local.demoUrl, demoUrl);
          assert.equal(local.port, port);
          assert.throws(() => requireRubro("missing-demo"));
        }
        if (slug === "lavadero") checkEsquinaBrillo(source);
      }
    });
  }
});

test("preview serves direct routes, slash redirects, MIME and real 404 through its CLI", async (t) => {
  const { dir, env } = fixture(t);
  put(dir, "dist/index.html", "portfolio");
  put(dir, "dist/404.html", "not found");
  put(dir, "dist/soluciones/index.html", "catalogue");
  put(dir, "dist/demos/index.html", "catalogue alias");
  put(dir, "dist/demos/concesionario/estudios/index.html", "studies");
  put(dir, "dist/demos/concesionario/_astro/client.js", "export default 1;");
  put(dir, "dist/demos/concesionario/_astro/style.css", "body {}");
  const probe = createServer();
  probe.listen(0, "127.0.0.1");
  await once(probe, "listening");
  const port = probe.address().port;
  await new Promise((resolve) => probe.close(resolve));
  const child = spawn(process.execPath, [join(dir, "scripts/preview-site.mjs"), "--port", String(port)], { cwd: dir, env, stdio: ["ignore", "pipe", "pipe"] });
  let stderr = "";
  child.stderr.on("data", (data) => { stderr += data; });
  t.after(async () => { child.kill(); await once(child, "exit"); assert.equal(stderr, ""); });
  const [ready] = await once(child.stdout, "data", { signal: AbortSignal.timeout(10000) });
  assert.equal(String(ready), `Preview: http://127.0.0.1:${port}/\n`);
  const origin = `http://127.0.0.1:${port}`;
  for (const [path, status, text, mime] of [
    ["/", 200, "portfolio", "text/html"],
    ["/soluciones/", 200, "catalogue", "text/html"],
    ["/demos/", 200, "catalogue alias", "text/html"],
    ["/demos/concesionario/estudios/", 200, "studies", "text/html"],
    ["/demos/concesionario/_astro/client.js", 200, "export default 1;", "text/javascript"],
    ["/demos/concesionario/_astro/style.css", 200, "body {}", "text/css"],
    ["/unknown", 404, "not found", "text/html"],
    ["/demos/concesionario/unknown/", 404, "not found", "text/html"],
    ["/demos/concesionario/_astro/missing.js", 404, "not found", "text/html"],
  ]) {
    const response = await fetch(origin + path);
    assert.equal(response.status, status, path);
    assert.equal(await response.text(), text, path);
    assert.equal(response.headers.get("content-type").split(";")[0], mime);
  }
  const redirect = await fetch(origin + "/demos?x=1", { redirect: "manual" });
  assert.equal(redirect.status, 308);
  assert.equal(redirect.headers.get("location"), "/demos/?x=1");
  assert.equal(await (await fetch(origin + "/", { method: "HEAD" })).text(), "");
});

test("preview rejects invalid ports or flags without creating output", (t) => {
  const { dir, env } = fixture(t);
  for (const args of [["--port", "0"], ["--port", "65536"], ["--port", "word"], ["--port"]]) {
    const result = run(dir, "preview-site.mjs", args, env);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, "");
    assert.equal(result.stderr, "Error: --port requires an integer between 1 and 65535.\n");
    assert.equal(existsSync(join(dir, "dist")), false);
  }
  const result = run(dir, "preview-site.mjs", ["--unknown"], env);
  assert.equal(result.status, 1);
  assert.equal(result.stdout, "");
  assert.equal(result.stderr, "Error: Unknown argument: --unknown. Use --help.\n");
});
