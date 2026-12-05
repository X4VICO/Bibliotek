# 🚩 0xFlag — Generador de comandos para CTF

> [!NOTE]
> **Origen del proyecto.** 0xFlag nació como una aplicación de escritorio con Flask (un proyecto
> académico en grupo para *Introducció a la Programació*). Esta versión es la reescritura a **web
> estática**: no necesita Python, ni servidor, ni instalación. Vive dentro de
> [Bibliotek](https://x4vico.github.io/Bibliotek/) en `tools/0xflag/`.
>
> **Créditos de la base original (v1.0):** Xavier Conde, Joel Díaz, Oscar Ferré, Gerard Soteras y Adrià Trillo.

## 📖 Qué es

Una herramienta pensada para **CTFs y prácticas de pentesting**: recordar la sintaxis exacta de cada
utilidad (Nmap, Gobuster, FFUF, reverse shells, estabilización de TTY, PEASS-ng…) distrae. 0xFlag
genera esos comandos a partir de unos pocos campos para que te centres en la estrategia.

> ⚠️ Úsala solo contra sistemas para los que tengas **autorización** (tus máquinas, laboratorios
> tipo HTB/THM, CTFs). Es un recordatorio de sintaxis con fines educativos.

## 🚀 Módulos

| Fase | Módulo | Qué genera |
|------|--------|------------|
| Reconocimiento | **Nmap** | Descubrimiento de hosts, escaneos rápidos/completos, SYN, UDP y de vulnerabilidades, con salida a fichero (`-oN`). |
| Reconocimiento | **Discovery** | Fuzzing de directorios para Gobuster, FFUF y Dirsearch (con la opción de extensiones correcta en cada uno). |
| Explotación | **Reverse Shell** | Payloads y listeners para Bash, Netcat, PHP, Python, PowerShell y Socat, con opción de Base64 y URL-encode. |
| Escalada | **TTY Assistant** | Guía paso a paso para estabilizar una shell a TTY interactiva. |
| Escalada | **PEASS-ng** | Servidor HTTP en tu máquina y comandos de descarga/ejecución de LinPEAS y WinPEAS en la víctima. |

Además hay un **Historial** de los comandos que copias (con búsqueda y filtro por módulo) y una
**Configuración** global.

## ⚙️ Configuración

En **Config** guardas tu IP (LHOST), la IP objetivo (RHOST), el puerto y el diccionario por
defecto. Se guardan en el `localStorage` del navegador y los módulos los precargan solos, así que
no tienes que reescribirlos en cada pantalla. Nada sale de tu navegador: no hay servidor ni cuentas.

## ▶️ Cómo abrirla

Es estática, así que basta con abrirla desde el índice de Bibliotek. Para probarla en local, sirve
la raíz del repo (el `fetch` de Bibliotek no funciona con `file://`):

```bash
python -m http.server 8080
# luego: http://localhost:8080/tools/0xflag/index.html
```

## 🛠️ Añadir o cambiar comandos

Todos los comandos viven en **`js/commands.js`**, en objetos fáciles de editar
(`nmapDataDB`, `discoveryToolsDB`, `reverseShellsDB`, `peassDB`). Para añadir el tuyo, copia una
entrada existente y usa los marcadores `{ip}`, `{port}`, `{url}` o `{wordlist}` donde corresponda.
Al recargar la página aparece; no hay que compilar nada.

Ejemplo (un escaneo Nmap propio):

```js
window.nmapDataDB = {
  // ...
  mio: "nmap -sS -T2 -p- {ip} -oN scan_lento.txt"
};
```

Para que un nuevo escaneo aparezca en el desplegable, añade también su `<option>` en
`modules/nmap.html`.

## 📂 Estructura

```text
0xflag/
├── index.html            → Portada con accesos directos
├── css/styles.css        → Tema cyber (paleta 0xFlag)
├── js/
│   ├── commands.js       → Diccionario de comandos (editable)
│   └── app.js            → Lógica de todos los módulos
├── modules/
│   ├── nmap.html  discovery.html  reverse.html
│   ├── tty.html   peass.html
│   └── history.html  settings.html
├── assets/               → Logo y favicon
└── README.md
```

Las librerías externas (Bootstrap 5.3.2 y Bootstrap Icons 1.10.5) se cargan desde CDN con versión
fija y comprobación de integridad (SRI).
