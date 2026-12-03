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
    info: 'Ácido acético diluido (≈5 %). Es un ácido débil.',
  },
  bicarbonato: {
    nombre: 'Bicarbonato de sodio',
    formula: 'NaHCO₃',
    color: 0xffffff,
    tipo: 'polvo',
    info: 'Sal básica. Con un ácido libera dióxido de carbono.',
  },
  peroxido: {
    nombre: 'Agua oxigenada',
    formula: 'H₂O₂',
    color: 0xd9f2ff,
    tipo: 'liquido',
    info: 'Peróxido de hidrógeno. Se descompone en agua y oxígeno.',
  },
  yoduro: {
    nombre: 'Yoduro de potasio',
    formula: 'KI',
    color: 0xffd27a,
    tipo: 'liquido',
    info: 'Catalizador: acelera la descomposición del agua oxigenada.',
  },
  soda: {
    nombre: 'Hidróxido de sodio',
    formula: 'NaOH',
    color: 0xeef6ff,
    tipo: 'liquido',
    info: 'Base fuerte (soda cáustica). Corrosiva: siempre con guantes.',
  },
  fenolftaleina: {
    nombre: 'Fenolftaleína',
    formula: 'C₂₀H₁₄O₄',
    color: 0xf7f7f7,
    tipo: 'liquido',
    info: 'Indicador de pH: incolora en ácido, fucsia en base (pH > 8,2).',
  },
  sulfato: {
    nombre: 'Sulfato de cobre',
    formula: 'CuSO₄',
    color: 0x4aa8e8,
    tipo: 'liquido',
    info: 'Sal de cobre de color celeste.',
  },
  amoniaco: {
    nombre: 'Amoníaco',
    formula: 'NH₃',
    color: 0xf0f7f0,
    tipo: 'liquido',
    info: 'Base débil. Forma complejos con iones metálicos.',
  },
};

// Cada reaccion se busca por el PAR de reactivos, sin importar el orden.
// "efecto" le dice a la escena que animacion mostrar:
//   burbujas  -> particulas que suben (se libera un gas)
//   espuma    -> el contenido crece y desborda el recipiente
//   color     -> el liquido cambia al color "colorFinal"
//   calor     -> sube la temperatura (el termometro lo muestra)
export const REACCIONES = [
  {
    reactivos: ['vinagre', 'bicarbonato'],
    titulo: 'Volcán de CO₂',
    ecuacion: 'NaHCO₃ + CH₃COOH → CH₃COONa + H₂O + CO₂↑',
    efecto: 'burbujas',
    colorFinal: 0xf5ecd0,
    explicacion:
      'El ácido reacciona con la sal básica y se libera dióxido de carbono, que sube como burbujas.',
  },
  {
    reactivos: ['peroxido', 'yoduro'],
    titulo: 'Pasta de dientes de elefante',
    ecuacion: '2 H₂O₂ —(KI)→ 2 H₂O + O₂↑',
    efecto: 'espuma',
    colorFinal: 0xffe9a8,
    explicacion:
      'El yoduro de potasio es un catalizador: acelera la descomposición del agua oxigenada. El oxígeno forma mucha espuma muy rápido.',
  },
  {
    reactivos: ['soda', 'fenolftaleina'],
    titulo: 'Indicador de pH',
    ecuacion: 'pH > 8,2 → fenolftaleína fucsia',
    efecto: 'color',
    colorFinal: 0xe0218a,
    explicacion:
      'La fenolftaleína cambia de estructura en medio básico y absorbe luz verde, por eso la vemos fucsia.',
  },
  {
    reactivos: ['sulfato', 'amoniaco'],
    titulo: 'Complejo de cobre',
    ecuacion: 'Cu²⁺ + 4 NH₃ → [Cu(NH₃)₄]²⁺',
    efecto: 'color',
    colorFinal: 0x1b2fd1,
    explicacion:
      'El amoníaco se une al ion cobre y forma un complejo azul intenso, mucho más oscuro que el celeste inicial.',
  },
  {
    reactivos: ['vinagre', 'soda'],
    titulo: 'Neutralización',
    ecuacion: 'CH₃COOH + NaOH → CH₃COONa + H₂O + calor',
    efecto: 'calor',
    colorFinal: 0xf4f0e6,
    explicacion:
      'Un ácido y una base se neutralizan: forman sal y agua y liberan calor. No se ve, pero el termómetro sube.',
  },
];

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
    uso: 'Mezclar, calentar y medir volúmenes aproximados. Aquí ocurren las reacciones.',
  },
  matraz: {
    nombre: 'Matraz Erlenmeyer',
    uso: 'Su forma cónica permite agitar sin derramar. Se usa en titulaciones.',
  },
  probeta: {
    nombre: 'Probeta graduada',
    uso: 'Medir volúmenes de líquidos con más precisión que un vaso.',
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
    uso: 'Pesar sólidos con precisión de miligramos.',
  },
  termometro: {
    nombre: 'Termómetro',
    uso: 'Mide la temperatura de la mezcla. Sube cuando una reacción libera calor.',
  },
  gafas: {
    nombre: 'Gafas de seguridad',
    uso: 'Protegen los ojos de salpicaduras. Son obligatorias en el laboratorio.',
  },
};
