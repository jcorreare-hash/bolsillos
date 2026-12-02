// Quita del script principal las copias viejas de funciones repetidas (gana la última, como ya
// pasa al correr) y las funciones que nadie llama. Repite hasta que no quede nada sin uso.
// Uso: node herramientas/limpiar.js entrada.html salida.html
const fs = require('fs');
const { execFileSync } = require('child_process');
const [entrada, salida] = process.argv.slice(2);
let html = fs.readFileSync(entrada, 'utf8');
const quitadas = { copias: [], sinUso: [] };

function quitarRangos(rangos, ini) {
  const base = ini + '<script>\n'.length;
  rangos.sort((a, b) => b[0] - a[0]).forEach(([a, b]) => {
    let s = base + a, e = base + b;
    const ls = html.lastIndexOf('\n', s - 1) + 1;
    const le = html.indexOf('\n', e);
    // Si la declaración ocupa líneas completas, se va la línea entera.
    if (!html.slice(ls, s).trim() && !html.slice(e, le).trim()) { s = ls; e = le + 1; }
    html = html.slice(0, s) + html.slice(e);
  });
}

for (let vuelta = 0; vuelta < 10; vuelta++) {
  fs.writeFileSync('/tmp/cc-limpiar.html', html);
  const r = JSON.parse(execFileSync('node', [__dirname + '/analizar.js', '/tmp/cc-limpiar.html', '--json']).toString());
  const rangos = [];
  if (vuelta === 0) r.duplicadas.forEach((d) => d.copias.slice(0, -1).forEach((c) => { rangos.push(c.rango); quitadas.copias.push(d.nombre + ' (' + c.lineas.join('-') + ')'); }));
  r.sinUso.forEach((s) => { rangos.push(null); quitadas.sinUso.push(s.nombre + (vuelta ? ' (quedó sin uso al limpiar)' : '')); });
  if (!rangos.length) break;
  // Los rangos de sinUso no vienen en el json resumido: se buscan por nombre.
  const acorn = require('acorn'), walk = require('acorn-walk');
  const js = html.slice(r.ini + '<script>\n'.length, html.indexOf('</script>', r.ini));
  const ast = acorn.parse(js, { ecmaVersion: 2022, ranges: true });
  const nombres = new Set(r.sinUso.map((s) => s.nombre));
  ast.body[0].expression.callee.body.body.forEach((n) => { if (n.type === 'FunctionDeclaration' && nombres.has(n.id.name)) rangos.push(n.range); });
  quitarRangos(rangos.filter(Boolean), r.ini);
}
fs.writeFileSync(salida, html);
console.log('Copias viejas quitadas (' + quitadas.copias.length + '):', quitadas.copias.join(', '));
console.log('Sin uso quitadas (' + quitadas.sinUso.length + '):', quitadas.sinUso.join(', '));
