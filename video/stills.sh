#!/bin/sh
# Uso: sh stills.sh <escala> <fotogramas...>  → out/st/<n>.png (empaqueta una sola vez y saca los fotogramas en paralelo)
esc=$1; shift
npx remotion bundle --log=error >/dev/null || exit 1
mkdir -p out/st
for fr in "$@"; do npx remotion still build Aniversario out/st/$fr.png --frame=$fr --scale=$esc --log=error & done
wait
