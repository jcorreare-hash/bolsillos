#!/bin/sh
# Arma, revisa y compara contra una corrida de referencia.  Uso: herramientas/probar-todo.sh <datos.json> <referencia> <salida> [--solo-texto]
set -e
cd "$(dirname "$0")/.."
python3 herramientas/armar.py
npx eslint --no-config-lookup -c herramientas/eslint.config.mjs dist/app.js
python3 herramientas/probar.py dist "$1" "$3" 2>/dev/null
python3 herramientas/comparar.py "$2" "$3" $4
