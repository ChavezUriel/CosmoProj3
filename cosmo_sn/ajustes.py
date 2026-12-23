"""Los cuatro ajustes del proyecto, con las correcciones de 2026."""
from dataclasses import dataclass
from pathlib import Path
from typing import Callable

import numpy as np

from .mcmc import correr, gelman_rubin
from .modelo import mu

RUTA_DATOS = Path(__file__).resolve().parent.parent / "mu.csv"


def cargar_datos(ruta=RUTA_DATOS):
    """Devuelve z, mu y sigma de las 307 supernovas de la compilación Union."""
    return np.loadtxt(ruta, delimiter=",", skiprows=1, usecols=(1, 2, 3), unpack=True)


def chi2(residuo, sigma):
    return float(np.sum((residuo / sigma) ** 2))


def chi2_calibracion_libre(residuo, sigma):
    """chi^2 con un desplazamiento vertical libre, resuelto de forma analítica.

    Ese desplazamiento absorbe a la vez H0 y la magnitud absoluta de las supernovas.
    """
    peso = 1 / sigma**2
    return float(np.sum(peso * residuo**2) - np.sum(peso * residuo) ** 2 / np.sum(peso))


@dataclass(frozen=True)
class Ajuste:
    clave: str
    descripcion: str
    parametros: tuple
    limites: tuple
    modelo: Callable  # (z, theta) -> mu(z)
    calibracion_libre: bool = True
    restriccion: Callable = lambda t: True

    def ln_posterior(self, datos):
        z, mu_obs, sigma = datos
        bajo, alto = np.array(self.limites, dtype=float).T
        estadistico = chi2_calibracion_libre if self.calibracion_libre else chi2

        def f(theta):
            if np.any(theta <= bajo) or np.any(theta >= alto) or not self.restriccion(theta):
                return -np.inf
            valor = estadistico(mu_obs - self.modelo(z, theta), sigma)
            return -0.5 * valor if np.isfinite(valor) else -np.inf

        return f

    def correr(self, datos, n_cadenas=10, n_pasos=10000, semilla=2022):
        """Devuelve (cadenas, resumen). Las cadenas empiezan en puntos al azar del prior."""
        ln_p = self.ln_posterior(datos)
        rng = np.random.default_rng(semilla)
        bajo, alto = np.array(self.limites, dtype=float).T
        inicios = []
        while len(inicios) < n_cadenas:
            p = rng.uniform(bajo, alto)
            if np.isfinite(ln_p(p)):
                inicios.append(p)
        cadenas, aceptacion = correr(
            ln_p, inicios, np.diag(((alto - bajo) / 30) ** 2), n_pasos, semilla
        )
        muestras = cadenas.reshape(-1, len(bajo))
        return cadenas, {
            "parametros": list(self.parametros),
            "media": muestras.mean(axis=0).tolist(),
            "desviacion": muestras.std(axis=0).tolist(),
            "percentiles_16_50_84": np.percentile(muestras, [16, 50, 84], axis=0).T.tolist(),
            "r_hat": gelman_rubin(cadenas).tolist(),
            "aceptacion": aceptacion,
            "chi2_minimo": float(-2 * max(ln_p(t) for t in muestras[::20])),
        }


AJUSTES = {
    a.clave: a
    for a in (
        Ajuste("A1", "Universo plano; la radiación cierra la suma", ("om", "ol"),
               ((0, 1), (0, 1)), lambda z, t: mu(z, t[0], t[1], og=1 - t[0] - t[1]),
               restriccion=lambda t: t[0] + t[1] <= 1),
        Ajuste("A2", "Curvatura libre", ("om", "ol"),
               ((0, 1.5), (0, 1.5)), lambda z, t: mu(z, t[0], t[1])),
        Ajuste("A3", "Universo plano; H0 libre", ("h0", "ol"),
               ((50, 100), (0, 1)), lambda z, t: mu(z, 1 - t[1], t[1], h0=t[0]),
               calibracion_libre=False),
        Ajuste("A4", "Universo plano; energía oscura variable", ("ol", "w0", "w1"),
               ((0, 1), (-3, 1), (-2, 2)),
               lambda z, t: mu(z, 1 - t[0], t[0], w0=t[1], w1=t[2])),
    )
}
