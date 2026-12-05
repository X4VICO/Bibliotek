#!/bin/sh
# Comprueba que las asignaturas listadas en tools/examhub/cifradas.txt
# no contienen ningún tema en texto plano.
#   --staged : revisa lo que está en el índice (uso desde el hook pre-commit)
#   (sin args): revisa los archivos del árbol de trabajo (uso en CI)
LISTA="tools/examhub/cifradas.txt"
DATA="tools/examhub/data"
MODO="$1"
fallos=0

[ -f "$LISTA" ] || exit 0

for slug in $(grep -v '^[[:space:]]*#' "$LISTA" | tr -d '\r' | sed '/^[[:space:]]*$/d'); do
  if [ "$MODO" = "--staged" ]; then
    archivos=$(git diff --cached --name-only --diff-filter=ACMR -- "$DATA/$slug/" | grep '\.json$')
  else
    archivos=$(ls "$DATA/$slug/"*.json 2>/dev/null)
  fi
  for f in $archivos; do
    if [ "$MODO" = "--staged" ]; then
      contenido=$(git show ":$f")
    else
      contenido=$(cat "$f")
    fi
    if ! printf '%s' "$contenido" | grep -q '"encrypted": *true'; then
      echo "  [SIN CIFRAR] $f"
      fallos=1
    fi
  done
done

if [ "$fallos" -ne 0 ]; then
  echo ""
  echo "Hay temas de asignaturas protegidas sin cifrar. Cífralos antes de subir:"
  echo "  python tools/examhub/scripts/encrypt_subject.py tools/examhub/data/<asignatura>"
  echo "  python tools/examhub/scripts/build_manifest.py"
  exit 1
fi
exit 0
