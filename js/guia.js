// ============================================================
// guia.js — una practica guiada paso a paso dentro de la escena 3D
// ------------------------------------------------------------
// Cada paso tiene un objeto que hay que tocar (raycast). Al empezar
// el paso, la persona camina hasta su lugar y la camara la sigue;
// una flecha amarilla rebota sobre el objetivo. Si se toca el objeto
// correcto se ejecuta su accion y se explica el PORQUE; si se toca
// un distractor (p. ej. guantes de latex) se explica por que no.
//
//   paso = { objetivo, titulo, instruccion, porque, alHacer(),
//            lugar: Vector3 (donde se para la persona, opcional),
//            vista: Vector3 (desde donde mira la camara, relativo; opcional),
//            incorrectos: [{ obj, mensaje }] }
// ============================================================
import * as THREE from 'three';

const suave = (t) => t * t * (3 - 2 * t);

export class Guia {
  constructor({ escena, camara, controles, panel, persona = null }) {
    this.camara = camara;
    this.controles = controles;
    this.panel = panel; // funcion ({etiqueta, titulo, texto, clase, boton, alBoton})
    this.persona = persona;
    this.activa = false;
    this.tweens = [];
    // flecha que marca el objetivo: un cono que apunta hacia abajo
    this.flecha = new THREE.Mesh(
      new THREE.ConeGeometry(0.12, 0.3, 16),
      new THREE.MeshBasicMaterial({ color: 0xffc300 })
    );
    this.flecha.rotation.x = Math.PI;
    this.flecha.visible = false;
    escena.add(this.flecha);
    this.t = 0;
  }

  empezar(pasos, alTerminar) {
    document.body.classList.add('guiando');
    this.pasos = pasos;
    this.i = -1;
    this.alTerminar = alTerminar;
    this.activa = true;
    this.siguiente();
  }

  siguiente() {
    this.i++;
    this.esperando = false;
    if (this.i >= this.pasos.length) {
      this.activa = false;
      this.flecha.visible = false;
      document.body.classList.remove('guiando');
      this.alTerminar?.();
      return;
    }
    const p = this.pasos[this.i];
    this.hecho = false;
    // la persona camina a su lugar y la camara va detras
    const centro = new THREE.Vector3();
    p.objetivo.getWorldPosition(centro);
    const pie = p.lugar || centro.clone().add(new THREE.Vector3(0, 0, 1.0)).setY(0);
    if (this.persona) {
      this.caminar(pie, centro);
    }
    // camara de costado y algo alta: se ve a la persona Y al objetivo
    const mira = pie.clone().lerp(centro, 0.5).setY(Math.min(1.6, Math.max(0.9, centro.y * 0.6 + 0.5)));
    const pos = mira.clone().add(p.vista || new THREE.Vector3(2.6, 1.5, 3.6)); // p.vista: otro angulo si una pared tapa
    this.moverCamara(pos, mira, 1.3);
    this.panel({
      etiqueta: `Paso ${this.i + 1} de ${this.pasos.length}`,
      titulo: p.titulo,
      texto: p.instruccion,
    });
  }

  // Interpola la persona de donde esta hasta "hasta", con un leve rebote al caminar,
  // y la gira para que mire al objetivo (atan2 da el angulo en el plano XZ).
  caminar(hasta, mirarA) {
    const o = this.persona;
    const desde = o.position.clone();
    const dist = desde.distanceTo(hasta);
    const ang = Math.atan2(mirarA.x - hasta.x, mirarA.z - hasta.z);
    const angDesde = o.rotation.y;
    this.tweens.push({
      dur: Math.max(0.4, dist / 2.2),
      t: 0,
      paso: (k, t) => {
        o.position.lerpVectors(desde, hasta, k);
        o.position.y = Math.abs(Math.sin(t * Math.PI * dist * 2)) * 0.05; // pasos
        o.rotation.y = angDesde + (ang - angDesde) * Math.min(1, k * 2);
      },
    });
  }

  moverCamara(pos, mira, dur) {
    const dp = this.camara.position.clone();
    const dm = this.controles.target.clone();
    this.tweens.push({
      dur,
      t: 0,
      paso: (k) => {
        this.camara.position.lerpVectors(dp, pos, k);
        this.controles.target.lerpVectors(dm, mira, k);
      },
    });
  }

  // Devuelve true si la guia se encargo del clic.
  clic(obj) {
    if (!this.activa) return false;
    const p = this.pasos[this.i];
    if (this.esperando) return true;
    if (obj === p.objetivo) {
      this.esperando = true;
      this.flecha.visible = false;
      p.alHacer?.();
      this.panel({
        etiqueta: '✓ Bien',
        titulo: p.titulo,
        texto: p.porque,
        clase: 'bien',
        boton: this.i === this.pasos.length - 1 ? (p.botonFinal || 'Terminar') : 'Continuar →',
        alBoton: () => this.siguiente(),
      });
      return true;
    }
    const mal = (p.incorrectos || []).find((x) => x.obj === obj);
    this.panel({
      etiqueta: mal ? '✗ No' : 'Todavía no',
      titulo: p.titulo,
      texto: mal ? mal.mensaje : `${p.instruccion} (busca la flecha amarilla)`,
      clase: mal ? 'nada' : '',
    });
    return true;
  }

  actualizar(dt) {
    this.t += dt;
    for (let j = this.tweens.length - 1; j >= 0; j--) {
      const tw = this.tweens[j];
      tw.t = Math.min(1, tw.t + dt / tw.dur);
      tw.paso(suave(tw.t), tw.t);
      if (tw.t >= 1) this.tweens.splice(j, 1);
    }
    if (this.activa && !this.esperando) {
      const p = this.pasos[this.i];
      const caja = new THREE.Box3().setFromObject(p.objetivo);
      this.flecha.visible = true;
      this.flecha.position.set((caja.min.x + caja.max.x) / 2, caja.max.y + 0.3 + Math.abs(Math.sin(this.t * 4)) * 0.15, (caja.min.z + caja.max.z) / 2);
    }
  }

  get moviendo() {
    return this.tweens.length > 0;
  }
}
