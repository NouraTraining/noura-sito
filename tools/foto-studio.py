#!/usr/bin/env python3
"""Tagli delle foto dello studio (09/12/2026) per il sito.

Le foto originali (Pixel, grandangolo) sono passate prima da Seedream 5.5 su Higgsfield, solo per luce e linee
verticali, con l'istruzione di non aggiungere né togliere niente; ogni risultato è stato confrontato a occhio con
l'originale. Il goniometro viene dalla prima prova, più prudente, con il bianco bilanciato a mano: la seconda
schiariva la parete grigia fino al bianco. Nel foyer Seedream ha tolto anche l'alberello di Natale (la foto resta
valida tutto l'anno); sul tavolo lo schermo del portatile è sfocato. Qui si fanno solo i tagli e la compressione:

  q-<nome>-{640,1000,1400}.webp   quadrate, per l'oblò dell'ora
  s-<nome>-{800,1400}.webp        3:2, per la sezione Studio

Uso: python3 tools/foto-studio.py <cartella con <nome>.png>
Poi: python3 tools/misure.py e node tools/genera.mjs
"""
import sys
from pathlib import Path

from PIL import Image, ImageEnhance, ImageFilter

# nome: (centro x, centro y, lato del quadrato in frazione dell'altezza) per l'oblò; None = non serve
QUADRATE = {
    "ingresso": (0.62, 0.48, 0.92),
    "tavolo": (0.48, 0.55, 0.90),
    "goniometro": (0.52, 0.55, 0.86),
    "volta": (0.45, 0.50, 1.00),
    "lavagna": (0.44, 0.50, 0.90),
    "uscita": (0.74, 0.50, 0.84),
}
# nome: (centro x, centro y, larghezza in frazione della foto) per i tagli 3:2
LARGHE = {
    "sala": (0.575, 0.50, 0.85),
    "volta": (0.50, 0.52, 1.00),
    "corridoio": (0.45, 0.50, 0.88),
    "foyer": (0.62, 0.55, 0.75),
}

radice = Path(__file__).resolve().parent.parent
uscita = radice / "assets" / "img"


def ritaglia(im, cx, cy, w, h):
    W, H = im.size
    x0 = min(max(0, round(cx * W - w / 2)), W - w)
    y0 = min(max(0, round(cy * H - h / 2)), H - h)
    return im.crop((x0, y0, x0 + w, y0 + h))


def salva(im, nome, larghezze):
    for lw in larghezze:
        r = im.resize((lw, round(im.height * lw / im.width)), Image.LANCZOS)
        r = r.filter(ImageFilter.UnsharpMask(radius=1.2, percent=40, threshold=2))
        r.save(uscita / f"{nome}-{lw}.webp", "WEBP", quality=80, method=6)


def main(cartella):
    cartella = Path(cartella)
    for nome in sorted(set(QUADRATE) | set(LARGHE)):
        src = cartella / f"{nome}.png"
        if not src.exists():
            print("manca", src.name)
            continue
        im = Image.open(src).convert("RGB")
        im = ImageEnhance.Color(im).enhance(0.96)
        W, H = im.size
        if QUADRATE.get(nome):
            cx, cy, lato = QUADRATE[nome]
            s = round(H * lato)
            salva(ritaglia(im, cx, cy, s, s), f"q-{nome}", (640, 1000, 1400))
        if LARGHE.get(nome):
            cx, cy, fr = LARGHE[nome]
            w = round(W * fr)
            h = round(w * 2 / 3)
            if h > H:
                h, w = H, round(H * 3 / 2)
            salva(ritaglia(im, cx, cy, w, h), f"s-{nome}", (800, 1400))
        if nome == "ingresso":
            # Anteprima per i link (WhatsApp, social): 1200×630.
            h = round(W * 630 / 1200)
            og = ritaglia(im, 0.5, 0.45, W, h).resize((1200, 630), Image.LANCZOS)
            og.save(uscita / "og.jpg", "JPEG", quality=82, optimize=True, progressive=True)
        print("ok", nome)


if __name__ == "__main__":
    main(sys.argv[1])
