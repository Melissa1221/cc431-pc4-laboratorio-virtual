// ============================================================
// efectos.js — las animaciones de cada reaccion
// ------------------------------------------------------------
// Todo se actualiza cuadro a cuadro: la escena llama a
// efecto.actualizar(dt) en cada frame, donde dt son los segundos
// que pasaron desde el frame anterior. Asi la animacion va a la
// misma velocidad en una PC rapida y en un celular lento.
// ============================================================
import * as THREE from 'three';

// ------------------------------------------------------------
// Burbujas = sistema de particulas (THREE.Points).
// Cada particula es un vertice de un BufferGeometry. En cada frame
// se mueve su coordenada Y hacia arriba; cuando sale por arriba,
// vuelve a nacer en el fondo con una x, z al azar.
// ------------------------------------------------------------
export class Burbujas {
  constructor(cantidad, radio, altura, color = 0xffffff) {
    this.radio = radio;
    this.altura = altura;
    this.posiciones = new Float32Array(cantidad * 3);
    this.velocidades = new Float32Array(cantidad);
    for (let i = 0; i < cantidad; i++) this.nacer(i, Math.random() * altura);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.posiciones, 3));
    const mat = new THREE.PointsMaterial({
      color,
      size: 0.045,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    this.objeto = new THREE.Points(geo, mat);
    this.intensidad = 0; // 0 = apagado, 1 = maximo
  }

  // Coloca la particula i en un punto al azar dentro de un circulo
  // (coordenadas polares: angulo y distancia al centro).
  nacer(i, y = 0) {
    const ang = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * this.radio; // sqrt = reparto uniforme en el disco
    this.posiciones[i * 3] = Math.cos(ang) * r;
    this.posiciones[i * 3 + 1] = y;
    this.posiciones[i * 3 + 2] = Math.sin(ang) * r;
    this.velocidades[i] = 0.3 + Math.random() * 0.6;
  }

  actualizar(dt) {
    this.objeto.visible = this.intensidad > 0.01;
    if (!this.objeto.visible) return;
    const n = this.velocidades.length;
    for (let i = 0; i < n; i++) {
      this.posiciones[i * 3 + 1] += this.velocidades[i] * dt * (0.4 + this.intensidad);
      // pequeno vaiven lateral para que no suban en linea recta
      this.posiciones[i * 3] += Math.sin(performance.now() * 0.005 + i) * 0.002;
      if (this.posiciones[i * 3 + 1] > this.altura) this.nacer(i);
    }
    // Avisar a la GPU que el buffer cambio.
    this.objeto.geometry.attributes.position.needsUpdate = true;
    this.objeto.material.opacity = 0.9 * Math.min(1, this.intensidad);
  }
}

// ------------------------------------------------------------
// Espuma = muchas esferas que crecen y desbordan el recipiente.
// Se usa InstancedMesh: UNA geometria dibujada N veces con una
// matriz de transformacion distinta para cada copia (1 draw call).
// ------------------------------------------------------------
export class Espuma {
  constructor(cantidad = 120, radioBoca = 0.4, alturaBoca = 1.0, color = 0xfff3c4) {
    this.cantidad = cantidad;
    this.radioBoca = radioBoca;
    this.alturaBoca = alturaBoca;
    const geo = new THREE.SphereGeometry(1, 12, 10);
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.9 });
    this.objeto = new THREE.InstancedMesh(geo, mat, cantidad);
    this.objeto.visible = false;
    // Datos de cada "gota" de espuma: direccion de salida y tamano.
    this.semillas = [];
    for (let i = 0; i < cantidad; i++) {
      this.semillas.push({
        ang: Math.random() * Math.PI * 2,
        r: Math.random() * radioBoca,
        retraso: Math.random() * 0.8,
        tam: 0.06 + Math.random() * 0.08,
      });
    }
    this.t = -1; // -1 = no ha empezado
    this.aux = new THREE.Object3D(); // ayuda a armar cada matriz
  }

  empezar() {
    this.t = 0;
    this.objeto.visible = true;
  }

  detener() {
    this.t = -1;
    this.objeto.visible = false;
  }

  actualizar(dt) {
    if (this.t < 0) return;
    this.t += dt;
    for (let i = 0; i < this.cantidad; i++) {
      const s = this.semillas[i];
      const k = Math.max(0, Math.min(1, (this.t - s.retraso) / 2.5)); // avance 0..1
      // Sube por el centro y, al pasar la boca, cae hacia afuera.
      const y = k * (this.alturaBoca + 0.5) - Math.max(0, k - 0.6) * 1.2;
      const fuera = Math.max(0, k - 0.45) * 1.4;
      this.aux.position.set(
        Math.cos(s.ang) * (s.r + fuera),
        Math.max(0.05, y),
        Math.sin(s.ang) * (s.r + fuera)
      );
      this.aux.scale.setScalar(s.tam * (0.3 + k));
      this.aux.updateMatrix();
      this.objeto.setMatrixAt(i, this.aux.matrix);
    }
    this.objeto.instanceMatrix.needsUpdate = true;
  }
}

// ------------------------------------------------------------
// Transicion suave de color: interpolacion lineal (lerp) en RGB.
// color(t) = inicio + (fin - inicio) * t,  con t de 0 a 1.
// ------------------------------------------------------------
export class TransicionColor {
  constructor(material) {
    this.material = material;
    this.inicio = new THREE.Color();
    this.fin = new THREE.Color();
    this.t = 1;
    this.duracion = 1.5;
  }

  ir(colorHex, duracion = 1.5) {
    this.inicio.copy(this.material.color);
    this.fin.setHex(colorHex);
    this.t = 0;
    this.duracion = duracion;
  }

  actualizar(dt) {
    if (this.t >= 1) return;
    this.t = Math.min(1, this.t + dt / this.duracion);
    // suavizado 3t² - 2t³: arranca y frena despacio
    const s = this.t * this.t * (3 - 2 * this.t);
    this.material.color.copy(this.inicio).lerp(this.fin, s);
  }
}

// ------------------------------------------------------------
// Precipitado = solidos que aparecen en el liquido y caen al fondo.
// Otro InstancedMesh: cada grano nace a una altura al azar dentro
// del liquido y baja (como con gravedad y friccion) hasta el fondo,
// donde se queda formando una capa.
// ------------------------------------------------------------
export class Precipitado {
  constructor(cantidad = 170, radio = 0.36, color = 0x9fd6f2) {
    this.cantidad = cantidad;
    this.radio = radio;
    const geo = new THREE.IcosahedronGeometry(1, 1); // grumos redondeados e irregulares
    // gelatinoso celeste, como en el video de referencia (opaco: si fuera
    // transparente el liquido lo taparia)
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.25 });
    this.objeto = new THREE.InstancedMesh(geo, mat, cantidad);
    this.objeto.visible = false;
    this.granos = [];
    this.aux = new THREE.Object3D();
    this.t = -1;
  }

  empezar(alturaLiquido) {
    this.granos = [];
    for (let i = 0; i < this.cantidad; i++) {
      const ang = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * this.radio;
      this.granos.push({
        x: Math.cos(ang) * r,
        z: Math.sin(ang) * r,
        y: Math.random() * alturaLiquido,
        piso: 0.03 + Math.random() * 0.05, // la capa del fondo no es plana
        vel: 0.04 + Math.random() * 0.08, // caen despacio
        nace: Math.random() * 2.5, // aparecen de a pocos
        tam: 0.02 + Math.random() * 0.035,
      });
    }
    this.t = 0;
    this.objeto.visible = true;
  }

  detener() {
    this.t = -1;
    this.objeto.visible = false;
  }

  actualizar(dt) {
    if (this.t < 0) return;
    this.t += dt;
    for (let i = 0; i < this.cantidad; i++) {
      const g = this.granos[i];
      const vivo = this.t > g.nace;
      if (vivo) g.y = Math.max(g.piso, g.y - g.vel * dt);
      this.aux.position.set(g.x, g.y, g.z);
      // grumos aplastados, no esferas perfectas
      this.aux.scale.set(vivo ? g.tam * 1.4 : 0, vivo ? g.tam * 0.8 : 0, vivo ? g.tam : 0);
      this.aux.rotation.set(i, i * 2, 0);
      this.aux.updateMatrix();
      this.objeto.setMatrixAt(i, this.aux.matrix);
    }
    this.objeto.instanceMatrix.needsUpdate = true;
  }
}
