# Laboratorio Virtual de Química — CC431 PC 4

Página web con **Three.js** y **MindAR** para hacer pruebas de laboratorio sin riesgo.
Grupo 18: Melissa Iman Noriega · Joel Benjamin Seminario Serna · Ivett Mera Amado.

- **Laboratorio 3D** (`lab.html`): mesa con instrumentos. Al hacer clic en uno, la página dice
  para qué sirve (raycast), y hay un recorrido guiado con la cámara. Los frascos de la repisa se
  vierten al vaso. Si los dos reactivos reaccionan, se ven burbujas, espuma, un cambio de color o
  calor.
- **Modo AR** (`ar.html`): cada tarjeta impresa (`tarjetas.html`) es un reactivo. MindAR la
  reconoce y pone un frasco 3D encima. Si juntas dos tarjetas que reaccionan, aparece un vaso
  entre ellas con la reacción. Al tocar un frasco (raycast) se ve su información.

## Cómo correrlo

```bash
python3 -m http.server 5173
# abrir http://localhost:5173
```

La cámara solo funciona en `localhost` o con HTTPS (GitHub Pages ya es HTTPS).
Para probar el AR sin cámara: `ar.html?prueba=prueba/mock-camara.mp4`.

## Archivos

| Archivo | Qué hace | Conceptos del curso |
|---|---|---|
| `js/quimica.js` | Datos: reactivos, reacciones e instrumentos | — |
| `js/objetos.js` | Modelos 3D construidos por código | `LatheGeometry` (perfil que gira 360°), escalas para el nivel del líquido, materiales transparentes |
| `js/efectos.js` | Burbujas, espuma, precipitado y cambio de color | Sistema de partículas (`Points` + `BufferGeometry`), `InstancedMesh`, interpolación lineal y suavizado `3t²−2t³` |
| `js/guia.js` | Práctica guiada paso a paso en 3D | Interpolación de cámara y personaje, `atan2` para girar hacia el objetivo, raycast con distractores, `Box3` para ubicar la flecha |
| `js/vestuario.js` | Sala de antes de entrar: EPP, seguridad y material | Personaje hecho de cápsulas cuyas prendas aparecen al ponérselas, texturas dibujadas en `<canvas>` |
| `js/mezcla.js` | Un vaso que recibe reactivos y reacciona | Une los datos con las animaciones |
| `js/lab.js` | Escena 3D | Escena, cámara en perspectiva, renderer, luces y sombras, `OrbitControls`, `Raycaster`, coordenadas NDC, animación por cuadro con `dt` |
| `js/ar.js` | Realidad aumentada | MindAR (anchors por tarjeta, `maxTrack: 2`), distancia entre tarjetas, `worldToLocal`, raycast al tocar |
| `herramientas/generar_tarjetas.py` | Dibuja las tarjetas | Imágenes con muchos puntos clave para que MindAR las reconozca |
| `herramientas/compilar.html` | Compila las tarjetas a `targets/tarjetas.mind` | Compilador de MindAR |

## Reacciones

| Reactivos | Reacción | Efecto |
|---|---|---|
| Vinagre + bicarbonato | NaHCO₃ + CH₃COOH → CH₃COONa + H₂O + CO₂↑ | burbujas |
| Agua oxigenada + yoduro de potasio | 2 H₂O₂ —(KI)→ 2 H₂O + O₂↑ | espuma y calor |
| Hidróxido de sodio + fenolftaleína | indicador en pH > 8,2 | fucsia |
| Sulfato de cobre + amoníaco | Cu²⁺ + 4 NH₃ → [Cu(NH₃)₄]²⁺ | azul intenso |
| Vinagre + hidróxido de sodio | neutralización | calor (termómetro) |
| Sulfato de cobre + clavo de hierro | Fe + CuSO₄ → FeSO₄ + Cu (redox) | el clavo se cubre de cobre |
| Sulfato de cobre + hidróxido de sodio | CuSO₄ + 2 NaOH → Cu(OH)₂↓ + Na₂SO₄ | precipitado celeste |

## Revisión de una química

Una estudiante de química probó el laboratorio (y el modo AR en su celular). Con sus pautas se agregaron: la pantalla de EPP y normas antes de entrar; los equipos de seguridad (extintor, botiquín con lavaojos y bidones de residuos); el rótulo del vaso; los pictogramas de cada reactivo; las reacciones redox y de precipitación con cobre, y el calor de la pasta de dientes de elefante. Cada experimento muestra las cantidades (volumen o masa, y moles) y el cálculo teórico: reactivo limitante, producto formado, volumen de gas, pH o ΔT.

Después se sumó todo lo demás que indicó:

- **Trasvase:** los líquidos pasan del frasco a la probeta (se mide el volumen) y de ahí al vaso; nunca se mete una pipeta al frasco original. Los sólidos se pesan en una luna de reloj sobre la balanza nivelada y tarada.
- **Fotosensibles** (agua oxigenada, yoduro de potasio): frasco ámbar que se envuelve en papel aluminio después de usarlo.
- **pH-metro:** se calibra con buffers de pH 7, 4 y 10 antes de medir; calcula el pH del vaso (ácido débil, base débil o fuerte, buffer).
- **Material:** lavado con enjuague de agua desionizada; en la estufa solo lo no volumétrico.
- **Terminar práctica:** residuos a su bidón, lavar, guardar y desconectar los equipos.
- **Modo AR igual al laboratorio:** 9 tarjetas (se sumaron sulfato de cobre, amoníaco y clavo de hierro), pantalla de EPP, concentraciones, pictogramas y el mismo cálculo teórico. Las tarjetas 1 a 6 no cambiaron.

**Vestuario en 3D (en vez de una lista de checks):** antes de entrar, una persona camina por una sala y se pone la bata, elige guantes de nitrilo (si elige látex se le explica por qué no), se pone las gafas y elige zapatos cerrados; ubica el botiquín, el lavaojos y el extintor; lee los pictogramas; separa el vaso con fisura, lava el material con agua desionizada y lo seca en la estufa. Cada paso explica el porqué. Recién entonces se abre la puerta del laboratorio. El cierre también es guiado: el residuo a su bidón (si eliges el de cianuros te advierte del HCN), apagar el mechero, desconectar pH-metro y balanza y guardar los fotosensibles. El modo AR pide pasar primero por el vestuario.
