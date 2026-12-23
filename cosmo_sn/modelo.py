"""Módulo de distancia mu(z) a partir de la ecuación de Friedmann."""
import numpy as np

C_KM_S = 299792.458  # velocidad de la luz [km/s]


def e2(z, om, ol, og=0.0, w0=-1.0, w1=0.0):
    """E(z)^2 = (H(z)/H0)^2. Lo que falte para sumar 1 se asigna a la curvatura."""
    ok = 1.0 - om - ol - og
    x = 1.0 + z
    # Para w(a) = w0 + (1-a) w1 la densidad de energía oscura se obtiene integrando w
    oscura = x ** (3 * (1 + w0 + w1)) * np.exp(-3 * w1 * z / x)
    return om * x**3 + og * x**4 + ok * x**2 + ol * oscura


def distancia_comovil(z, om, ol, og=0.0, w0=-1.0, w1=0.0, n=1000):
    """Integral de dz/E(z) desde z = 0, en unidades de c/H0 (Simpson acumulado)."""
    z = np.asarray(z, dtype=float)
    malla = np.linspace(0.0, max(z.max(), 1e-3) * 1.0001, n + 1)
    h = malla[1]
    medios = malla[:-1] + h / 2
    with np.errstate(invalid="ignore", divide="ignore"):
        f = 1 / np.sqrt(e2(malla, om, ol, og, w0, w1))
        fm = 1 / np.sqrt(e2(medios, om, ol, og, w0, w1))
    integral = np.concatenate([[0.0], np.cumsum(h / 6 * (f[:-1] + 4 * fm + f[1:]))])
    # Interpolar el cociente integral/z, casi constante, evita perder precisión a z pequeño
    cociente = np.concatenate([[1.0], integral[1:] / malla[1:]])
    return z * np.interp(z, malla, cociente)


def mu(z, om, ol, h0=70.0, og=0.0, w0=-1.0, w1=0.0, n=1000):
    """Módulo de distancia, con la corrección por curvatura."""
    z = np.asarray(z, dtype=float)
    d = distancia_comovil(z, om, ol, og, w0, w1, n)
    ok = 1.0 - om - ol - og
    if ok > 1e-8:
        d = np.sinh(np.sqrt(ok) * d) / np.sqrt(ok)
    elif ok < -1e-8:
        d = np.sin(np.sqrt(-ok) * d) / np.sqrt(-ok)
    with np.errstate(invalid="ignore", divide="ignore"):
        return 5 * np.log10(C_KM_S / h0 * d * (1 + z)) + 25


def mu_2022(z, om, ol, h0=67.36, og=0.0, resolucion=1000):
    """Reproduce la función del notebook de 2022, cuya integral empieza en z = 0.005.

    Se conserva para poder mostrar el antes y el después. No debe usarse para ajustar.
    """
    malla = np.linspace(5 / resolucion, 2 + 5 / resolucion, resolucion * 2 + 1)
    a = 1 / (malla + 1)
    f = a / np.sqrt(om / a + ol * a**2 + og / a**2)
    integral = np.cumsum(np.diff(malla) * (f[1:] + f[:-1]) / 2)
    centros = (malla[1:] + malla[:-1]) / 2
    # c = 3e8 m/s y 1 Mpc = 3.086e22 m, como en el original
    return np.interp(z, centros, 5 * np.log10(3e5 / h0 * integral * (1 + centros)) + 25)
