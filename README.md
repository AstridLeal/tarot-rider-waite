# Tarot Rider-Waite — App local para aprender y practicar

App móvil-first en español para aprender y practicar tarot Rider-Waite. Funciona **en local, sin servidor y sin cuenta**: todos tus datos (diario, ajustes) se guardan solo en tu dispositivo.

## Qué incluye

1. **Biblioteca completa — 78 cartas**: 22 Arcanos Mayores + 56 Arcanos Menores (Bastos, Copas, Espadas, Oros × 14). Cada carta tiene palabras clave, significado al derecho e invertido, y contextos de amor, trabajo y finanzas, y salud. Buscador y filtros por arcano y palo.
2. **Tiradas personalizables**: 1 carta, 3 cartas, 5 cartas, 3×3 (9), 5×5 (25) y matriz personalizada ?×? (filas 1–5, columnas 1–5). Toca una carta para **verla, cambiarla por otra del mazo (sin repetir), girarla (derecho/invertido) o mover su posición** (◀ ▶). Botón para barajar de nuevo.
3. **Carta de fondo del mazo (carta guía)**: interruptor sí/no. Cuando está activa aparece **en todas las tiradas** como "Carta guía · Fondo del mazo", nunca se repite con las cartas de la tirada y tiene su propio botón para cambiarla o girarla.
4. **Guardar la tirada como imagen PNG**: botón **Descargar imagen** (pregunta, cartas con nombre y sentido, carta guía y resumen breve) y **Compartir imagen** (usa el menú compartir de Android cuando está disponible).
5. **Interpretación local (sin IA, solo el código)**: motor por reglas que genera el texto en español según tu pregunta y el ámbito elegido (General, Amor y relaciones, Trabajo y finanzas, Salud): por qué de cada carta, solo el significado de su sentido (Derecho o Invertido, según cómo quedó la carta) y la carta guía. Si giras una carta, la interpretación se actualiza sola. **Siempre dice que es una guía de práctica, no una predicción.**
6. **Diario de lecturas**: cada lectura se guarda en `localStorage` con fecha, pregunta, cartas, guía e interpretación. Historial con buscar, ver/ocultar, borrar una lectura, borrar todo y exportar a JSON.
7. **Interfaz en español**, estética mística (morado oscuro + dorado) pero clara y legible, pensada para principiantes hispanohablantes. Incluye la pestaña **"Cómo empezar"** con un plan de práctica en 5 pasos.

> **Diseño propio, sin copyright:** las cartas se dibujan con CSS/SVG (número, nombre, símbolo del palo y color). No se usan las imágenes originales de Pamela Colman Smith.

## Estructura del proyecto

```
tarot-rider-waite-local/
├── index.html              # App completa (4 pestañas: Tirada, Biblioteca, Diario, Cómo empezar)
├── styles.css              # Estética mística, responsive móvil-first
├── app.js                  # Lógica: tiradas, interpretación, diario, imagen
├── data/cards.js           # LAS 78 cartas (window.TAROT_CARDS) + símbolos por palo
├── manifest.webmanifest    # PWA: nombre, iconos, colores
├── capacitor.config.json   # Configuración Capacitor (appId com.astrid.tarotriderwaite)
├── package.json            # Scripts: serve, check, cap:sync, cap:open:android
├── assets/icons/           # icon.svg, icon-192.png, icon-512.png
└── README.md               # Este archivo
```

## Privacidad

- Sin cuentas, sin servidor, sin analítica, sin anuncios.
- El diario y los ajustes viven en `localStorage` de tu dispositivo.
- La única conexión externa es el CDN de `html2canvas` (solo para generar la imagen PNG, la primera vez).

## Licencia de los datos

Los significados de las cartas son redacciones propias en español basadas en los significados estándar Rider-Waite. Las imágenes originales de Pamela Colman Smith **no** se incluyen; las cartas de esta app son dibujos CSS/SVG originales.
