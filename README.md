# ¡Feliz 2º Aniversario!

Página de aniversario para abrir desde un código QR.

- `docs/` — la página publicada (GitHub Pages): video de portada, rollo de fotos y mensaje.
- `video/` — proyecto Remotion del video (4 escenas, 12 s, 1080×1920).

Para volver a generar el video:

```bash
cd video && npm install && npm run render
```

Luego copiar `video/out/aniversario.mp4` a `docs/aniversario.mp4`.
