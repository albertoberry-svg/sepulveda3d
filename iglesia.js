// Iglesia de El Salvador (Subida El Salvador, 10), modelada a mano sobre su planta del Catastro y las alturas del LiDAR,
// a partir de las fotos que mandó Alberto. Ejes propios: u a lo largo de la nave (hacia el ábside), v hacia el norte.
import * as THREE from './vendor/three.module.js';
import { crearTaller } from './taller.js?v=2';
import { fusiona } from './economia.js?v=1';

// con el rally abierto encima, el mapa no repasa nada: daba un tirón cada 8 s
const jugando = () => document.getElementById('gamewrap')?.hidden === false;
export function crearIglesia(escena, aLocal, map, teja) {
  const grupo = new THREE.Group(); escena.add(grupo);
  const { grados, clara, sombra, madera, hierro, bronce, oro, gris, malla, pano, muro, faldon } =
    crearTaller(grupo, aLocal, teja, [-3.7504097, 41.2978591], [0.983, -0.182], [0.182, 0.983]);
  let G1 = 0, G2 = 0, G3 = 0;

  function construir() {
    while (grupo.children.length) grupo.children.pop().geometry.dispose();
    const suelo = G1 - 7; // las paredes se hunden para no quedar en el aire en la ladera
    // ---- nave ----
    const E = G1 + 12, C = G1 + 14.4;
    const sur = muro([-18.3, 0], [0, 0], suelo, E, gris), norte = muro([0, 12], [-18.3, 12], suelo, E, gris);
    const este = muro([0, 0], [0, 12], suelo, E, oro), oeste = muro([-18.3, 12], [-18.3, 0], suelo, E, gris);
    for (const x of [este, oeste]) x.forma(new THREE.Shape([[0, E], [12, E], [6, C]].map((p) => new THREE.Vector2(...p))), x === este ? oro : gris, 0);
    faldon([[-18.5, -0.45, E], [0.25, -0.45, E], [0.25, 6, C + 0.12], [-18.5, 6, C + 0.12]]);
    faldon([[0.25, 12.45, E], [-18.5, 12.45, E], [-18.5, 6, C + 0.12], [0.25, 6, C + 0.12]]);
    for (const s of [2.2, 9.2, 12.4, 17.3]) sur.rect(s - 0.3, s + 0.3, suelo, E - 0.45, gris, 0.28, 0.28);
    for (const s of [1, 6.5, 12, 17.3]) norte.rect(s - 0.45, s + 0.45, suelo, E - 0.45, gris, 0.4, 0.4);
    sur.cornisa(E); norte.cornisa(E);
    sur.ventana(5.2, G1 + 7.6, 1.3, 2.7); sur.ventana(14.8, G1 + 7.6, 1.3, 2.7); sur.arco(10.6, G1 + 7.4, 0.7, 1.2, sombra, 0.06);
    oeste.ventana(6, G1 + 9.2, 1.2, 2.6);
    este.rect(5.9, 6.1, G1 + 12.2, G1 + 13.4, sombra, 0.05);
    for (const s of [0.4, 11.6]) este.rect(s - 0.4, s + 0.4, suelo, E, oro, 0.25, 0.25);
    // espadaña sobre el hastial del ábside
    const esp = pano([0.05, 5.1], [0.05, 6.9]); esp.rect(0, 1.8, C - 0.5, C + 1.6, oro, 0.15, 0.5);
    esp.forma(new THREE.Shape([[-0.15, C + 1.6], [1.95, C + 1.6], [0.9, C + 2.15]].map((p) => new THREE.Vector2(...p))), clara, 0.2, 0.6);
    esp.arco(0.9, C + 0.35, 0.8, 1.15, sombra, 0.17); esp.arco(0.9, C + 0.55, 0.42, 0.55, bronce, 0.2);

    // ---- ábside: tramo recto y semicírculo en facetas ----
    const cu = 1.2, cv = 6, R = 5.3, A = G1 + 9.2;
    muro([0, cv - R], [cu, cv - R], suelo, A, oro).cornisa(A); muro([cu, cv + R], [0, cv + R], suelo, A, oro).cornisa(A);
    const q = (g, r = R) => [cu + r * Math.cos(g * Math.PI / 180), cv + r * Math.sin(g * Math.PI / 180)];
    for (let g = -90; g < 90; g += 12) {
      const w = muro(q(g), q(g + 12), suelo, A, oro); w.cornisa(A);
      w.rect(0, w.L, G1 + 5.55, G1 + 5.72, clara, 0.08, 0.1); w.rect(0, w.L, G1 + 0.7, G1 + 1.05, clara, 0.14, 0.18);
      faldon([[...q(g, R + 0.5), A], [...q(g + 12, R + 0.5), A], [cu, cv, G1 + 11.4]]);
    }
    for (const g of [-66, -22, 22, 66]) { const w = pano(q(g - 3, R + 0.05), q(g + 3, R + 0.05)); w.rect(w.L / 2 - 0.17, w.L / 2 + 0.17, suelo, A - 0.45, clara, 0.2, 0.22); w.rect(w.L / 2 - 0.3, w.L / 2 + 0.3, A - 0.75, A - 0.45, clara, 0.3, 0.3); }
    for (const g of [-44, 0, 44]) { const w = pano(q(g - 9, R + 0.04), q(g + 9, R + 0.04)); w.ventana(w.L / 2, G1 + 4.1, 1.15, 2.7, 0.2); }

    // ---- galería porticada al sur y al oeste ----
    const b = G3 + 4.7, t = G3 + 6.4, piso = G3 + 0.5;
    const galeria = (a, c, huecos) => {
      const w = pano(a, c), sh = new THREE.Shape([[0, suelo], [w.L, suelo], [w.L, b], [0, b]].map((p) => new THREE.Vector2(...p)));
      for (const [s, an, al, baja] of huecos) { const h = w.arcoSh(s, baja ? piso : piso + 0.9, an, al); sh.holes.push(new THREE.Path(h.getPoints(10))); }
      w.forma(sh, oro, 0, 0.6);
      for (const [s, an, al, baja] of huecos) { const z = (baja ? piso : piso + 0.9) + al - an / 2; for (const k of [-1, 1]) w.rect(s + k * an / 2 - 0.16, s + k * an / 2 + 0.16, z - 0.22, z, clara, 0.1, 0.8);
        const aro = new THREE.Shape(); aro.absarc(s, z, an / 2 + 0.28, 0, Math.PI, false); aro.absarc(s, z, an / 2, Math.PI, 0, true); w.forma(aro, clara, 0.05);
        if (baja) for (let x = s - an / 2 + 0.15; x < s + an / 2; x += 0.22) w.rect(x - 0.025, x + 0.025, piso, z - 0.2, hierro, -0.3, 0.05); }
      w.cornisa(b);
      return w;
    };
    galeria([-22.2, -4.3], [0, -4.3], [1.9, 4.3, 6.7, 9.1, 11.5, 14.6, 17.6, 20.2].map((s) => [s, s > 13 && s < 16 ? 2.2 : 1.8, s > 13 && s < 16 ? 3.6 : 2.6, s > 13 && s < 16]));
    galeria([0, -4.3], [0, 0.7], [[2.3, 2.6, 3.9, true]]);
    galeria([-22.2, 12], [-22.2, -4.3], [[5.2, 2.0, 3.4, true]]);
    muro([-18.3, 12], [-22.2, 12], suelo, b, gris).forma(new THREE.Shape([[0, b], [3.9, b], [0, t]].map((p) => new THREE.Vector2(...p))), gris, 0);
    sur.arco(14.6 - 3.9, piso, 1.9, 3.3, madera, 0.05); // portada dentro de la galería
    faldon([[-22.65, -4.75, b], [0.35, -4.75, b], [0.35, 0.05, t], [-18.3, 0.05, t]]);
    faldon([[-22.65, 12.3, b], [-22.65, -4.75, b], [-18.3, 0.05, t], [-18.3, 12.3, t]]);
    malla([[0, -4.3, b], [0, 0, b], [0, 0, t]], oro, (p) => [p[1] / 4, p[2] / 4]);
    // escalinata ante el arco del este
    for (let i = 0; i < 6; i++) { const w = pano([0.1 + (5 - i) * 0.36, -3.6], [0.1 + (5 - i) * 0.36, -0.4]); w.rect(0, w.L, suelo, piso - (5 - i) * 0.17, gris, 0.36, 0.36); }

    // ---- torre ----
    const u0 = -8.6, u1 = -0.8, v0 = 13.3, v1 = 21.2, T = G2 + 20.8, corte = G2 + 10.4;
    const caras = [[[u0, v0], [u1, v0]], [[u1, v0], [u1, v1]], [[u1, v1], [u0, v1]], [[u0, v1], [u0, v0]]];
    caras.forEach(([a, c], i) => {
      const w = muro(a, c, suelo, T, i === 1 || i === 0 ? oro : gris), L = w.L;
      w.rect(-0.25, L + 0.25, suelo, corte, i < 2 ? oro : gris, 0.25, 0.25); w.rect(-0.3, L + 0.3, corte, corte + 0.22, clara, 0.34, 0.34);
      for (const s of [0.35, L - 0.35]) { w.rect(s - 0.35, s + 0.35, corte, T - 0.2, i < 2 ? oro : gris, 0.16, 0.16); w.rect(s - 0.5, s + 0.5, suelo, corte, i < 2 ? oro : gris, 0.55, 0.3); }
      for (const z of [G2 + 15.7, G2 + 18.6]) w.rect(0, L, z, z + 0.18, clara, 0.2, 0.2);
      for (const s of [L * 0.33, L * 0.67]) {
        // campanas abajo
        w.arco(s, G2 + 13.4, 2.1, 3.6, clara, 0.06); w.arco(s, G2 + 13.4, 1.75, 3.35, gris, 0.09); w.arco(s, G2 + 13.4, 1.35, 3.1, sombra, 0.12);
        const c0 = new THREE.Shape(); c0.moveTo(s - 0.42, G2 + 14.3); c0.quadraticCurveTo(s - 0.3, G2 + 15.5, s, G2 + 15.5); c0.quadraticCurveTo(s + 0.3, G2 + 15.5, s + 0.42, G2 + 14.3); c0.lineTo(s - 0.42, G2 + 14.3); w.forma(c0, bronce, 0.16);
        w.rect(s - 0.6, s + 0.6, G2 + 15.5, G2 + 15.7, madera, 0.18);
        // ajimeces arriba
        w.arco(s, G2 + 17, 1.9, 3.1, clara, 0.06); w.arco(s, G2 + 17, 1.55, 2.9, gris, 0.09);
        for (const k of [-0.32, 0.32]) w.arco(s + k, G2 + 17.1, 0.5, 2.2, sombra, 0.12);
        w.rect(s - 0.07, s + 0.07, G2 + 17.1, G2 + 18.9, clara, 0.2, 0.1);
      }
      if (i === 0) w.rect(L * 0.6 - 0.1, L * 0.6 + 0.1, G2 + 6, G2 + 7.6, sombra, 0.3);
      w.cornisa(T);
    });
    const cima = [(u0 + u1) / 2, (v0 + v1) / 2, T + 1.9];
    for (const [a, c] of [[[u0 - 0.45, v0 - 0.45], [u1 + 0.45, v0 - 0.45]], [[u1 + 0.45, v0 - 0.45], [u1 + 0.45, v1 + 0.45]], [[u1 + 0.45, v1 + 0.45], [u0 - 0.45, v1 + 0.45]], [[u0 - 0.45, v1 + 0.45], [u0 - 0.45, v0 - 0.45]]]) faldon([[...a, T], [...c, T], cima]);
    const cruz = pano([cima[0] - 0.5, cima[1]], [cima[0] + 0.5, cima[1]]); cruz.rect(0.47, 0.53, cima[2] - 0.1, cima[2] + 1.5, hierro); cruz.rect(0.15, 0.85, cima[2] + 1.0, cima[2] + 1.08, hierro);
    fusiona(grupo);
  }

  let cotas = '';
  function asentar() {
    const z = (u, v) => (map.getTerrain() ? map.queryTerrainElevation(grados(u, v)) || 0 : 0);
    // cotas en los mismos puntos en que midió el LiDAR cada cuerpo
    const nuevas = [z(-6.9, 6.1), z(-4.4, 17.8), z(-14.2, 0.5)], clave = nuevas.map((v) => v.toFixed(1)).join();
    if (clave === cotas) return; cotas = clave; [G1, G2, G3] = nuevas; construir(); map.triggerRepaint();
  }
  map.on('idle', asentar); map.on('terrain', asentar); setTimeout(asentar, 1200); setInterval(() => { if (!map.isMoving() && !jugando()) asentar(); }, 8000);
  asentar();
  return grupo;
}
