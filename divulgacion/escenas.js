// Escenas del video y de la animación. Cada cuadro depende solo del tiempo t,
// así que el resultado es idéntico cada vez que se genera.
const COLOR_BASE = { noche: '#0a0e2a', azul: '#2442e6', crema: '#fff6e0', tenue: '#a9aecb',
  oscura: '#7f98ff', materia: '#ff7657', linea: '#2b3158' };
const FUENTE = 'Inter, system-ui, sans-serif';

const entre = (x, a, b) => Math.max(0, Math.min(1, (x - a) / (b - a)));
const suave = x => x * x * (3 - 2 * x);
const mezcla = (a, b, x) => a + (b - a) * x;

function crearEscena(ctx, W, H, opciones = {}) {
  const COLOR = { ...COLOR_BASE, ...opciones.color };
  const alto = H > W;
  const caja = alto ? { x: 110, y: 700, w: 880, h: 880 } : { x: 790, y: 150, w: 1020, h: 780 };
  const cajaTexto = alto ? { x: 90, y: 210, w: 900 } : { x: 110, y: 0, w: 590 };
  const LETRA = opciones.letra || (alto ? 34 : 30);

  function letra(px, peso = 500) { ctx.font = `${peso} ${px}px ${FUENTE}`; }
  function escribir(s, x, y, { px = LETRA, peso = 500, color = COLOR.crema, al = 'left' } = {}) {
    letra(px, peso); ctx.fillStyle = color; ctx.textAlign = al; ctx.fillText(s, x, y);
  }
  function renglones(s, px, peso, ancho) {
    letra(px, peso);
    const salida = [];
    for (const parrafo of s.split('\n')) {
      let r = '';
      for (const p of parrafo.split(' ')) {
        if (r && ctx.measureText(r + ' ' + p).width > ancho) { salida.push(r); r = p; }
        else r = r ? r + ' ' + p : p;
      }
      salida.push(r);
    }
    return salida;
  }
  function con(alfa, f) {
    if (alfa <= 0) return;
    ctx.save(); ctx.globalAlpha *= alfa; f(); ctx.restore();
  }
  function texto(titulo, detalle, alfa) {
    con(alfa, () => {
      const pt = alto ? 74 : 66, pd = alto ? 42 : 36;
      const a = renglones(titulo, pt, 700, cajaTexto.w);
      const b = detalle ? renglones(detalle, pd, 450, cajaTexto.w) : [];
      const total = a.length * pt * 1.12 + (b.length ? 26 + b.length * pd * 1.38 : 0);
      let y = (alto ? cajaTexto.y : H / 2 - total / 2) + pt * 0.85;
      for (const r of a) { escribir(r, cajaTexto.x, y, { px: pt, peso: 700 }); y += pt * 1.12; }
      y += 26 - pt * 0.85 + pd * 0.85;
      for (const r of b) { escribir(r, cajaTexto.x, y, { px: pd, peso: 450, color: '#d5d5df' }); y += pd * 1.38; }
    });
  }
  // Lista de textos [inicio, título, detalle]: cada uno se funde con el siguiente.
  function textos(t, fin, lista) {
    lista.forEach(([ini, tit, det], i) => {
      const sig = i + 1 < lista.length ? lista[i + 1][0] : fin;
      texto(tit, det, entre(t, ini, ini + .4) * (1 - entre(t, sig - .35, sig)));
    });
  }
  function punto(x, y, r, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }

  // --- Gráfica de las supernovas ---
  const Z = [0, 1.62], MU = [33.2, 46.6];
  function ejes(b, tx, ty, bajo = 1.5) {
    ctx.strokeStyle = COLOR.tenue; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x, b.y + b.h); ctx.lineTo(b.x + b.w, b.y + b.h); ctx.stroke();
    escribir(tx, b.x + b.w, b.y + b.h + LETRA * bajo, { color: COLOR.tenue, al: 'right' });
    escribir(ty, b.x, b.y - LETRA * .9, { color: COLOR.tenue });
  }
  const gx = (b, z) => b.x + b.w * (z - Z[0]) / (Z[1] - Z[0]);
  const gy = (b, m) => b.y + b.h * (1 - (m - MU[0]) / (MU[1] - MU[0]));
  function supernovas(b, visibles = 1) {
    DATOS.sn.forEach(([z, m, e], i) => con(.85 * entre(visibles * 320 - i, 0, 12), () => {
      ctx.strokeStyle = COLOR.crema + '48'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(gx(b, z), gy(b, m - e)); ctx.lineTo(gx(b, z), gy(b, m + e)); ctx.stroke();
      punto(gx(b, z), gy(b, m), alto ? 5.5 : 5, COLOR.crema);
    }));
  }
  function curva(b, om, ol, h0, color, ancho) {
    const mu = hacerMu(om, ol, h0);
    ctx.save(); ctx.beginPath(); ctx.rect(b.x, b.y, b.w, b.h); ctx.clip();
    ctx.strokeStyle = color; ctx.lineWidth = ancho; ctx.lineJoin = 'round'; ctx.beginPath();
    for (let i = 1; i <= 160; i++) {
      const z = i / 160 * Z[1] + .004;
      ctx.lineTo(gx(b, z), gy(b, mu(z)));
    }
    ctx.stroke(); ctx.restore();
  }

  // --- Plano de recetas: H0 contra energía oscura ---
  const P = [50, 100];
  const px = (b, h) => b.x + b.w * (h - P[0]) / (P[1] - P[0]);
  const py = (b, o) => b.y + b.h * (1 - o);
  function plano(b) {
    ejes(b, 'ritmo de expansión hoy (km/s por Mpc)', 'energía oscura', 2.7);
    for (const o of [.25, .5, .75, 1]) {
      ctx.strokeStyle = COLOR.linea; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(b.x + 2, py(b, o)); ctx.lineTo(b.x + b.w, py(b, o)); ctx.stroke();
      escribir(o * 100 + '%', b.x - 12, py(b, o) + LETRA * .3, { px: LETRA * .8, color: COLOR.tenue, al: 'right' });
    }
    for (const h of [60, 70, 80, 90]) {
      ctx.fillStyle = COLOR.tenue; ctx.fillRect(px(b, h) - 1, b.y + b.h - 10, 2, 10);
      escribir(h, px(b, h), b.y + b.h + LETRA * 1.2, { px: LETRA * .85, color: COLOR.tenue, al: 'center' });
    }
  }
  function cadena(b, c, n, color, ancho, detalle, colorPunto = COLOR.crema) {
    const k = Math.min(c.length - 1, Math.floor(n));
    ctx.strokeStyle = color; ctx.lineWidth = ancho; ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = 0; i <= k; i++) ctx.lineTo(px(b, c[i][0]), py(b, c[i][1]));
    ctx.stroke();
    if (detalle && k > 0 && !c[k][4]) { // candidato rechazado: línea punteada y cruz
      const x = px(b, c[k][2]), y = py(b, c[k][3]), r = 11;
      con(1 - entre(n - k, .55, 1), () => {
        ctx.strokeStyle = COLOR.materia; ctx.lineWidth = 3; ctx.setLineDash([7, 7]);
        ctx.beginPath(); ctx.moveTo(px(b, c[k][0]), py(b, c[k][1])); ctx.lineTo(x, y); ctx.stroke(); ctx.setLineDash([]);
        ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r);
        ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r); ctx.stroke();
      });
    }
    punto(px(b, c[k][0]), py(b, c[k][1]), detalle ? 15 : 11, detalle ? colorPunto : color);
    return c[k];
  }
  function region(b, r, color) {
    for (const [trazo, a] of [[r.p95, .35], [r.p68, .8]]) con(a, () => {
      ctx.fillStyle = color; ctx.beginPath();
      trazo.forEach(([h, o]) => ctx.lineTo(px(b, h), py(b, o))); ctx.closePath(); ctx.fill();
    });
  }

  // --- Cien partes del universo ---
  function cien(b, pintar, vacio = '#4a5285') {
    const lado = Math.min(b.w, b.h), x0 = b.x + (b.w - lado) / 2, y0 = b.y + (b.h - lado) / 2, paso = lado / 10;
    for (let i = 0; i < 100; i++) {
      const c = i % 10, f = Math.floor(i / 10), k = f * 10 + c;
      const lleno = suave(entre(pintar * 130 - k, 0, 20));
      const x = x0 + paso * (c + .5), y = y0 + paso * (f + .5), r = paso * .36;
      ctx.strokeStyle = vacio; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke();
      if (lleno > 0) punto(x, y, (r + 2) * lleno, k < 71 ? COLOR.oscura : COLOR.materia);
    }
  }
  function fondo(color = COLOR.noche) { ctx.fillStyle = color; ctx.fillRect(0, 0, W, H); }

  // --- Escenas del video: [duración, función(t, duración)] ---
  const escenas = [
    [7.5, (t, d) => {
      cien(caja, 0);
      textos(t, d + 1, [[.2, '¿De qué está hecho el universo?', ''],
        [3.6, '¿De qué está hecho el universo?', 'La mayor parte no se puede ver. Hay que deducirla.']]);
    }],
    [12, (t, d) => {
      const n = 5, sep = caja.w / n;
      for (let i = 0; i < n; i++) con(suave(entre(t, .5 + i * .55, 1.3 + i * .55)), () => {
        const x = caja.x + sep * (i + .5), y = caja.y + caja.h * .46, dist = i + 1;
        const brillo = 1 / dist ** 2, halo = (alto ? 150 : 170) * Math.sqrt(1 / dist) * (.97 + .03 * Math.sin(t * 2 + i));
        const g = ctx.createRadialGradient(x, y, 0, x, y, halo);
        g.addColorStop(0, `rgba(255,246,224,${.9 * brillo ** .55})`); g.addColorStop(1, 'rgba(255,246,224,0)');
        ctx.fillStyle = g; ctx.fillRect(x - halo, y - halo, 2 * halo, 2 * halo);
        con(Math.max(.4, brillo ** .4), () => punto(x, y, 15, COLOR.crema));
        escribir(dist === 1 ? 'cerca' : dist === n ? 'lejos' : '', x, caja.y + caja.h * .75, { al: 'center', color: COLOR.tenue });
      });
      textos(t, d, [[.2, 'Una regla para medir el cosmos', 'Las supernovas de tipo Ia son estrellas que explotan con un brillo casi igual.'],
        [6.2, 'Más tenue es más lejos', 'Su brillo dice a qué distancia están. Lo estirada que llega su luz dice cuánto creció el universo desde entonces.']]);
    }],
    [9, (t, d) => {
      ejes(caja, 'cuánto se estiró su luz', 'qué tan lejos está');
      supernovas(caja, suave(entre(t, .6, 5)));
      textos(t, d, [[.2, '307 supernovas', 'Cada punto es una explosión real, medida con telescopios. La línea vertical es su margen de error.']]);
    }],
    [12, (t, d) => {
      const ol = t < 3 ? 0 : t < 6.2 ? suave(entre(t, 3, 6.2)) : 1 - .29 * suave(entre(t, 7, 9));
      ejes(caja, 'cuánto se estiró su luz', 'qué tan lejos está');
      supernovas(caja);
      curva(caja, 1 - ol, ol, 70, COLOR.oscura, 9);
      // Barra de la receta, en el hueco inferior derecho de la gráfica
      const b = { x: caja.x + caja.w * .40, y: caja.y + caja.h * .70, w: caja.w * .58, h: 46 };
      ctx.fillStyle = COLOR.oscura; ctx.fillRect(b.x, b.y, Math.max(0, b.w * ol - 3), b.h);
      ctx.fillStyle = COLOR.materia; ctx.fillRect(b.x + b.w * ol, b.y, b.w * (1 - ol), b.h);
      escribir(`energía oscura ${Math.round(ol * 100)} %`, b.x, b.y - 18);
      escribir(`materia ${100 - Math.round(ol * 100)} %`, b.x + b.w, b.y + b.h + LETRA * 1.3, { al: 'right' });
      textos(t, d, [[.2, 'Cada receta predice una curva', 'Cambia la mezcla y cambia la distancia a la que deberían estar.'],
        [7, '¿Cuál receta pasa por los puntos?', 'Probarlas a mano no alcanza: hay que saber también cuánto podemos equivocarnos.']]);
    }],
    [13, (t, d) => {
      plano(caja);
      cadena(caja, DATOS.caminatas[2], t < 9 ? Math.max(0, t - 1.2) * 2.6 : 20 + (t - 9) ** 2 * 3, COLOR.oscura, 5, t < 9.6);
      textos(t, d, [[.2, 'Un caminante a ciegas', 'Cada lugar del mapa es una receta de universo. El programa empieza en una cualquiera.'],
        [5, 'Prueba un paso al azar', 'Si la receta nueva se ajusta mejor, avanza. Si es peor, casi siempre se queda donde estaba.']]);
    }],
    [11, (t, d) => {
      plano(caja);
      const n = 20 + 16 * t * t;
      con(1 - .75 * entre(t, 5.5, 7), () => DATOS.caminatas.forEach((c, i) => i !== 2 && cadena(caja, c, n - 20, COLOR.oscura, 3, false)));
      con(1 - .75 * entre(t, 5.5, 7), () => cadena(caja, DATOS.caminatas[2], 48 + n, COLOR.oscura, 3, false));
      con(suave(entre(t, 5.8, 7)), () => {
        region(caja, DATOS.corregido, COLOR.crema);
        escribir('71 %', px(caja, 75.5), py(caja, .69), { px: alto ? 74 : 68, peso: 700 });
      });
      textos(t, d, [[.2, 'Seis caminantes, un mismo destino', 'Salen de lugares distintos y todos terminan en la misma zona.'],
        [5.6, 'Donde pasan más tiempo está la respuesta', 'Y el tamaño de la mancha dice cuánta duda queda.']]);
    }],
    [8.5, (t, d) => {
      cien(caja, entre(t, .4, 3.6));
      textos(t, d, [[.2, '71 % es energía oscura', 'El 29 % restante es materia, casi toda invisible. El margen de error es de unos 3 puntos.']]);
    }],
    [16, (t, d) => {
      // Recta con el tramo que faltaba, y las barras de antes y después
      const y = caja.y + caja.h * .22, zx = z => caja.x + caja.w * z / .02;
      ctx.strokeStyle = COLOR.oscura; ctx.lineWidth = 16; ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.moveTo(zx(.005), y); ctx.lineTo(mezcla(zx(.005), caja.x + caja.w, suave(entre(t, .6, 2.4))), y); ctx.stroke();
      punto(zx(0), y, 17, COLOR.crema);
      escribir('nosotros', zx(0) - 17, y + 64, { color: COLOR.tenue });
      con(entre(t, 1.8, 2.4), () => escribir('supernovas  →', caja.x + caja.w, y + 64, { al: 'right', color: COLOR.tenue }));
      const llena = suave(entre(t, 9.6, 10.6));
      con(entre(t, 5, 5.5), () => {
        ctx.strokeStyle = COLOR.materia; ctx.lineWidth = 16; ctx.setLineDash(llena ? [] : [14, 12]);
        ctx.beginPath(); ctx.moveTo(zx(0) + 24, y); ctx.lineTo(zx(.005) - 5, y); ctx.stroke(); ctx.setLineDash([]);
        escribir('70 millones de años luz', zx(0) - 17, y - 44, { peso: 600 });
      });
      const barra = (i, nombre, valor, a, color) => con(entre(a, 0, .15), () => {
        const by = caja.y + caja.h * (.50 + i * .27), an = caja.w * .72;
        escribir(nombre, caja.x, by - 20, { color: COLOR.tenue });
        ctx.fillStyle = COLOR.linea; ctx.fillRect(caja.x, by, an, 84);
        ctx.fillStyle = color; ctx.fillRect(caja.x, by, an * valor * a, 84);
        escribir(Math.round(valor * a * 100) + ' %', caja.x + an + 30, by + 65, { px: 70, peso: 700 });
      });
      barra(0, 'energía oscura, cálculo de 2022', .32, suave(entre(t, .6, 1.8)), '#6a7098');
      barra(1, 'energía oscura, cálculo corregido', .71, suave(entre(t, 10.4, 12)), COLOR.oscura);
      textos(t, d, [[.2, 'En 2022 no me salió', 'Mi cálculo daba 32 % y no sabía por qué.'],
        [4.8, 'Faltaba el primer tramo', 'La suma de distancias no empezaba en cero. A cada supernova le quitaba el mismo pedazo de camino.'],
        [9.8, 'Un solo error, otro universo', 'Se nota al comparar la función con una referencia independiente.']]);
    }],
    [6, (t) => {
      fondo(COLOR.azul);
      con(entre(t, .1, .6), () => {
        const pt = alto ? 84 : 92, x = alto ? 90 : 110;
        let y = alto ? 700 : 400;
        for (const r of renglones('¿De qué está hecho el universo?', pt, 700, W - 2 * x)) { escribir(r, x, y, { px: pt, peso: 700 }); y += pt * 1.12; }
        y += 20;
        for (const r of ['Uriel Chávez Flores', 'github.com/ChavezUriel/CosmoProj3']) { escribir(r, x, y, { px: 42 }); y += 62; }
        y = H - (alto ? 200 : 100);
        for (const r of renglones('Datos: compilación Union, Kowalski et al. (2008), 307 supernovas. Los porcentajes suponen un universo plano.', 30, 450, W - 2 * x)) { escribir(r, x, y, { px: 30, peso: 450 }); y += 42; }
      });
    }],
  ];
  const DURACION = escenas.reduce((s, e) => s + e[0], 0);

  function video(t) {
    fondo();
    let ini = 0;
    for (const [d, f] of escenas) {
      if (t < ini + d || ini + d >= DURACION) {
        const u = t - ini;
        con(suave(entre(u, 0, .35)) * (ini + d >= DURACION ? 1 : 1 - suave(entre(u, d - .3, d))), () => f(u, d));
        return;
      }
      ini += d;
    }
  }

  // --- Animación corta: el mapa y la curva al mismo tiempo ---
  const DUR_ANIM = 20;
  function animacion(t) {
    fondo();
    const a = { x: 130, y: 250, w: 780, h: 620 }, b = { x: 1040, y: 250, w: 780, h: 620 }, guia = 3;
    escribir('Seis cadenas buscan la receta del universo', 100, 130, { px: 62, peso: 700 });
    plano(a); ejes(b, 'cuánto se estiró su luz', 'qué tan lejos está'); supernovas(b);
    const n = t < 6 ? t * 2.6 : 15.6 + 2.6 * (t - 6) + 4.2 * (t - 6) ** 2, fin = suave(entre(t, 15, 16));
    const pos = [];
    con(1 - .75 * fin, () => { for (let i = 5; i >= 0; i--) {
      const g = i === guia;
      pos[i] = cadena(a, DATOS.caminatas[i], n, g ? COLOR.materia : COLOR.oscura, g ? 5 : 3, g && t < 8, COLOR.materia);
    } });
    con(1 - .6 * fin, () => pos.forEach((p, i) => i !== guia && curva(b, 1 - p[1], p[1], p[0], COLOR.oscura, 3)));
    curva(b, 1 - pos[guia][1], pos[guia][1], pos[guia][0], COLOR.materia, 7);
    con(fin, () => {
      region(a, DATOS.corregido, COLOR.crema);
      escribir('71 ± 3 %', px(a, 75), py(a, .665), { px: 60, peso: 700 });
      escribir('energía oscura', px(a, 75), py(a, .60), {});
    });
    const paso = Math.min(900, Math.floor(n));
    escribir(`paso ${paso}`, 1820, 130, { al: 'right', color: COLOR.tenue, px: 36 });
    con(1 - entre(t, 7, 7.6), () => escribir('cruz: receta rechazada', b.x + b.w, b.y + b.h - 30, { al: 'right', color: COLOR.tenue }));
    escribir('307 supernovas tipo Ia · universo plano · cadenas de Metropolis-Hastings', 100, 1035, { color: COLOR.tenue, px: 28 });
  }
  return { video, animacion, DURACION, DUR_ANIM, ejes, supernovas, curva, plano, cadena, region, cien, escribir, px, py };
}
