// Árbol de Navidad en la Plaza de España: prismas extruidos (como la meta del rally), luces que parpadean y estrella.
(function () {
  var LON = -3.748533, LAT = 41.297291, KX = 111320 * Math.cos(LAT * Math.PI / 180), KY = 110574;
  function pt(x, y) { return [LON + x / KX, LAT + y / KY]; }
  function prisma(cx, cy, r, lados, base, top, props) {
    var c = [], i, a; for (i = 0; i <= lados; i++) { a = (i % lados) / lados * 2 * Math.PI + Math.PI / lados; c.push(pt(cx + Math.cos(a) * r, cy + Math.sin(a) * r)); }
    var p = { b: base, t: top }; for (var k in props) p[k] = props[k];
    return { type: 'Feature', properties: p, geometry: { type: 'Polygon', coordinates: [c] } };
  }
  function datos() {
    var F = [], L = [], i, j;
    F.push(prisma(0, 0, 0.45, 8, 0, 1.3, { c: '#6b4626' }));
    // cuatro pisos de ramas: cada uno se estrecha hacia arriba en rodajas
    var pisos = [[1.0, 3.4, 2.9], [3.0, 5.4, 2.35], [5.0, 7.2, 1.8], [6.8, 9.0, 1.25]], n = 6, luces = 0;
    pisos.forEach(function (p, q) {
      var z0 = p[0], h = p[1] - p[0], R = p[2];
      for (i = 0; i < n; i++) F.push(prisma(0, 0, R * (1 - i / n * 0.78), 14, z0 + h * i / n, z0 + h * (i + 1) / n, { c: i % 2 ? '#1f6b34' : '#2a7d3f' }));
      // luces alrededor de cada piso, en dos alturas
      [[0, 1.0], [2, 0.74]].forEach(function (fila, m) {
        var rr = R * (1 - fila[0] / n * 0.78) + 0.06, cuantas = Math.max(6, Math.round(rr * 5));
        for (j = 0; j < cuantas; j++) { var a = j / cuantas * 2 * Math.PI + q * 0.5 + m * 0.3, z = z0 + h * fila[0] / n + 0.08;
          L.push(prisma(Math.cos(a) * rr, Math.sin(a) * rr, 0.17, 6, z, z + 0.34, { g: luces++ % 3 })); }
      });
    });
    F.push(prisma(0, 0, 0.12, 6, 9.0, 9.5, { c: '#e0a92a' }));
    // estrella: dibujo en cuadritos, en dos planos cruzados para verse desde cualquier lado
    var E = ['....#....', '....#....', '...###...', '#########', '.#######.', '..#####..', '..##.##..', '.##...##.', '.#.....#.'], s = 0.22;
    E.forEach(function (fila, r) { for (var k = 0; k < fila.length; k++) if (fila[k] === '#') { var u = (k - 4) * s, z = 9.4 + (E.length - 1 - r) * s;
      F.push(prisma(u, 0, s * 0.71, 4, z, z + s, { c: '#ffd21f', estrella: 1 })); if (k !== 4) F.push(prisma(0, u, s * 0.71, 4, z, z + s, { c: '#ffc400', estrella: 1 })); } });
    return [F, L];
  }
  var TONOS = ['#ff2d2d', '#ffd400', '#2fa8ff', '#ffffff', '#ff4fd8'];
  function init() {
    var map = window.map;
    if (!map || !map.getStyle || !map.isStyleLoaded()) return setTimeout(init, 500);
    if (map.getSource('arbol')) return;
    var d = datos();
    map.addSource('arbol', { type: 'geojson', data: { type: 'FeatureCollection', features: d[0] } });
    map.addSource('arbol-luces', { type: 'geojson', data: { type: 'FeatureCollection', features: d[1] } });
    var pintura = function (color) { return { 'fill-extrusion-color': color, 'fill-extrusion-base': ['get', 'b'], 'fill-extrusion-height': ['get', 't'], 'fill-extrusion-opacity': 1, 'fill-extrusion-vertical-gradient': false }; };
    map.addLayer({ id: 'arbol', type: 'fill-extrusion', source: 'arbol', minzoom: 14, paint: pintura(['get', 'c']) });
    map.addLayer({ id: 'arbol-luces', type: 'fill-extrusion', source: 'arbol-luces', minzoom: 14, paint: pintura('#ffd400') });
    var paso = 0;
    setInterval(function () {
      if (document.hidden || map.getZoom() < 14 || !map.getBounds().contains([LON, LAT]) || !map.getLayer('arbol-luces')) return;
      paso++;
      var col = function (g) { return (paso + g) % 3 === 0 ? '#24552f' : TONOS[(paso + g * 2) % TONOS.length]; }; // una de cada tres, apagada
      map.setPaintProperty('arbol-luces', 'fill-extrusion-color', ['match', ['get', 'g'], 0, col(0), 1, col(1), col(2)]);
      map.setPaintProperty('arbol', 'fill-extrusion-color', ['case', ['has', 'estrella'], paso % 2 ? '#fff6a8' : '#ffc400', ['get', 'c']]);
    }, 550);
  }
  init();
})();
