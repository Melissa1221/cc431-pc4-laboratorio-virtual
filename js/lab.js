// ============================================================
// lab.js — Laboratorio virtual 3D (escritorio y celular)
// ------------------------------------------------------------
// Las 3 piezas de toda escena de Three.js:
//   1. Scene    -> el "mundo" donde se agregan los objetos
//   2. Camera   -> desde donde se mira (camara en perspectiva)
//   3. Renderer -> dibuja la escena vista por la camara en un <canvas>
// Encima: luces, controles de orbita, raycaster (clic sobre objetos)
// y un bucle de animacion que se repite en cada frame.
// ============================================================
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { REACTIVOS, INSTRUMENTOS, phDe } from './quimica.js';
import {
  crearVaso,
  crearMatraz,
  crearFrasco,
  crearProbeta,
  crearGradilla,
  crearMechero,
  crearBalanza,
  crearTermometro,
  crearGafas,
  crearClavo,
  crearExtintor,
  crearBotiquin,
  crearLunaReloj,
  crearPhmetro,
  crearBidon,
} from './objetos.js';
import { Guia } from './guia.js';
import { crearVestuario, pasosVestuario, PUERTA } from './vestuario.js';
import { TransicionColor } from './efectos.js';
import { Mezcla } from './mezcla.js';
import * as ui from './panel.js';

// ---------- 1. escena, camara y renderer ----------
const escena = new THREE.Scene();
escena.background = new THREE.Color(0xe9eef2);
escena.fog = new THREE.Fog(0xe9eef2, 12, 26); // niebla: lo lejano se aclara

// PerspectiveCamera(campo de vision en grados, aspecto, plano cercano, plano lejano)
const camara = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 100);
// x = 0.9 corre la vista a la derecha para que el panel no tape la escena
const POS_INICIAL = new THREE.Vector3(0.9, 3.4, 6.6);
const MIRA_INICIAL = new THREE.Vector3(0.9, 1.3, 0);
// En un celular vertical la escena no entra a lo ancho: alejar la camara
// y bajar el punto de mira (el panel ocupa la parte de abajo).
if (innerWidth < 760) {
  POS_INICIAL.set(0, 4.6, 12.5);
  MIRA_INICIAL.set(0, 0.2, 0);
}
camara.position.copy(POS_INICIAL);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.localClippingEnabled = true; // planos de corte por material (clavo sumergido)
document.getElementById('escena').appendChild(renderer.domElement);

// Segundo renderer, de HTML: pone etiquetas de texto sobre objetos 3D.
const etiquetas = new CSS2DRenderer();
etiquetas.setSize(innerWidth, innerHeight);
etiquetas.domElement.className = 'capa-etiquetas';
document.getElementById('escena').appendChild(etiquetas.domElement);

// Orbitar con el mouse (o con el dedo): rotar, acercar y desplazar.
const controles = new OrbitControls(camara, etiquetas.domElement);
controles.target.copy(MIRA_INICIAL);
controles.enableDamping = true; // inercia suave
controles.maxPolarAngle = Math.PI / 2.05; // no pasar por debajo del piso
controles.minDistance = 2;
controles.maxDistance = 16;

// ---------- 2. luces ----------
escena.add(new THREE.HemisphereLight(0xffffff, 0xb0b8c0, 1.6)); // luz de cielo + rebote del piso
const sol = new THREE.DirectionalLight(0xffffff, 2.2);
sol.position.set(4, 8, 5);
sol.castShadow = true;
sol.shadow.mapSize.set(2048, 2048);
sol.shadow.camera.left = -6;
sol.shadow.camera.right = 6;
sol.shadow.camera.top = 6;
sol.shadow.camera.bottom = -6;
escena.add(sol);

// ---------- 3. el cuarto ----------
const piso = new THREE.Mesh(
  new THREE.PlaneGeometry(40, 40),
  new THREE.MeshStandardMaterial({ color: 0xcfd8dc, roughness: 0.9 })
);
piso.rotation.x = -Math.PI / 2; // el plano nace vertical: se acuesta girando -90° en X
piso.receiveShadow = true;
escena.add(piso);

const pared = new THREE.Mesh(
  new THREE.PlaneGeometry(40, 12),
  new THREE.MeshStandardMaterial({ color: 0xf4f6f8 })
);
pared.position.set(0, 6, -3.2);
escena.add(pared);

// Mesa: tablero negro (como las mesas de laboratorio) sobre un mueble blanco.
const MESA_Y = 1.0; // altura de la superficie de la mesa
const mueble = new THREE.Mesh(
  new THREE.BoxGeometry(7, MESA_Y - 0.06, 2.4),
  new THREE.MeshStandardMaterial({ color: 0xfafafa })
);
mueble.position.y = (MESA_Y - 0.06) / 2;
mueble.castShadow = mueble.receiveShadow = true;
escena.add(mueble);
const tablero = new THREE.Mesh(
  new THREE.BoxGeometry(7.2, 0.08, 2.6),
  new THREE.MeshStandardMaterial({ color: 0x263238, roughness: 0.5 })
);
tablero.position.y = MESA_Y - 0.04;
tablero.receiveShadow = true;
escena.add(tablero);

// Repisa en la pared para los reactivos.
const REPISA_Y = 2.35;
const repisa = new THREE.Mesh(
  new THREE.BoxGeometry(6.4, 0.08, 0.6),
  new THREE.MeshStandardMaterial({ color: 0x8b5a2b })
);
repisa.position.set(0, REPISA_Y - 0.04, -2.85);
repisa.castShadow = true;
escena.add(repisa);

// Las sombras se activan objeto por objeto (recorriendo todos sus hijos).
function conSombra(obj) {
  obj.traverse((h) => {
    if (h.isMesh) h.castShadow = true;
  });
  return obj;
}

// Etiqueta HTML flotante sobre un objeto.
function etiqueta(texto, clase = 'etiqueta') {
  const div = document.createElement('div');
  div.className = clase;
  div.textContent = texto;
  return new CSS2DObject(div);
}

// ---------- 4. instrumentos (el recorrido) ----------
// "clicables" guarda todo lo que el raycaster puede tocar.
const clicables = [];

const vaso = conSombra(crearVaso());
vaso.position.set(0, MESA_Y, 0.2);
vaso.scale.setScalar(1.1);
escena.add(vaso);
clicables.push(vaso);

const termometro = conSombra(crearTermometro());
termometro.position.set(0.32, MESA_Y + 0.1, 0.2);
termometro.rotation.z = -0.25; // apoyado dentro del vaso
escena.add(termometro);
clicables.push(termometro);

const colocar = [
  [crearMatraz(), -1.6, 0.3],
  [crearProbeta(), -2.5, -0.3],
  [crearGradilla(), 2.3, -0.4],
  [crearMechero(), 1.4, 0.5],
  [crearBalanza(), -2.6, 0.7],
  [crearGafas(), 0.9, 0.95],
];
for (const [obj, x, z] of colocar) {
  conSombra(obj);
  obj.position.set(x, MESA_Y, z);
  escena.add(obj);
  clicables.push(obj);
}
// equipos de seguridad: ubicarlos es lo primero al entrar (y entran al recorrido)
const seguridad = [
  [crearExtintor(), -4.0, 0, 0.6],
  [crearBotiquin(), -4.3, 2.3, -3.1],
];
// bidones de residuos: uno por tipo (cada uno se puede tocar por separado)
const BIDONES = {
  organicos: crearBidon(0x2a9d4b, 'ORGÁNICOS'),
  inorganicos: crearBidon(0x1f6feb, 'INORGÁNICOS'),
  acidos: crearBidon(0xd62828, 'ÁCIDOS'),
  cianuros: crearBidon(0xe0a800, 'CIANUROS'),
};
Object.values(BIDONES).forEach((b, i) => {
  b.userData.instrumento = 'residuos';
  seguridad.push([b, 3.75 + i * 0.4, 0, 0.4]);
});
for (const [obj, x, y, z] of seguridad) {
  conSombra(obj);
  obj.position.set(x, y, z);
  escena.add(obj);
  clicables.push(obj);
}

const matraz = colocar[0][0];
const probeta = colocar[1][0];
probeta.userData.casa = probeta.position.clone();
const balanza = colocar[4][0];

// pantalla de la balanza: una etiqueta HTML pegada al visor
const visorBalanza = etiqueta('0,00 g', 'etiqueta etiqueta-visor');
visorBalanza.position.set(0, 0.12, 0.4);
balanza.add(visorBalanza);
function ponerBalanza(g) {
  visorBalanza.element.textContent = g === null ? '' : `${g.toFixed(2).replace('.', ',')} g`;
}

// luna de reloj sobre el plato de la balanza
const luna = conSombra(crearLunaReloj());
luna.position.set(balanza.position.x, MESA_Y + 0.21, balanza.position.z + 0.05);
luna.userData.casa = luna.position.clone();
escena.add(luna);
clicables.push(luna);

// pH-metro: hay que calibrarlo antes de medir
const phmetro = conSombra(crearPhmetro());
phmetro.position.set(3.0, MESA_Y, 0.75);
phmetro.rotation.y = -0.4;
escena.add(phmetro);
clicables.push(phmetro);
const visorPh = etiqueta('pH --', 'etiqueta etiqueta-visor');
visorPh.position.set(0, 0.24, 0);
phmetro.add(visorPh);
let calibrado = false;
let calibrando = false;

function usarPhmetro() {
  if (calibrando) return;
  if (!calibrado) {
    // calibracion con tres soluciones buffer
    calibrando = true;
    ui.mostrarAviso('pH-metro', 'Primero se calibra con soluciones buffer de pH 7, 4 y 10. Siempre antes de usarlo.');
    const pasos = ['buffer 7,00', 'buffer 4,00', 'buffer 10,00', 'calibrado ✓'];
    pasos.forEach((p, i) =>
      setTimeout(() => {
        visorPh.element.textContent = p;
        if (i === pasos.length - 1) {
          calibrado = true;
          calibrando = false;
          setTimeout(medirPh, 800);
        }
      }, i * 900)
    );
    return;
  }
  medirPh();
}

function medirPh() {
  const ph = phDe(mezcla.contenido);
  visorPh.element.textContent = ph === null ? 'pH --' : `pH ${ph.toFixed(2).replace('.', ',')}`;
  ui.mostrarAviso(
    'pH-metro',
    ph === null
      ? 'No hay una solución con pH calculable en el vaso (vacío, o un caso que no se calcula aquí).'
      : `pH del vaso: ${ph.toFixed(2).replace('.', ',')}. Se calcula con [H⁺] = √(Ka·C), [OH⁻] o Henderson-Hasselbalch según lo que haya.`
  );
}
matraz.userData.ponerNivel(0.6);
matraz.userData.liquido.material.color.setHex(0x3ddc84);
const mechero = colocar[3][0];

// ---------- 5. frascos de reactivos en la repisa ----------
const claves = Object.keys(REACTIVOS).filter((c) => !REACTIVOS[c].objeto); // el clavo va en la mesa
const frascos = {};
claves.forEach((clave, i) => {
  const r = REACTIVOS[clave];
  const f = conSombra(crearFrasco(r.color, { ambar: r.fotosensible }));
  f.position.set(-2.8 + i * 0.8, REPISA_Y, -2.8);
  f.userData.reactivo = clave;
  f.userData.casa = f.position.clone(); // a donde vuelve despues de verter
  const e = etiqueta(`${r.formula}\n${r.rotulo}`, 'etiqueta etiqueta-frasco');
  e.position.y = 1.0;
  f.add(e);
  escena.add(f);
  clicables.push(f);
  frascos[clave] = f;
});

// El clavo de hierro: un reactivo solido que se mete entero al vaso.
const clavo = conSombra(crearClavo());
clavo.position.set(-0.75, MESA_Y, 0.85);
clavo.userData.reactivo = 'hierro';
clavo.userData.casa = clavo.position.clone();
const eClavo = etiqueta('Fe', 'etiqueta etiqueta-frasco');
eClavo.position.y = 0.25;
clavo.add(eClavo);
escena.add(clavo);
clicables.push(clavo);
frascos.hierro = clavo;
// Solo la parte SUMERGIDA del clavo se cubre de cobre. Se usan dos copias del
// clavo con PLANOS DE CORTE (clipping planes) a la altura del liquido:
//   - la copia de cobre se dibuja solo por debajo del nivel (y <= h)
//   - el clavo gris original, solo por encima (y >= h)
// Un Plane(normal, constante) deja los puntos donde normal·p + constante >= 0.
const planoDebajo = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
const planoEncima = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
// el cobre: poco metalico (sin mapa de entorno, un metal muy reflectivo se ve
// oscuro) y con algo de brillo propio para que se note a traves del azul
const matCobre = new THREE.MeshStandardMaterial({ metalness: 0.25, roughness: 0.45, emissive: 0x000000 });
matCobre.clippingPlanes = [planoDebajo];
const clavoCobre = clavo.userData.clavo.clone(true);
clavoCobre.traverse((h) => h.isMesh && (h.material = matCobre));
clavoCobre.visible = false;
clavo.add(clavoCobre);
const colorClavo = new TransicionColor(matCobre);

// altura (en el mundo) de la superficie del liquido del vaso
function ponerNivelCorte() {
  const liq = vaso.userData.liquido;
  const h = vaso.position.y + (liq.position.y + liq.scale.y) * vaso.scale.y;
  planoDebajo.constant = h;
  planoEncima.constant = -h;
}

function cobrizar() {
  matCobre.color.setHex(REACTIVOS.hierro.color);
  clavoCobre.visible = true;
  clavo.userData.material.clippingPlanes = [planoEncima];
  colorClavo.ir(0xff8a55, 5); // cobre: rosado-anaranjado (como en el video de referencia)
  brilloCobre = 0;
}

let brilloCobre = 1;
function actualizarCobre(dt) {
  // el brillo propio crece junto con el color
  brilloCobre = Math.min(1, brilloCobre + dt / 5);
  matCobre.emissive.setRGB(0.35 * brilloCobre, 0.12 * brilloCobre, 0.05 * brilloCobre);
}

function devolverClavo() {
  if (!clavo.userData.dentro) return;
  clavo.userData.dentro = false;
  clavo.position.copy(clavo.userData.casa);
  clavo.rotation.set(0, 0, 0);
  clavoCobre.visible = false;
  clavo.userData.material.clippingPlanes = [];
  colorClavo.t = 1;
}

// ---------- 6. la mezcla (datos + animacion) ----------
// Rotulo del vaso: en el laboratorio toda solucion se rotula
// (casi todas son transparentes y no se sabe que hay adentro).
const rotulo = etiqueta('', 'etiqueta etiqueta-rotulo');
rotulo.position.set(0, 0.55, 0.5); // pegado al frente del vaso, como un sticker
rotulo.visible = false;
vaso.add(rotulo);

function rotular() {
  const partes = mezcla.contenido.map((c) => {
    const m = REACTIVOS[c].medida;
    return `${REACTIVOS[c].formula} ${m.masa ? m.masa + ' g' : m.volumen + ' mL'}`;
  });
  rotulo.element.textContent = partes.join(' + ');
  rotulo.visible = partes.length > 0;
}

function alEvento(ev) {
  // si el clavo quedo de una mezcla anterior, vuelve a la mesa
  if (ev.tipo === 'agregado' && ev.clave !== 'hierro') devolverClavo();
  // redox: el clavo se cubre de cobre (gris -> anaranjado)
  if (ev.tipo === 'reaccion' && ev.reaccion.efecto === 'deposito') cobrizar();
  ui.mostrarEvento(ev);
  rotular();
}
const mezcla = new Mezcla(vaso, alEvento);

function vaciarTodo() {
  mezcla.vaciar();
  devolverClavo();
  rotular();
}

// ---------- 7. raycaster: saber que objeto esta bajo el mouse ----------
// Se lanza un rayo desde la camara que pasa por el pixel del mouse.
// El mouse se pasa a coordenadas normalizadas (NDC): de -1 a 1 en x e y.
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
let resaltado = null;

// Sube por los padres hasta encontrar el objeto "raiz" clicable
// (el rayo choca con una malla hija: la tapa, el liquido, etc.).
function raizClicable(obj) {
  while (obj && !clicables.includes(obj)) obj = obj.parent;
  return obj;
}

function objetoBajo(evento) {
  const rect = renderer.domElement.getBoundingClientRect();
  mouse.x = ((evento.clientX - rect.left) / rect.width) * 2 - 1;
  mouse.y = -((evento.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(mouse, camara);
  const choques = raycaster.intersectObjects(clicables, true);
  return choques.length ? raizClicable(choques[0].object) : null;
}

function resaltar(obj) {
  if (resaltado === obj) return;
  if (resaltado) resaltado.scale.multiplyScalar(1 / 1.08);
  resaltado = obj;
  if (resaltado) resaltado.scale.multiplyScalar(1.08);
  etiquetas.domElement.style.cursor = obj ? 'pointer' : 'grab';
}

etiquetas.domElement.addEventListener('pointermove', (e) => resaltar(objetoBajo(e)));

// Distinguir clic de arrastre (al orbitar tambien se suelta el mouse).
let inicioToque = null;
etiquetas.domElement.addEventListener('pointerdown', (e) => (inicioToque = [e.clientX, e.clientY]));
etiquetas.domElement.addEventListener('pointerup', (e) => {
  if (!inicioToque) return;
  const mov = Math.hypot(e.clientX - inicioToque[0], e.clientY - inicioToque[1]);
  inicioToque = null;
  if (mov > 6) return; // fue arrastre, no clic
  const obj = objetoBajo(e);
  if (!obj) return;
  if (guia.clic(obj)) return; // durante el vestuario o el cierre, manda la guia
  if (obj.userData.reactivo) verter(obj);
  else if (obj === phmetro) usarPhmetro();
  else ui.mostrarInstrumento(INSTRUMENTOS[obj.userData.instrumento]);
});

// ---------- 8. animacion de verter (con trasvase) ----------
// Como en un laboratorio real, el reactivo NO va directo del frasco al vaso:
//   liquidos -> se trasvasan a la probeta, se mide el volumen y de ahi al vaso
//               (asi nunca se contamina el frasco original)
//   solidos  -> se pesan en una luna de reloj sobre la balanza tarada
//   gotas    -> el indicador se echa directo (3 gotas)
// Cada paso es un "tramo" de una cola: viajar, inclinar, enderezar o una
// accion. Los tramos se ejecutan uno tras otro, interpolando con una curva suave.
const cola = [];
let ocupado = false;
const suave = (t) => t * t * (3 - 2 * t);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const viaje = (obj, hasta, dur = 1.0, arco = 0.5) => ({ tipo: 'viaje', obj, hasta, dur, arco });
const inclinar = (obj, ang, dur = 0.6) => ({ tipo: 'girar', obj, ang, dur });
const accion = (fn) => ({ tipo: 'accion', fn });
const volver = (obj) => viaje(obj, obj.userData.casa);

function verter(frasco) {
  if (ocupado || guia.activa) return;
  ocupado = true;
  mechero.userData.llama.visible = true; // por si se habia cerrado la practica
  ponerBalanza(0);
  const clave = frasco.userData.reactivo;
  const r = REACTIVOS[clave];
  const m = r.medida;
  const nota = r.fotosensible ? ' Es fotosensible: frasco ámbar, y al terminar se envuelve en papel aluminio.' : '';
  const aviso = (paso) => ui.mostrarEvento({ tipo: 'vertiendo', reactivo: r, clave, paso: paso + nota });
  const sobreVaso = vaso.position.clone().add(V(-0.55, 1.45, 0));

  if (frasco === clavo) {
    // el clavo no se vierte: se suelta dentro del vaso y se queda ahi
    aviso('Se introduce el clavo en la solución.');
    const arriba = vaso.position.clone().add(V(-0.1, 1.5, 0));
    const adentro = vaso.position.clone().add(V(-0.1, 0.05, 0));
    cola.push(
      { ...viaje(clavo, arriba, 1.2, 0.4), girarA: -1.25 },
      viaje(clavo, adentro, 0.6, 0),
      accion(() => {
        clavo.userData.dentro = true;
        mezcla.agregar('hierro');
      })
    );
  } else if (m.masa) {
    // SOLIDO: balanza nivelada y tarada -> luna de reloj -> vaso
    aviso('Balanza nivelada y tarada (0,00 g). Se pesa el sólido en la luna de reloj.');
    const sobreLuna = luna.position.clone().add(V(-0.5, 1.0, 0));
    cola.push(
      accion(() => ponerBalanza(0)),
      viaje(frasco, sobreLuna),
      inclinar(frasco, -1.9),
      accion(() => {
        luna.userData.monton.visible = true;
        luna.userData.monton.material.color.setHex(r.color);
        ponerBalanza(m.masa);
        aviso(`Pesado: ${m.masa.toFixed(2).replace('.', ',')} g. Ahora la luna de reloj va al vaso.`);
      }),
      inclinar(frasco, 0),
      volver(frasco),
      viaje(luna, vaso.position.clone().add(V(-0.35, 1.3, 0))),
      inclinar(luna, -2.2, 0.5),
      accion(() => {
        luna.userData.monton.visible = false;
        mezcla.agregar(clave);
      }),
      inclinar(luna, 0, 0.5),
      volver(luna),
      accion(() => ponerBalanza(0))
    );
  } else if (m.volumen >= 1) {
    // LIQUIDO: frasco -> probeta (medir) -> vaso
    aviso('Se trasvasa a la probeta para medir: nunca se mete la pipeta al frasco original.');
    const sobreProbeta = probeta.position.clone().add(V(-0.5, 1.75, 0));
    cola.push(
      viaje(frasco, sobreProbeta),
      inclinar(frasco, -1.9),
      accion(() => {
        probeta.userData.liquido.material.color.setHex(r.color);
        probeta.userData.ponerNivel(m.volumen / 100); // probeta de 100 mL
        aviso(`Medido en la probeta: ${m.volumen} mL. Ahora se vierte al vaso.`);
      }),
      inclinar(frasco, 0),
      volver(frasco),
      viaje(probeta, vaso.position.clone().add(V(-1.25, 1.55, 0))),
      inclinar(probeta, -1.9),
      accion(() => {
        probeta.userData.ponerNivel(0);
        mezcla.agregar(clave);
      }),
      inclinar(probeta, 0),
      volver(probeta)
    );
  } else {
    // GOTAS (indicador): directo al vaso
    aviso('El indicador se agrega gota a gota: 3 gotas.');
    cola.push(
      viaje(frasco, sobreVaso),
      inclinar(frasco, -1.9),
      accion(() => mezcla.agregar(clave)),
      inclinar(frasco, 0),
      volver(frasco)
    );
  }
  // los fotosensibles se envuelven en aluminio despues de usarlos
  if (r.fotosensible) {
    cola.push(
      accion(() => frasco.userData.envolver()) // (no se avisa en el panel: taparia la reaccion)
    );
  }
  cola.push(accion(() => (ocupado = false)));
}

function actualizarCola(dt) {
  let tramo = cola[0];
  // las acciones son instantaneas: se ejecutan todas las seguidas
  while (tramo && tramo.tipo === 'accion') {
    cola.shift();
    tramo.fn();
    tramo = cola[0];
  }
  if (!tramo) return;
  if (tramo.t === undefined) {
    tramo.t = 0;
    tramo.desde = tramo.obj.position.clone();
    tramo.rotDesde = tramo.obj.rotation.z;
  }
  tramo.t = Math.min(1, tramo.t + dt / tramo.dur);
  const k = suave(tramo.t);
  const o = tramo.obj;
  if (tramo.tipo === 'viaje') {
    o.position.lerpVectors(tramo.desde, tramo.hasta, k);
    o.position.y += Math.sin(k * Math.PI) * tramo.arco; // arco hacia arriba
    if (tramo.girarA !== undefined) o.rotation.z = tramo.rotDesde + (tramo.girarA - tramo.rotDesde) * k;
  } else if (tramo.tipo === 'girar') {
    o.rotation.z = tramo.rotDesde + (tramo.ang - tramo.rotDesde) * k;
  }
  if (tramo.t >= 1) cola.shift();
}

// ---------- 8b. vestuario: la practica empieza antes de entrar ----------
// Una sala a la izquierda, detras de una pared con puerta. La Guia mueve a la
// persona de estacion en estacion; al terminar, la puerta se abre y la camara
// entra al laboratorio.
const vestuario = crearVestuario(escena, clicables);
const guia = new Guia({ escena, camara, controles, panel: ui.mostrarPaso, persona: vestuario.persona });
const params = new URLSearchParams(location.search);
if (params.has('debug')) Object.assign(window, { guia, vestuario, camara, controles, vaso, clavo }); // para pruebas automaticas

function entrarAlLab() {
  const p = vestuario.persona;
  // se abre la puerta, la persona la cruza y la camara entra al laboratorio
  guia.tweens.push({ dur: 1.2, t: 0, paso: (k) => vestuario.puerta.userData.abrir(k) });
  guia.caminar(PUERTA.clone().add(new THREE.Vector3(1.5, 0, 0)), PUERTA.clone().add(new THREE.Vector3(5, 0, 0)));
  guia.persona = null;
  guia.moverCamara(POS_INICIAL.clone(), MIRA_INICIAL.clone(), 2.2);
  setTimeout(() => document.body.classList.remove('en-vestuario'), 1200);
  setTimeout(() => {
    p.visible = false;
    if (params.get('para') === 'ar') {
      sessionStorage.setItem('vestuario', 'listo');
      location.href = 'ar.html';
      return;
    }
    ui.mostrarAviso('Laboratorio', 'Ya estás listo. Haz clic en un frasco de la repisa o elige un experimento.');
  }, 2300);
}

if (params.has('entrar')) {
  vestuario.persona.visible = false;
  vestuario.puerta.userData.abrir(1);
  ui.mostrarAviso('Laboratorio', 'Haz clic en un frasco de la repisa o elige un experimento.');
} else {
  document.body.classList.add('en-vestuario'); // oculta las etiquetas del lab (se verian a traves de la pared)
  camara.position.set(-11.5, 3.2, 7.5);
  controles.target.set(-11.5, 1.2, -1);
  guia.empezar(pasosVestuario(vestuario), entrarAlLab);
  // para probar o grabar la demo sin repetir los 10 pasos
  const saltar = document.getElementById('btn-saltar');
  saltar.hidden = false;
  saltar.onclick = () => {
    if (params.get('para') === 'ar') {
      sessionStorage.setItem('vestuario', 'listo');
      location.href = 'ar.html';
    } else location.search = '?entrar';
  };
}

// ---------- 8c. cerrar la practica (tambien guiado) ----------
// A que bidon va lo que hay en el vaso.
function bidonDe(contenido) {
  if (contenido.includes('vinagre')) {
    return ['organicos', 'Tiene ácido acético / acetato: es un residuo orgánico.'];
  }
  return ['inorganicos', 'Son sales en agua (cobre, sodio, potasio): residuo inorgánico. El cobre es un metal pesado: nunca al desagüe.'];
}

function pasosCierre() {
  const pasos = [];
  if (mezcla.contenido.length) {
    const [tipo, porque] = bidonDe(mezcla.contenido);
    const mensajes = {
      organicos: 'Este bidón es para residuos orgánicos.',
      inorganicos: 'Este bidón es para residuos inorgánicos.',
      acidos: 'Este es para ácidos concentrados; tu mezcla no lo es.',
      cianuros: '¡Nunca! Es solo para cianuros. Si se mezclan con ácidos liberan HCN, un gas muy tóxico.',
    };
    pasos.push({
      objetivo: BIDONES[tipo],
      titulo: 'Desecha el residuo',
      instruccion: 'Nada va al lavadero. ¿A qué bidón va lo que hay en el vaso?',
      porque: `${porque} Cada bidón está rotulado; ácidos y cianuros nunca juntos.`,
      alHacer: vaciarTodo,
      incorrectos: Object.entries(BIDONES)
        .filter(([k]) => k !== tipo)
        .map(([k, b]) => ({ obj: b, mensaje: mensajes[k] + ' Busca el correcto.' })),
    });
  }
  pasos.push(
    {
      objetivo: mechero,
      titulo: 'Apaga el mechero',
      instruccion: 'Apaga el mechero y cierra la llave del gas.',
      porque: 'Nunca se deja una llama encendida sin nadie al lado.',
      alHacer: () => (mechero.userData.llama.visible = false),
    },
    {
      objetivo: phmetro,
      titulo: 'pH-metro',
      instruccion: 'Enjuaga el electrodo y desconecta el pH-metro.',
      porque: 'El electrodo se enjuaga con agua desionizada y se guarda en su solución; así no se seca ni se contamina.',
      alHacer: () => {
        visorPh.element.textContent = '';
        calibrado = false;
      },
    },
    {
      objetivo: balanza,
      titulo: 'Balanza',
      instruccion: 'Limpia y desconecta la balanza.',
      porque: 'Restos de sólido en el plato alteran la próxima pesada y pueden corroerla.',
      alHacer: () => ponerBalanza(null),
    }
  );
  // fotosensibles usados que aun no se envolvieron
  for (const clave of ['peroxido', 'yoduro']) {
    const f = frascos[clave];
    pasos.push({
      objetivo: f,
      titulo: 'Guarda los reactivos',
      instruccion: `Guarda el ${REACTIVOS[clave].nombre.toLowerCase()}: es fotosensible.`,
      porque: 'Va en frasco ámbar y envuelto en papel aluminio, para que la luz no lo degrade. Todo frasco queda rotulado.',
      alHacer: () => f.userData.envolver(),
    });
  }
  return pasos;
}

ui.alTerminar(() => {
  if (guia.activa || ocupado) return;
  guia.empezar(pasosCierre(), () => {
    guia.moverCamara(POS_INICIAL.clone(), MIRA_INICIAL.clone(), 1.2);
    ui.mostrarAviso('Fin', 'Práctica terminada: residuos en su bidón, equipos apagados y reactivos guardados. Al salir, te quitas la bata y los guantes.');
  });
});

// ---------- 9. recorrido guiado: la camara visita cada instrumento ----------
const paradas = clicables.filter(
  (o, i, todos) => o.userData.instrumento && todos.findIndex((x) => x.userData.instrumento === o.userData.instrumento) === i
); // un solo alto por tipo de instrumento
let recorrido = null;

function irA(obj) {
  const p = new THREE.Vector3();
  obj.getWorldPosition(p);
  recorrido.desdePos = camara.position.clone();
  recorrido.desdeMira = controles.target.clone();
  recorrido.hastaMira = p.clone().add(new THREE.Vector3(0, 0.4, 0));
  recorrido.hastaPos = p.clone().add(new THREE.Vector3(0.6, 1.3, 2.2));
  recorrido.t = 0;
  ui.mostrarInstrumento(INSTRUMENTOS[obj.userData.instrumento], `${recorrido.i + 1} / ${paradas.length}`);
}

ui.alRecorrido((accion) => {
  if (accion === 'iniciar') {
    recorrido = { i: 0 };
    irA(paradas[0]);
  } else if (accion === 'siguiente' && recorrido) {
    recorrido.i = (recorrido.i + 1) % paradas.length;
    irA(paradas[recorrido.i]);
  } else if (accion === 'salir') {
    recorrido = { i: -1, t: 0, desdePos: camara.position.clone(), desdeMira: controles.target.clone(), hastaPos: POS_INICIAL.clone(), hastaMira: MIRA_INICIAL.clone(), fin: true };
  }
});

function actualizarRecorrido(dt) {
  if (!recorrido || recorrido.t === undefined || recorrido.t >= 1) return;
  recorrido.t = Math.min(1, recorrido.t + dt / 1.4);
  const k = suave(recorrido.t);
  camara.position.lerpVectors(recorrido.desdePos, recorrido.hastaPos, k);
  controles.target.lerpVectors(recorrido.desdeMira, recorrido.hastaMira, k);
  if (recorrido.fin && recorrido.t >= 1) recorrido = null;
}

// ---------- 10. botones del panel ----------
ui.alVaciar(vaciarTodo);
ui.alElegirExperimento((a, b) => {
  if (ocupado || guia.activa) return;
  vaciarTodo();
  verter(frascos[a]);
  // el segundo frasco sale cuando termina el primero
  const espera = setInterval(() => {
    if (!ocupado) {
      clearInterval(espera);
      verter(frascos[b]);
    }
  }, 100);
});

// ---------- 11. bucle de animacion ----------
const reloj = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(reloj.getDelta(), 0.05); // limitar dt si la pestana estuvo oculta
  const t = reloj.elapsedTime;

  actualizarCola(dt);
  guia.actualizar(dt);
  actualizarRecorrido(dt);
  mezcla.actualizar(dt);
  colorClavo.actualizar(dt);
  ponerNivelCorte();
  actualizarCobre(dt);
  termometro.userData.ponerTemperatura(mezcla.temperatura);
  ui.ponerTemperatura(mezcla.temperatura);
  ui.ponerVolumen(mezcla.volumen);

  // la llama del mechero parpadea (escala con dos senos)
  mechero.userData.llama.scale.set(1, 1 + Math.sin(t * 20) * 0.08 + Math.sin(t * 7) * 0.05, 1);

  controles.update();
  renderer.render(escena, camara);
  etiquetas.render(escena, camara);
});

// Si cambia el tamano de la ventana: actualizar aspecto y proyeccion.
addEventListener('resize', () => {
  camara.aspect = innerWidth / innerHeight;
  camara.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  etiquetas.setSize(innerWidth, innerHeight);
});
