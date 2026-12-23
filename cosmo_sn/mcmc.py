"""Metropolis-Hastings propio y diagnósticos de convergencia."""
import numpy as np


def metropolis(ln_posterior, inicio, cov_propuesta, n_pasos, rng):
    """Una cadena. Si un paso se rechaza, el punto actual se vuelve a contar.

    Devuelve (cadena, fracción de pasos aceptados).
    """
    actual = np.array(inicio, dtype=float)
    ln_actual = ln_posterior(actual)
    if not np.isfinite(ln_actual):
        raise ValueError("El punto inicial está fuera del prior")
    saltos = rng.multivariate_normal(np.zeros(len(actual)), cov_propuesta, size=n_pasos)
    ln_u = np.log(rng.uniform(size=n_pasos))
    cadena = np.empty((n_pasos, len(actual)))
    aceptados = 0
    for i in range(n_pasos):
        candidato = actual + saltos[i]
        ln_candidato = ln_posterior(candidato)
        if ln_u[i] < ln_candidato - ln_actual:
            actual, ln_actual = candidato, ln_candidato
            aceptados += 1
        cadena[i] = actual
    return cadena, aceptados / n_pasos


def correr(ln_posterior, inicios, cov_inicial, n_pasos, semilla=2022, n_piloto=3000):
    """Varias cadenas con una etapa piloto que ajusta el tamaño y la forma del salto.

    Las muestras del piloto se descartan, así que la propuesta queda fija al muestrear.
    """
    rngs = [np.random.default_rng(s) for s in np.random.SeedSequence(semilla).spawn(len(inicios))]
    puntos = [np.array(p, dtype=float) for p in inicios]
    cov = np.array(cov_inicial, dtype=float)
    d = len(puntos[0])
    for _ in range(3):
        piloto = [metropolis(ln_posterior, p, cov, n_piloto, r)[0] for p, r in zip(puntos, rngs)]
        puntos = [c[-1] for c in piloto]
        cov = np.cov(np.concatenate([c[n_piloto // 2:] for c in piloto]).T) * 2.38**2 / d
    resultados = [metropolis(ln_posterior, p, cov, n_pasos, r) for p, r in zip(puntos, rngs)]
    return np.array([r[0] for r in resultados]), float(np.mean([r[1] for r in resultados]))


def gelman_rubin(cadenas):
    """R-hat por parámetro partiendo cada cadena en dos. Forma: (cadenas, pasos, parámetros)."""
    n = cadenas.shape[1] // 2
    mitades = np.concatenate([cadenas[:, :n], cadenas[:, n:2 * n]])
    dentro = mitades.var(axis=1, ddof=1).mean(axis=0)
    entre = n * mitades.mean(axis=1).var(axis=0, ddof=1)
    return np.sqrt((n - 1) / n + entre / (n * dentro))
