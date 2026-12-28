// KART KZ2 · interruptor de pruebas.
//   true  = el kart solo existe en el ordenador donde se desarrolla (localhost). En rallysepulveda.com no sale en la lista de coches, ni en las salas, ni se descarga nada suyo.
//   false = PRODUCCIÓN: el kart sale para todo el mundo.
// Solo lo cambia Alberto. Al ponerlo en false hay que subir también la carpeta kart/ y los modelos mat/kart*.glb.gz y mat/m/kart*.glb.gz.
export const LOCAL_TEST_MODE = false;
const LOCAL = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) || /\.(test|localhost)$/.test(location.hostname);
export const KART_VISIBLE = !LOCAL_TEST_MODE || LOCAL; // ¿se ofrece el kart en esta página?
export const KART_DEPURA = LOCAL_TEST_MODE && LOCAL;   // reservado para pruebas (la telemetría ya no se abre sola: tecla F)
