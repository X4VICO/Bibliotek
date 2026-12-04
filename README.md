<img src="assets/img/bibliotek.png" alt="Bibliotek Banner" width="40%" style="border-radius: 12px;">


# BIBLIOTEK

Un espacio centralizado de filosofía *open-source* creado para recopilar, estructurar y compartir herramientas, configuraciones y utilidades dinámicas enfocadas en **Ciberseguridad** y **Administración de Sistemas Informáticos en Red (ASIR)**.

🌐 **Web:** https://x4vico.github.io/Bibliotek · 📚 **Wiki:** https://bibliotek.gitbook.io/miwiki

---

## **Características Clave**

* **Directorio Centralizado:** Acceso unificado a utilidades web, scripts y aplicaciones sin dispersión.
* **Búsqueda Dinámica:** Filtrado en tiempo real por nombre, descripción y etiquetas.
* **Ecosistema Modular:** Diseñado como complemento directo a mi GitBook personal de documentación y tutoriales.
* **Ejecución Directa:** Todo funciona desde el navegador mediante GitHub Pages, sin backend.

---

## **Herramientas**

| Herramienta | Qué hace |
|---|---|
| **ExamHub** | Exámenes tipo test y de redacción por asignatura y tema. |
| **Planner Semanal** | Rutina semanal interactiva, exportable a imagen o JSON. |
| **Gestión de Vida** | Garaje, inventario, deudas y vida laboral, guardado en Excel. |
| **0xFlag** | Generador de comandos para CTF (Nmap, fuzzing, reverse shells, TTY…). |
| **Generador de contraseñas** | Contraseñas y frases de paso seguras, generadas en el navegador. |
| **Montando modelo OSI** | Minijuego para aprender las 7 capas del modelo OSI. |
| **Juego de la Vida** | Autómata celular de Conway. |
| **ListenVault** | CLI en Python para transcribir y resumir podcasts ([repo aparte](https://github.com/X4VICO/ListenVault)). |

---

## **Estructura del Proyecto**

```text
Bibliotek/
├── index.html                  # Portada: buscador, filtros y tarjetas
├── assets/
│   ├── css/main.css            # Estilos de la portada
│   ├── js/app.js               # Carga el registro y pinta las tarjetas
│   ├── data/registry.json      # Metadatos de cada tarjeta
│   └── img/bibliotek.png       # Logo y favicon
├── tools/                      # Una carpeta independiente por herramienta
│   ├── examhub/
│   ├── gestion-vida/
│   └── ...
├── scripts/check_cifrado.sh    # Comprueba que ExamHub no suba preguntas protegidas en claro
├── .githooks/pre-commit        # Hook local que ejecuta esa comprobación
└── .github/workflows/          # La misma comprobación en GitHub Actions
```

---

## **Añadir una herramienta**

No hace falta tocar la portada:

1. Crea su carpeta en `tools/<nombre>/` con su propio `index.html`. Añade el enlace de vuelta
   (`../../index.html`) y el favicon (`../../assets/img/bibliotek.png`) para que todas sean coherentes.
2. Añade su tarjeta en `assets/data/registry.json`:

```json
{
  "id": "mi-herramienta",
  "title": "Mi herramienta",
  "category": "herramientas",
  "type": "web",
  "description": "Qué hace, en una frase.",
  "path": "./tools/mi-herramienta/index.html",
  "github": "https://github.com/X4VICO/Bibliotek/tree/main/tools/mi-herramienta",
  "tags": ["Web", "Ciberseguridad"]
}
```

| Campo | Valores |
|---|---|
| `category` | `herramientas`, `minijuegos` o `utilidades` (son los filtros de la portada) |
| `type` | `web` (se abre en el navegador, usa `path`) o `repo` (otro repositorio, usa `github`, `cloneCmd` y `requirements`) |
| `github` | Opcional en las de tipo `web`: añade un botón para ver el código |

---

## **Despliegue y Uso**

### En la Web

Accede directamente a la versión desplegada en **GitHub Pages** sin necesidad de instalaciones previas.

### Ejecución Local

Con doble clic no funciona (el navegador bloquea `fetch()` sobre `file://`). Levanta un servidor local:

```bash
git clone https://github.com/X4VICO/Bibliotek.git
cd Bibliotek
git config core.hooksPath .githooks   # activa el hook de seguridad
python -m http.server 8080
```

Navega a `http://localhost:8080` en tu navegador.

---

## **Stack Tecnológico**

El núcleo de la plataforma está construido con tecnologías web estándares (**HTML5**, **CSS3**, **JavaScript Vanilla**), mientras que cada módulo o herramienta alojada dentro de `/tools/` hace uso de sus propias tecnologías según su caso de uso (Python, Bash, APIs de ciberseguridad, etc.).

---

## **Licencia**

Este proyecto está distribuido bajo la licencia **MIT**. Consulta el archivo `LICENSE` para más detalles.
