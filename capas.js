// (i) de cada capa y de cada modo de color: ventana con qué muestra, cómo se usa, fuente y avisos.
const CAT = 'Dirección General del Catastro (INSPIRE), CC BY 4.0.';
const JCYL = 'Junta de Castilla y León (IDECyL), consultado en directo.';
const PINCHA = 'Marca la capa y pincha en el mapa para ver la información de ese punto. Debajo de la casilla sale la leyenda.';
const COLOR = 'Pulsa el botón y mira la leyenda de colores debajo.';
// [qué muestra, cómo se usa, fuente, ojo]
const INFO = {
  parcels: ['Los contornos de las parcelas del Catastro, urbanas y rústicas, de la villa y las pedanías.', 'Acerca el mapa hasta verlas y pincha en una: se abre su ficha con superficie, croquis, protecciones y simulador.', CAT, 'El contorno catastral no sustituye a una medición ni a la escritura.'],
  relief: ['El terreno en tres dimensiones: hoces, cerros y laderas.', 'Viene activado. Quítalo para ver el mapa plano.', 'Modelo Digital del Terreno MDT05 (malla de 5 m), © IGN / CNIG.', 'La altura está un poco exagerada (15 %). No es un levantamiento topográfico.'],
  hill: ['Un sombreado que marca las pendientes y hace más legible el relieve.', 'Marca la casilla.', 'Modelo Digital del Terreno MDT05, © IGN / CNIG.', ''],
  ortho: ['La fotografía aérea en lugar del mapa dibujado.', 'Marca la casilla.', 'Ortofoto PNOA, © Instituto Geográfico Nacional.', 'La foto tiene su propia fecha de vuelo: puede no recoger obras recientes.'],
  trees: ['Árboles dibujados alrededor de los núcleos.', 'Cuanto más acercas, más se ven.', 'Masas arboladas y árboles sueltos de OpenStreetMap.', 'Es una representación orientativa: no son árboles reales concretos.'],
  names: ['Las etiquetas con el nombre de la villa y de las pedanías.', 'Pincha en un nombre para volar hasta ese pueblo.', 'Pedanías deducidas agrupando edificios, con nombres de OpenStreetMap.', ''],
  'af-vp': ['Cañadas, cordeles y veredas: franjas de terreno público para el paso del ganado.', 'Marca la casilla. Las parcelas afectadas avisan en su ficha y en el simulador.', 'Vías Pecuarias, © Junta de Castilla y León (IDECyL), descargado el 03/12/2026.', 'La franja es el eje con el ancho oficial a cada lado repartido a medias: orientativa. El límite real lo fija el deslinde.'],
  'af-mup': ['Los montes incluidos en el Catálogo de Utilidad Pública: dominio público forestal.', 'Marca la casilla. Las parcelas que caen dentro avisan en su ficha.', 'Montes de Utilidad Pública, © Junta de Castilla y León (IDECyL), descargado el 03/12/2026.', 'La precisión varía según el monte; ante la duda, el deslinde.'],
  'af-rn': ['Espacios de la Red Natura 2000: ZEC (hábitats y especies) y ZEPA (aves).', 'Marca la casilla. Las parcelas afectadas avisan en su ficha.', 'Red Natura 2000, © Junta de Castilla y León (IDECyL), descargado el 03/12/2026.', 'Es distinta del Parque Natural, aunque en parte coinciden.'],
  'af-cau': ['Ríos y arroyos, con una franja de 100 m a cada lado de su eje.', 'Marca la casilla. Las parcelas a 100 m o menos avisan en su ficha.', 'Cursos de agua, © Junta de Castilla y León (IDECyL), descargado el 03/12/2026.', 'No es un mapa de inundación: en esta zona no hay ninguno oficial, y eso no significa que no haya riesgo. La zona de policía legal se mide desde la orilla, no desde el eje.'],
  iss: ['La Estación Espacial Internacional, solo mientras sobrevuela España (península, Baleares o Canarias), con el recorrido que lleva.', 'Cuando pasa aparecen su icono y un aviso arriba a la derecha: pínchalos y la ficha dice si se puede ver desde Sepúlveda.', 'wheretheiss.at, consultado en directo.', 'Pasa pocas veces al día y tarda muy pocos minutos en cruzar: si no ves nada, es que ahora no está. El contorno de España usado es aproximado.'],
  aviones: ['Los aviones que están volando ahora sobre el término municipal de Sepúlveda, con la villa y sus pueblos.', 'Cuando uno cruza aparece en el mapa, con un aviso arriba a la derecha. Pínchalo para ver vuelo, compañía, ruta, altitud y velocidad.', 'adsb.lol (ODbL), red de receptores voluntarios; ruta y modelo de adsbdb.', 'Cruzan en uno o dos minutos y puede no haber ninguno. La posición entre actualizaciones es estimada, no salen todos y la altitud no se representa en el 3D.'],
  bic: ['Los Bienes de Interés Cultural: la categoría de protección más alta del patrimonio.', PINCHA, JCYL, 'Que algo no salga no significa que no tenga protección municipal.'],
  bicp: ['La zona alrededor de un Bien de Interés Cultural que también se protege.', PINCHA, JCYL, 'Las obras dentro suelen necesitar autorización de Patrimonio antes de la licencia municipal.'],
  yac: ['Los yacimientos arqueológicos catalogados.', PINCHA, JCYL, 'Remover el terreno ahí puede exigir un estudio o supervisión arqueológica previa.'],
  clas: ['Cómo clasifica el suelo el planeamiento: urbano, urbanizable o rústico.', PINCHA, JCYL, 'Es informativo y puede estar desactualizado: la fuente válida es el Ayuntamiento y la Junta.'],
  desc: ['Sectores de suelo que la Junta recoge en su capa de desclasificados.', PINCHA, JCYL, 'Si no ves nada, puede que en esa zona no haya ninguno.'],
  siose: ['Qué hay realmente sobre el terreno: cultivos, bosque, pastos, casco urbano, instalaciones…', PINCHA, 'SIOSE, © Instituto Geográfico Nacional.', 'Describe la ocupación del suelo, no lo que se puede construir.'],
  sigpac: ['Los recintos agrícolas, con su uso declarado, superficie y pendiente.', 'Acerca bastante el mapa para que aparezcan y pincha en uno.', 'SIGPAC, Ministerio de Agricultura / FEGA.', 'No equivale a la parcela catastral ni a la calificación urbanística. El servicio puede fallar a ratos.'],
  pob: ['Habitantes en cuadrículas de 1 km².', 'Pincha en una celda para ver edades, sexo y población extranjera.', 'Censo de Población y Viviendas 2021, © INE.', 'Cifras redondeadas; una celda puede incluir terreno de municipios vecinos y no equivale a una pedanía.'],
  vec: ['Evolución de la población por pueblo y datos de edad, renta y paro.', 'Marca la casilla: se abre una ventana con gráficos.', 'INE (Nomenclátor, Atlas de renta y Contabilidad Regional) y SEPE.', 'Renta, edad media y paro son solo del municipio; el PIB, solo de la provincia.'],
  elec: ['Resultados de las elecciones municipales de Sepúlveda de 2023 y 2019.', 'Marca la casilla y pincha en la etiqueta del Ayuntamiento.', 'Ministerio del Interior (Infoelectoral) y, para 2019, El País con datos del Ministerio.', 'Son del municipio completo, no por pedanía.'],
  ads: ['Viviendas anunciadas en venta (rojo) y en alquiler (azul).', 'Pincha en un punto para ver precio, resumen y enlace al anuncio.', 'Lista manual de anuncios de Idealista; la fecha de actualización sale al activar la capa.', 'La mayoría tienen ubicación aproximada y los anuncios pueden haber cambiado o caducado.'],
  reh: ['Publicidad. Resalta los edificios que el Catastro recoge como deteriorados o en ruina.', 'Marca la casilla: sale el recuento por pueblo con un botón para ir.', CAT + ' Capa promocional de Sebastián Gil Arquitectos.', 'El dato del Catastro puede no reflejar el estado actual del edificio.'],
  photos: ['Fotografías libres tomadas cerca de la zona que estás viendo.', 'Pincha en un punto azul para ver la foto, su autor y su licencia.', 'Wikimedia Commons, consultado en directo.', 'Solo aparecen las fotos que alguien ha subido y situado allí.'],
  'm:uniforme': ['Todos los edificios del mismo color.', COLOR, CAT, ''],
  'm:singulares': ['Distingue edificios públicos (ayuntamiento, iglesias, colegios, Guardia Civil, servicios) y comercios (alojamientos, restaurantes, bares, tiendas).', COLOR, 'OpenStreetMap y Catastro.', 'Es una lista orientativa: pueden faltar comercios o haber cerrado.'],
  'm:uso': ['El uso principal de cada edificio: residencial, agrícola o ganadero, industrial, oficinas, comercial o servicios públicos.', COLOR, CAT, 'Es el uso que consta en el Catastro, que puede no ser el real.'],
  'm:plantas': ['El número de plantas de cada edificio.', COLOR, CAT, 'La altura del modelo se calcula a 3 m por planta.'],
  'm:anyo': ['La época de construcción de cada edificio.', COLOR, CAT, 'En edificios antiguos el año del Catastro suele ser aproximado.'],
  'm:zona': ['La zona de las Normas Subsidiarias de Planeamiento de Sepúlveda (1998) que correspondería a cada edificio. Las pedanías van todas en un color (Título 12).', 'Tono fuerte: deducida por la calle. Tono claro: copiada de un edificio cercano. Gris: sin zona.', 'Normas Subsidiarias (BOCYL 12/01/1998) y modificaciones; reparto por zonas deducido por este visor.', 'No es el plano oficial. La zona exacta está en los planos del Ayuntamiento, y en el casco histórico prevalece el Plan Especial (2016).'],
  'm:estado': ['El estado de conservación: funcional, deteriorado o ruina.', COLOR, CAT, 'El dato del Catastro puede no reflejar el estado actual.'],
};

const modal = document.createElement('div'); modal.id = 'capmodal'; modal.hidden = true;
modal.innerHTML = '<div class="capwin" role="dialog" aria-modal="true" aria-labelledby="captit"><header><b id="captit"></b><button type="button" aria-label="Cerrar">×</button></header><div class="capbody"></div></div>';
document.body.appendChild(modal);
const cerrar = () => (modal.hidden = true);
modal.querySelector('header button').onclick = cerrar;
modal.addEventListener('click', (e) => { if (e.target === modal) cerrar(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrar(); });

function abrir(clave, nombre) {
  const x = INFO[clave];
  modal.querySelector('#captit').textContent = nombre;
  modal.querySelector('.capbody').innerHTML = [['Qué muestra', x[0]], ['Cómo se usa', x[1]], ['Fuente', x[2]], ['Ojo', x[3]]]
    .filter((s) => s[1]).map(([t, v]) => `<h6>${t}</h6><p>${v}</p>`).join('');
  modal.hidden = false; modal.querySelector('header button').focus();
}
// el botón va vacío (la «i» la pone el CSS) para no alterar el texto de la etiqueta
function boton(tag, clave, nombre) {
  const b = document.createElement(tag); b.className = 'capi';
  if (tag === 'button') b.type = 'button'; else { b.setAttribute('role', 'button'); b.tabIndex = 0; }
  b.title = `Información de «${nombre}»`; b.setAttribute('aria-label', b.title);
  const ir = (e) => { e.preventDefault(); e.stopPropagation(); abrir(clave, nombre); };
  b.addEventListener('click', ir);
  if (tag !== 'button') b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') ir(e); });
  return b;
}
document.querySelectorAll('#layers label.chk').forEach((l) => {
  const cb = l.querySelector('input'), clave = cb.dataset.wms || cb.id;
  if (!INFO[clave]) return;
  const nombre = [...l.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim();
  l.appendChild(boton('button', clave, nombre));
});
document.querySelectorAll('#modes button[data-k]').forEach((m) => {
  const clave = 'm:' + m.dataset.k, nombre = m.textContent.trim();
  if (INFO[clave]) m.appendChild(boton('span', clave, `Colorear por: ${nombre}`));
});
