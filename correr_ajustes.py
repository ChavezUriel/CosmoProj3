"""Corre los cuatro ajustes y guarda resultados/resumen.json y las cadenas (.npz).

Uso: python correr_ajustes.py
"""
import json
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np

from cosmo_sn.ajustes import AJUSTES, cargar_datos

SALIDA = Path(__file__).resolve().parent / "resultados"


def uno(clave):
    return clave, *AJUSTES[clave].correr(cargar_datos())


if __name__ == "__main__":
    SALIDA.mkdir(exist_ok=True)
    resumen, cadenas = {}, {}
    with ProcessPoolExecutor() as grupo:
        for clave, c, r in grupo.map(uno, AJUSTES):
            resumen[clave] = {"descripcion": AJUSTES[clave].descripcion, **r}
            cadenas[clave] = c.astype("float32")
            print(clave, AJUSTES[clave].descripcion)
            for p, m, s, rh in zip(r["parametros"], r["media"], r["desviacion"], r["r_hat"]):
                print(f"   {p} = {m:.3f} ± {s:.3f}   R-hat {rh:.4f}")
            print(f"   chi2 mínimo {r['chi2_minimo']:.1f}, aceptación {r['aceptacion']:.0%}")
    (SALIDA / "resumen.json").write_text(json.dumps(resumen, indent=2, ensure_ascii=False), "utf-8")
    np.savez_compressed(SALIDA / "cadenas.npz", **cadenas)
