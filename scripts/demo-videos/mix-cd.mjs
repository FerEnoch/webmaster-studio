import { execFileSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') {
  console.log('Usage: node scripts/demo-videos/mix-cd.mjs\nRemixes the rendered C (wall) and D (clicks) walkthroughs into a dynamic ≤12s sample with HyperFrames 0.9.98. No browser capture. Needs ffmpeg/ffprobe on PATH.');
  process.exit(0);
}
if (args.length) throw new Error('This script takes no arguments. See --help.');

const LENGTH = 12;
const output = fileURLToPath(new URL('../../apps/wm-portfolio/public/media/', import.meta.url));
const mediaDir = fileURLToPath(new URL('../../apps/wm-portfolio/public/media/', import.meta.url));
const work = await mkdtemp(join(process.env.TMPDIR ?? '/var/tmp', 'wm-mix-tour-'));
const basename = 'concesionario-recorrido-mix';

const ffmpeg = (...flags) => execFileSync('ffmpeg', [
  '-nostdin', '-hide_banner', '-loglevel', 'error', ...flags,
], { stdio: 'inherit' });
const hyperframes = (...flags) => execFileSync(process.env.HYPERFRAMES ?? 'hyperframes', flags, {
  stdio: 'inherit',
  env: { ...process.env, HYPERFRAMES_NO_TELEMETRY: '1' },
});
function inspectVideo(path) {
  return JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', path], { encoding: 'utf8' }));
}

let finished = false;
try {
  const project = join(work, 'composition');
  const assets = join(project, 'assets');
  await mkdir(assets, { recursive: true });
  await copyFile(join(mediaDir, 'concesionario-recorrido-wall.mp4'), join(assets, 'wall.mp4'));
  await copyFile(join(mediaDir, 'concesionario-recorrido-clicks.mp4'), join(assets, 'clicks.mp4'));
  const template = await readFile(new URL('./hyperframes/concesionario-mix.html', import.meta.url), 'utf8');
  await writeFile(join(project, 'index.html'), template.replace(/@@LENGTH@@/g, LENGTH.toFixed(2)));

  hyperframes('check', project, '--json');
  const clip = join(work, `${basename}.mp4`);
  hyperframes('render', project, '--strict', '--no-best-effort', '--quality', 'standard', '--fps', '30', '-o', clip);
  const { streams, format } = inspectVideo(clip);
  const seconds = Number(format.duration);
  const [v] = streams;
  if (streams.length !== 1 || v.codec_name !== 'h264' || v.width !== 1152 ||
      v.height !== 720 || seconds > 12.01) {
    throw new Error(`HyperFrames must produce a silent 1152×720 H.264 mix of ≤12s; got ${seconds}s`);
  }
  const still = join(work, `${basename}.webp`);
  ffmpeg('-ss', '1.2', '-i', clip, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '83', still);
  const [cb0, sb] = (await Promise.all([stat(clip), stat(still)])).map(({ size }) => size);
  let cb = cb0;
  if (cb + sb > 2_000_000) {
    ffmpeg('-i', clip, '-c:v', 'libx264', '-crf', '23', '-preset', 'medium',
      '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', `${clip}.small.mp4`);
    await copyFile(`${clip}.small.mp4`, clip);
    cb = (await stat(clip)).size;
  }
  if (cb + sb > 2_000_000) throw new Error(`Clip and poster exceed 2 MB (${cb + sb} B)`);
  await mkdir(output, { recursive: true });
  await copyFile(clip, join(output, `${basename}.mp4`));
  await copyFile(still, join(output, `${basename}.webp`));
  console.log(`HyperFrames mix: ${seconds.toFixed(1)}s; MP4 ${cb} B; poster ${sb} B.`);
  finished = true;
} finally {
  if (finished) await rm(work, { recursive: true, force: true });
  else console.error(`Mix diagnostics: ${work}`);
}
