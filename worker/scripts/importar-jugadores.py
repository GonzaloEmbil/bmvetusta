#!/usr/bin/env python3
"""
Convierte los CSV de jugadores por temporada (jugadores-vetusta-AAAA-AA.csv,
sacados de la API de la RFEBM) en el SQL que carga la tabla jugadores de D1.

El script no contiene datos: los lee de los CSV y escribe el SQL en un archivo
que debe quedar FUERA del repositorio, porque lleva nombres y fechas de
nacimiento, la mayoría de menores.

    python3 -I worker/scripts/importar-jugadores.py "Claude outputs" /tmp/jugadores.sql
    npx wrangler d1 execute bmvetusta-abonados --remote --file /tmp/jugadores.sql --config worker/wrangler.toml
    rm /tmp/jugadores.sql

Lee todos los jugadores-vetusta-AAAA-AA.csv de la carpeta (separados por
comas, como los escribe la extracción). Se puede repetir: el panel no edita
nada, así que la tabla se vacía y se vuelve a llenar entera.
"""
import csv
import datetime
import glob
import os
import re
import sys

REPO = os.path.realpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
TEXTO = {'id_jugador': 20, 'apellidos': 200, 'nombre': 200, 'equipos_club': 1000, 'categoria': 300,
         'otros_equipos': 1000, 'competiciones': 4000, 'primera_temporada': 20, 'foto': 500}
NUMERO = ['partidos', 'goles', 'minutos', 'amonestaciones', 'exclusiones', 'descalificaciones', 'temporadas_federado']


def limpia(v, maximo):
    v = str(v or '').replace('\x00', '').strip()
    if v[:1] == "'" and v[1:2] in ('=', '+', '-', '@'):
        v = v[1:]
    return v[:maximo]


def numero(v):
    v = str(v or '').strip()
    return int(v) if v.isdigit() else 0


def sql(v):
    if isinstance(v, int):
        return str(v)
    return "'" + v.replace("'", "''") + "'"


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    carpeta, destino = sys.argv[1], sys.argv[2]
    destino_real = os.path.realpath(os.path.dirname(os.path.abspath(destino)))
    if destino_real == REPO or destino_real.startswith(REPO + os.sep):
        sys.exit('El SQL lleva datos personales de menores: escríbelo fuera del repositorio (por ejemplo, en /tmp).')

    archivos = sorted(glob.glob(os.path.join(carpeta, 'jugadores-vetusta-[0-9][0-9][0-9][0-9]-[0-9][0-9].csv')))
    if not archivos:
        sys.exit('No hay ningún jugadores-vetusta-AAAA-AA.csv en ' + carpeta)

    ahora = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    filas = []
    for archivo in archivos:
        m = re.search(r'(\d{4})-(\d{2})\.csv$', archivo)
        temporada = f'{m[1]}/{m[2]}'
        with open(archivo, encoding='utf-8-sig', newline='') as f:
            lector = csv.DictReader(f)
            faltan = [c for c in list(TEXTO) + NUMERO + ['fecha_nacimiento'] if c not in (lector.fieldnames or [])]
            if faltan:
                sys.exit(f'A {os.path.basename(archivo)} le faltan columnas: ' + ', '.join(faltan))
            vistos = set()
            for i, r in enumerate(lector):
                d = {c: limpia(r[c], n) for c, n in TEXTO.items()}
                if not d['id_jugador'].isdigit():
                    continue
                if d['id_jugador'] in vistos:
                    sys.exit(f'Jugador repetido en {temporada}: {d["id_jugador"]}')
                vistos.add(d['id_jugador'])
                for c in NUMERO:
                    d[c] = numero(r[c])
                fn = re.fullmatch(r'(\d{2})/(\d{2})/(\d{4})', r['fecha_nacimiento'].strip())
                d['fecha_nacimiento'] = f'{fn[3]}-{fn[2]}-{fn[1]}' if fn else ''
                # La foto se pide por https: el panel no carga nada por http.
                d['foto'] = re.sub(r'^http://', 'https://', d['foto'])
                d['temporada'] = temporada
                d['orden'] = i
                filas.append(d)
        print(f'{temporada}: {len(vistos)} jugadores')

    campos = ['id_jugador', 'temporada', 'orden', 'apellidos', 'nombre', 'fecha_nacimiento', 'equipos', 'categoria',
              'otros_equipos'] + NUMERO + ['competiciones', 'primera_temporada', 'foto']
    with open(destino, 'w', encoding='utf-8') as f:
        f.write('DELETE FROM jugadores;\n')
        for d in filas:
            d['equipos'] = d['equipos_club']
            f.write('INSERT INTO jugadores (' + ', '.join(campos) + ', importado) VALUES ('
                    + ', '.join(sql(d[c]) for c in campos) + ', ' + sql(ahora) + ');\n')
    os.chmod(destino, 0o600)
    print(f'{len(filas)} filas ({len({d["id_jugador"] for d in filas})} jugadores distintos) → {destino}')


if __name__ == '__main__':
    main()
