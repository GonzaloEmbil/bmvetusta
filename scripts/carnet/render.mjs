// Genera las dos caras del carnet 3D (src/assets/carnet/anverso-XXXX.webp y
// reverso-XXXX.webp) a partir de scripts/carnet/caras.html.
//
//   node scripts/carnet/render.mjs 2627
//
// Levanta un servidor local con la raíz del repositorio, abre Chrome sin
// ventana y captura cada cara a 360x571 con escala 2 (720x1142 px), en WebP.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const TEMPORADA = process.argv[2] || '2627';
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const TIPOS = { '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

const servidor = http.createServer((q, r) => {
    const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname));
    if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'content-type': TIPOS[path.extname(f).toLowerCase()] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(r);
}).listen(0);
const puertoWeb = servidor.address().port;

const puerto = 9300 + Math.floor(Math.random() * 600);
const perfil = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'carnet-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${puerto}`, '--no-first-run', `--user-data-dir=${perfil}`, 'about:blank'], { stdio: 'ignore' });
const espera = ms => new Promise(r => setTimeout(r, ms));

let ws;
for (let i = 0; i < 50 && !ws; i++) {
    try { const p = (await (await fetch(`http://127.0.0.1:${puerto}/json`)).json()).find(x => x.type === 'page'); if (p) ws = new WebSocket(p.webSocketDebuggerUrl); } catch {}
    if (!ws) await espera(200);
}
if (!ws) throw new Error('Chrome no responde en el puerto ' + puerto);
// Si la conexión ya se abrió mientras tanto, no hay que esperar al aviso.
if (ws.readyState !== WebSocket.OPEN) await new Promise(r => ws.addEventListener('open', r, { once: true }));
let id = 0; const pendientes = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (pendientes.has(m.id)) { pendientes.get(m.id)(m); pendientes.delete(m.id); } };
const cmd = (method, params = {}) => new Promise(r => { const i = ++id; pendientes.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });

await cmd('Page.enable');
await cmd('Emulation.setDeviceMetricsOverride', { width: 360, height: 571, deviceScaleFactor: 2, mobile: false });
fs.mkdirSync(path.join(RAIZ, 'src/assets/carnet'), { recursive: true });
for (const cara of ['anverso', 'reverso']) {
    await cmd('Page.navigate', { url: `http://127.0.0.1:${puertoWeb}/scripts/carnet/caras.html?cara=${cara}` });
    await espera(2500);
    const foto = await cmd('Page.captureScreenshot', { format: 'webp', quality: 90 });
    const destino = path.join(RAIZ, `src/assets/carnet/${cara}-${TEMPORADA}.webp`);
    fs.writeFileSync(destino, Buffer.from(foto.result.data, 'base64'));
    console.log(path.relative(RAIZ, destino), Math.round(fs.statSync(destino).size / 1024) + ' KB');
}
ws.close(); servidor.close();
// Chrome sigue escribiendo en su perfil unos instantes tras recibir la señal:
// se espera a que salga antes de borrar la carpeta.
await new Promise(r => { chrome.once('exit', r); chrome.kill(); });
fs.rmSync(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
