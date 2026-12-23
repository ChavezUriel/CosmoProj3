// Genera los videos, el GIF y la infografía.
// Uso: node generar.js [video|vertical|animacion|infografia]   (sin argumento, todo)
//      node generar.js prueba <video|animacion> <ancho> <alto> <t1,t2,...> <carpeta>
// Requiere Node, ffmpeg y Playwright (npm i playwright).
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const FPS = 30, aqui = f => path.join(__dirname, f), url = f => pathToFileURL(aqui(f)).href;

async function abrir(nav, w, h) {
  const p = await nav.newPage();
  p.on('pageerror', e => { throw e; });
  await p.goto(url('lienzo.html'));
  return [p, await p.evaluate(([w, h]) => preparar(w, h), [w, h])];
}
async function pelicula(nav, pieza, w, h, salida) {
  const [p, dur] = await abrir(nav, w, h);
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', FPS, '-i', '-',
    '-c:v', 'libx264', '-crf', '19', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', aqui(salida)],
    { stdio: ['pipe', 'inherit', 'inherit'] });
  const n = Math.round(dur[pieza] * FPS);
  for (let i = 0; i < n; i++) {
    const c = Buffer.from(await p.evaluate(([z, t]) => cuadro(z, t), [pieza, i / FPS]), 'base64');
    if (!ff.stdin.write(c)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  await new Promise((ok, mal) => ff.on('close', c => c ? mal(new Error('ffmpeg ' + c)) : ok()));
  await p.close(); console.log(salida, dur[pieza], 's');
}
async function infografia(nav) {
  const p = await nav.newPage({ viewport: { width: 1080, height: 1200 }, deviceScaleFactor: 2 });
  await p.goto(url('infografia.html')); await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: aqui('infografia.png'), fullPage: true });
  const alto = await p.evaluate(() => document.documentElement.scrollHeight);
  await p.pdf({ path: aqui('infografia.pdf'), width: '1080px', height: alto + 1 + 'px', printBackground: true });
  await p.close(); console.log('infografia', alto);
}
(async () => {
  const [que, ...r] = process.argv.slice(2), nav = await chromium.launch();
  if (que === 'prueba') {
    const [pieza, w, h, ts, carpeta] = r, [p, dur] = await abrir(nav, +w, +h);
    console.log(dur); fs.mkdirSync(carpeta, { recursive: true });
    for (const t of ts.split(',')) fs.writeFileSync(path.join(carpeta, `${pieza}_${w}_${t.padStart(5, '0')}.jpg`),
      Buffer.from(await p.evaluate(([z, t]) => cuadro(z, t), [pieza, +t]), 'base64'));
  } else {
    const tareas = {
      video: () => pelicula(nav, 'video', 1920, 1080, 'video_horizontal.mp4'),
      vertical: () => pelicula(nav, 'video', 1080, 1920, 'video_vertical.mp4'),
      animacion: async () => {
        await pelicula(nav, 'animacion', 1920, 1080, 'animacion_cadenas.mp4');
        execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', aqui('animacion_cadenas.mp4'), '-filter_complex',
          'fps=12,scale=900:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=64[p];[b][p]paletteuse=dither=none', aqui('animacion_cadenas.gif')]);
      },
      infografia: () => infografia(nav),
    };
    for (const k of que ? [que] : Object.keys(tareas)) await tareas[k]();
  }
  await nav.close();
})().catch(e => { console.error(e); process.exit(1); });
