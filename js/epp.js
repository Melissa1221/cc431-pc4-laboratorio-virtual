// ============================================================
// epp.js — pantalla de entrada: EPP y normas de seguridad
// ------------------------------------------------------------
// Pautas que nos paso una quimica: antes de trabajar hay que
// ponerse el EPP y ubicar los equipos de seguridad. Cada prenda
// marcada aparece sobre la persona del dibujo (SVG).
// ============================================================
const $ = (s) => document.querySelector(s);
const items = [...document.querySelectorAll('#epp .epp-item')];
const boton = $('#btn-entrar');

function actualizar() {
  // mostrar en el dibujo solo las prendas marcadas
  for (const capa of document.querySelectorAll('.epp-persona [data-epp]')) {
    const item = items.find((i) => i.dataset.epp === capa.dataset.epp);
    capa.style.opacity = item.classList.contains('hecho') ? 1 : 0;
  }
  const faltan = items.filter((i) => !i.classList.contains('hecho')).length;
  boton.disabled = faltan > 0;
  boton.textContent = faltan > 0 ? `Faltan ${faltan} para entrar` : 'Entrar al laboratorio';
}

items.forEach((i) => (i.onclick = () => (i.classList.toggle('hecho'), actualizar())));
boton.onclick = () => $('#epp').remove();
// ?entrar en la URL salta la pantalla (para pruebas)
if (new URLSearchParams(location.search).has('entrar')) $('#epp').remove();
actualizar();

// ---------- al terminar: lista de cierre ----------
// lab.js escucha el evento 'practica-terminada' para apagar los equipos.
const fin = $('#fin');
if (fin) {
const itemsFin = [...document.querySelectorAll('.fin-item')];
const botonFin = $('#btn-fin');
function actualizarFin() {
  const faltan = itemsFin.filter((i) => !i.classList.contains('hecho')).length;
  botonFin.disabled = faltan > 0;
  botonFin.textContent = faltan > 0 ? `Faltan ${faltan}` : 'Terminar práctica';
}
itemsFin.forEach((i) => (i.onclick = () => (i.classList.toggle('hecho'), actualizarFin())));
$('#btn-terminar').onclick = () => {
  itemsFin.forEach((i) => i.classList.remove('hecho'));
  actualizarFin();
  fin.hidden = false;
};
botonFin.onclick = () => {
  fin.hidden = true;
  dispatchEvent(new Event('practica-terminada'));
};
}
