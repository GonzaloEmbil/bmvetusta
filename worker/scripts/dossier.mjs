#!/usr/bin/env node
// Prepara el dossier de patrocinio para que suba al área privada.
//
//   node worker/scripts/dossier.mjs ~/Downloads/Dossier_Patrocinadores.pdf
//   npx wrangler deploy --config worker/wrangler.toml
//
// Deja el PDF en worker/privado/, una carpeta que git ignora: el dossier no
// va al repositorio, viaja a Cloudflare con el despliegue como recurso del
// Worker. Va partido en trozos porque Cloudflare no admite recursos de más de
// 25 MiB, con un índice (dossier.json) que dice el nombre, el tamaño y la
// fecha. El Worker los junta al servirlo en /admin/dossier, sólo tras
// Cloudflare Access (src/dossier.js).
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const TROZO = 20 * 1024 * 1024;
const destino = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'privado');
const origen = process.argv[2];

if (!origen) {
  console.error('Uso: node worker/scripts/dossier.mjs <ruta-al-pdf>');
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
// Fuera lo anterior: si el nuevo tiene menos trozos, no debe quedar ninguno viejo.
for (const f of readdirSync(destino)) {
  if (/^dossier\.(json|pdf\.[a-z]{2})$/.test(f)) rmSync(join(destino, f));
}
const partes = [];
for (let i = 0, n = 0; i < pdf.length; i += TROZO, n++) {
  const nombre = 'dossier.pdf.' + String.fromCharCode(97 + Math.floor(n / 26), 97 + (n % 26));
  writeFileSync(join(destino, nombre), pdf.subarray(i, i + TROZO));
  partes.push(nombre);
}
// El índice, lo último: sin él, el panel no ofrece el dossier.
const indice = {
  archivo,
  bytes: pdf.length,
  partes,
  fecha: statSync(origen).mtime.toISOString(),
  sha256: createHash('sha256').update(pdf).digest('hex'),
};
writeFileSync(join(destino, 'dossier.json'), JSON.stringify(indice, null, 2) + '\n');

console.log(`Dossier preparado: ${archivo}, ${(pdf.length / 1048576).toFixed(1)} MB en ${partes.length} trozo(s).`);
console.log('Falta desplegar: npx wrangler deploy --config worker/wrangler.toml');
