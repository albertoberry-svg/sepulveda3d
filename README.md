# Sepúlveda 3D — modelo volumétrico (datos abiertos + software libre)

Visor web de los 1.653 edificios de Sepúlveda (Segovia, Catastro municipio 40227).

**Ver el visor** (necesita servidor local; `file://` no vale):
    python3 -m http.server 8000 --directory viewer      →  http://localhost:8000

**Regenerar datos** (venv con pyproj shapely numpy mapbox-earcut ifcopenshell):
    ../.venv/bin/python pipeline/build.py        # ~15 s; --no-ifc para omitir IFC

## Fuentes
- Catastro INSPIRE (edificios, partes y direcciones), D.G. del Catastro, CC BY 4.0.
  Ojo: su servidor no envía el certificado intermedio FNMT; se descarga de http://www.cert.fnmt.es/certs/ACSS2G2E.crt y se pasa a curl con --cacert.
- OpenStreetMap (ODbL): mapa base y nombres de núcleos (place=town/village/hamlet).
## Capas adicionales (pipeline/layers_data.py)
- `census` → población en celdas de 1 km² (INE, censo 2021). `terrain` → MDT05 del CNIG (WCS) a teselas Terrarium en `dem.zip`. `trees` → árboles repartidos sobre masas arboladas de OSM.
- WMS en directo: patrimonio y urbanismo (IDECyL), SIOSE (IGN), SIGPAC (FEGA), ortofoto PNOA (IGN).
## Método
- Altura = plantas sobre rasante de cada parte del edificio × 3 m (si falta el dato: 1 planta, marcado «estimada»; 0 plantas = 1 m).
- Núcleos = agrupaciones de edificios a <140 m, nombradas por el lugar OSM más cercano; <6 edificios = «Diseminado».
- IFC4 por edificio: Site > Building > plantas (y sótanos) > volúmenes extruidos; IfcMapConversion EPSG:25830; Pset «Catastro».
- GLB (y-up, origen en el centroide) y JSON por edificio; `sepulveda_completo.glb` con todo el pueblo.
## Limitaciones
Volumétrico: sin fachadas, cubiertas ni interiores. Plantas y año son los del Catastro (puede haber errores).
