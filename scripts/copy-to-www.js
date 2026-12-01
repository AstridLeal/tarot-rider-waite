// Copia los archivos web de la raíz a www/ para Capacitor.
// Capacitor 6 no acepta webDir "." — necesita una carpeta, por eso es "www".
// Uso: node scripts/copy-to-www.js  (o: npm run sync-www)
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const www = path.join(root, 'www');
fs.mkdirSync(www, { recursive: true });
function copy(src, dest) {
  const st = fs.statSync(src);
  if (st.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const f of fs.readdirSync(src)) copy(path.join(src, f), path.join(dest, f));
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
}
for (const item of ['index.html', 'app.js', 'styles.css', 'manifest.webmanifest', 'data', 'assets']) {
  copy(path.join(root, item), path.join(www, item));
}
console.log('Copiado a www/ — listo para npx cap sync');