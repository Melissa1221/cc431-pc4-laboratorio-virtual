// ============================================================
// epp.js — pantalla de entrada: EPP y normas de seguridad
// ------------------------------------------------------------
// Pautas que nos paso una quimica: antes de trabajar hay que
// ponerse el EPP y ubicar los equipos de seguridad. Cada prenda
// marcada aparece sobre la persona del dibujo (SVG).
// ============================================================
const $ = (s) => document.querySelector(s);
const items = [...document.querySelectorAll('.epp-item')];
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
