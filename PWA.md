# Atelier como PWA

## Desarrollo
    cd backend && python app.py            # Flask en :5001
    cd frontend && npm install && npm start

`ng serve` redirige `/api` y `/uploads` a Flask (proxy.conf.json), así que ya no hay URLs
`http://localhost:5001` en el código. El service worker está desactivado en `ng serve`.

## Probar la PWA (build de producción)
    cd frontend && npm run build
Sírvelo con nginx (deploy/nginx.conf.example), que además hace de proxy hacia Flask, y abre
Chrome DevTools > Application > Manifest / Service Workers.

## Imágenes ya guardadas con URL absoluta
Si tu BD tiene `http://localhost:5001/uploads/...`, ejecuta:
    UPDATE productos SET imagen_url = REPLACE(imagen_url, 'http://localhost:5001', '');
    UPDATE accesorios_catalogo SET imagen_url = REPLACE(imagen_url, 'http://localhost:5001', '');

## Qué se cachea offline
- Shell de la app (JS/CSS/index) y assets estáticos.
- Catálogo (`/api/tienda/catalogo`): red primero, con respaldo offline.
- Fotos de productos (`/uploads/**`): caché primero, 30 días.
- Paneles internos, login y checkout NO se cachean (datos privados / requieren red).
