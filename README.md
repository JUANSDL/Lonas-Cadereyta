# Lonas Cadereyta

Catálogo web de Lonas Cadereyta: malla sombra con estructura rolada, lonas para tráiler, cortinas para exteriores y renta de toldos y enfriadores.

Sitio: https://juansdl.github.io/Lonas-Cadereyta/

Hecho con Vite, Tailwind CSS y Three.js.

## Cambiar el contenido

| Qué | Dónde |
| --- | --- |
| Precios, productos, textos y mensajes de WhatsApp | `src/data.js` |
| Fotos de trabajos | `public/trabajos` (`nombre.webp` grande y `nombre-m.webp` chica) y la lista `WORKS` de `src/data.js` |
| Logo | `public/logo/logo-lc.webp` |
| Dirección, horario, mapa y Facebook | `index.html` |
| Modelo 3D | `src/three/shade.js` y `src/three/curtain.js` |

Cada cambio en la rama `main` se publica solo en GitHub Pages.

## Trabajar en la computadora

```
npm install
npm run dev
npm run renders   # regenera las ilustraciones de public/img (requiere Google Chrome)
```
