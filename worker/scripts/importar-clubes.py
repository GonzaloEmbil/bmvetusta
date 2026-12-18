#!/usr/bin/env python3
"""
Convierte el CSV de clubes para el Torneo (equipos-2026-27-por-club.csv) en
el SQL que carga la tabla clubes_torneo de D1.

El script no contiene datos: los lee del CSV y escribe el SQL en un archivo
que debe quedar FUERA del repositorio, porque lleva correos y teléfonos que
muchas veces son de personas.

    python3 -I worker/scripts/importar-clubes.py "Claude outputs/equipos-2026-27-por-club.csv" /tmp/clubes.sql
    npx wrangler d1 execute bmvetusta-abonados --remote --file /tmp/clubes.sql --config worker/wrangler.toml
    rm /tmp/clubes.sql

Se puede repetir cuantas veces haga falta:
  · Cada club se identifica por su id de la RFEBM ('rfebm:<id>') o, si no
    tiene, por su primer correo ('bd:<correo>'). Si ya estaba, se actualizan
    sus datos; el estado y las notas puestos en el panel no se tocan.
  · Los clubes que ya no vienen en el CSV se borran, salvo que tengan estado
    o notas: así no se pierde el seguimiento de nadie.

Columnas que espera (separadas por «;»): id_club, club (nombre aproximado,
no oficial), equipos_detalle, cantera_detalle, federacion, provincia,
telefono, email.
"""
import csv
import datetime
import os
import sys

REPO = os.path.realpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
COLUMNAS = {
    'id_club': 'id_club',
    'club (nombre aproximado, no oficial)': 'club',
    'equipos_detalle': 'equipos',
    'cantera_detalle': 'cantera',
    'federacion': 'federacion',
    'provincia': 'provincia',
    'telefono': 'telefono',
    'email': 'email',
}
MAXIMO = {'club': 200, 'equipos': 4000, 'cantera': 4000, 'federacion': 200, 'provincia': 200,
          'telefono': 300, 'email': 1000, 'id_club': 20}


def limpia(v, campo):
    v = str(v or '').replace('\x00', '').strip()
    # El CSV protege contra fórmulas de Excel anteponiendo un apóstrofo.
    if v[:1] == "'" and v[1:2] in ('=', '+', '-', '@'):
        v = v[1:]
    return v[:MAXIMO[campo]]


def sql(v):
    return "'" + v.replace("'", "''") + "'"


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    origen, destino = sys.argv[1], sys.argv[2]
    destino_real = os.path.realpath(os.path.dirname(os.path.abspath(destino)))
    if destino_real == REPO or destino_real.startswith(REPO + os.sep):
        sys.exit('El SQL lleva datos de contacto: escríbelo fuera del repositorio (por ejemplo, en /tmp).')

    with open(origen, encoding='utf-8-sig', newline='') as f:
        lector = csv.DictReader(f, delimiter=';')
        faltan = [c for c in COLUMNAS if c not in (lector.fieldnames or [])]
        if faltan:
            sys.exit('Al CSV le faltan columnas: ' + ', '.join(faltan))
        filas = []
        claves = set()
        for r in lector:
            d = {COLUMNAS[c]: limpia(r[c], COLUMNAS[c]) for c in COLUMNAS}
            d['email'] = d['email'].lower()
            if not d['club']:
                continue
            if d['id_club']:
                clave = 'rfebm:' + d['id_club']
            else:
                primero = d['email'].split(';')[0].strip()
                if not primero:
                    continue
                clave = 'bd:' + primero
            if clave in claves:
                sys.exit('Clave repetida en el CSV: ' + clave)
            claves.add(clave)
            d['clave'] = clave
            filas.append(d)

    ahora = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    campos = ['clave', 'id_club', 'club', 'equipos', 'cantera', 'federacion', 'provincia', 'telefono', 'email']
    with open(destino, 'w', encoding='utf-8') as f:
        for d in filas:
            f.write(
                'INSERT INTO clubes_torneo (' + ', '.join(campos) + ', importado) VALUES ('
                + ', '.join(sql(d[c]) for c in campos) + ', ' + sql(ahora) + ')'
                + ' ON CONFLICT(clave) DO UPDATE SET '
                + ', '.join(c + ' = excluded.' + c for c in campos[1:])
                + ', importado = excluded.importado;\n')
        f.write("DELETE FROM clubes_torneo WHERE importado <> " + sql(ahora) + " AND estado = '' AND notas = '';\n")
    os.chmod(destino, 0o600)
    print(f'{len(filas)} clubes → {destino}')
    print(f'  con id de la RFEBM: {sum(1 for d in filas if d["id_club"])}; sin id: {sum(1 for d in filas if not d["id_club"])}')
    print(f'  con correo: {sum(1 for d in filas if d["email"])}')


if __name__ == '__main__':
    main()
