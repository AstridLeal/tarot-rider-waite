# Tarot Rider-Waite — App local para aprender y practicar

App móvil-first en español para aprender y practicar tarot Rider-Waite. Funciona **en local, sin servidor y sin cuenta**: todos tus datos (diario, ajustes) se guardan solo en tu dispositivo.

## Qué incluye

1. **Biblioteca completa — 78 cartas**: 22 Arcanos Mayores + 56 Arcanos Menores (Bastos, Copas, Espadas, Oros × 14). Cada carta tiene palabras clave, significado al derecho e invertido, y contextos de amor, trabajo y finanzas, y salud. Buscador y filtros por arcano y palo.
2. **Tiradas personalizables**: 1 carta, 3 cartas, 5 cartas, 3×3 (9), 5×5 (25) y matriz personalizada ?×? (filas 1–5, columnas 1–5). Toca una carta para **verla, cambiarla por otra del mazo (sin repetir), girarla (derecho/invertido) o mover su posición** (◀ ▶). Botón para barajar de nuevo.
3. **Carta de fondo del mazo (carta guía)**: interruptor sí/no. Cuando está activa aparece **en todas las tiradas** como "Carta guía · Fondo del mazo", nunca se repite con las cartas de la tirada y tiene su propio botón para cambiarla o girarla.
4. **Guardar la tirada como imagen PNG**: botón **Descargar imagen** (pregunta, cartas con nombre y sentido, carta guía y resumen breve) y **Compartir imagen** (usa el menú compartir de Android cuando está disponible).
5. **Interpretación local (sin internet, sin IA externa)**: motor por reglas que genera el texto en español según tu pregunta: por qué de cada carta, historia fila por fila y columna por columna (en matrices), carta central, esquinas, predominio de palos y Arcanos Mayores, cartas invertidas y consejo final. **Siempre dice que es una guía de práctica, no una predicción.**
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

## Requisitos

- **Para verla en local:** solo un navegador moderno (Chrome, Edge, Firefox o Safari). No hace falta Node.
- **Para servirla por red local / PWA / Capacitor:** Node.js 18 o superior (descarga en <https://nodejs.org> → versión LTS) y npm (viene con Node).
- **Para generar el APK:** Android Studio (descarga en <https://developer.android.com/studio>) con el SDK de Android instalado, y un cable USB o Wi-Fi para probar en tu celular.

Comprueba Node con:

```bash
node --version   # debe mostrar v18 o superior
npm --version
```

---

## 1. Correr en local en tu laptop (Windows / Mac)

### Opción A — la más rápida: doble clic

1. Abre la carpeta `tarot-rider-waite-local`.
2. Haz **doble clic en `index.html`**. Se abre en tu navegador.
3. Listo. Todo funciona salvo **Descargar/Compartir imagen**, que necesita internet la primera vez (carga `html2canvas` desde un CDN).

### Opción B — recomendada: servidor local (así funciona también la PWA)

Desde una terminal en la carpeta del proyecto:

```bash
cd tarot-rider-waite-local
npm run serve
```

O, si no quieres instalar nada, con Python (viene en Mac y en muchos Windows):

```bash
python3 -m http.server 8080
```

Luego abre en el navegador: **http://localhost:8080**

> Con servidor local funcionan todas las funciones, incluido el manifest PWA y la descarga de la imagen (la primera vez necesita internet para el CDN de html2canvas; después queda en caché del navegador).

### Verificar que todo está bien

```bash
npm run check
```

Debe mostrar `Cartas: 78`. Si ves un error de sintaxis, revisa el archivo que indica el mensaje.

---

## 2. Pasarla a tu celular Android — opción rápida (PWA, sin Android Studio)

Es la forma más rápida de tenerla como "app" en tu teléfono:

1. En tu laptop, corre el servidor local: `npm run serve`.
2. Asegúrate de que laptop y celular están en la **misma red Wi-Fi**.
3. Averigua la IP local de tu laptop:
   - **Windows:** en terminal `ipconfig` → busca "Dirección IPv4" (ej. `192.168.1.15`).
   - **Mac:** `ifconfig | grep "inet "` o en Ajustes → Red → Wi-Fi.
4. En Chrome de tu Android abre: `http://192.168.1.15:8080` (cambia la IP por la tuya).
5. En Chrome toca **⋮ → "Agregar a pantalla principal"** (o "Instalar app").
6. Listo: tendrás el icono **Tarot Rider-Waite** en tu pantalla principal, se abre a pantalla completa y guarda tu diario en el teléfono.

> Nota: el diario se guarda por navegador/dispositivo. El diario de la laptop y el del celular son independientes. Usa **Exportar diario (JSON)** si quieres llevarte tus lecturas.

## 3. Pasarla a tu celular Android — APK con Capacitor + Android Studio

Para un APK instalable (el paso previo a publicar en Google Play):

### 3.1 Instalar Node y las dependencias

```bash
cd tarot-rider-waite-local
npm install
```

### 3.2 Inicializar Capacitor (solo la primera vez)

```bash
npx cap init "Tarot Rider-Waite" com.astrid.tarotriderwaite --web-dir=.
```

> Si te pregunta, acepta los valores. El archivo `capacitor.config.json` ya viene creado con ese `appId` y `webDir: "."`.

### 3.3 Agregar la plataforma Android

```bash
npx cap add android
npx cap sync
```

Esto crea la carpeta `android/` con el proyecto nativo.

### 3.4 Abrir en Android Studio y generar el APK

```bash
npx cap open android
```

En Android Studio:

1. Espera a que termine la sincronización de Gradle (primera vez tarda varios minutos; necesita internet).
2. Conecta tu celular por USB con **Depuración USB activada** (Ajustes → Opciones de desarrollador → Depuración USB) o usa un emulador.
3. Pulsa **▶ Run** para probarla directamente en tu celular.
4. Para el APK instalable: menú **Build → Build App Bundle(s) / APK(s) → Build APK(s)**. Al terminar, Android Studio muestra la ruta del APK (normalmente `android/app/build/outputs/apk/debug/app-debug.apk`).
5. Pasa ese archivo `.apk` a tu celular (por cable, Drive, WhatsApp o correo) y ábrelo para instalarlo. Si Android te advierte por "origen desconocido", permite instalar desde esa fuente solo para este archivo.

### 3.5 Cuando cambies algo en la web (index.html, app.js, styles.css...)

```bash
npx cap sync
```

Y vuelve a compilar en Android Studio. `cap sync` copia tus archivos web al proyecto Android.

---

## 4. Publicarla o no — qué falta decidir (para después, cuando funcione al 100%)

No hay que decidirlo ahora. Cuando la app esté probada en tu celular, revisamos:

- **Google Play Store (Android):** requiere cuenta de desarrollador de Google Play (pago único de ~25 USD), un App Bundle (`.aab`, no el APK debug), icono, capturas de pantalla, descripción, política de privacidad y clasificación de contenido. La app no cobra ni pide datos, así que la política de privacidad es sencilla.
- **Apple App Store (iPhone):** requiere cuenta de Apple Developer (99 USD/año) y una Mac con Xcode para compilar; no se puede generar el IPA desde Windows.
- **Alternativa sin tiendas:** seguir con la PWA ("Agregar a pantalla principal") o compartir el APK directamente. Es gratis y no requiere cuentas ni revisiones.

**Antes de publicar conviene:** probarla en un teléfono real (tiradas, giro de cartas, descarga de imagen, diario), revisar los textos de las 78 cartas, y añadir política de privacidad + aviso de "guía de práctica, no predicción" en la ficha de la tienda.

## Solución a errores comunes

| Problema | Qué hacer |
|---|---|
| `index.html` se ve sin estilos al abrirlo con doble clic | Abre el archivo desde la misma carpeta (no lo muevas solo). Si sigue sin estilos, usa el servidor local (`npm run serve`) y abre `http://localhost:8080`. |
| "Descargar imagen" no hace nada | Necesita internet la primera vez para cargar `html2canvas` desde el CDN. Conéctate una vez y reintenta. El resto de la app funciona sin internet. |
| `npm run serve` dice que no encuentra el comando | Instala Node.js LTS desde <https://nodejs.org> y cierra/reabre la terminal. Comprueba con `node --version`. |
| `npx cap add android` falla | Necesitas Node 18+ y conexión a internet. Borra `node_modules` y `package-lock.json` y repite `npm install`. En Windows, ejecuta la terminal como administrador si da error de permisos. |
| Android Studio: "Gradle sync failed" | Revisa que el SDK de Android esté instalado (SDK Manager) y que tengas conexión. En la primera sincronización tarda varios minutos. |
| El celular no ve `http://192.168.1.15:8080` | Laptop y celular deben estar en la misma Wi-Fi. En Windows, permite Node en el firewall cuando te lo pregunte. Prueba `http://localhost:8080` primero en la laptop. |
| "No se pudo instalar el APK" en el celular | Activa "Instalar apps desconocidas" para el navegador o la app desde la que lo abres. Desinstala cualquier versión anterior con el mismo `appId` si el error persiste. |
| El diario se vació | El diario vive en `localStorage` del navegador. Si borras datos del navegador o usas otro navegador/perfil, se pierde. Expórtalo con **Exportar diario (JSON)** de vez en cuando. |
| Las cartas no se barajan / salen repetidas | Recarga la página. El mazo se baraja en cada tirada y la carta guía nunca se repite con la tirada; si ves una repetida, avísame con captura. |

## Privacidad

- Sin cuentas, sin servidor, sin analítica, sin anuncios.
- El diario y los ajustes viven en `localStorage` de tu dispositivo.
- La única conexión externa es el CDN de `html2canvas` (solo para generar la imagen PNG, la primera vez).

## Licencia de los datos

Los significados de las cartas son redacciones propias en español basadas en los significados estándar Rider-Waite. Las imágenes originales de Pamela Colman Smith **no** se incluyen; las cartas de esta app son dibujos CSS/SVG originales.
