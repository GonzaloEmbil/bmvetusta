#!/usr/bin/env python3
"""
Convierte las fichas de equipo de la API abierta de la RFEBM (las que guarda
la extracción de jugadores en jugadores-vetusta-AAAA-AA/equipos/<id>.json) en
el SQL que carga la tabla equipos de D1.

Sólo se cargan datos del equipo: categoría, competición, clasificación y
partidos (rivales, fechas, resultados). La plantilla no: los jugadores ya
están en su tabla y la mayoría son menores.

    python3 -I worker/scripts/importar-equipos.py "Claude outputs" /tmp/equipos.sql
    npx wrangler d1 execute bmvetusta-abonados --remote --file /tmp/equipos.sql --config worker/wrangler.toml
    rm /tmp/equipos.sql

Se puede repetir: el panel no edita nada, así que la tabla se vacía y se
vuelve a llenar entera. El nombre de cada equipo es el mismo que llevan los
jugadores en su columna equipos, para que el panel los una.
"""
import datetime
import glob
import json
import os
import re
import sys

REPO = os.path.realpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))

# Orden de los equipos dentro de una temporada: de mayor a menor.
ORDEN_CATEGORIA = ['primera nacional', 'segunda nacional', 'senior territorial', 'juvenil', 'cadete',
                   'infantil', 'alevin', 'benjamin', 'prebenjamin']


def texto(v, maximo=300):
    v = re.sub(r'\s+', ' ', str(v or '').replace('\x00', '')).strip()
    return v[:maximo]


def entero(v):
    v = str(v if v is not None else '').strip()
    return int(v) if re.fullmatch(r'-?\d+', v) else 0


def https(u):
    u = texto(u, 300)
    u = re.sub(r'^http://', 'https://', u)
    return u if u.startswith('https://balonmano.isquad.es/') else ''


def sql(v):
    if isinstance(v, int):
        return str(v)
    return "'" + str(v).replace("'", "''") + "'"


def partido(p, id_equipo):
    """Lo justo para la ficha: fecha, competición, rival, resultado."""
    casa = str(p.get('id_local')) == id_equipo
    sets = []
    for s in p.get('sets') or []:
        a, b = s.get('resultado_local'), s.get('resultado_visitante')
        if a not in (None, '') and b not in (None, ''):
            sets.append(f'{entero(a)}-{entero(b)}')
    return {
        'f': texto(p.get('fecha'), 16),           # «2026-11-07 10:30»
        'j': texto(p.get('jornada'), 10),
        'c': texto(p.get('nombre_competicion'), 200),
        'casa': casa,
        'rival': texto(p.get('nombre_visitante' if casa else 'nombre_local'), 120),
        'escudo': https(p.get('url_escudo_visitante' if casa else 'url_escudo_local')),
        # Goles del club y del rival (vacíos si no se ha jugado).
        'gf': texto(p.get('resultado_local' if casa else 'resultado_visitante'), 5),
        'gc': texto(p.get('resultado_visitante' if casa else 'resultado_local'), 5),
        # Minibalonmano: se juega por periodos; van tal cual, del club primero.
        'sets': [('-'.join(reversed(x.split('-'))) if not casa else x) for x in sets] if p.get('tipo_partido') == 3 else [],
        'e': texto(p.get('estado_partido'), 30),
    }


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    carpeta, destino = sys.argv[1], sys.argv[2]
    destino_real = os.path.realpath(os.path.dirname(os.path.abspath(destino)))
    if destino_real == REPO or destino_real.startswith(REPO + os.sep):
        sys.exit('Escribe el SQL fuera del repositorio (por ejemplo, en /tmp), como el de los jugadores.')

    archivos = sorted(glob.glob(os.path.join(carpeta, 'jugadores-vetusta-[0-9][0-9][0-9][0-9]-[0-9][0-9]', 'equipos', '*.json')))
    if not archivos:
        sys.exit('No hay fichas de equipo en ' + carpeta)

    ahora = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    filas = []
    for archivo in archivos:
        m = re.search(r'jugadores-vetusta-(\d{4})-(\d{2})', archivo)
        temporada = f'{m[1]}/{m[2]}'
        with open(archivo, encoding='utf-8') as f:
            d = json.load(f)
        e = d.get('equipo') or {}
        id_equipo = texto(e.get('id'), 20)
        if not id_equipo.isdigit():
            continue
        tray = e.get('trayectoria') or []
        # Un equipo inscrito sin jugadores ni partidos no se carga: tampoco
        # cuenta en los gráficos de Inicio, que salen de los jugadores.
        if not tray and not (e.get('plantilla') or []):
            continue
        partidos = [partido(p, id_equipo) for p in tray]
        partidos.sort(key=lambda p: (p['f'] == '', p['f']))
        # La clasificación es la del último registro de estadísticas, que es
        # el del grupo principal (la liga); su competición sale del partido
        # de ese grupo.
        est = (e.get('estadisticas') or [{}])[-1] or {}
        comp = next((p.get('nombre_competicion') for p in tray if est.get('id_grupo') and p.get('id_grupo') == est.get('id_grupo')), '')
        if not comp:
            comp = (texto(e.get('competicion'), 400).split(',') or [''])[0]
        modalidad = texto(e.get('modalidad'), 60)
        clave = modalidad.lower().replace('í', 'i').strip()
        filas.append({
            'id_equipo': id_equipo, 'temporada': temporada,
            'nombre': texto(d.get('club'), 200), 'nombre_rfebm': texto(e.get('nombre'), 200),
            'categoria': modalidad,
            'competicion': texto(comp, 300), 'estadio': texto(e.get('estadio'), 200),
            'posicion': entero(est.get('posicion')), 'puntos': entero(est.get('puntos')),
            'jugados': entero(est.get('jugados')), 'ganados': entero(est.get('ganados')),
            'empatados': entero(est.get('empatados')), 'perdidos': entero(est.get('perdidos')),
            'goles_favor': entero(est.get('goles_a_favor')), 'goles_contra': entero(est.get('goles_en_contra')),
            'partidos': json.dumps(partidos, ensure_ascii=False, separators=(',', ':')),
            '_rango': ORDEN_CATEGORIA.index(clave) if clave in ORDEN_CATEGORIA else len(ORDEN_CATEGORIA),
        })

    filas.sort(key=lambda r: (r['temporada'], r['_rango'], r['nombre']))
    vistos = set()
    campos = ['id_equipo', 'temporada', 'orden', 'nombre', 'nombre_rfebm', 'categoria', 'competicion', 'estadio',
              'posicion', 'puntos', 'jugados', 'ganados', 'empatados', 'perdidos', 'goles_favor', 'goles_contra', 'partidos']
    with open(destino, 'w', encoding='utf-8') as f:
        f.write('DELETE FROM equipos;\n')
        orden = {}
        for r in filas:
            if (r['id_equipo'], r['temporada']) in vistos:
                sys.exit(f'Equipo repetido en {r["temporada"]}: {r["id_equipo"]}')
            vistos.add((r['id_equipo'], r['temporada']))
            r['orden'] = orden[r['temporada']] = orden.get(r['temporada'], -1) + 1
            linea = ('INSERT INTO equipos (' + ', '.join(campos) + ', importado) VALUES ('
                     + ', '.join(sql(r[c]) for c in campos) + ', ' + sql(ahora) + ');\n')
            if len(linea.encode('utf-8')) > 95000:
                sys.exit(f'La fila de {r["nombre"]} ({r["temporada"]}) supera el tamaño de sentencia de D1')
            f.write(linea)
    os.chmod(destino, 0o600)
    por_temporada = {}
    for r in filas:
        por_temporada[r['temporada']] = por_temporada.get(r['temporada'], 0) + 1
    for t in sorted(por_temporada):
        print(f'{t}: {por_temporada[t]} equipos')
    print(f'{len(filas)} filas → {destino}')


if __name__ == '__main__':
    main()
