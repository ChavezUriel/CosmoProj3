import numpy as np
import pytest
from astropy.cosmology import FlatLambdaCDM, LambdaCDM, w0waCDM

from cosmo_sn.ajustes import AJUSTES, cargar_datos, chi2, chi2_calibracion_libre
from cosmo_sn.mcmc import correr, gelman_rubin, metropolis
from cosmo_sn.modelo import mu, mu_2022

Z = np.array([0.015, 0.05, 0.1, 0.5, 1.0, 1.551])


@pytest.mark.parametrize("om, ol", [(0.3, 0.7), (0.2, 0.36), (0.5, 0.9), (1.0, 0.0)])
def test_mu_coincide_con_astropy(om, ol):
    esperado = LambdaCDM(H0=70, Om0=om, Ode0=ol, Tcmb0=0).distmod(Z).value
    np.testing.assert_allclose(mu(Z, om, ol, h0=70), esperado, atol=1e-4)


def test_energia_oscura_variable_coincide_con_astropy():
    esperado = w0waCDM(H0=70, Om0=0.3, Ode0=0.7, w0=-0.9, wa=0.5, Tcmb0=0).distmod(Z).value
    np.testing.assert_allclose(mu(Z, 0.3, 0.7, h0=70, w0=-0.9, w1=0.5), esperado, atol=1e-4)


def test_la_version_de_2022_pierde_el_primer_tramo():
    esperado = FlatLambdaCDM(H0=67.36, Om0=0.3153, Tcmb0=0).distmod(Z).value
    diferencia = mu_2022(Z, 0.3153, 0.6847) - esperado
    assert diferencia[0] == pytest.approx(-0.78, abs=0.01)
    assert abs(diferencia[-1]) < 0.02


def test_datos():
    z, m, s = cargar_datos()
    assert len(z) == len(m) == len(s) == 307
    assert (s > 0).all()


def test_calibracion_libre_equivale_a_minimizar():
    rng = np.random.default_rng(1)
    r, s = rng.normal(0.3, 1, 50), rng.uniform(0.5, 2, 50)
    malla = np.linspace(-2, 2, 40001)
    minimo = min(chi2(r - m, s) for m in malla[::10])
    assert chi2_calibracion_libre(r, s) == pytest.approx(minimo, abs=1e-3)


def test_metropolis_recupera_una_gaussiana():
    cov = np.array([[1.0, 0.8], [0.8, 2.0]])
    inv = np.linalg.inv(cov)
    cadenas, aceptacion = correr(lambda t: -0.5 * t @ inv @ t, [[3, 3], [-3, 3], [0, -4], [4, 0]],
                                 np.eye(2), 20000, semilla=3)
    np.testing.assert_allclose(cadenas.mean(axis=(0, 1)), 0, atol=0.06)
    np.testing.assert_allclose(np.cov(cadenas.reshape(-1, 2).T), cov, atol=0.12)
    assert (gelman_rubin(cadenas) < 1.01).all()
    assert 0.2 < aceptacion < 0.5


def test_metropolis_repite_el_punto_si_rechaza():
    # Prior tan estrecho que casi todos los saltos caen fuera
    cadena, aceptacion = metropolis(lambda t: 0.0 if abs(t[0]) < 1e-3 else -np.inf,
                                    [0.0], [[1.0]], 200, np.random.default_rng(0))
    assert len(cadena) == 200
    assert aceptacion < 0.05


def test_posterior_fuera_del_prior():
    f = AJUSTES["A1"].ln_posterior(cargar_datos())
    assert f(np.array([0.6, 0.6])) == -np.inf
    assert np.isfinite(f(np.array([0.3, 0.69])))
