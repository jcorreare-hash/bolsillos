// Busca en el script principal de index.html:
//  · funciones declaradas más de una vez en el mismo ámbito (gana la última, sin aviso)
//  · funciones que nadie llama
// Uso: node herramientas/analizar.js index.html [--json]
const fs = require('fs');
const acorn = require('acorn');
const walk = require('acorn-walk');

const archivo = process.argv[2] || 'index.html';
const html = fs.readFileSync(archivo, 'utf8');
const ini = html.indexOf('<script>\n(function () {');
const fin = html.indexOf('</script>', ini);
const js = html.slice(ini + '<script>\n'.length, fin);
const lineaBase = html.slice(0, ini).split('\n').length; // línea de <script> en index.html
const ast = acorn.parse(js, { ecmaVersion: 2022, locations: true, ranges: true });

// Ámbitos de función: cada cuerpo de función con sus declaraciones directas.
const ambitos = [];
walk.full(ast, (n) => {
  if (n.type === 'FunctionDeclaration' || n.type === 'FunctionExpression') {
    const decls = n.body.body.filter((s) => s.type === 'FunctionDeclaration');
    if (decls.length) ambitos.push({ fn: n, decls });
  }
});

const L = (n) => [n.loc.start.line + lineaBase, n.loc.end.line + lineaBase];
const duplicadas = [];
for (const a of ambitos) {
  const por = {};
  a.decls.forEach((d) => (por[d.id.name] = por[d.id.name] || []).push(d));
  for (const [nombre, ds] of Object.entries(por)) if (ds.length > 1) duplicadas.push({ nombre, copias: ds.map((d) => ({ lineas: L(d), rango: d.range, bytes: d.end - d.start })) });
}

// Referencias: todo Identifier que no sea el nombre de su propia declaración.
const refs = {};
const idsDecl = new Set();
walk.full(ast, (n) => { if (n.type === 'FunctionDeclaration') idsDecl.add(n.id); });
walk.fullAncestor(ast, (n, _st, anc) => {
  if (n.type !== 'Identifier' || idsDecl.has(n)) return;
  const p = anc[anc.length - 2];
  if (p && p.type === 'MemberExpression' && p.property === n && !p.computed) return; // x.nombre no es la función
  if (p && p.type === 'Property' && p.key === n && !p.computed && p.value !== n) return; // { nombre: … }
  (refs[n.name] = refs[n.name] || []).push(n.range);
});
const top = ambitos.find((a) => a.fn === ast.body[0].expression.callee) || ambitos.find((a) => a.fn.loc.start.line === 1);
const sinUso = [];
for (const d of top.decls) {
  const r = (refs[d.id.name] || []).filter((rg) => !(rg[0] >= d.start && rg[1] <= d.end)); // fuera de su propio cuerpo
  if (!r.length) {
    const enTexto = (js.match(new RegExp("['\"`][^'\"`]*\\b" + d.id.name + "\\b", 'g')) || []).length;
    sinUso.push({ nombre: d.id.name, lineas: L(d), bytes: d.end - d.start, enTexto });
  }
}
if (process.argv.includes('--json')) { console.log(JSON.stringify({ duplicadas, sinUso, lineaBase, ini })); process.exit(0); }
console.log('Funciones del ámbito principal:', top.decls.length);
console.log('\nRepetidas (' + duplicadas.length + '), ' + duplicadas.reduce((s, d) => s + d.copias.slice(0, -1).reduce((t, c) => t + c.bytes, 0), 0) + ' bytes sombreados:');
duplicadas.forEach((d) => console.log('  ' + d.nombre + ': ' + d.copias.map((c) => c.lineas.join('-')).join(' · ')));
console.log('\nSin uso (' + sinUso.length + '):');
sinUso.forEach((s) => console.log('  ' + s.nombre + ' ' + s.lineas.join('-') + ' (' + s.bytes + ' B)' + (s.enTexto ? ' · aparece en un texto' : '')));
