// ============================================================
// mezcla.js — un recipiente que recibe reactivos y reacciona
// ------------------------------------------------------------
// Une los DATOS (quimica.js) con las ANIMACIONES (efectos.js).
// Lo usan el laboratorio 3D y la realidad aumentada.
//
//   const mezcla = new Mezcla(vaso);
//   mezcla.agregar('vinagre');      // sube el nivel
//   mezcla.agregar('bicarbonato');  // -> reacciona
//   mezcla.actualizar(dt);          // en cada frame
// ============================================================
import { REACTIVOS, buscarReaccion, calcular, volumenDe, CAPACIDAD_VASO } from './quimica.js';
import { Burbujas, Espuma, TransicionColor, Precipitado } from './efectos.js';

export class Mezcla {
  // vaso: el Group que devuelve crearVaso() (tiene userData.liquido)
  constructor(vaso, alAvisar = () => {}) {
    this.vaso = vaso;
    this.alAvisar = alAvisar; // funcion que recibe la reaccion (o null)
    this.contenido = []; // claves de los reactivos que ya se echaron
    this.nivel = 0; // 0..1
    this.nivelObjetivo = 0;
    this.temperatura = 22; // °C
    this.volumen = 0; // mL dentro del vaso
    this.tempObjetivo = 22;

    const liquido = vaso.userData.liquido;
    this.color = new TransicionColor(liquido.material);

    // Los efectos se agregan como hijos del vaso: asi se mueven con el
    // (en AR el vaso esta pegado a una tarjeta que se mueve).
    this.burbujas = new Burbujas(220, 0.36, 1.25);
    this.espuma = new Espuma(140, 0.38, 1.0);
    this.precipitado = new Precipitado();
    vaso.add(this.burbujas.objeto, this.espuma.objeto, this.precipitado.objeto);
  }

  agregar(clave) {
    if (this.contenido.length >= 2) this.vaciar();
    const r = REACTIVOS[clave];
    this.contenido.push(clave);
    // el nivel sale del volumen real: 100 mL en un vaso de 150 mL = 2/3
    // (un solido casi no suma volumen: se dibuja una capa minima)
    this.volumen += volumenDe(clave);
    this.nivelObjetivo = Math.min(0.9, Math.max(0.05, this.volumen / CAPACIDAD_VASO));

    if (this.contenido.length === 1) {
      this.vaso.userData.liquido.material.color.setHex(r.color);
      this.alAvisar({ tipo: 'agregado', reactivo: r, clave });
      return null;
    }

    // Segundo reactivo: mezclar el color y buscar reaccion.
    const reaccion = buscarReaccion(this.contenido[0], this.contenido[1]);
    if (!reaccion) {
      this.color.ir(r.color, 0.8);
      this.alAvisar({ tipo: 'nada', a: REACTIVOS[this.contenido[0]], b: r });
      return null;
    }
    this.reaccionar(reaccion);
    return reaccion;
  }

  reaccionar(reaccion) {
    // el redox es lento: la solucion pierde el azul en varios segundos
    this.color.ir(reaccion.colorFinal, reaccion.efecto === 'deposito' ? 7 : 1.8);
    // la solucion de CuSO4 es transparente: se ve el clavo cubrirse de cobre
    if (reaccion.efecto === 'deposito') this.vaso.userData.liquido.material.opacity = 0.42;
    if (reaccion.efecto === 'precipitado') {
      this.precipitado.empezar(this.nivelObjetivo * this.vaso.userData.alturaMax);
    }
    if (reaccion.efecto === 'burbujas') this.burbujas.intensidad = 1.5;
    if (reaccion.efecto === 'espuma') {
      this.espuma.empezar();
      this.burbujas.intensidad = 0.6;
    }
    const calculo = calcular(reaccion, this.temperatura);
    // la temperatura sube lo que da el calculo (q = m·c·ΔT), no un numero inventado
    if (calculo.dT) this.tempObjetivo = this.temperatura + calculo.dT;
    this.alAvisar({ tipo: 'reaccion', reaccion, calculo });
  }

  vaciar() {
    this.contenido = [];
    this.nivelObjetivo = 0;
    this.burbujas.intensidad = 0;
    this.espuma.detener();
    this.precipitado.detener();
    this.vaso.userData.liquido.material.opacity = 0.6;
    this.temperatura = 22;
    this.tempObjetivo = 22;
    this.volumen = 0;
  }

  actualizar(dt) {
    // El nivel se acerca al objetivo poco a poco (efecto de verter).
    this.nivel += (this.nivelObjetivo - this.nivel) * Math.min(1, dt * 3);
    this.vaso.userData.ponerNivel(this.nivel);
    // Las burbujas se apagan solas con el tiempo.
    this.burbujas.intensidad = Math.max(0, this.burbujas.intensidad - dt * 0.12);
    // La temperatura sube rapido al valor de la reaccion y luego
    // el vaso se enfria lentamente hacia el ambiente (22 °C).
    this.temperatura += (this.tempObjetivo - this.temperatura) * Math.min(1, dt * 2);
    this.tempObjetivo += (22 - this.tempObjetivo) * dt * 0.01;

    this.color.actualizar(dt);
    this.burbujas.actualizar(dt);
    this.espuma.actualizar(dt);
    this.precipitado.actualizar(dt);
  }
}
