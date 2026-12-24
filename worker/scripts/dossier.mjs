#!/usr/bin/env node
// Pone un dossier nuevo en la web pública y saca su portada para el Inicio
// del panel. Sustituye al anterior de esa clave, con el mismo nombre de
// archivo, así que su dirección pública no cambia.
//
//   node worker/scripts/dossier.mjs patrocinio    ~/Downloads/Dossier_Patrocinadores.pdf
//   node worker/scripts/dossier.mjs torneo        ~/Downloads/Dossier_Torneo.pdf
//   node worker/scripts/dossier.mjs institucional ~/Downloads/Dossier_Institucional.pdf
//   node worker/scripts/dossier.mjs escuelas      ~/Downloads/Dossier_Escuelas.pdf
//
// Deja el PDF en dossier/<archivo> y la portada (la primera página, en JPEG)
// en dossier/portadas/<clave>.jpg. Los nombres y las claves están en
// DOSSIERS (src/dossier.js). Luego basta con commit y push: no hay que
// desplegar el Worker. La portada la saca `sips`, que viene con macOS.
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DOSSIERS } from '../src/dossier.js';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const [id, origen] = process.argv.slice(2);
const d = DOSSIERS.find((x) => x.id === id);

if (!d || !origen) {
  console.error('Uso: node worker/scripts/dossier.mjs <' + DOSSIERS.map((x) => x.id).join('|') + '> <ruta-al-pdf>');
  process.exit(1);
}
const pdf = readFileSync(origen);
if (pdf.subarray(0, 5).toString('latin1') !== '%PDF-') {
  console.error('No es un PDF: ' + origen);
  process.exit(1);
}

const destino = join(raiz, 'dossier', d.archivo);
if (resolve(origen) !== destino) copyFileSync(origen, destino);

// Portada: la primera página, 900 px por el lado largo.
mkdirSync(join(raiz, 'dossier', 'portadas'), { recursive: true });
const jpg = join(raiz, 'dossier', 'portadas', d.id + '.jpg');
rmSync(jpg, { force: true });
try {
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '82', '-Z', '900', destino, '--out', jpg], { stdio: 'ignore' });
} catch {}
const conPortada = existsSync(jpg) && statSync(jpg).size > 0;
if (!conPortada) console.warn('No se ha podido sacar la portada (hace falta sips, de macOS): en el panel saldrá sin vista previa.');

const mb = pdf.length / 1048576;
console.log(`Dossier «${id}» preparado: ${relative(raiz, destino)}, ${mb.toFixed(1).replace('.', ',')} MB${conPortada ? ', con portada' : ''}.`);
if (mb > 10) {
  console.warn('Pesa mucho para mandarlo por correo: conviene reducir las fotos antes (ver worker/README.md, «Dossiers»).');
}
console.log('Falta subirlo: git add, commit y push de ' + relative(raiz, destino) + (conPortada ? ' y ' + relative(raiz, jpg) : '') + '.');
