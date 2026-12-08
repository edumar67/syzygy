# syzygy (app)

App de iPhone para digitalizar tu closet y pedir outfits con una prenda protagonista. v1 corre local en tu celular.

## Qué hace v1

- Subir una prenda con foto de frente (obligatoria) y, si quieres, de atrás y de la etiqueta. La IA propone tipo, descripción, marca, corte, talla, material, colores, volumen (1–5) y largo (1–5); tú corriges y agregas tu nota de fit y, si quieres, el link de la prenda.
- Tocar una prenda para usarla de protagonista y recibir 3 outfits hechos solo con tu closet.
- Calificar cada outfit con 👍 o 👎.

Todo se guarda en SQLite y en la carpeta de la app, dentro del iPhone.

## Correrla

```bash
cd app
npm install
npx expo start
```

Escanea el QR con la cámara del iPhone y se abre en **Expo Go** (app gratis de la App Store). No hace falta Xcode ni cuenta de desarrollador.

## IA

Sin configurar nada usa el modo de prueba (sin IA). Para usar Claude, crea `app/.env.local`:

```
EXPO_PUBLIC_AI_PROVIDER=claude
EXPO_PUBLIC_ANTHROPIC_API_KEY=tu-llave
```

Gemini tiene su lugar en `src/ai/gemini.ts`; cualquier proveedor implementa la interfaz de `src/ai/provider.ts`.

La llave queda dentro de la app. Está bien para pruebas en tu celular, pero antes de compartir la app hay que mover la llamada a un proxy (`EXPO_PUBLIC_AI_BASE_URL`).

## Estructura

- `src/app/` pantallas (Expo Router): closet, subir prenda, outfits
- `src/db/` tablas y consultas SQLite
- `src/ai/` interfaz de IA y proveedores (Claude, Gemini, prueba)
- `src/storage/` fotos en el iPhone
