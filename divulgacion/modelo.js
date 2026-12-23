// Módulo de distancia en JavaScript; equivale a cosmo_sn/modelo.py.
const C_KM_S = 299792.458;

// Devuelve una función mu(z) para una mezcla de materia (om) y energía oscura (ol).
// Con error2022 reproduce el cálculo original, que perdía el tramo de z = 0 a 0.005.
function hacerMu(om, ol, h0, error2022 = false, zMax = 1.7, n = 400) {
  const ok = 1 - om - ol, h = zMax / n;
  const f = z => 1 / Math.sqrt(om * (1 + z) ** 3 + ok * (1 + z) ** 2 + ol);
  const cociente = [1];
  let suma = 0;
  for (let i = 1; i <= n; i++) {
    const z = i * h;
    suma += h / 6 * (f(z - h) + 4 * f(z - h / 2) + f(z));
    cociente.push(suma / z);
  }
  const integral = z => {
    const x = z / h, i = Math.min(n - 1, Math.floor(x));
    return z * (cociente[i] + (x - i) * (cociente[i + 1] - cociente[i]));
  };
  return z => {
    let d = error2022 ? integral(z + .0005) - integral(.005) : integral(z);
    if (ok > 1e-8) d = Math.sinh(Math.sqrt(ok) * d) / Math.sqrt(ok);
    else if (ok < -1e-8) d = Math.sin(Math.sqrt(-ok) * d) / Math.sqrt(-ok);
    return 5 * Math.log10(C_KM_S / h0 * d * (1 + z)) + 25;
  };
}

function chi2(mu, sn) {
  let s = 0;
  for (const [z, m, e] of sn) s += ((m - mu(z)) / e) ** 2;
  return s;
}
