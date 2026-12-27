# Free Benefits Hub

Cazador diario de ofertas de AI gratuitas **verificadas en la fuente oficial**, orientado a un perfil fijo:

- País: **España (ES)**
- Plataforma: cualquiera
- **Sin tarjeta de crédito** — se descarta toda oferta que exija tarjeta, verificación bancaria o trial con tarjeta
- Nada canjeado todavía

Publicado con GitHub Pages: <https://pacoaldev.github.io/free-benefits-hub/>

## Estructura

| Ruta | Contenido |
| --- | --- |
| `index.html` | Página única, mobile-first, texto en español |
| `assets/style.css` | Estilos de tarjetas y secciones |
| `assets/app.js` | Renderizador sin dependencias de `data/benefits.json` |
| `data/benefits.json` | Memoria del bot: beneficios, estado, fechas, rank, requisitos, enlace oficial, `lastChecked` e historial |
| `reports/YYYY-MM-DD.md` | Informe diario en español |

## Secciones

Today · S-Tier Highlights · Expiring Soon · Permanently Free · Already Redeemed · My Collection · Archived

## Reglas de datos

- Solo entra en el sitio lo **confirmado en la fuente oficial**; el resto queda como `unverified` y nunca en S/A/B.
- Sin duplicados: clave `issuer + plan + officialUrl`.
- Lo caducado se archiva (`status: "archived"`) y **nunca se borra el historial**.
- `rank` S/A/B/C mide valor real teniendo en cuenta los requisitos, no el marketing.
- Aviso obligatorio si algo caduca o se renueva en las próximas 48 h.

## Publicar de nuevo

```bash
git add -A && git commit -m "chore: daily scan YYYY-MM-DD" && git push origin main
```
