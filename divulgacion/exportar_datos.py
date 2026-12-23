"""Genera datos.js, con todo lo que usan las piezas visuales, a partir de los ajustes.

Uso, desde la raíz del repositorio: python -m divulgacion.exportar_datos
"""
import json
from pathlib import Path

import matplotlib
import numpy as np

matplotlib.use("Agg")
import matplotlib.pyplot as plt

from cosmo_sn.ajustes import AJUSTES, cargar_datos, chi2
from cosmo_sn.modelo import mu, mu_2022

RAIZ = Path(__file__).resolve().parent.parent


def contornos(modelo, h0s, ols, datos):
    """Regiones de 68 % y 95 % en el plano (H0, energía oscura), en una malla."""
    z, m, s = datos
    x2 = np.array([[chi2(m - modelo(z, h, o), s) for h in h0s] for o in ols])
    p = np.exp(-0.5 * (x2 - x2.min()))
    orden = np.sort(p.ravel())[::-1]
    acumulado = np.cumsum(orden) / orden.sum()
    niveles = [orden[np.searchsorted(acumulado, q)] for q in (0.95, 0.68)]
    trazos = plt.contour(h0s, ols, p, levels=niveles).allsegs
    plt.close()
    marginal = p.sum(axis=1) / p.sum()
    media = float((marginal * ols).sum())
    return {
        "p95": trazos[0][0].round(4).tolist(),
        "p68": trazos[1][0].round(4).tolist(),
        "ol": round(media, 4),
        "ol_error": round(float(np.sqrt((marginal * (ols - media) ** 2).sum())), 4),
        "h0": round(float((p.sum(axis=0) / p.sum() * h0s).sum()), 3),
        "chi2": round(float(x2.min()), 1),
    }


def caminata(ln_p, inicio, salto, n, rng):
    """Metropolis guardando también los candidatos rechazados, para dibujarlos."""
    actual, ln_a = np.array(inicio, float), ln_p(np.array(inicio, float))
    pasos = [[*actual, *actual, 1]]
    for _ in range(n):
        candidato = actual + rng.normal(0, salto)
        ln_c = ln_p(candidato)
        acepta = np.log(rng.uniform()) < ln_c - ln_a
        if acepta:
            actual, ln_a = candidato, ln_c
        pasos.append([*actual, *candidato, int(acepta)])
    return np.round(pasos, 4).tolist()


if __name__ == "__main__":
    datos = cargar_datos()
    orden = np.argsort(datos[0])
    ln_p = AJUSTES["A3"].ln_posterior(datos)
    rng = np.random.default_rng(7)
    inicios = [(57, 0.12), (93, 0.88), (54, 0.80), (90, 0.15), (76, 0.06), (66, 0.95)]
    salida = {
        "sn": np.round(np.array(datos).T[orden], 4).tolist(),
        "caminatas": [caminata(ln_p, i, (1.1, 0.045), 900, rng) for i in inicios],
        "corregido": contornos(lambda z, h, o: mu(z, 1 - o, o, h0=h),
                               np.linspace(67, 73, 121), np.linspace(0.58, 0.82, 121), datos),
        "original": contornos(lambda z, h, o: mu_2022(z, 1 - o, o, h0=h),
                              np.linspace(58, 65, 121), np.linspace(0.12, 0.52, 121), datos),
    }
    print({k: {c: v for c, v in salida[k].items() if c[0] != "p"} for k in ("corregido", "original")})
    (RAIZ / "divulgacion" / "datos.js").write_text(
        "// Generado por exportar_datos.py\nconst DATOS = " + json.dumps(salida) + ";\n", "utf-8")
