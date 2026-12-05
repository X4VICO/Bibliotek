# CLAUDE.md — Bibliotek

Colección personal de herramientas web estáticas (HTML/CSS/JS vanilla) publicada con GitHub Pages
desde `main`: https://x4vico.github.io/Bibliotek. Repo **público**: `X4VICO/Bibliotek`.

## Cómo está montado
- `index.html` + `assets/js/app.js` pintan las tarjetas leyendo `assets/data/registry.json`.
- Cada herramienta vive en `tools/<nombre>/` y es independiente (sin build, sin backend).
- Categorías que filtra la portada: `herramientas`, `minijuegos`, `utilidades`. Una categoría
  distinta solo aparece en «Todos».
- Tipos de tarjeta: `web` (usa `path`) o `repo` (usa `github`, `cloneCmd`, `requirements`).
- Probar en local: `python -m http.server 8080` desde la raíz (con `file://` falla el `fetch`).

## Flujo de ramas
- Se trabaja en `dev` y se pasa a `main` con PR. **No hacer commit ni push sin que el usuario lo pida.**

## ExamHub y el cifrado (importante)
- Las asignaturas de `tools/examhub/cifradas.txt` (Cisco CyberOps) van **siempre cifradas** en el repo
  (AES-256-GCM, PBKDF2 250 000 it.). Documentación completa: `tools/examhub/README.md`.
- Para editar: descifrar → editar → cifrar → `build_manifest.py` → revisar `git diff`.
- Los scripts leen la contraseña de `EXAMHUB_PASSWORD` o la piden por teclado. **La contraseña
  nunca se escribe en ningún archivo** (ni aquí, ni en el vault, ni en memoria, ni en commits).
  Si hace falta, se pide al usuario en el momento.
- Red de seguridad: hook `.githooks/pre-commit` (activar con `git config core.hooksPath .githooks`)
  y workflow `.github/workflows/check-cifrado.yml`; ambos usan `scripts/check_cifrado.sh`.
- Tras editar preguntas de cualquier asignatura: `python tools/examhub/scripts/build_manifest.py`.

## Documentación en Obsidian
- Vault: `C:\Users\X4VICO\Documents\DRIVE_PC\obsidian` (leer su `CLAUDE.md` y respetar sus reglas:
  frontmatter, no borrar, log diario en `90-IA/logs/`).
- Notas del proyecto: `20-Proyectos/Bibliotek Tools/` (esta web) y `20-Proyectos/Bibliotek Wiki/` (GitBook).
- Al terminar trabajo relevante aquí: actualizar la nota del proyecto (Pasos/Registro) y el log del día.
