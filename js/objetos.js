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
    opacity: 0.85,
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

// Frasco de reactivo con tapa y etiqueta de color.
export function crearFrasco(colorReactivo) {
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
  g.userData.ponerNivel(0.4);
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
