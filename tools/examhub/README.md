# 🎓 ExamHub — Generador de Exámenes

Un hub web para practicar con preguntas tipo test y de redacción, organizado
por asignatura y tema. Pensado para ir creciendo curso a curso: cada apunte
nuevo es un archivo JSON dentro de `/data`, y aparece solo en la web sin
tocar código.

**Web:** funciona en el ordenador y en el móvil (es una página responsive
normal, sin instalación, sin backend).

> Demo local rápida: abre `index.html` con un servidor local (ver más abajo
> por qué no vale hacer doble clic) o publícalo con GitHub Pages.

---

## 📁 Estructura del proyecto

```
📦 ExamHub
 ┣ 📜 index.html              # Hub: elige asignaturas/temas y configura la sesión
 ┣ 📜 quiz.html                # Motor de examen (test + redacción)
 ┣ 📂 assets/
 ┃  ┣ 📂 css/style.css         # Sistema de diseño compartido
 ┃  ┗ 📂 js/
 ┃     ┣ hub.js                # Lógica del catálogo/selector
 ┃     ┣ quiz-engine.js        # Lógica de la sesión de examen
 ┃     ┣ crypto-lock.js        # Descifrado en el navegador (AES-GCM)
 ┃     ┗ storage.js            # Progreso en localStorage (aciertos/fallos por id)
 ┣ 📂 data/                    # 🟢 TODO el banco de preguntas vive aquí
 ┃  ┣ manifest.json            # Índice autogenerado — NO editar a mano
 ┃  ┣ 📂 <asignatura-slug>/
 ┃  ┃  ┗ <tema>.json           # Un archivo = un tema
 ┃  ┗ ...
 ┣ 📂 scripts/
 ┃  ┣ build_manifest.py        # Asigna ids, valida data/ y regenera manifest.json
 ┃  ┣ assign_ids.py            # Da un id estable a las preguntas que no lo tengan
 ┃  ┣ encrypt_subject.py       # Cifra una asignatura con contraseña
 ┃  ┗ decrypt_subject.py       # La descifra para editarla
 ┗ cifradas.txt                # Asignaturas que deben ir SIEMPRE cifradas
```

En la raíz de Bibliotek, `.github/workflows/check-cifrado.yml` comprueba en
cada push que las asignaturas protegidas van cifradas y que
`manifest.json` está al día.

**Una única fuente de datos.** Toda la web lee los JSON de `/data`. Ya no
existen `temas/` ni `biblioteca/` — su contenido quedó migrado a `/data`.

---

## 🚀 Cómo añadir un tema nuevo (lo del día a día)

1. Crea `data/<tu-asignatura>/<tema>.json` con este esquema:

    ```json
    {
      "asignatura": "Redes III",
      "asignatura_slug": "redes-iii",
      "tema": "Routing",
      "tema_id": "redes3_tema4",
      "orden": 4,
      "test": [
        {
          "enunciado": "¿Cuál es la máscara por defecto de una red clase C?",
          "opciones": [
            {"texto": "255.0.0.0", "correcta": false},
            {"texto": "255.255.0.0", "correcta": false},
            {"texto": "255.255.255.0", "correcta": true}
          ],
          "explicacion": "Opcional — se muestra en modo práctica al corregir."
        }
      ],
      "redaccion": [
        {"titulo": "OSPF vs RIP", "enunciado": "Compara ambos protocolos...", "puntos": 15}
      ]
    }
    ```

    - `asignatura_slug` agrupa temas de la misma asignatura — usa el mismo
      slug en todos los temas de esa asignatura (minúsculas, sin espacios ni
      tildes, guiones en vez de espacios).
    - `opciones`: cualquier número de opciones; puede haber **más de una
      correcta** (la web lo detecta sola y pide "elige N opciones").
    - `redaccion` es opcional — pon `[]` si el tema no tiene preguntas de
      desarrollo.
    - `explicacion` es opcional.

2. Regenera el catálogo:

    ```bash
    python3 scripts/build_manifest.py
    ```

    Da un `id` a las preguntas nuevas, valida el JSON (te avisa si falta
    alguna clave o si una pregunta no tiene ninguna opción correcta) y
    regenera `data/manifest.json`.

3. `git add`, `commit`, `push`. Listo — aparece solo en la web.

    Si se te olvida el paso 2, GitHub Actions marca el push en rojo
    (`build_manifest.py --check`). No se regenera solo a propósito: un
    commit automático del robot te daría conflictos en `dev`.

### Preguntas de "emparejar" (opcional, avanzado)

Si una pregunta es de "empareja estos conceptos" y la representas con una
tabla o con una imagen de la respuesta, puedes usar:

```json
{ "enunciado": "...", "tipo": "matching_table", "opciones": [],
  "tabla": [["Concepto A", "Definición A"], ["Concepto B", "Definición B"]] }
```
```json
{ "enunciado": "...", "tipo": "matching_image", "opciones": [],
  "imagenes": ["https://.../pregunta.jpg", "https://.../respuesta.jpg"] }
```
La web muestra un botón "Mostrar respuesta".

### Preguntas en varios idiomas (opcional)

Una pregunta puede llevar su traducción dentro de `i18n`, sin duplicar temas:

```json
{ "enunciado": "¿Qué puerto usa SSH?",
  "opciones": [{"texto": "22", "correcta": true}, {"texto": "Ninguno"}],
  "explicacion": "SSH escucha en el 22.",
  "i18n": { "en": {
    "enunciado": "Which port does SSH use?",
    "opciones": ["22", "None"],
    "explicacion": "SSH listens on 22." } } }
```

- `opciones` es una lista de textos **en el mismo orden** que las originales
  (la corrección sale siempre de `correcta` del original). También se pueden
  traducir `tabla` (mismas filas), `senuelos` y `senuelos_terminos`.
- Lo que no esté traducido se muestra en castellano.
- `build_manifest.py` detecta los idiomas y añade `"idiomas": ["es","en"]` al
  tema en el manifest (en los cifrados lo guarda `encrypt_subject.py` en claro).
- En el hub, al elegir temas con inglés aparece **Idioma de las preguntas**;
  durante la sesión se cambia con el botón del globo (ES/EN) o la tecla **L**.
  La preferencia se guarda en el navegador.


---

## 🌐 Publicar con GitHub Pages

1. En el repo: **Settings → Pages → Source: Deploy from a branch → main → / (root)**.
2. Espera un minuto y tu web estará en `https://<usuario>.github.io/<repo>/`.
3. No necesitas build ni backend — es HTML/CSS/JS puro sirviendo JSON estático.

### Probarlo en local antes de publicar

Abrir `index.html` con doble clic **no funciona** (los navegadores bloquean
`fetch()` sobre `file://`). Levanta un servidor local en la carpeta del
proyecto:

```bash
python3 -m http.server 8000
# abre http://localhost:8000
```

---

## 📱 Uso en el móvil

Es una web responsive normal: ábrela con el navegador del móvil desde la
URL de GitHub Pages. En iOS/Android puedes "Añadir a pantalla de inicio"
desde el menú del navegador para que se abra como una app.

---

## 🎯 Cómo funciona una sesión

- **Las opciones se barajan siempre**, para que la posición de la correcta
  no dé pistas. El orden de las preguntas se elige en el hub (aleatorio o en orden).
- **Sin repetidas:** si una pregunta aparece en varios temas (p. ej. un
  examen final que repite preguntas de los módulos), solo sale una vez.
- **Modo práctica:** corriges cada pregunta al momento y ves la explicación.
- **Modo examen:** respondes sin saber si aciertas. La barra de progreso y la
  paleta marcan las preguntas como «respondidas» (violeta), sin verde ni rojo.
  Al final, el informe lista las falladas con la respuesta correcta y la explicación.
- **Cronómetro:** la cabecera de la sesión muestra el tiempo que llevas; se para
  al terminar y el tiempo total sale en el informe.
- **Idioma:** en temas traducidos (CyberOps, de momento) el globo de la
  cabecera o la tecla **L** cambian entre castellano e inglés al vuelo.
- **Preguntas de "Mostrar respuesta"** (emparejar con imagen o tabla): tras
  ver la solución dices si la sabías, y eso es lo que cuenta en tu progreso.

## 💾 Progreso y estadísticas

Cada pregunta de test que respondes se guarda en el `localStorage` del
navegador (aciertos/fallos, **por id de pregunta**: puedes reordenar o
insertar preguntas en un tema sin desajustar el progreso). Con eso:

- El catálogo te muestra qué temas tienes más falladas.
- **"Todo lo fallado"** te arma una sesión solo con lo que fallaste la última vez.
- **Exportar falladas** genera un `.txt` listo para pegar en una IA y que te
  explique la teoría.
- **Exportar / importar progreso** para pasarlo a otro navegador o equipo.
- Es local al navegador — si cambias de dispositivo o borras datos del
  navegador, se pierde. No hay servidor ni cuentas de usuario.

Las preguntas de redacción no se corrigen solas: al terminar la sesión se
genera un bloque de texto descargable con todas tus respuestas para pegarlo
donde lo vayas a corregir.

---

## 🔒 Proteger una asignatura con contraseña (cifrado real)

Puedes cifrar el contenido de cualquier asignatura para que nadie pueda leer
las preguntas sin contraseña — ni viendo el código, ni bajando el JSON a
mano. Se cifra con **AES-256-GCM**, con la clave derivada de tu contraseña
mediante PBKDF2 (250 000 iteraciones). El descifrado ocurre en el propio
navegador de quien la usa, con la API nativa `crypto.subtle` — la
contraseña nunca sale del navegador. Se recuerda en `sessionStorage` solo
mientras la pestaña siga abierta, para no pedirla en cada sesión.

Necesitas la librería `cryptography` solo para estos dos scripts (el resto
del proyecto no tiene dependencias fuera de la librería estándar):

```bash
pip install -r .\tools\examhub\requirements.txt
```

```bash
python3 .\tools\examhub\scripts\encrypt_subject.py .\tools\examhub\data\cyberops-associate
# te pide la contraseña (oculta, dos veces para confirmar)
python3 .\tools\examhub\scripts\build_manifest.py
git add . && git commit -m "cifrar CyberOps" && git push
```

En la web, esa asignatura aparece con un candado 🔒. Al intentar hacer una
sesión con temas de ahí, sale un cuadro pidiendo la contraseña; si es
correcta, descifra en memoria y sigue como cualquier otra sesión. Si te
equivocas de contraseña, te avisa y te deja reintentar.

**Cosas a tener en cuenta:**
- Guarda la contraseña en un gestor de contraseñas — si la pierdes, el
  contenido cifrado es irrecuperable (no hay puerta trasera).
- Los metadatos (nombre de asignatura/tema, nº de preguntas) se quedan sin
  cifrar a propósito, para que el catálogo se pueda seguir mostrando sin
  contraseña. Solo el enunciado, las opciones y la redacción quedan
  ilegibles.
- Para volver a editar las preguntas más adelante, descífralas primero:

```bash
python3 .\tools\examhub\scripts\decrypt_subject.py .\tools\examhub\data\cyberops-associate
# edita los .json en texto plano
python3 .\tools\examhub\scripts\encrypt_subject.py .\tools\examhub\data\cyberops-associate   # vuelve a cifrar
python3 .\tools\examhub\scripts\build_manifest.py
```
No hagas commit de la versión descifrada por accidente — revisa
`git diff` antes de subir.

**Red de seguridad:** las asignaturas listadas en `tools/examhub/cifradas.txt`
no se pueden commitear en claro. Lo impide el hook `.githooks/pre-commit`
(actívalo una vez por clon con `git config core.hooksPath .githooks`) y,
como segunda barrera, el workflow `check-cifrado.yml` de GitHub Actions.

Los scripts también leen la contraseña de la variable de entorno
`EXAMHUB_PASSWORD` (PowerShell: `$env:EXAMHUB_PASSWORD = "..."`), útil para
no teclearla en cada script de una misma sesión.

---

## 🗂️ Scripts

| Script | Qué hace |
|---|---|
| `scripts/build_manifest.py` | Asigna ids que falten, valida cada tema y genera `data/manifest.json`. Con `--check` solo comprueba (CI) |
| `scripts/assign_ids.py` | Da un `id` estable a las preguntas de test que no lo tengan (solo archivos en claro) |
| `scripts/encrypt_subject.py` | Cifra con contraseña todos los temas de una asignatura (AES-256-GCM) |
| `scripts/decrypt_subject.py` | Descifra temporalmente una asignatura para poder editar sus preguntas |

---

## 🧩 Esquema completo de un archivo de tema

| Clave | Tipo | Obligatoria | Descripción |
|---|---|---|---|
| `asignatura` | string | sí | Nombre visible de la asignatura |
| `asignatura_slug` | string | sí | Slug estable — igual en todos los temas de esa asignatura |
| `tema` | string | sí | Nombre del tema, aparece en el selector |
| `tema_id` | string | sí | Identificador único del tema (usa el nombre del archivo, sin `.json`) |
| `orden` | number | no | Orden dentro de la asignatura (por defecto 0) |
| `test` | array | sí (puede ser `[]`) | Preguntas tipo test |
| `test[].id` | string | lo pone el script | Id estable (`q` + 6 caracteres). Lo asigna `build_manifest.py`; no lo cambies |
| `test[].enunciado` | string | sí | Texto de la pregunta |
| `test[].opciones` | array | sí (o `tipo` de emparejar) | `{texto, correcta}` — 1 o más `correcta: true` |
| `test[].explicacion` | string | no | Se muestra en modo práctica al corregir y en el informe final |
| `test[].tipo` | string | no | `matching_table` / `matching_image` para preguntas de emparejar |
| `test[].tabla` | array | solo si `tipo: matching_table` | Filas `[clave, valor]` |
| `test[].imagenes` | array | solo si `tipo: matching_image` (o como imagen normal de apoyo) | URLs de imagen |
| `test[].i18n` | object | no | Traducciones por idioma: `{"en": {enunciado, opciones[], explicacion, tabla, senuelos, senuelos_terminos}}` |
| `redaccion` | array | sí (puede ser `[]`) | Preguntas de desarrollo |
| `redaccion[].titulo` | string | sí | Título corto |
| `redaccion[].enunciado` | string | sí | Enunciado completo |
| `redaccion[].puntos` | number | no | Puntuación máxima (por defecto 10) |

---

## Créditos

Basado en el runner de terminal original de este repo, ampliado a web
manteniendo el mismo formato de datos y añadiendo soporte multi-asignatura.