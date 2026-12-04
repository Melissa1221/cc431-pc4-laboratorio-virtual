// ============================================================
// vestuario.js — la sala de antes de entrar al laboratorio
// ------------------------------------------------------------
// Pautas de una quimica: antes de trabajar hay que ponerse el EPP
// (bata, guantes de nitrilo, gafas, ropa larga y zapatos cerrados),
// ubicar los equipos de seguridad, leer los pictogramas y preparar
// el material (revisar fisuras, lavar con agua desionizada, secar).
// Aqui se arma la sala (a la izquierda del laboratorio, detras de
// una pared con puerta) y la lista de pasos para la Guia.
// ============================================================
import * as THREE from 'three';
import {
  crearPersona,
  crearPerchero,
  crearCajaGuantes,
  crearCalzado,
  crearCartelPictogramas,
  crearLavadero,
  crearEstufa,
  crearPuerta,
  crearVaso,
  crearGafas,
  crearExtintor,
  crearBotiquin,
  agregarFisura,
} from './objetos.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const PUERTA = V(-6.6, 0, 1.0);

export function crearVestuario(escena, clicables) {
  const sala = new THREE.Group();
  escena.add(sala);
  const poner = (obj, x, y, z, clic = true) => {
    obj.position.set(x, y, z);
    obj.traverse((h) => h.isMesh && (h.castShadow = true));
    delete obj.userData.instrumento; // no entran al recorrido del laboratorio
    sala.add(obj);
    if (clic) clicables.push(obj);
    return obj;
  };

  // pared divisoria con la puerta del laboratorio
  const muro = new THREE.MeshStandardMaterial({ color: 0xdfe5ea });
  const m1 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 4, 3.5), muro);
  m1.position.set(PUERTA.x, 2, -1.45);
  const m2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 4, 1.6), muro);
  m2.position.set(PUERTA.x, 2, 2.5);
  const m3 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.6, 1.4), muro);
  m3.position.set(PUERTA.x, 3.2, PUERTA.z);
  sala.add(m1, m2, m3);
  const puerta = poner(crearPuerta(), PUERTA.x, 0, PUERTA.z, false);
  puerta.rotation.y = -Math.PI / 2; // la cara del cartel mira al vestuario

  // mesas
  const mesaMat = new THREE.MeshStandardMaterial({ color: 0xc9b79c });
  const mesa = (x, z, ancho) => {
    const t = new THREE.Mesh(new THREE.BoxGeometry(ancho, 0.9, 0.7), mesaMat);
    t.position.set(x, 0.45, z);
    t.receiveShadow = true;
    sala.add(t);
  };
  mesa(-15.0, -2.5, 2.4); // material
  mesa(-9.9, -2.5, 1.9); // EPP

  const o = {};
  o.persona = poner(crearPersona(), -12, 0, 1.0, false);
  o.perchero = poner(crearPerchero(), -12.9, 0, -2.4);
  o.nitrilo = poner(crearCajaGuantes('NITRILO', 0x1f6feb), -10.5, 0.9, -2.4);
  o.latex = poner(crearCajaGuantes('LÁTEX', 0xc8a165), -9.95, 0.9, -2.4);
  o.gafas = poner(crearGafas(), -9.35, 0.9, -2.35);
  o.cerrados = poner(crearCalzado(true), -11.2, 0, 1.9);
  o.sandalias = poner(crearCalzado(false), -10.5, 0, 1.9);
  o.cartel = poner(crearCartelPictogramas(), -11.4, 2.3, -3.15);
  o.botiquin = poner(crearBotiquin(), -8.2, 2.0, -3.1);
  o.extintor = poner(crearExtintor(), -7.3, 0, -2.6);
  o.lavadero = poner(crearLavadero(), -17.0, 0, -2.5);
  o.estufa = poner(crearEstufa(), -14.2, 0.9, -2.5);
  // tres vasos para revisar: uno tiene una fisura
  o.vasos = [-15.9, -15.5, -15.1].map((x) => {
    const v = poner(crearVaso(), x, 0.9, -2.35);
    v.scale.setScalar(0.35);
    return v;
  });
  o.roto = o.vasos[1];
  agregarFisura(o.roto);
  o.puerta = puerta;
  return o;
}

// Los pasos, en el orden en que los haria una quimica.
export function pasosVestuario(o, avisar) {
  const frente = (obj, dz = 0.9) => {
    const p = new THREE.Vector3();
    obj.getWorldPosition(p);
    return V(p.x, 0, Math.min(p.z + dz, 1.2));
  };
  return [
    {
      objetivo: o.perchero,
      lugar: frente(o.perchero),
      titulo: 'Ponte la bata',
      instruccion: 'Ve al perchero y toma la bata de laboratorio.',
      porque: 'La bata protege la piel y la ropa de salpicaduras de reactivos. Va de manga larga y abotonada; se quita al salir del laboratorio.',
      alHacer: () => {
        o.persona.userData.ponerBata();
        o.perchero.userData.prenda.visible = false;
      },
    },
    {
      objetivo: o.nitrilo,
      lugar: frente(o.nitrilo),
      titulo: 'Guantes',
      instruccion: 'Elige los guantes correctos.',
      porque: 'Los de nitrilo resisten mejor a ácidos, bases y solventes, y no dan alergia. Cubren toda la mano.',
      alHacer: () => o.persona.userData.ponerGuantes(),
      incorrectos: [
        { obj: o.latex, mensaje: 'Los guantes de látex no se recomiendan: muchos solventes los atraviesan o degradan, y pueden dar alergia. Elige los de nitrilo.' },
      ],
    },
    {
      objetivo: o.gafas,
      lugar: frente(o.gafas),
      titulo: 'Gafas de seguridad',
      instruccion: 'Ponte las gafas de seguridad.',
      porque: 'Una sola gota de NaOH o de ácido en el ojo puede causar daño permanente. Las gafas son obligatorias durante toda la práctica.',
      alHacer: () => {
        o.persona.userData.ponerGafas();
        o.gafas.visible = false;
      },
    },
    {
      objetivo: o.cerrados,
      lugar: frente(o.cerrados, -0.7),
      titulo: 'Ropa larga y zapatos cerrados',
      instruccion: 'Elige el calzado para entrar al laboratorio.',
      porque: 'La ropa debe cubrir todo el cuerpo y los zapatos deben ser cerrados: si cae un reactivo o se rompe un vidrio, no llega a la piel.',
      alHacer: () => {
        o.persona.userData.ponerZapatos();
        o.cerrados.visible = false;
      },
      incorrectos: [
        { obj: o.sandalias, mensaje: 'Con sandalias el pie queda expuesto a derrames y vidrios rotos. Elige zapatos cerrados.' },
      ],
    },
    {
      objetivo: o.botiquin,
      lugar: frente(o.botiquin, 1.6),
      vista: V(-2.4, 1.4, 3.4), // desde la izquierda: a la derecha esta la pared
      titulo: 'Ubica el botiquín y el lavaojos',
      instruccion: 'Antes de empezar, ubica el botiquín y el lavaojos.',
      porque: 'Si cae un reactivo en los ojos: lavaojos al menos 15 minutos y avisar al profesor. En una emergencia no hay tiempo de buscarlos.',
    },
    {
      objetivo: o.extintor,
      lugar: frente(o.extintor, 1.5),
      vista: V(-2.6, 1.4, 3.2),
      titulo: 'Ubica el extintor',
      instruccion: 'Ubica el extintor.',
      porque: 'Saber dónde está antes de empezar ahorra segundos que importan si algo se inflama (la fenolftaleína va disuelta en etanol, que es inflamable).',
    },
    {
      objetivo: o.cartel,
      lugar: frente(o.cartel, 1.8),
      titulo: 'Lee los pictogramas',
      instruccion: 'Revisa el cartel de pictogramas.',
      porque: 'Cada frasco tiene pictogramas SGA que dicen su peligro: corrosivo, inflamable, nocivo… Los ácidos concentrados y el amoníaco se trabajan siempre en la campana de extracción.',
    },
    {
      objetivo: o.roto,
      lugar: frente(o.roto, 1.2),
      titulo: 'Revisa el material',
      instruccion: 'Te entregaron tres vasos. Encuentra el que tiene una fisura y sepáralo.',
      porque: 'Un vidrio con fisura puede romperse y derramar la solución, peor si es un ácido. Se descarta y se pide otro.',
      alHacer: () => (o.roto.visible = false),
      incorrectos: o.vasos.filter((v) => v !== o.roto).map((v) => ({ obj: v, mensaje: 'Este vaso está bien. Mira con atención: uno tiene una línea de fisura.' })),
    },
    {
      objetivo: o.lavadero,
      lugar: frente(o.lavadero, 1.2),
      titulo: 'Lava el material',
      instruccion: 'Lava los vasos y enjuágalos con la piseta de agua desionizada.',
      porque: 'Primero agua de caño y detergente; al final, agua desionizada para quitar las impurezas (iones del agua de caño) que podrían reaccionar.',
    },
    {
      objetivo: o.estufa,
      lugar: frente(o.estufa, 1.2),
      titulo: 'Seca el material',
      instruccion: 'Mete los vasos a la estufa para secarlos.',
      porque: 'En la estufa solo va lo NO volumétrico: vasos, matraz, lunas de reloj, baguetas. Las probetas y pipetas se secan con la toalla: el calor las descalibra.',
      botonFinal: 'Entrar al laboratorio →',
    },
  ];
}
