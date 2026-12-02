# Cuentas Claras

App instalable (PWA) de finanzas personales: gastos por quincena en bolsillos, ingresos extra, cuentas por cobrar (lo que le deben), el ritual del día de pago, el colchón y las deudas con intereses estimados.

Desde la v16 ("Cielo") el fondo es el cielo de Medellín según la hora (madrugada, día, sol, atardecer y noche; desde la 17.2 la noche es "Medianoche violeta"), la pestaña Plata reúne todas las cuentas y las deudas, y las tarjetas de crédito calculan el pago de cada extracto con sus compras a cuotas y el calendario de cortes del banco.

- La página no guarda datos: cada celular se conecta a su propia hoja de Google con un código de conexión que se pega dentro de la app.
- Funciona sin señal: lo anotado queda en el celular y se envía a la hoja cuando vuelve la conexión.
- En iPhone: abrir el enlace en Safari → Compartir → Agregar a inicio.

Archivos: `index.html` (la app), `sw.js` (copia para usar sin señal), `manifest.webmanifest`, `icons/`, `fonts/` (Geist y Manrope, con licencia SIL Open Font License).

## Cómo se arma (desde la v17)
El código vive en `src/` (estilos, motor, componentes y pantallas). `python3 herramientas/armar.py` lo junta en un solo
`dist/index.html` (con su política de seguridad CSP) y `dist/sw.js` con la versión de `src/version.txt`. Lo que se sube
a GitHub Pages es lo de `dist/`.

- `npm install` una vez; `npx eslint --no-config-lookup -c herramientas/eslint.config.mjs dist/app.js` revisa que ninguna
  función se declare dos veces y que no se use un nombre que no existe.
- `python3 herramientas/probar.py dist <datos.json> <salida>` abre la app con datos de prueba (sin tocar la hoja) y guarda
  el texto y la imagen de cada pantalla; `herramientas/comparar.py` compara dos corridas. Los datos reales nunca van al
  repositorio.
- `python3 herramientas/botones.py dist <datos.json> <salida.txt>` toca cada botón de cada pantalla (y de las hojas), uno
  por uno y desde cero, y avisa cuál no hizo nada o dio error.
