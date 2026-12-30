# SCAN · Escaneo bajo demanda

Procedimiento del cazador de ofertas. **No hay cron ni ejecución automática**: el escaneo se lanza cuando el usuario lo pide (por ejemplo escribiendo `/scan` en una sesión de Pi) o cuando escribe «escaneo bajo demanda».

Contexto del perfil: ver `meta.profile` y `meta.rules` en `data/benefits.json`. Por defecto: España (ES), cualquier plataforma, **sin tarjeta de crédito**, y se admiten ofertas con verificación de estudiante / SheerID si son válidas en España y no piden tarjeta.

Reglas de datos completas: `README.md` de este mismo directorio.

## Pasos

1. **Lee el estado.** `data/benefits.json` (todos los beneficios, `meta.profile.redeemed`, `meta.lastScan`) y el último informe en `reports/`. Calcula la fecha de hoy en la zona del usuario.
2. **Busca pistas.** Webs oficiales (pricing, docs, FAQ, billing) primero; agregadores y comunidad (X, Reddit, GitHub, foros) **solo como pista**, nunca como confirmación.
3. **Verifica en la fuente oficial.** Cada oferta nueva necesita al menos una cita textual de la página oficial (pricing/docs/FAQ/billing) que confirme el valor gratuito y que no pide tarjeta.
4. **Re-verifica los activos.** Relee la fuente de los beneficios ya activos y anota `rechecked` en `history` con la confirmación de hoy. Si la fuente no se puede leer (JS, 403, paywall), **no** actualices `lastChecked` y márcalo como «sin confirmar hoy».
5. **Escribe `data/benefits.json`.**
   - Alta nueva: clave única `issuer + plan + officialUrl`; si ya existe, se actualiza esa entrada, no se duplica.
   - Solo entra al sitio lo **confirmado en la fuente oficial**; el resto queda `unverified` con `value.verified: false` y nunca en S/A/B.
   - `rank` S/A/B/C según valor real teniendo en cuenta los requisitos, no el marketing.
   - Campo obligatorio por beneficio: `evidence` (url + cita) e `history` (una línea `{date, event, note}` por cada cambio de hoy).
   - Lo caducado pasa a `status: "archived"`; **nunca se borra historial ni entradas**.
   - No toques `meta.profile.redeemed` ni el `status` de un beneficio canjeado/solicitado.
   - Actualiza `meta.lastScan` (ISO UTC) y `meta.lastReport`.
6. **Escribe `reports/YYYY-MM-DD.md`** (en español, con la fecha de hoy) con estas secciones, en este orden:
   - `# Informe diario — YYYY-MM-DD` + línea de **Perfil**, **Escaneo** (número de escaneo, memoria leída), **Fuentes** y **Nota de calendario** (si faltó algún día).
   - `## Avisos (n/5)` — caducidades/renovaciones en las próximas **48 h** (obligatorio, `meta.scanWindow.warnHours`), riesgo de cargo automático, y S-tier nuevos.
   - `## Novedades verificadas hoy (n)` — tabla `Rank | Beneficio | Valor verificado | Requisitos | Fuente oficial` + bloque `**Detalles:**` con la cita.
   - `## Re-verificado hoy en la fuente oficial (n)` — tabla `Beneficio | Rank | Confirmación de hoy`.
   - `## Sin confirmar hoy (n)` — fuentes ilegibles o dudosas, con el motivo.
   - `## Descartados / no publicados hoy` — con el motivo (pide tarjeta, fuera de España, sin confirmar, …).
   - `## Estado del sitio tras el escaneo` — totales, activos por rank, canjeados, caducados archivados hoy, duplicados, historial, y publicación (commit + push).
   - Las secciones vacías se escriben igualmente indicando «ninguno».
7. **Valida el JSON** antes de publicar:
   ```bash
   python - <<'PY'
   import json
   d = json.load(open('data/benefits.json', encoding='utf-8'))
   ids = [b['id'] for b in d['benefits']]
   assert len(ids) == len(set(ids)), 'ids duplicados'
   keys = [(b['issuer'], b['plan'], b['officialUrl']) for b in d['benefits']]
   assert len(keys) == len(set(keys)), 'clave issuer+plan+officialUrl duplicada'
   print(len(d['benefits']), 'beneficios OK')
   PY
   ```
8. **Publica.** `git add -A && git commit -m "feat: scan YYYY-MM-DD — <resumen corto>" && git push origin main` (GitHub Pages sirve desde `main`). Si el usuario pide no publicar, se queda en local y se avisa.

## Checklist final

- [ ] Toda oferta publicada tiene cita en `evidence` y fila en `history` de hoy.
- [ ] Ninguna oferta con tarjeta, verificación bancaria o trial con tarjeta ha entrado.
- [ ] Ninguna oferta solo de otro país ha entrado.
- [ ] Sin duplicados por `issuer + plan + officialUrl`.
- [ ] Avisos de caducidad/renovación a 48 h revisados.
- [ ] `lastChecked` solo actualizado donde la fuente se leyó de verdad hoy.
- [ ] `reports/YYYY-MM-DD.md` creado con todas las secciones.
- [ ] JSON validado y commit + push hechos (o aviso de que quedó en local).

## Qué NO hacer

- No inventar valores, cuotas ni citas: si no se puede leer la fuente oficial, queda `unverified` y consta como «sin confirmar».
- No borrar beneficios, historial ni entradas de `evidence`.
- No tocar `meta.profile.redeemed` ni pasar a `collected`/`redeemed` nada por iniciativa propia.
- No publicar cambios que no se hayan verificado hoy en la fuente oficial.
