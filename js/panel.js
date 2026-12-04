// ============================================================
// panel.js — la interfaz HTML (texto y botones) del laboratorio
// ------------------------------------------------------------
// Three.js dibuja el 3D; este archivo solo escribe en el panel
// lateral. Asi lab.js no se llena de codigo de HTML.
// ============================================================
import { REACCIONES, REACTIVOS, describirMedida } from './quimica.js';

const $ = (id) => document.getElementById(id);

function pintar({ etiqueta = '', titulo = '', ecuacion = '', texto = '', clase = '', calculo = [] }) {
  const caja = $('info');
  caja.className = 'info ' + clase;
  $('info-etiqueta').textContent = etiqueta;
  $('info-titulo').textContent = titulo;
  $('info-ecuacion').textContent = ecuacion;
  $('info-ecuacion').hidden = !ecuacion;
  $('info-texto').textContent = texto;
  $('info-boton').hidden = true;
  const lista = $('info-calculo');
  lista.replaceChildren(...calculo.map((l) => Object.assign(document.createElement('li'), { textContent: l })));
  lista.hidden = calculo.length === 0;
  // reiniciar la animacion de entrada
  caja.style.animation = 'none';
  void caja.offsetWidth;
  caja.style.animation = '';
}

export function mostrarInstrumento(ins, contador = '') {
  pintar({ etiqueta: contador ? `Recorrido · ${contador}` : 'Instrumento', titulo: ins.nombre, texto: ins.uso });
}

export function mostrarEvento(ev) {
  if (ev.tipo === 'vertiendo') {
    pintar({
      etiqueta: 'Vertiendo',
      titulo: ev.reactivo.nombre,
      ecuacion: ev.reactivo.formula,
      texto: ev.paso || ev.reactivo.info,
      calculo: [describirMedida(ev.clave), `Pictograma: ${ev.reactivo.peligro}`],
    });
  } else if (ev.tipo === 'agregado') {
    pintar({
      etiqueta: 'En el vaso',
      titulo: ev.reactivo.nombre,
      ecuacion: ev.reactivo.formula,
      texto: 'Ahora elige un segundo reactivo de la repisa.',
      calculo: [describirMedida(ev.clave)],
    });
  } else if (ev.tipo === 'nada') {
    pintar({
      etiqueta: 'Sin reacción visible',
      titulo: `${ev.a.nombre} + ${ev.b.nombre}`,
      texto: 'Estos dos no reaccionan de forma visible. Vacía el vaso y prueba otra combinación.',
      clase: 'nada',
    });
  } else if (ev.tipo === 'reaccion') {
    const r = ev.reaccion;
    pintar({
      etiqueta: '¡Reacción!',
      titulo: r.titulo,
      ecuacion: r.ecuacion,
      texto: r.explicacion,
      clase: 'reaccion',
      calculo: ev.calculo.lineas,
    });
    marcarDescubierta(r);
  }
}

// Paso de una practica guiada (vestuario o cierre), con boton opcional.
export function mostrarPaso({ etiqueta, titulo, texto, clase = '', boton, alBoton }) {
  pintar({ etiqueta, titulo, texto, clase });
  const b = $('info-boton');
  b.hidden = !boton;
  if (boton) {
    b.textContent = boton;
    b.onclick = () => {
      b.hidden = true;
      alBoton();
    };
  }
}

export function mostrarAviso(etiqueta, texto) {
  pintar({ etiqueta, titulo: { 'pH-metro': 'pH-metro', Fin: 'Laboratorio cerrado', Laboratorio: '¡Bienvenida al laboratorio!' }[etiqueta] || 'Atención', texto });
}

export function ponerTemperatura(t) {
  $('temperatura').textContent = `${t.toFixed(1)} °C`;
}

export function ponerVolumen(v) {
  $('volumen').textContent = `${Math.round(v)} mL`;
}

// ---------- experimentos sugeridos + contador de descubiertas ----------
const descubiertas = new Set();

function marcarDescubierta(r) {
  descubiertas.add(r.titulo);
  $('contador').textContent = `${descubiertas.size} / ${REACCIONES.length}`;
  document.querySelectorAll('.experimento').forEach((b) => {
    if (b.dataset.titulo === r.titulo) b.classList.add('hecho');
  });
}

export function alElegirExperimento(fn) {
  const lista = $('experimentos');
  for (const r of REACCIONES) {
    const b = document.createElement('button');
    b.className = 'experimento';
    b.dataset.titulo = r.titulo;
    const [a, c] = r.reactivos;
    b.innerHTML = `<strong>${r.titulo}</strong><span>${REACTIVOS[a].formula} + ${REACTIVOS[c].formula}</span>`;
    b.onclick = () => fn(a, c);
    lista.appendChild(b);
  }
  $('contador').textContent = `0 / ${REACCIONES.length}`;
}

export function alVaciar(fn) {
  $('btn-vaciar').onclick = () => {
    fn();
    pintar({
      etiqueta: 'Residuos',
      titulo: 'Vaso vacío',
      texto: 'El contenido va a su bidón de residuos rotulado, nunca al lavadero. Luego, haz clic en otro frasco.',
    });
  };
}

export function alTerminar(fn) {
  $('btn-terminar').onclick = fn;
}

export function alRecorrido(fn) {
  $('btn-recorrido').onclick = () => {
    fn('iniciar');
    $('btn-recorrido').hidden = true;
    $('controles-recorrido').hidden = false;
  };
  $('btn-siguiente').onclick = () => fn('siguiente');
  $('btn-salir').onclick = () => {
    fn('salir');
    $('btn-recorrido').hidden = false;
    $('controles-recorrido').hidden = true;
  };
}
