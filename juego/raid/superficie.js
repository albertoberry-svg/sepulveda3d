// Suelo bajo las ruedas: asfalto, tierra, pedregal, barro, arena blanda y dunas.
// En arena la rueda se hunde al ir despacio y cava si patina: hay que llegar con inercia y mantener el gas.
export const NOMBRE = { asfalto: 'asfalto', tierra: 'pista de tierra', pedregal: 'pedregal', barro: 'barro', arena: 'arena blanda', duna: 'dunas' };
export function crearSuelo(C) {
  const S = { id: 'asfalto', nombre: NOMBRE.asfalto, hundido: 0, rodadura: 0 };
  S.mira = (mo, c) => { const N = mo.neumaticos, z = C.superficiePrueba; S.id = N[z] ? z : c.asfalto ? 'asfalto' : (c.dist || 0) < 3.7 + C.neumaticos.bordeTierra ? 'tierra' : 'barro'; S.nombre = NOMBRE[S.id]; return N[S.id]; };
  // coeficiente de rodadura: v en m/s, patina = deslizamiento medio de las ruedas motrices (0-1)
  S.arrastre = (h, sup, v, patina) => { const obj = sup.hunde ? Math.exp(-((v / sup.flota) ** 2)) : 0; S.hundido += (obj - S.hundido) * Math.min(1, h * (obj > S.hundido ? 1.6 : 5)); S.rodadura = sup.rodadura * (1 + (sup.hunde || 0) * S.hundido) + (sup.cava || 0) * Math.min(1, patina) * S.hundido; return S.rodadura; };
  S.reinicia = () => { S.hundido = 0; S.rodadura = 0; };
  return S;
}
