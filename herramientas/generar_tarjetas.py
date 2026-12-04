# /// script
# dependencies = ["pillow"]
# ///
"""Genera las tarjetas de reactivos que reconoce MindAR (modo AR).

MindAR busca "puntos clave" (esquinas, bordes con contraste) en la imagen.
Por eso cada tarjeta tiene un patron de moleculas distinto (semilla propia):
dos tarjetas parecidas se confundirian entre si.

Uso:  uv run herramientas/generar_tarjetas.py
Sale: targets/tarjeta-<clave>.png  y  targets/tarjetas-imprimir.png
"""
import math
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parent.parent
SALIDA = RAIZ / "targets"
SALIDA.mkdir(exist_ok=True)

# clave, nombre, formula, color del liquido, color de acento (el orden importa:
# es el indice del target en el archivo .mind)
TARJETAS = [
    ("vinagre", "Vinagre", "CH3COOH", "#e9d27a", "#b5651d"),
    ("bicarbonato", "Bicarbonato", "NaHCO3", "#f4f4f4", "#1f6feb"),
    ("peroxido", "Agua oxigenada", "H2O2", "#9fd8ff", "#0e9f8e"),
    ("yoduro", "Yoduro de potasio", "KI", "#f2a33a", "#7b2cbf"),
    ("soda", "Hidróxido de sodio", "NaOH", "#dfe9f5", "#d62828"),
    ("fenolftaleina", "Fenolftaleína", "C20H14O4", "#f7c6e0", "#e0218a"),
    # agregadas tras la revision de una quimica (redox y precipitado con cobre)
    ("sulfato", "Sulfato de cobre", "CuSO4", "#2a6fe0", "#0b4f9c"),
    ("amoniaco", "Amoníaco", "NH3", "#eef6ee", "#2a9d4b"),
    ("hierro", "Clavo de hierro", "Fe", "#7d848c", "#5c4033"),
]

W, H = 800, 1000
TINTA = "#10222e"


def fuente(tam, negrita=True):
    ruta = "/System/Library/Fonts/HelveticaNeue.ttc"
    return ImageFont.truetype(ruta, tam, index=1 if negrita else 0)


def patron_moleculas(d, semilla, acento, caja):
    """Atomos (circulos) unidos por enlaces (lineas), al azar pero fijos por semilla."""
    rnd = random.Random(semilla)
    x0, y0, x1, y1 = caja
    atomos = [(rnd.uniform(x0, x1), rnd.uniform(y0, y1), rnd.uniform(8, 26)) for _ in range(46)]
    for i, (x, y, _) in enumerate(atomos):
        # enlazar con los 2 vecinos mas cercanos
        vecinos = sorted(atomos, key=lambda a: (a[0] - x) ** 2 + (a[1] - y) ** 2)[1:3]
        for vx, vy, _ in vecinos:
            d.line([(x, y), (vx, vy)], fill=TINTA, width=5)
    for i, (x, y, r) in enumerate(atomos):
        relleno = [acento, TINTA, "#ffffff", "#ffd166"][i % 4]
        d.ellipse([x - r, y - r, x + r, y + r], fill=relleno, outline=TINTA, width=4)


def matraz(d, cx, base, liquido, acento):
    """Silueta de un matraz Erlenmeyer con liquido y burbujas."""
    ancho, alto, cuello = 230, 330, 62
    cuerpo = [
        (cx - cuello, base - alto),
        (cx + cuello, base - alto),
        (cx + cuello, base - alto + 110),
        (cx + ancho, base),
        (cx - ancho, base),
        (cx - cuello, base - alto + 110),
    ]
    d.polygon(cuerpo, fill="#ffffff", outline=TINTA, width=10)
    nivel = base - 150
    t = (base - nivel) / (alto - 110)
    mitad = cuello + (ancho - cuello) * (1 - t)
    d.polygon([(cx - mitad, nivel), (cx + mitad, nivel), (cx + ancho - 8, base - 6), (cx - ancho + 8, base - 6)],
              fill=liquido, outline=TINTA, width=6)
    rnd = random.Random(cx + base)
    for _ in range(9):
        bx, by, br = cx + rnd.uniform(-90, 90), rnd.uniform(nivel + 25, base - 25), rnd.uniform(7, 16)
        d.ellipse([bx - br, by - br, bx + br, by + br], outline=TINTA, width=4)
    d.rectangle([cx - cuello - 16, base - alto - 26, cx + cuello + 16, base - alto], fill=acento, outline=TINTA, width=8)


def clavo(d, cx, base):
    """Un clavo grande en diagonal (la tarjeta del hierro no lleva matraz)."""
    x0, y0, x1, y1 = cx - 230, base - 40, cx + 200, base - 300
    d.line([(x0, y0), (x1, y1)], fill=TINTA, width=46)
    d.line([(x0, y0), (x1, y1)], fill="#9aa3ad", width=30)
    d.polygon([(x0 - 10, y0 + 28), (x0 - 70, y0 + 60), (x0 + 22, y0 - 10)], fill=TINTA)
    d.ellipse([x1 - 55, y1 - 55, x1 + 55, y1 + 55], fill="#9aa3ad", outline=TINTA, width=10)


def tarjeta(i, clave, nombre, formula, liquido, acento):
    img = Image.new("RGB", (W, H), "#ffffff")
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, W - 1, H - 1], outline=TINTA, width=24)
    patron_moleculas(d, 1000 + i * 77, acento, (60, 60, W - 60, 560))
    if clave == "hierro":
        clavo(d, W // 2, 640)
    else:
        matraz(d, W // 2 + (i % 2) * 40 - 20, 640, liquido, acento)
    # franja inferior con el nombre
    d.rectangle([24, 690, W - 24, H - 24], fill=acento)
    tam = 64  # achicar el nombre hasta que no choque con el numero
    while d.textlength(nombre.upper(), font=fuente(tam)) > W - 290:
        tam -= 2
    d.text((60, 715 + (64 - tam) // 2), nombre.upper(), font=fuente(tam), fill="#ffffff")
    d.text((60, 800), formula, font=fuente(96), fill=TINTA)
    # numero grande en la esquina: rompe la simetria entre tarjetas
    d.ellipse([W - 190, 730, W - 60, 860], fill="#ffffff", outline=TINTA, width=8)
    num = str(i + 1)
    f = fuente(90)
    tw = d.textlength(num, font=f)
    d.text((W - 125 - tw / 2, 742), num, font=f, fill=TINTA)
    ruta = SALIDA / f"tarjeta-{clave}.png"
    img.save(ruta)
    return img


def main():
    imgs = [tarjeta(i, *t) for i, t in enumerate(TARJETAS)]
    # hoja para imprimir (o mostrar en otra pantalla): 3 columnas
    filas = (len(imgs) + 2) // 3
    hoja = Image.new("RGB", (3 * W + 160, filas * (H + 40) + 40), "#ffffff")
    for i, im in enumerate(imgs):
        hoja.paste(im, (40 + (i % 3) * (W + 40), 40 + (i // 3) * (H + 40)))
    hoja.save(SALIDA / "tarjetas-imprimir.png")
    print("listo:", [t[0] for t in TARJETAS])


if __name__ == "__main__":
    main()
