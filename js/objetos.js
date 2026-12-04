// ============================================================
// objetos.js — los modelos 3D del laboratorio
// ------------------------------------------------------------
// No se carga ningun archivo .obj ni .gltf: todo se construye con
// geometria procedural (tema de la U4). La pieza clave es
// LatheGeometry: se dibuja medio perfil en 2D (puntos x, y) y
// Three.js lo hace girar 360° alrededor del eje Y, como un torno.
// Asi salen el vaso, el matraz y el frasco.
// ============================================================
import * as THREE from 'three';

// ---------- materiales compartidos ----------
// El vidrio es transparente: opacity baja + transparent: true.
// depthWrite: false evita que el vidrio "tape" al liquido de adentro.
export const vidrio = new THREE.MeshStandardMaterial({
  color: 0xdff4ff,
  transparent: true,
  opacity: 0.28,
  roughness: 0.05,
  metalness: 0.1,
  side: THREE.DoubleSide,
  depthWrite: false,
});
const metal = new THREE.MeshStandardMaterial({ color: 0x9aa3ad, metalness: 0.8, roughness: 0.3 });
const madera = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.8 });
const plasticoNegro = new THREE.MeshStandardMaterial({ color: 0x222831, roughness: 0.6 });

// Convierte una lista [[x, y], ...] en Vector2, que es lo que pide LatheGeometry.
function perfil(puntos) {
  return puntos.map(([x, y]) => new THREE.Vector2(x, y));
}

// ------------------------------------------------------------
// Recipiente generico: vidrio + liquido adentro.
// El liquido es un cilindro de altura 1 que se ESCALA en Y para
// subir o bajar el nivel (transformacion de escala).
// Devuelve un Group con userData.ponerNivel(0..1) y userData.liquido.
// ------------------------------------------------------------
function recipiente(puntosPerfil, radioLiquido, alturaMax, radioFondo = radioLiquido) {
  const grupo = new THREE.Group();

  const geoVidrio = new THREE.LatheGeometry(perfil(puntosPerfil), 40);
  grupo.add(new THREE.Mesh(geoVidrio, vidrio));

  // Cilindro de altura 1 con la base en y = 0 (por eso se traslada 0.5).
  // CylinderGeometry(radio arriba, radio abajo, altura, lados): si los radios
  // son distintos sale un tronco de cono (sirve para el matraz).
  const geoLiquido = new THREE.CylinderGeometry(radioLiquido, radioFondo, 1, 32);
  geoLiquido.translate(0, 0.5, 0);
  const matLiquido = new THREE.MeshStandardMaterial({
    color: 0x88ccff,
    transparent: true,
    opacity: 0.6, // se ve lo que esta sumergido (el clavo, el precipitado)
    roughness: 0.2,
  });
  const liquido = new THREE.Mesh(geoLiquido, matLiquido);
  liquido.position.y = 0.02; // un poco arriba del fondo
  liquido.visible = false;
  grupo.add(liquido);

  grupo.userData.liquido = liquido;
  grupo.userData.alturaMax = alturaMax;
  grupo.userData.ponerNivel = (n) => {
    liquido.visible = n > 0.001;
    liquido.scale.y = Math.max(0.001, n * alturaMax);
  };
  return grupo;
}

// Vaso de precipitado: perfil casi recto, con un borde arriba.
export function crearVaso() {
  const g = recipiente(
    [
      [0, 0],
      [0.42, 0],
      [0.45, 0.02],
      [0.45, 1.0],
      [0.49, 1.04],
    ],
    0.42,
    0.95
  );
  g.userData.instrumento = 'vaso';
  return g;
}

// Matraz Erlenmeyer: ancho abajo, se cierra en un cuello angosto.
export function crearMatraz() {
  const g = recipiente(
    [
      [0, 0],
      [0.5, 0],
      [0.52, 0.04],
      [0.16, 0.85],
      [0.14, 1.2],
      [0.17, 1.24],
    ],
    0.36,
    0.35,
    0.49
  );
  g.userData.instrumento = 'matraz';
  return g;
}

// Vidrio ambar: para reactivos fotosensibles (la luz los degrada).
const vidrioAmbar = new THREE.MeshStandardMaterial({
  color: 0x9a5a12,
  transparent: true,
  opacity: 0.55,
  roughness: 0.1,
  side: THREE.DoubleSide,
  depthWrite: false,
});
const aluminio = new THREE.MeshStandardMaterial({ color: 0xd9dde2, metalness: 0.9, roughness: 0.35 });

// Frasco de reactivo con tapa y etiqueta de color.
// ambar: true -> vidrio ambar y userData.envolver() lo cubre con papel aluminio.
export function crearFrasco(colorReactivo, { ambar = false } = {}) {
  const g = recipiente(
    [
      [0, 0],
      [0.22, 0],
      [0.24, 0.03],
      [0.24, 0.5],
      [0.12, 0.62],
      [0.12, 0.72],
    ],
    0.21,
    0.45
  );
  g.userData.ponerNivel(0.8);
  g.userData.liquido.material.color.setHex(colorReactivo);
  if (ambar) {
    g.children[0].material = vidrioAmbar;
    // papel aluminio arrugado: cilindro con los vertices movidos al azar
    const geo = new THREE.CylinderGeometry(0.255, 0.255, 0.5, 20, 6, true);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const k = 1 + (Math.random() - 0.5) * 0.08;
      pos.setX(i, pos.getX(i) * k);
      pos.setZ(i, pos.getZ(i) * k);
    }
    geo.computeVertexNormals();
    const papel = new THREE.Mesh(geo, aluminio);
    papel.position.y = 0.27;
    papel.visible = false;
    g.add(papel);
    g.userData.envolver = () => (papel.visible = true);
  }

  const tapa = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 24), plasticoNegro);
  tapa.position.y = 0.77;
  g.add(tapa);

  // Etiqueta: un cilindro abierto un poco mas grande que el frasco.
  const etiqueta = new THREE.Mesh(
    new THREE.CylinderGeometry(0.245, 0.245, 0.2, 32, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 })
  );
  etiqueta.position.y = 0.25;
  g.add(etiqueta);
  return g;
}

export function crearProbeta() {
  const g = recipiente(
    [
      [0, 0],
      [0.1, 0],
      [0.1, 1.5],
      [0.13, 1.55],
    ],
    0.09,
    1.4
  );
  g.userData.ponerNivel(0);
  g.userData.liquido.material.color.setHex(0x9ad7ff);
  // base hexagonal (cilindro de 6 lados)
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.05, 6), vidrio);
  g.add(base);
  g.userData.instrumento = 'probeta';
  return g;
}

// Gradilla de madera con 4 tubos de ensayo de colores.
export function crearGradilla() {
  const g = new THREE.Group();
  const tabla = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 0.4), madera);
  tabla.position.y = 0.45;
  g.add(tabla);
  const baseTabla = tabla.clone();
  baseTabla.position.y = 0.03;
  g.add(baseTabla);
  for (const x of [-0.65, 0.65]) {
    const pata = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.4), madera);
    pata.position.set(x, 0.25, 0);
    g.add(pata);
  }
  const colores = [0xe0218a, 0x1b2fd1, 0x3ddc84, 0xffb703];
  colores.forEach((c, i) => {
    const tubo = recipiente(
      [
        [0, 0.02],
        [0.06, 0.04],
        [0.07, 0.1],
        [0.07, 0.8],
      ],
      0.06,
      0.5
    );
    tubo.userData.ponerNivel(0.7);
    tubo.userData.liquido.material.color.setHex(c);
    tubo.position.set(-0.45 + i * 0.3, 0.08, 0);
    g.add(tubo);
  });
  g.userData.instrumento = 'tubos';
  return g;
}

// Mechero Bunsen con llama animable (userData.llama).
export function crearMechero() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 0.08, 32), metal);
  base.position.y = 0.04;
  g.add(base);
  const tubo = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.7, 24), metal);
  tubo.position.y = 0.43;
  g.add(tubo);
  // La llama es un cono azul aditivo (brilla sobre el fondo).
  const llama = new THREE.Mesh(
    new THREE.ConeGeometry(0.07, 0.35, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x2f6bff, transparent: true, opacity: 0.8, depthWrite: false })
  );
  llama.position.y = 0.95;
  g.add(llama);
  g.userData.llama = llama;
  g.userData.instrumento = 'mechero';
  return g;
}

export function crearBalanza() {
  const g = new THREE.Group();
  const cuerpo = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 0.18, 0.7),
    new THREE.MeshStandardMaterial({ color: 0xf1f1f1, roughness: 0.4 })
  );
  cuerpo.position.y = 0.09;
  g.add(cuerpo);
  const plato = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.02, 32), metal);
  plato.position.set(0, 0.2, 0.05);
  g.add(plato);
  const pantalla = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 0.08, 0.02),
    new THREE.MeshBasicMaterial({ color: 0x2ee59d })
  );
  pantalla.position.set(0, 0.1, 0.36);
  g.add(pantalla);
  g.userData.instrumento = 'balanza';
  return g;
}

// Termometro: la columna roja se escala en Y segun la temperatura.
export function crearTermometro() {
  const g = new THREE.Group();
  const tuboT = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.1, 16), vidrio);
  tuboT.position.y = 0.6;
  g.add(tuboT);
  const bulbo = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0xe63946 })
  );
  bulbo.position.y = 0.06;
  g.add(bulbo);
  const geoCol = new THREE.CylinderGeometry(0.018, 0.018, 1, 12);
  geoCol.translate(0, 0.5, 0);
  const columna = new THREE.Mesh(geoCol, bulbo.material);
  columna.position.y = 0.1;
  g.add(columna);
  // temperatura de 0 a 50 °C -> altura de 0.05 a 1.0
  g.userData.ponerTemperatura = (t) => {
    columna.scale.y = 0.05 + (Math.min(t, 50) / 50) * 0.95;
  };
  g.userData.ponerTemperatura(22);
  g.userData.instrumento = 'termometro';
  return g;
}

export function crearGafas() {
  const g = new THREE.Group();
  const lente = new THREE.MeshStandardMaterial({
    color: 0x9be7ff,
    transparent: true,
    opacity: 0.5,
    roughness: 0.1,
  });
  for (const x of [-0.16, 0.16]) {
    const l = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.025, 12, 32), plasticoNegro);
    l.position.x = x;
    g.add(l);
    const cristal = new THREE.Mesh(new THREE.CircleGeometry(0.12, 32), lente);
    cristal.position.x = x;
    g.add(cristal);
  }
  g.rotation.x = -Math.PI / 2.4;
  g.position.y = 0.06;
  const contenedor = new THREE.Group();
  contenedor.add(g);
  contenedor.userData.instrumento = 'gafas';
  return contenedor;
}

// Clavo de hierro: cilindro delgado + cabeza + punta (cono).
// Su material propio cambia a color cobre en la reaccion redox.
export function crearClavo() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x7d848c, metalness: 0.7, roughness: 0.4 });
  const cuerpo = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.55, 12), mat);
  cuerpo.position.y = 0.3;
  const cabeza = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 16), mat);
  cabeza.position.y = 0.59;
  const punta = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.08, 12), mat);
  punta.rotation.x = Math.PI; // el cono apunta hacia abajo
  punta.position.y = -0.01;
  g.add(cuerpo, cabeza, punta);
  // acostado sobre la mesa
  const contenedor = new THREE.Group();
  g.rotation.z = Math.PI / 2;
  g.position.y = 0.06;
  contenedor.add(g);
  contenedor.userData.material = mat;
  contenedor.userData.clavo = g;
  return contenedor;
}

export function crearExtintor() {
  const g = new THREE.Group();
  const rojo = new THREE.MeshStandardMaterial({ color: 0xd62828, roughness: 0.4 });
  const cuerpo = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.8, 24), rojo);
  cuerpo.position.y = 0.4;
  const cupula = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), rojo);
  cupula.position.y = 0.8;
  const valvula = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.08), plasticoNegro);
  valvula.position.y = 0.98;
  const manguera = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.02, 8, 24, Math.PI), plasticoNegro);
  manguera.position.set(0.14, 0.85, 0);
  manguera.rotation.z = -Math.PI / 2;
  g.add(cuerpo, cupula, valvula, manguera);
  g.userData.instrumento = 'extintor';
  return g;
}

// Botiquin (caja blanca con cruz roja) y lavaojos (verde) en la pared.
export function crearBotiquin() {
  const g = new THREE.Group();
  const caja = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 0.45, 0.18),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 })
  );
  const rojo = new THREE.MeshBasicMaterial({ color: 0xd62828 });
  const v = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 0.01), rojo);
  const h = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.01), rojo);
  v.position.z = h.position.z = 0.095;
  const verde = new THREE.MeshStandardMaterial({ color: 0x2a9d4b, roughness: 0.5 });
  const lavaojos = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.06, 0.12, 20), verde);
  lavaojos.position.set(0.7, -0.05, 0.1);
  const tubo = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.4, 10), metal);
  tubo.position.set(0.7, -0.3, 0.1);
  g.add(caja, v, h, lavaojos, tubo);
  g.userData.instrumento = 'botiquin';
  return g;
}

// Un bidon de residuos con tapa de color y su rotulo.
export function crearBidon(color, texto) {
  const g = new THREE.Group();
  const blanco = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.6 });
  const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.55, 0.34), blanco);
  cuerpo.position.y = 0.275;
  const tapaMat = new THREE.MeshStandardMaterial({ color });
  const tapa = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 16), tapaMat);
  tapa.position.y = 0.58;
  const rot = new THREE.Mesh(
    new THREE.PlaneGeometry(0.3, 0.15),
    new THREE.MeshBasicMaterial({ map: texturaTexto(texto.split(' '), { fondo: '#' + color.toString(16).padStart(6, '0'), tinta: '#ffffff', tam: 30 }) })
  );
  rot.position.set(0, 0.3, 0.171);
  g.add(cuerpo, tapa, rot);
  return g;
}

// Bidones de residuos con tapa de color (uno por tipo de residuo).
export function crearBidones() {
  const g = new THREE.Group();
  const blanco = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.6 });
  [0x2a9d4b, 0x1f6feb, 0xd62828, 0xffb703].forEach((c, i) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.55, 0.32), blanco);
    b.position.set(i * 0.38, 0.275, 0);
    const tapa = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.06, 16),
      new THREE.MeshStandardMaterial({ color: c })
    );
    tapa.position.set(i * 0.38, 0.58, 0);
    const franja = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.1, 0.33), tapa.material);
    franja.position.set(i * 0.38, 0.3, 0);
    g.add(b, tapa, franja);
  });
  g.userData.instrumento = 'residuos';
  return g;
}

// Luna de reloj: plato de vidrio curvo para pesar solidos.
export function crearLunaReloj() {
  const puntos = [];
  for (let i = 0; i <= 10; i++) {
    const x = (i / 10) * 0.28;
    puntos.push(new THREE.Vector2(x, x * x * 0.6)); // parabola: curva hacia arriba
  }
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.LatheGeometry(puntos, 32), vidrio));
  // montoncito de solido (invisible hasta que se pesa)
  const monton = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 })
  );
  monton.scale.y = 0.4;
  monton.position.y = 0.01;
  monton.visible = false;
  g.add(monton);
  g.userData.monton = monton;
  g.userData.instrumento = 'luna';
  return g;
}

// pH-metro: caja con pantalla + electrodo sobre un soporte.
export function crearPhmetro() {
  const g = new THREE.Group();
  const caja = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.16, 0.4),
    new THREE.MeshStandardMaterial({ color: 0x2b4c7e, roughness: 0.5 })
  );
  caja.position.y = 0.08;
  const pantalla = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.02, 0.16),
    new THREE.MeshBasicMaterial({ color: 0x1b2a1b })
  );
  pantalla.position.set(0, 0.17, -0.02);
  const varilla = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.9, 8), metal);
  varilla.position.set(0.32, 0.45, 0);
  const brazo = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.03, 0.03), metal);
  brazo.position.set(0.2, 0.85, 0);
  const electrodo = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 0.45, 12),
    new THREE.MeshStandardMaterial({ color: 0xeeeeee, roughness: 0.3 })
  );
  electrodo.position.set(0.07, 0.62, 0);
  const bulbo = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 12), vidrio);
  bulbo.position.set(0.07, 0.38, 0);
  g.add(caja, pantalla, varilla, brazo, electrodo, bulbo);
  g.userData.pantalla = pantalla;
  g.userData.instrumento = 'phmetro';
  return g;
}

// ============================================================
// Vestuario (antes de entrar) y piezas para la guia interactiva
// ============================================================

// Textura con texto (para cajas, carteles): se dibuja en un <canvas>.
function texturaTexto(lineas, { fondo = '#ffffff', tinta = '#10222e', ancho = 256, alto = 128, tam = 40 } = {}) {
  const c = document.createElement('canvas');
  c.width = ancho;
  c.height = alto;
  const ctx = c.getContext('2d');
  ctx.fillStyle = fondo;
  ctx.fillRect(0, 0, ancho, alto);
  ctx.fillStyle = tinta;
  ctx.font = `bold ${tam}px Helvetica, Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lineas.forEach((l, i) => ctx.fillText(l, ancho / 2, (alto / (lineas.length + 1)) * (i + 1)));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Persona: capsulas y esferas. Cada prenda se "pone" con un metodo:
// ponerBata(), ponerGuantes(), ponerGafas(), ponerZapatos().
export function crearPersona() {
  const g = new THREE.Group();
  const piel = new THREE.MeshStandardMaterial({ color: 0xf1c7a3, roughness: 0.7 });
  const polo = new THREE.MeshStandardMaterial({ color: 0x4a6fa5, roughness: 0.8 });
  const short = new THREE.MeshStandardMaterial({ color: 0x8a6d3b, roughness: 0.8 });
  const parte = (geo, mat, x, y, z = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    g.add(m);
    return m;
  };
  parte(new THREE.SphereGeometry(0.2, 24, 16), piel, 0, 1.72);
  const pelo = parte(new THREE.SphereGeometry(0.21, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2b1d14 }), 0, 1.75);
  pelo.rotation.x = -0.3;
  parte(new THREE.CapsuleGeometry(0.22, 0.45, 6, 16), polo, 0, 1.15);
  const brazos = [-0.32, 0.32].map((x) => parte(new THREE.CapsuleGeometry(0.07, 0.5, 4, 10), piel, x, 1.12));
  const manos = [-0.32, 0.32].map((x) => parte(new THREE.SphereGeometry(0.075, 12, 10), piel, x, 0.78));
  // piernas: arriba short, abajo piel (se cambian por pantalon largo)
  [-0.11, 0.11].forEach((x) => parte(new THREE.CapsuleGeometry(0.09, 0.2, 4, 10), short, x, 0.68));
  const pantorrillas = [-0.11, 0.11].map((x) => parte(new THREE.CapsuleGeometry(0.08, 0.35, 4, 10), piel, x, 0.3));
  // pies con sandalia: suela + pie visible
  const suela = new THREE.MeshStandardMaterial({ color: 0x8b5a2b });
  const pies = [-0.11, 0.11].map((x) => parte(new THREE.BoxGeometry(0.13, 0.05, 0.26), suela, x, 0.03, 0.05));
  const dedos = [-0.11, 0.11].map((x) => parte(new THREE.BoxGeometry(0.11, 0.05, 0.12), piel, x, 0.07, 0.12));

  // prendas (ocultas al inicio)
  const blanco = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
  const bata = new THREE.Group();
  const cuerpoBata = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.33, 0.95, 20), blanco);
  cuerpoBata.position.y = 1.0;
  const cuello = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.04, 8, 20), blanco);
  cuello.rotation.x = Math.PI / 2;
  cuello.position.y = 1.46;
  const linea = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.9, 0.01), new THREE.MeshBasicMaterial({ color: 0x9aa3ad }));
  linea.position.set(0, 1.0, 0.33);
  bata.add(cuerpoBata, cuello, linea);
  [-0.32, 0.32].forEach((x) => {
    const manga = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.48, 4, 10), blanco);
    manga.position.set(x, 1.14, 0);
    bata.add(manga);
  });
  bata.visible = false;
  g.add(bata);

  const gafas = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.09, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x9be7ff, transparent: true, opacity: 0.7, roughness: 0.1 })
  );
  gafas.position.set(0, 1.75, 0.18);
  gafas.visible = false;
  g.add(gafas);

  g.userData.ponerBata = () => (bata.visible = true);
  g.userData.ponerGafas = () => (gafas.visible = true);
  g.userData.ponerGuantes = () => manos.forEach((m) => (m.material = new THREE.MeshStandardMaterial({ color: 0x5b8def, roughness: 0.4 })));
  g.userData.ponerZapatos = () => {
    const pantalon = new THREE.MeshStandardMaterial({ color: 0x2f3e57, roughness: 0.8 });
    pantorrillas.forEach((p) => (p.material = pantalon));
    const negro = new THREE.MeshStandardMaterial({ color: 0x1d1d1d, roughness: 0.5 });
    pies.forEach((p) => {
      p.material = negro;
      p.scale.set(1, 2.4, 1);
    });
    dedos.forEach((d) => (d.visible = false));
  };
  return g;
}

// Perchero con una bata colgada.
export function crearPerchero() {
  const g = new THREE.Group();
  const palo = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.9, 10), madera);
  palo.position.y = 0.95;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.04, 20), madera);
  const gancho = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.015, 6, 12, Math.PI), metal);
  gancho.position.set(0.08, 1.85, 0);
  const bata = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.3, 1.0, 16),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 })
  );
  bata.position.set(0.12, 1.3, 0.12);
  g.add(palo, base, gancho, bata);
  g.userData.prenda = bata;
  return g;
}

// Caja de guantes con su rotulo.
export function crearCajaGuantes(texto, color) {
  const lado = new THREE.MeshStandardMaterial({ color });
  const frente = new THREE.MeshStandardMaterial({ map: texturaTexto([texto, 'GUANTES'], { fondo: '#' + color.toString(16).padStart(6, '0'), tinta: '#ffffff', tam: 34 }) });
  const caja = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.24), [lado, lado, lado, lado, frente, lado]);
  caja.position.y = 0.09;
  const g = new THREE.Group();
  g.add(caja);
  return g;
}

// Par de calzados: cerrados o sandalias.
export function crearCalzado(cerrado) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: cerrado ? 0x1d1d1d : 0x8b5a2b, roughness: 0.6 });
  [-0.1, 0.1].forEach((x) => {
    const z = new THREE.Mesh(new THREE.BoxGeometry(0.13, cerrado ? 0.12 : 0.03, 0.28), mat);
    z.position.set(x, cerrado ? 0.06 : 0.015, 0);
    g.add(z);
    if (!cerrado) {
      const tira = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 6, 12, Math.PI), mat);
      tira.position.set(x, 0.03, 0.04);
      g.add(tira);
    }
  });
  return g;
}

// Cartel de pictogramas SGA (rombos rojos) para la pared.
export function crearCartelPictogramas() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 512, 384);
  ctx.fillStyle = '#10222e';
  ctx.font = 'bold 34px Helvetica, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PICTOGRAMAS SGA', 256, 46);
  const nombres = ['Corrosivo', 'Inflamable', 'Nocivo', 'Salud', 'Ambiente', 'Comburente'];
  const simbolos = ['⚗', '🔥', '!', '✱', '🐟', '◯'];
  nombres.forEach((n, i) => {
    const x = 90 + (i % 3) * 166;
    const y = 140 + Math.floor(i / 3) * 140;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#d62828';
    ctx.lineWidth = 9;
    ctx.fillRect(-38, -38, 76, 76);
    ctx.strokeRect(-38, -38, 76, 76);
    ctx.restore();
    ctx.fillStyle = '#10222e';
    ctx.font = 'bold 34px Helvetica, Arial, sans-serif';
    ctx.fillText(simbolos[i], x, y + 12);
    ctx.font = '20px Helvetica, Arial, sans-serif';
    ctx.fillText(n, x, y + 76);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const cartel = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.2), new THREE.MeshBasicMaterial({ map: t }));
  const g = new THREE.Group();
  g.add(cartel);
  return g;
}

// Lavadero con una piseta de agua desionizada.
export function crearLavadero() {
  const g = new THREE.Group();
  const mueble = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.9, 0.6), new THREE.MeshStandardMaterial({ color: 0xe8ecef }));
  mueble.position.y = 0.45;
  const poza = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.05, 0.4), metal);
  poza.position.y = 0.91;
  const grifo = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.025, 8, 16, Math.PI), metal);
  grifo.position.set(0, 1.05, -0.2);
  g.add(mueble, poza, grifo);
  // piseta: frasco blando con pico
  const piseta = new THREE.Group();
  const cuerpo = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.09, 0.26, 16),
    new THREE.MeshStandardMaterial({ color: 0xf4f4f4, transparent: true, opacity: 0.9 })
  );
  cuerpo.position.y = 0.13;
  const tapa = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.06, 12), new THREE.MeshStandardMaterial({ color: 0x1f6feb }));
  tapa.position.y = 0.29;
  const pico = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.2, 8), new THREE.MeshStandardMaterial({ color: 0x1f6feb }));
  pico.position.set(0.06, 0.38, 0);
  pico.rotation.z = -0.9;
  const rot = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.08), new THREE.MeshBasicMaterial({ map: texturaTexto(['H₂O', 'desionizada'], { tam: 30 }) }));
  rot.position.set(0, 0.13, 0.091);
  piseta.add(cuerpo, tapa, pico, rot);
  piseta.position.set(0.45, 0.93, 0.1);
  g.add(piseta);
  g.userData.piseta = piseta;
  return g;
}

// Estufa de secado: caja metalica con puerta de vidrio.
export function crearEstufa() {
  const g = new THREE.Group();
  const caja = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.6, 0.55), new THREE.MeshStandardMaterial({ color: 0xd8dde2, metalness: 0.4, roughness: 0.4 }));
  caja.position.y = 0.3;
  const puerta = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.4), new THREE.MeshStandardMaterial({ color: 0x223344, transparent: true, opacity: 0.6 }));
  puerta.position.set(-0.05, 0.3, 0.276);
  const luz = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff6b35 }));
  luz.position.set(0.32, 0.45, 0.28);
  g.add(caja, puerta, luz);
  return g;
}

// Linea de fisura (zigzag negro) para un vaso roto.
export function agregarFisura(vasoObj) {
  const puntos = [];
  for (let i = 0; i < 7; i++) puntos.push(new THREE.Vector3((i % 2 ? 0.05 : -0.03) + 0.0, 0.25 + i * 0.09, 0.455));
  const linea = new THREE.Line(new THREE.BufferGeometry().setFromPoints(puntos), new THREE.LineBasicMaterial({ color: 0x111111 }));
  vasoObj.add(linea);
}

// Puerta con marco: userData.abrir(k) la gira de 0 a 90°.
export function crearPuerta() {
  const g = new THREE.Group();
  const marco = new THREE.MeshStandardMaterial({ color: 0x7a8794 });
  const izq = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.4, 0.15), marco);
  izq.position.set(-0.65, 1.2, 0);
  const der = izq.clone();
  der.position.x = 0.65;
  const arriba = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 0.15), marco);
  arriba.position.y = 2.4;
  const bisagra = new THREE.Group();
  bisagra.position.set(-0.6, 0, 0);
  const hoja = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.3, 0.06), new THREE.MeshStandardMaterial({ color: 0x9fb3c8 }));
  hoja.position.set(0.6, 1.15, 0);
  const cartel = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.35), new THREE.MeshBasicMaterial({ map: texturaTexto(['LABORATORIO', 'Solo con EPP'], { fondo: '#0e9f8e', tinta: '#ffffff', tam: 30 }) }));
  cartel.position.set(0.6, 1.7, 0.035);
  bisagra.add(hoja, cartel);
  g.add(izq, der, arriba, bisagra);
  g.userData.abrir = (k) => (bisagra.rotation.y = -k * Math.PI / 2);
  return g;
}
