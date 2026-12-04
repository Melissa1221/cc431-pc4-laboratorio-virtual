// ============================================================
// ar.js — Laboratorio en realidad aumentada (MindAR + Three.js)
// ------------------------------------------------------------
// Como funciona MindAR (seguimiento de imagenes):
//   1. Antes, cada tarjeta se "compila" a targets/tarjetas.mind:
//      el compilador busca puntos clave (esquinas, bordes) de la imagen.
//   2. En vivo, MindAR busca esos puntos en cada frame de la camara y
//      estima la POSE de la tarjeta (posicion + rotacion).
//   3. Cada tarjeta tiene un "anchor": un Group de Three.js al que MindAR
//      le pone esa pose en cada frame. Lo que se agrega al anchor
//      aparece pegado encima de la tarjeta.
//
// El juego: junta dos tarjetas de reactivos frente a la camara y,
// si reaccionan, aparece un vaso entre ellas con la reaccion.
// Tocar un frasco (raycast) muestra su informacion.
// ============================================================
import * as THREE from 'three';
import { MindARThree } from 'mindar-image-three';
import { REACTIVOS, REACCIONES, describirMedida } from './quimica.js';
import { crearFrasco, crearVaso, crearClavo } from './objetos.js';
import { TransicionColor } from './efectos.js';
import { Mezcla } from './mezcla.js';
import { usarVideoComoCamara } from './camara-prueba.js';

const videoPrueba = new URLSearchParams(location.search).get('prueba');
if (videoPrueba) usarVideoComoCamara(videoPrueba);

// El orden DEBE ser el mismo con el que se compilo tarjetas.mind
// (ver herramientas/generar_tarjetas.py): el indice 0 es la tarjeta 1.
const ORDEN = ['vinagre', 'bicarbonato', 'peroxido', 'yoduro', 'soda', 'fenolftaleina', 'sulfato', 'amoniaco', 'hierro'];

// Distancia maxima entre los centros de dos tarjetas para que "se mezclen".
// MindAR mide en unidades donde el ancho de la tarjeta vale 1.
const DISTANCIA_MEZCLA = 1.7;

const $ = (id) => document.getElementById(id);

// ---------- texto 3D: un Sprite con una textura dibujada en un <canvas> ----------
// Un Sprite siempre mira a la camara, ideal para etiquetas.
function etiqueta3D(texto, fondo) {
  const lienzo = document.createElement('canvas');
  lienzo.width = 512;
  lienzo.height = 128;
  const ctx = lienzo.getContext('2d');
  ctx.fillStyle = fondo;
  ctx.beginPath();
  ctx.roundRect(4, 4, 504, 120, 60);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  // achicar la letra hasta que el texto entre en el canvas
  let tam = 64;
  do ctx.font = `bold ${tam}px Helvetica, Arial, sans-serif`;
  while (ctx.measureText(texto).width > 470 && (tam -= 4) > 20);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(texto, 256, 68);
  const textura = new THREE.CanvasTexture(lienzo);
  textura.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: textura, depthTest: false }));
  sprite.scale.set(0.44, 0.11, 1); // misma proporcion 4:1 que el canvas
  return sprite;
}

// de pie sobre la tarjeta, inclinado ~20° hacia la camara
const INCLINACION = 0.35;
const BASE_Y = -0.2; // la base del frasco, un poco abajo del centro de la tarjeta

async function iniciar() {
  // ---------- 1. MindAR crea la escena, la camara y el renderer ----------
  const mindar = new MindARThree({
    container: $('ar'),
    imageTargetSrc: 'targets/tarjetas.mind',
    maxTrack: 2, // seguir hasta 2 tarjetas a la vez (para poder mezclarlas)
    uiScanning: 'no', // usamos nuestro propio mensaje
    filterMinCF: 0.0001, // filtro One Euro: suaviza el temblor de la pose
    filterBeta: 0.001,
  });
  const { renderer, scene, camera } = mindar;

  scene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 2.2));
  const luz = new THREE.DirectionalLight(0xffffff, 1.5);
  luz.position.set(0, 2, 3);
  scene.add(luz);

  // ---------- 2. un anchor por tarjeta, con su frasco encima ----------
  const tarjetas = ORDEN.map((clave, indice) => {
    const r = REACTIVOS[clave];
    const anchor = mindar.addAnchor(indice);

    // La tarjeta es el plano XY del anchor y el eje Z sale hacia la camara.
    // El frasco esta modelado "de pie" en Y. Como la tarjeta casi siempre se
    // muestra de frente (el celular hacia la webcam), el frasco queda de pie
    // sobre la tarjeta, apenas inclinado hacia la camara, y adelantado en Z
    // para que flote delante del dibujo.
    let frasco;
    if (r.objeto === 'clavo') {
      // el hierro es un clavo acostado sobre la tarjeta
      frasco = crearClavo();
      frasco.rotation.x = Math.PI / 2;
      frasco.scale.setScalar(1.2);
      frasco.position.set(0, -0.1, 0); // a la altura del liquido del vaso: se ve sumergido
    } else {
      // fotosensibles: frasco ambar, como en el laboratorio
      frasco = crearFrasco(r.color, { ambar: r.fotosensible });
      frasco.rotation.x = INCLINACION;
      frasco.scale.setScalar(0.55);
      frasco.position.set(0, BASE_Y, 0);
    }
    frasco.userData.clave = clave;
    anchor.group.add(frasco);

    const texto = etiqueta3D(`${r.formula} · ${r.rotulo}`, '#10222e'); // con su concentracion
    texto.position.set(0, -0.3, 0.05); // sobre la franja del nombre
    anchor.group.add(texto);

    const t = { clave, anchor, frasco, visible: false };
    anchor.onTargetFound = () => {
      t.visible = true;
      mostrarReactivo(r);
    };
    anchor.onTargetLost = () => (t.visible = false);
    return t;
  });

  // ---------- 3. el vaso de reaccion (uno solo, se mueve al par activo) ----------
  const vaso = crearVaso();
  vaso.rotation.x = INCLINACION;
  vaso.scale.setScalar(0.42);
  vaso.visible = false;
  // redox: el clavo de la tarjeta se cubre de cobre
  const clavoAR = tarjetas.find((t) => t.clave === 'hierro').frasco;
  const colorClavo = new TransicionColor(clavoAR.userData.material);
  const clavoGris = () => {
    colorClavo.t = 1;
    clavoAR.userData.material.color.setHex(REACTIVOS.hierro.color);
  };
  const mezcla = new Mezcla(vaso, (ev) => {
    if (ev.tipo === 'reaccion' && ev.reaccion.efecto === 'deposito') colorClavo.ir(0xd08a62, 6);
    alEvento(ev);
  });
  let parActual = ''; // "vinagre+bicarbonato", para no repetir la reaccion

  // ---------- 4. raycast: tocar un frasco ----------
  // El toque se pasa a coordenadas normalizadas (-1..1) y se lanza un rayo
  // desde la camara. Solo se prueban los frascos de tarjetas visibles.
  const raycaster = new THREE.Raycaster();
  const toque = new THREE.Vector2();
  renderer.domElement.addEventListener('pointerdown', (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    toque.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    toque.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(toque, camera);
    const objetivos = tarjetas.filter((t) => t.visible).map((t) => t.frasco);
    const choque = raycaster.intersectObjects(objetivos, true)[0];
    if (!choque) return;
    let obj = choque.object;
    while (!obj.userData.clave) obj = obj.parent; // subir hasta el frasco
    obj.userData.salto = 1; // animacion de salto (ver el bucle)
    mostrarReactivo(REACTIVOS[obj.userData.clave]);
  });

  // ---------- 5. el bucle: revisar que pares de tarjetas estan cerca ----------
  const pA = new THREE.Vector3();
  const pB = new THREE.Vector3();
  const reloj = new THREE.Clock();

  await mindar.start();
  $('inicio').hidden = true;

  renderer.setAnimationLoop(() => {
    const dt = Math.min(reloj.getDelta(), 0.05);
    const visibles = tarjetas.filter((t) => t.visible);

    if (visibles.length === 0) pedir('Muestra a la cámara el celular con dos tarjetas');
    else if (visibles.length === 1) pedir('Veo una tarjeta: muestra la segunda al lado');

    if (visibles.length === 2) {
      const [a, b] = visibles;
      a.anchor.group.getWorldPosition(pA);
      b.anchor.group.getWorldPosition(pB);
      // distancia en el espacio de la camara, dividida entre la escala del
      // anchor para expresarla en "anchos de tarjeta"
      const escala = a.anchor.group.matrixWorld.getMaxScaleOnAxis();
      const distancia = pA.distanceTo(pB) / escala;

      if (distancia < DISTANCIA_MEZCLA) {
        pedir('¡Mezclando! Para otra reacción, cambia las tarjetas');
        const par = [a.clave, b.clave].sort().join('+');
        if (par !== parActual) {
          // si el par anterior era el redox, el clavo vuelve a ser gris
          clavoGris();
          parActual = par;
          // el vaso pasa a ser hijo del anchor A
          a.anchor.group.add(vaso);
          vaso.visible = true;
          mezcla.vaciar();
          mezcla.agregar(a.clave);
          mezcla.agregar(b.clave);
        }
        // ubicar el vaso a medio camino entre las dos tarjetas:
        // se lleva la posicion de B al sistema de coordenadas de A
        const bLocal = a.anchor.group.worldToLocal(pB.clone());
        vaso.position.set(bLocal.x / 2, bLocal.y / 2 + BASE_Y, 0.3);
      } else {
        pedir('Junta más las tarjetas');
      }
    }

    // si el par se separa, el vaso desaparece
    if (visibles.length < 2 && vaso.visible) {
      vaso.visible = false;
      parActual = '';
    }

    // animaciones: frascos que flotan y saltan al tocarlos
    const t = reloj.elapsedTime;
    for (const tj of tarjetas) {
      const f = tj.frasco;
      f.userData.salto = Math.max(0, (f.userData.salto || 0) - dt * 1.5);
      const s = f.userData.salto;
      f.position.z = 0.2 + Math.sin(t * 2) * 0.02 + Math.sin(s * Math.PI) * 0.3;
      f.rotation.y = s * Math.PI * 2; // una vuelta completa durante el salto
    }
    mezcla.actualizar(dt);
    colorClavo.actualizar(dt);
    renderer.render(scene, camera);
  });
}

// ---------- interfaz (HUD) ----------
const descubiertas = new Set();

function pintar(etiqueta, titulo, texto, clase = '') {
  $('hud-etiqueta').textContent = etiqueta;
  $('hud-titulo').textContent = titulo;
  $('hud-texto').textContent = texto;
  $('hud').className = 'ar-tarjeta ' + clase;
}

function mostrarReactivo(r) {
  const clave = Object.keys(REACTIVOS).find((k) => REACTIVOS[k] === r);
  pintar(`${r.formula} · ${r.rotulo}`, r.nombre, `${r.info}\n${describirMedida(clave)}\nPictograma: ${r.peligro}`);
}

let ultimoPedido = '';
function pedir(texto) {
  if (texto === ultimoPedido) return;
  ultimoPedido = texto;
  $('pista').textContent = texto;
}

function alEvento(ev) {
  if (ev.tipo === 'nada') {
    pintar('Sin reacción', `${ev.a.nombre} + ${ev.b.nombre}`, 'No reaccionan de forma visible. Prueba con otra tarjeta.');
  } else if (ev.tipo === 'reaccion') {
    const r = ev.reaccion;
    descubiertas.add(r.titulo);
    $('marcador').textContent = `${descubiertas.size} / ${totalAR} reacciones`;
    // el mismo calculo que en el laboratorio 3D
    pintar('¡Reacción!', r.titulo, `${r.ecuacion}\n${r.explicacion}\n\n${ev.calculo.lineas.join('\n')}`, 'reaccion');
    if (navigator.vibrate) navigator.vibrate(120);
  }
}

// reacciones que se pueden hacer con las tarjetas de esta pagina
const totalAR = REACCIONES.filter((r) => r.reactivos.every((c) => ORDEN.includes(c))).length;
$('marcador').textContent = `0 / ${totalAR} reacciones`;

// el modo AR se abre despues del vestuario (o con ?entrar para pruebas)
if (sessionStorage.getItem('vestuario') === 'listo' || new URLSearchParams(location.search).has('entrar')) {
  $('falta-vestuario').hidden = true;
  $('btn-vestuario').hidden = true;
  $('btn-saltar').hidden = true;
  $('btn-iniciar').hidden = false;
}

// para probar o grabar la demo sin pasar por el vestuario
$('btn-saltar').onclick = () => {
  sessionStorage.setItem('vestuario', 'listo');
  $('falta-vestuario').hidden = true;
  $('btn-vestuario').hidden = true;
  $('btn-saltar').hidden = true;
  $('btn-iniciar').hidden = false;
};

$('btn-iniciar').onclick = () => {
  $('btn-iniciar').textContent = 'Abriendo cámara…';
  iniciar().catch((err) => {
    console.error(err);
    $('btn-iniciar').textContent = 'No se pudo abrir la cámara';
  });
};
