// ============================================================
// quimica.js — los DATOS del laboratorio (no hay graficos aqui)
// ------------------------------------------------------------
// Lo usan las dos vistas: el laboratorio 3D (lab.js) y la
// realidad aumentada (ar.js). Separar datos de graficos permite
// agregar un reactivo o una reaccion sin tocar Three.js.
// ============================================================

// Cada reactivo tiene un color: es el color del liquido (o polvo)
// que se dibuja en la escena. Los colores van en hexadecimal 0xRRGGBB.
export const REACTIVOS = {
  vinagre: {
    nombre: 'Vinagre',
    formula: 'CH₃COOH',
    color: 0xf2e6b6,
    tipo: 'liquido',
    medida: { volumen: 50, molaridad: 0.833, masaMolar: 60.05, nota: '5 % m/v' },
    peligro: 'Sin pictograma a 5 %',
    rotulo: '5 %', // concentracion que va en la etiqueta del frasco
    info: 'Ácido acético diluido (≈5 %). Es un ácido débil.',
  },
  bicarbonato: {
    nombre: 'Bicarbonato de sodio',
    formula: 'NaHCO₃',
    color: 0xffffff,
    tipo: 'polvo',
    medida: { masa: 2.0, masaMolar: 84.01 },
    peligro: 'Sin pictograma',
    rotulo: 'sólido', // concentracion que va en la etiqueta del frasco
    info: 'Sal básica. Con un ácido libera dióxido de carbono.',
  },
  peroxido: {
    nombre: 'Agua oxigenada',
    formula: 'H₂O₂',
    color: 0xd9f2ff,
    tipo: 'liquido',
    medida: { volumen: 50, molaridad: 0.882, masaMolar: 34.01, nota: '3 % m/v' },
    peligro: 'Sin pictograma a 3 % (concentrada: corrosivo y comburente)',
    rotulo: '3 %', // concentracion que va en la etiqueta del frasco
    fotosensible: true, // frasco ambar; despues de usarlo se envuelve en papel aluminio
    info: 'Peróxido de hidrógeno. Se descompone en agua y oxígeno.',
  },
  yoduro: {
    nombre: 'Yoduro de potasio',
    formula: 'KI',
    color: 0xffd27a,
    tipo: 'liquido',
    medida: { volumen: 5, molaridad: 2.0, masaMolar: 166.0 },
    peligro: 'Sin pictograma',
    rotulo: '2 M', // concentracion que va en la etiqueta del frasco
    fotosensible: true, // frasco ambar; despues de usarlo se envuelve en papel aluminio
    info: 'Catalizador: acelera la descomposición del agua oxigenada.',
  },
  soda: {
    nombre: 'Hidróxido de sodio',
    formula: 'NaOH',
    color: 0xeef6ff,
    tipo: 'liquido',
    medida: { volumen: 50, molaridad: 1.0, masaMolar: 40.0 },
    peligro: 'SGA05 Corrosivo: guantes de nitrilo y gafas',
    rotulo: '1 M', // concentracion que va en la etiqueta del frasco
    info: 'Base fuerte (soda cáustica). Corrosiva: siempre con guantes.',
  },
  fenolftaleina: {
    nombre: 'Fenolftaleína',
    formula: 'C₂₀H₁₄O₄',
    color: 0xf7f7f7,
    tipo: 'liquido',
    medida: { volumen: 0.15, nota: '3 gotas al 1 %' },
    peligro: 'SGA02 Inflamable (en etanol) · SGA08 Peligro para la salud',
    rotulo: '1 %', // concentracion que va en la etiqueta del frasco
    info: 'Indicador de pH: incolora en ácido, fucsia en base (pH > 8,2).',
  },
  sulfato: {
    nombre: 'Sulfato de cobre',
    formula: 'CuSO₄',
    color: 0x2a6fe0,
    tipo: 'liquido',
    medida: { volumen: 50, molaridad: 0.1, masaMolar: 159.6 },
    peligro: 'SGA07 Nocivo · SGA09 Peligro para el medio ambiente',
    rotulo: '0,1 M', // concentracion que va en la etiqueta del frasco
    info: 'Sal de cobre de color celeste.',
  },
  amoniaco: {
    nombre: 'Amoníaco',
    formula: 'NH₃',
    color: 0xf0f7f0,
    tipo: 'liquido',
    medida: { volumen: 20, molaridad: 2.0, masaMolar: 17.03 },
    peligro: 'SGA07 Irritante: trabajar en campana de extracción',
    rotulo: '2 M', // concentracion que va en la etiqueta del frasco
    info: 'Base débil. Forma complejos con iones metálicos.',
  },
  hierro: {
    nombre: 'Clavo de hierro',
    formula: 'Fe',
    color: 0x7d848c,
    tipo: 'solido',
    objeto: 'clavo', // no va en la repisa: es un clavo sobre la mesa
    medida: { masa: 2.0, masaMolar: 55.85 },
    peligro: 'Sin pictograma',
    rotulo: 'sólido', // concentracion que va en la etiqueta del frasco
    info: 'Un clavo común. El hierro es más activo que el cobre: le cede sus electrones.',
  },
};

// Cada reaccion se busca por el PAR de reactivos, sin importar el orden.
// "efecto" le dice a la escena que animacion mostrar:
//   burbujas  -> particulas que suben (se libera un gas)
//   espuma    -> el contenido crece y desborda el recipiente
//   color     -> el liquido cambia al color "colorFinal"
//   calor     -> sube la temperatura (el termometro lo muestra)
//   deposito  -> el clavo se cubre de cobre y la solucion pierde el azul
//   precipitado -> aparecen solidos que caen al fondo del vaso
export const REACCIONES = [
  {
    reactivos: ['vinagre', 'bicarbonato'],
    coef: { bicarbonato: 1, vinagre: 1 },
    producto: { formula: 'CO₂', coef: 1, masaMolar: 44.01, gas: true },
    titulo: 'Volcán de CO₂',
    ecuacion: 'NaHCO₃ + CH₃COOH → CH₃COONa + H₂O + CO₂↑',
    efecto: 'burbujas',
    colorFinal: 0xf5ecd0,
    explicacion:
      'El ácido reacciona con la sal básica y se libera dióxido de carbono, que sube como burbujas.',
  },
  {
    reactivos: ['peroxido', 'yoduro'],
    coef: { peroxido: 2 },
    catalizador: 'yoduro',
    producto: { formula: 'O₂', coef: 1, masaMolar: 32.0, gas: true },
    entalpia: -196.4, // kJ por cada vuelta de la ecuacion (2 mol de H2O2)
    perdida: 0.2, // la espuma y el vidrio se llevan ~20 % del calor
    titulo: 'Pasta de dientes de elefante',
    ecuacion: '2 H₂O₂ —(KI)→ 2 H₂O + O₂↑    ΔH = −196,4 kJ',
    efecto: 'espuma',
    colorFinal: 0xffe9a8,
    explicacion:
      'El yoduro de potasio es un catalizador: acelera la descomposición del agua oxigenada. El oxígeno forma mucha espuma muy rápido y la reacción libera calor.',
  },
  {
    reactivos: ['soda', 'fenolftaleina'],
    indicador: 'fenolftaleina',
    base: 'soda',
    titulo: 'Indicador de pH',
    ecuacion: 'pH > 8,2 → fenolftaleína fucsia',
    efecto: 'color',
    colorFinal: 0xe0218a,
    explicacion:
      'La fenolftaleína cambia de estructura en medio básico y absorbe luz verde, por eso la vemos fucsia.',
  },
  {
    reactivos: ['sulfato', 'amoniaco'],
    coef: { sulfato: 1, amoniaco: 4 },
    producto: { formula: '[Cu(NH₃)₄]²⁺', coef: 1 },
    titulo: 'Complejo de cobre',
    ecuacion: 'Cu²⁺ + 4 NH₃ → [Cu(NH₃)₄]²⁺',
    efecto: 'color',
    colorFinal: 0x1b2fd1,
    explicacion:
      'El amoníaco se une al ion cobre y forma un complejo azul intenso, mucho más oscuro que el celeste inicial.',
  },
  {
    reactivos: ['vinagre', 'soda'],
    coef: { vinagre: 1, soda: 1 },
    producto: { formula: 'H₂O', coef: 1, masaMolar: 18.02 },
    entalpia: -55.9, // kJ por vuelta = por mol de agua formada (ácido débil + base fuerte)
    titulo: 'Neutralización',
    ecuacion: 'CH₃COOH + NaOH → CH₃COONa + H₂O    ΔH ≈ −55,9 kJ',
    efecto: 'calor',
    colorFinal: 0xf4f0e6,
    explicacion:
      'Un ácido y una base se neutralizan: forman sal y agua y liberan calor. No se ve, pero el termómetro sube unos grados.',
  },
  {
    reactivos: ['sulfato', 'hierro'], // primero la solucion, luego se mete el clavo
    coef: { hierro: 1, sulfato: 1 },
    producto: { formula: 'Cu', coef: 1, masaMolar: 63.55 },
    titulo: 'Clavo de cobre (redox)',
    ecuacion: 'Fe(s) + CuSO₄(ac) → FeSO₄(ac) + Cu(s)',
    efecto: 'deposito',
    colorFinal: 0x2f7fe0, // en pocos minutos sigue azul, apenas se aclara (el verde del Fe²⁺ tarda horas)
    explicacion:
      'Redox: el hierro se oxida (Fe → Fe²⁺ + 2e⁻) y el ion cobre se reduce (Cu²⁺ + 2e⁻ → Cu). La parte sumergida del clavo se cubre de cobre rosado-anaranjado; con horas, la solución pasa de azul a verde. Al revés no reacciona: el cobre es menos activo que el hierro (serie de actividad de los metales).',
  },
  {
    reactivos: ['sulfato', 'soda'],
    coef: { sulfato: 1, soda: 2 },
    producto: { formula: 'Cu(OH)₂', coef: 1, masaMolar: 97.56 },
    titulo: 'Precipitado de cobre',
    ecuacion: 'CuSO₄ + 2 NaOH → Cu(OH)₂↓ + Na₂SO₄',
    efecto: 'precipitado',
    colorFinal: 0x3fa3d8, // turbio turquesa
    explicacion:
      'Reacción de precipitación: el hidróxido de cobre(II) no se disuelve en agua; aparece como nubes gelatinosas celestes que se depositan en el fondo.',
  },
];

// ------------------------------------------------------------
// Cantidades y calculos teoricos (estequiometria)
// Cada frasco vierte siempre la misma porcion (medida): un volumen
// con su molaridad, o una masa de solido. Con eso se calculan los
// moles, el reactivo limitante y cuanto producto se forma.
// ------------------------------------------------------------
export const CAPACIDAD_VASO = 150; // mL
const R = 0.08206; // L·atm/(mol·K)
const num = (x, d = 2) => x.toFixed(d).replace('.', ',');

// moles de la porcion de un reactivo
export function moles(clave) {
  const m = REACTIVOS[clave].medida;
  if (m.masa) return m.masa / m.masaMolar;
  if (m.molaridad) return (m.volumen / 1000) * m.molaridad;
  return 0;
}

// volumen que ocupa la porcion (un solido casi no suma volumen)
export function volumenDe(clave) {
  return REACTIVOS[clave].medida.volumen || 0;
}

// "50 mL · 0,83 M (5 % m/v) → 0,0417 mol"
export function describirMedida(clave) {
  const m = REACTIVOS[clave].medida;
  const partes = [];
  if (m.masa) partes.push(`${num(m.masa, 1)} g (M = ${num(m.masaMolar)} g/mol)`);
  else partes.push(`${num(m.volumen, m.volumen < 1 ? 2 : 0)} mL`);
  if (m.molaridad) partes.push(`${num(m.molaridad)} M`);
  if (m.nota) partes.push(m.nota);
  let txt = partes.join(' · ');
  const n = moles(clave);
  if (n) txt += ` → ${num(n, 4)} mol`;
  return txt;
}

// Devuelve las lineas del calculo teorico de una reaccion,
// y el aumento de temperatura (dT) si libera calor.
export function calcular(reaccion, temperatura = 22) {
  const lineas = [];
  let dT = 0;
  const vTotal = reaccion.reactivos.reduce((s, c) => s + volumenDe(c), 0);

  if (reaccion.indicador) {
    // pH de la base despues de diluirla con las gotas de indicador
    const oh = moles(reaccion.base) / (vTotal / 1000);
    lineas.push(`[OH⁻] = ${num(moles(reaccion.base), 4)} mol / ${num(vTotal / 1000, 4)} L = ${num(oh, 3)} M`);
    lineas.push(`pH = 14 + log[OH⁻] = ${num(14 + Math.log10(oh))}  (> 8,2 → fucsia)`);
    return { lineas, dT };
  }

  // reactivo limitante: el que alcanza para menos "vueltas" de la ecuacion
  const claves = Object.keys(reaccion.coef);
  let limitante = claves[0];
  for (const c of claves) {
    lineas.push(`n(${REACTIVOS[c].formula}) = ${num(moles(c), 4)} mol`);
    if (moles(c) / reaccion.coef[c] < moles(limitante) / reaccion.coef[limitante]) limitante = c;
  }
  if (reaccion.catalizador) {
    lineas.push(`${REACTIVOS[reaccion.catalizador].formula} es catalizador: no se consume`);
  } else {
    lineas.push(`Limitante: ${REACTIVOS[limitante].formula}`);
  }
  const vueltas = moles(limitante) / reaccion.coef[limitante];
  for (const c of claves) {
    const sobra = moles(c) - vueltas * reaccion.coef[c];
    if (sobra > 1e-6) lineas.push(`Sobra ${REACTIVOS[c].formula}: ${num(sobra, 4)} mol`);
  }

  const p = reaccion.producto;
  const nP = vueltas * p.coef;
  let txt = `${p.formula} formado: ${num(nP, 4)} mol`;
  if (p.masaMolar) txt += ` = ${num(nP * p.masaMolar)} g`;
  lineas.push(txt);
  if (p.gas) {
    // gas ideal: V = nRT/P, a 1 atm
    const litros = (nP * R * (temperatura + 273.15)) / 1;
    lineas.push(`V(${p.formula}) = nRT/P = ${num(litros * 1000, 0)} mL a ${num(temperatura, 0)} °C y 1 atm`);
  }
  if (reaccion.entalpia) {
    // q = (vueltas de la ecuacion)·|ΔH|;  ΔT = q / (m·c),
    // con m ≈ 1 g/mL y c = 4,18 J/(g·°C). Es el maximo teorico (sin perdidas).
    const q = vueltas * -reaccion.entalpia * 1000;
    dT = q / (vTotal * 4.18);
    lineas.push(`q = ${num(vueltas, 4)} × ${num(-reaccion.entalpia, 1)} kJ = ${num(q / 1000)} kJ`);
    lineas.push(`ΔT = q / (m·c) = ${num(q, 0)} J / (${num(vTotal, 0)} g × 4,18) = ${num(dT, 1)} °C (máx. teórico)`);
    if (reaccion.perdida) {
      // en la practica parte del calor se escapa: el termometro marca menos
      dT *= 1 - reaccion.perdida;
      lineas.push(`Real ≈ ${num(temperatura + dT, 0)} °C: la espuma y el vidrio se llevan ~${reaccion.perdida * 100} % del calor`);
    }
  }
  return { lineas, dT };
}

// ------------------------------------------------------------
// pH de lo que hay en el vaso (lo que lee el pH-metro).
// Solo los casos que se pueden calcular con seguridad:
//   base fuerte:  pH = 14 + log[OH⁻]
//   acido debil:  [H⁺] = √(Ka·C)        base debil: [OH⁻] = √(Kb·C)
//   buffer:       pH = pKa + log(base/acido)   (Henderson-Hasselbalch)
// Devuelve null si no se calcula.
// ------------------------------------------------------------
const PKA_ACETICO = 4.76;
const PKB_NH3 = 4.75;

export function phDe(contenido) {
  if (!contenido.length) return null;
  const v = contenido.reduce((s, c) => s + volumenDe(c), 0) / 1000; // L
  const tiene = (c) => contenido.includes(c);
  const n = (c) => (tiene(c) ? moles(c) : 0);
  const debil = (C, pK) => 0.5 * (pK - Math.log10(C)); // pH de acido debil (o pOH de base debil)

  let oh = n('soda');
  let acido = n('vinagre');
  let acetato = 0;
  let nh3 = n('amoniaco');
  // reacciones que consumen acido o base
  if (tiene('bicarbonato') && acido) {
    const x = Math.min(acido, n('bicarbonato'));
    acido -= x;
    acetato += x;
  }
  if (oh && acido) {
    const x = Math.min(oh, acido);
    oh -= x;
    acido -= x;
    acetato += x;
  }
  if (tiene('sulfato')) {
    const cu = n('sulfato');
    if (oh) oh = Math.max(0, oh - 2 * cu); // precipita Cu(OH)2
    if (nh3) nh3 = Math.max(0, nh3 - 4 * cu); // forma el complejo
  }
  if (oh > 1e-6) return 14 + Math.log10(oh / v);
  if (nh3 > 1e-6) return 14 - debil(nh3 / v, PKB_NH3);
  if (acido > 1e-6 && acetato > 1e-6) return PKA_ACETICO + Math.log10(acetato / acido);
  if (acido > 1e-6) return debil(acido / v, PKA_ACETICO);
  return null;
}

// Busca la reaccion de dos reactivos (a, b), en cualquier orden.
// Devuelve null si no reaccionan.
export function buscarReaccion(a, b) {
  return (
    REACCIONES.find(
      (r) =>
        (r.reactivos[0] === a && r.reactivos[1] === b) ||
        (r.reactivos[0] === b && r.reactivos[1] === a)
    ) || null
  );
}

// Los instrumentos que aparecen en el recorrido del laboratorio.
// Al hacer clic en uno (raycast), la pagina muestra su "uso".
export const INSTRUMENTOS = {
  vaso: {
    nombre: 'Vaso de precipitado',
    uso: 'Mezclar, calentar y medir volúmenes aproximados. No es volumétrico: se puede secar en la estufa. Siempre rotulado con lo que contiene.',
  },
  matraz: {
    nombre: 'Matraz Erlenmeyer',
    uso: 'Su forma cónica permite agitar sin derramar. Se usa en titulaciones.',
  },
  probeta: {
    nombre: 'Probeta graduada',
    uso: 'Medir volúmenes con más precisión que un vaso. El reactivo se trasvasa del frasco a la probeta (nunca se mete una pipeta al frasco original: se contamina). Es volumétrica: nunca se seca en la estufa, el calor la descalibra.',
  },
  tubos: {
    nombre: 'Gradilla con tubos de ensayo',
    uso: 'Hacer pruebas con poca cantidad de reactivo. La gradilla los sostiene.',
  },
  mechero: {
    nombre: 'Mechero Bunsen',
    uso: 'Fuente de calor. La llama azul es la más caliente (combustión completa).',
  },
  balanza: {
    nombre: 'Balanza analítica',
    uso: 'Pesar sólidos con precisión de miligramos. Antes de pesar: nivelarla y tararla (poner en cero con el recipiente encima).',
  },
  termometro: {
    nombre: 'Termómetro',
    uso: 'Mide la temperatura de la mezcla. Sube cuando una reacción libera calor.',
  },
  gafas: {
    nombre: 'Gafas de seguridad',
    uso: 'Protegen los ojos de salpicaduras. Son obligatorias en el laboratorio.',
  },
  luna: {
    nombre: 'Luna de reloj',
    uso: 'Plato de vidrio para pesar sólidos en la balanza. No es volumétrica: se puede secar en la estufa.',
  },
  phmetro: {
    nombre: 'pH-metro',
    uso: 'Mide el pH de la solución. Se calibra SIEMPRE antes de usarlo, con soluciones buffer (pH 4, 7 y 10). El papel tornasol es más rápido, pero el pH-metro es más seguro.',
  },
  extintor: {
    nombre: 'Extintor',
    uso: 'Ubícalo al entrar, junto con el lavaojos y el botiquín: en una emergencia no hay tiempo de buscarlos.',
  },
  botiquin: {
    nombre: 'Botiquín y lavaojos',
    uso: 'Si cae un reactivo en los ojos: lavaojos al menos 15 minutos y avisar al profesor.',
  },
  residuos: {
    nombre: 'Bidones de residuos',
    uso: 'Nada se bota al lavadero. Cada residuo va a su bidón rotulado: orgánicos, inorgánicos, ácidos, cianuros. Ácidos y cianuros nunca juntos: liberan gases tóxicos.',
  },
};
