# Rocola 292

La rocola de casa: los invitados escanean un QR, ponen su nombre y piden temas de los CDs y vinilos de la colección. Las dos admins marcan lo que sonó.

- `site/`: la app (HTML estático, sin build). Se publica tal cual en GitHub Pages.
- `supabase/schema.sql`: la base de datos (pedidos, estados, fiestas y permisos).

## Cómo funciona

- **Invitados:** entran sin cuenta. La app les crea una sesión anónima de Supabase y queda guardada en su teléfono. Solo pueden escribir sus propios pedidos.
- **Admins:** entran desde `…/#admin` con un link que les llega al mail. Solo los mails que estén en la tabla `admins` pueden marcar Sonó/Descartar, cerrar fiestas y ver estadísticas.
- **Tiempo real:** la lista se actualiza sola en todos los teléfonos.

## Puesta en marcha

1. **Supabase.** Creá un proyecto en supabase.com (plan gratis).
   - SQL Editor → pegá `supabase/schema.sql`, cambiá los dos mails de admins al final y tocá Run.
   - Authentication → Sign In / Providers → activá **Allow anonymous sign-ins**.
   - Authentication → URL Configuration → en **Site URL** poné la dirección pública de la app (por ejemplo `https://cheriepau.github.io/rocola-292/`).
2. **Configuración.** En `site/config.js` poné la **Project URL** y la clave **anon / publishable** (Project Settings → API). Esas dos son públicas. Nunca pongas la `service_role` ni la `secret`.
3. **Publicar.** En GitHub: Settings → Pages → Source: GitHub Actions. El workflow `.github/workflows/pages.yml` publica la carpeta `site/` en cada push a `main`.

## Probar en tu compu

```bash
cd site && python3 -m http.server 8000
```

## Prueba con base simulada

`tests/pub.js` recorre la app de punta a punta con un Supabase falso (`tests/mocksb.js`). Con la app servida en el puerto 8766 (`cd site && python3 -m http.server 8766`), corré `node tests/pub.js`.
