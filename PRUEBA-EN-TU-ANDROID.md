# Prueba en tu Android — Tarot Rider-Waite

Prueba la app web que te pasé (el artifact) en tu celular. Marca ✅ lo que funcione y anota lo que falle con captura. Cuando todo esté ✅, la app está al 100% y ahí sí vemos lo de publicarla. Supabase no va: la app queda como está, como decidiste.

> El diario se guarda solo en el aparato donde lo uses (localStorage). El diario de la laptop y el del celular son independientes: usa **Exportar diario (JSON)** si quieres llevarte tus lecturas.

## 1. Abrir y navegar (2 min)
- [ ] Abre la app y se ven las 4 pestañas: Tirada, Biblioteca, Diario, Cómo empezar
- [ ] Todo el texto está en español y se lee bien en tu pantalla

## 2. Biblioteca — las 78 cartas
- [ ] Busca "El Mago" y abre su ficha: palabras clave, derecho/invertido, amor, trabajo/finanzas, salud
- [ ] Filtra por Arcanos Mayores (deben ser 22) y por un palo (14 por palo)
- [ ] Total: 78 cartas (verificado en local con `npm run check`: Cartas: 78)

## 3. Tiradas
- [ ] Tirada de 1 carta, luego de 3 y de 5: salen esa cantidad, sin repetirse
- [ ] Matriz 3×3: salen 9 cartas
- [ ] Matriz 5×5: salen 25 cartas — **fíjate si se ven bien en pantalla chica** (esto no se pudo probar en la compu)
- [ ] Matriz personalizada ?×?: prueba 2×4
- [ ] Toca una carta: puedes cambiarla por otra (sin repetir), girarla derecho/invertido y moverla de posición (◀ ▶)

## 4. Carta guía (fondo del mazo)
- [ ] Activa el interruptor: aparece como "Carta guía · Fondo del mazo" en todas las tiradas
- [ ] La carta guía **nunca se repite** con las cartas de la tirada
- [ ] Puedes cambiarla y girarla con su propio botón

## 5. Interpretación
- [ ] Escribe una pregunta y haz una tirada 3×3: la interpretación explica cada carta, la historia fila por fila y columna por columna, carta central, esquinas, predominio de palos e invertidas, y termina con consejo
- [ ] Dice que es una guía de práctica, no una predicción

## 6. Guardar como imagen — lo más delicado
- [ ] **Descargar imagen**: se descarga el PNG y se ven la pregunta, las cartas con nombre y sentido, la carta guía y el resumen breve. La primera vez necesita internet (carga html2canvas desde un CDN); después queda en caché.
  - Ojo: en la prueba de la compu este botón quedaba fuera de la pantalla y no se pudo pulsar — en tu celular baja hasta abajo (scroll) y dime si lo ves y funciona.
- [ ] **Compartir imagen**: abre el menú compartir de Android

## 7. Diario
- [ ] Haz una lectura y queda guardada en el Diario con fecha, pregunta, cartas, guía e interpretación
- [ ] Buscar en el historial, ver/ocultar una lectura, borrar una lectura
- [ ] Exportar diario a JSON (respaldo)

## 8. Instalarla como app (opcional, PWA)
- [ ] En Chrome: ⋮ → "Agregar a pantalla principal" → queda el icono Tarot Rider-Waite y abre a pantalla completa
- [ ] El APK con Capacitor + Android Studio es el paso siguiente, no este: los pasos están en el README, sección 3

## Qué reportarme cuando termines
Para cada ❌: qué hiciste, qué esperabas y qué pasó, con captura si puedes. Si todo es ✅, dime y pasamos a decidir la publicación (Google Play / App Store / seguir con PWA o APK directo) — eso se decide después, no ahora.
