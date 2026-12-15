// Estilo gráfico: REALISTA (suave, sombras blandas, reflejos) o PIXEL (el original). Se elige en la pantalla de selección y se recuerda.
import * as THREE from 'three';
export const REAL = (() => { try { return localStorage.getItem('sep3d_juego_estilo') !== 'pixel'; } catch (e) { return true; } })();
export const lamb = (color, o = {}) => (REAL ? new THREE.MeshStandardMaterial(Object.assign({ color, roughness: o.r === undefined ? 0.88 : o.r, metalness: o.m || 0 }, o.side !== undefined ? { side: o.side } : {})) : new THREE.MeshLambertMaterial({ color, flatShading: true }));
export function filtros(t, aniso = 8) { if (REAL) { t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; } else { t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; } return t; }
