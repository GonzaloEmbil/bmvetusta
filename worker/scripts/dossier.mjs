#!/usr/bin/env node
// Prepara un dossier para que suba al área privada (sale en el Inicio del panel).
//
//   node worker/scripts/dossier.mjs patrocinio    ~/Downloads/Dossier_Patrocinadores.pdf
//   node worker/scripts/dossier.mjs institucional ~/Downloads/Dossier_Institucional.pdf
//   node worker/scripts/dossier.mjs escuelas      ~/Downloads/Dossier_Escuelas.pdf
//   npx wrangler deploy --config worker/wrangler.toml
//
// Deja el PDF en worker/privado/, una carpeta que git ignora: los dossiers no
// van al repositorio, viajan a Cloudflare con el despliegue como recursos del
// Worker. Cada uno va partido en trozos porque Cloudflare no admite recursos
// de más de 25 MiB, con un índice (dossier-<id>.json) que dice el nombre, el
// tamaño y la fecha. Además saca la portada (la primera página) en JPEG para
// la vista previa, con `sips`, que viene con macOS; donde no lo haya, el
// dossier sale igual, sin portada. El Worker los sirve sólo tras Cloudflare
// Access (src/dossier.js).
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const IDS = ['patrocinio', 'institucional', 'escuelas'];   // los de DOSSIERS en src/dossier.js
const TROZO = 20 * 1024 * 1024;
const destino = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'privado');
const [id, origen] = process.argv.slice(2);

if (!IDS.includes(id) || !origen) {
  console.error('Uso: node worker/scripts/dossier.mjs <' + IDS.join('|') + '> <ruta-al-pdf>');
  process.exit(1);
}
const pdf = readFileSync(origen);
if (pdf.subarray(0, 5).toString('latin1') !== '%PDF-') {
  console.error('No es un PDF: ' + origen);
  process.exit(1);
}

// Nombre con el que se descargará: el del archivo, sin espacios ni tildes.
let archivo = basename(origen).normalize('NFKD').replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^[._]+/, '');
if (!/\.pdf$/i.test(archivo)) archivo = (archivo || 'Dossier') + '.pdf';

mkdirSync(destino, { recursive: true });
// Fuera lo anterior de este dossier: si el nuevo tiene menos trozos, no debe
// quedar ninguno viejo. El de patrocinio se llamaba «dossier.*» a secas.
const viejo = new RegExp('^dossier-' + id + '\\.(json|jpg|pdf\\.[a-z]{2})$');
const anterior = /^dossier\.(json|pdf\.[a-z]{2})$/;
for (const f of readdirSync(destino)) {
  if (viejo.test(f) || (id === 'patrocinio' && anterior.test(f))) rmSync(join(destino, f));
}
const partes = [];
for (let i = 0, n = 0; i < pdf.length; i += TROZO, n++) {
  const nombre = `dossier-${id}.pdf.` + String.fromCharCode(97 + Math.floor(n / 26), 97 + (n % 26));
  writeFileSync(join(destino, nombre), pdf.subarray(i, i + TROZO));
  partes.push(nombre);
}

// Portada: la primera página, 900 px por el lado largo.
let portada = null;
const jpg = join(destino, `dossier-${id}.jpg`);
try {
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '82', '-Z', '900', resolve(origen), '--out', jpg], { stdio: 'ignore' });
  if (existsSync(jpg) && statSync(jpg).size > 0) portada = basename(jpg);
} catch {
  console.warn('No se ha podido sacar la portada (hace falta sips, de macOS): el dossier saldrá sin vista previa.');
}

// El índice, lo último: sin él, el panel no ofrece el dossier.
const indice = {
  archivo,
  bytes: pdf.length,
  partes,
  portada,
  fecha: statSync(origen).mtime.toISOString(),
  sha256: createHash('sha256').update(pdf).digest('hex'),
};
writeFileSync(join(destino, `dossier-${id}.json`), JSON.stringify(indice, null, 2) + '\n');

console.log(`Dossier «${id}» preparado: ${archivo}, ${(pdf.length / 1048576).toFixed(1)} MB en ${partes.length} trozo(s)${portada ? ', con portada' : ''}.`);
console.log('Falta desplegar: npx wrangler deploy --config worker/wrangler.toml');
