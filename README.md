# ¿De qué está hecho el universo? Supernovas y MCMC

![Seis cadenas exploran el mapa de recetas mientras la curva se ajusta a las supernovas](divulgacion/animacion_cadenas.gif)

Este proyecto estima cuánta energía oscura y cuánta materia hay en el universo a partir de 307 supernovas tipo Ia, con un Metropolis-Hastings programado desde cero. En un universo plano, el resultado es **71 ± 3 % de energía oscura** (error estadístico).

Nació como proyecto del curso de Cosmología en la Universidad de Guanajuato, en junio de 2022. En diciembre de 2026 se corrigió el cálculo de la distancia y se agregó el material de divulgación.

## Material para ver y compartir

| Pieza | Archivo |
| --- | --- |
| Video explicativo, 95 s, sin audio | [horizontal](divulgacion/video_horizontal.mp4) · [vertical](divulgacion/video_vertical.mp4) |
| Animación de las cadenas, 20 s | [MP4](divulgacion/animacion_cadenas.mp4) · [GIF](divulgacion/animacion_cadenas.gif) |
| Infografía | [PNG](divulgacion/infografia.png) · [PDF](divulgacion/infografia.pdf) |
| Explorador interactivo | [`divulgacion/index.html`](divulgacion/index.html) (se abre en el navegador, sin instalar nada) |

## Qué cambió en 2026

La integral de la distancia empezaba en z = 0.005 en lugar de 0. A cada supernova le faltaban unos 22 Mpc, y eso movía todos los ajustes hechos con la función propia.

| Ajuste 3: universo plano, H₀ y Ω_Λ libres | H₀ (km/s/Mpc) | Ω_Λ | χ² mínimo |
| --- | --- | --- | --- |
| Cálculo de 2022 | 61.2 ± 0.6 | 0.32 ± 0.05 | 410 |
| Cálculo corregido | 69.9 ± 0.6 | 0.71 ± 0.03 | 312 |
| [Kowalski et al. (2008)](https://arxiv.org/abs/0804.4142), mismos datos | – | 0.713 | – |

H₀ depende de la calibración de brillo de la tabla, así que no es una medición independiente. Los otros tres ajustes y el resto de las correcciones están en [`Reanalisis_2026.ipynb`](Reanalisis_2026.ipynb).

## Cómo está organizado

- `cosmo_sn/`: el modelo de distancia, el sampler y los cuatro ajustes.
- `pruebas/`: comparan el modelo con astropy y el sampler con una distribución conocida.
- `resultados/`: medias, incertidumbres, R-hat y cadenas.
- `divulgacion/`: las piezas visuales y el código que las genera.
- `Supernova_Data_Fit.ipynb`, `Straight_Line_Fit.ipynb`, `Proyecto_3_Cosmologia.pdf` y `A1/` a `A4/`: el trabajo original de 2022, sin cambios.

## Cómo reproducirlo

```bash
pip install -r requirements.txt
python -m pytest pruebas
python correr_ajustes.py                  # alrededor de un minuto con 4 núcleos
python -m divulgacion.exportar_datos      # datos de las piezas visuales
cd divulgacion && npm i playwright && node generar.js   # requiere ffmpeg
```

## In English

This project estimates how much dark energy and matter the universe contains from 307 type Ia supernovae, using a Metropolis-Hastings sampler written from scratch. For a flat universe it finds 71 ± 3 % dark energy (statistical error), in agreement with the published analysis of the same data. The 2026 update fixes a distance integral that started at z = 0.005 instead of 0, which had biased the original 2022 result to 32 %.

## Datos

`mu.csv` contiene la compilación Union: Kowalski et al. (2008), *Improved Cosmological Constraints from New, Old and Combined Supernova Datasets*, ApJ 686, 749. La tipografía Inter se incluye con su [licencia](divulgacion/inter-LICENSE.txt).
