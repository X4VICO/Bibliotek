# Planner semanal

Un planificador semanal minimalista para organizar tus bloques de tiempo en franjas de 30 minutos, con modo claro/oscuro y descarga como imagen o archivo. Forma parte de [Bibliotek](https://x4vico.github.io/Bibliotek/) y vive en `tools/planner-semanal/`.

## Cómo se usa

- **Crear un bloque:** arrastra sobre las franjas de un día. En el móvil, un toque crea un bloque de 30 min; para seleccionar varias franjas, **mantén pulsado** un momento y arrastra (si deslizas sin esperar, la página hace scroll normal). También puedes usar el botón **+**, que abre un bloque de 1 h hoy.
- **En la ventana del bloque** eliges el título, el día, las horas de inicio y fin y la etiqueta. Al crear, **«Repetir también en»** copia el bloque a otros días de una vez (por ejemplo, «Trabajo 9–14» de lunes a viernes).
- **Editar:** toca o haz clic en un bloque (o enfócalo con Tab y pulsa Intro). Puedes cambiarle también el día y las horas.
- **Solapes:** no se pueden crear dos bloques que se pisen en el mismo día; la ventana te dice en qué día choca.
- **Horas visibles:** en Configuración eliges el rango (por defecto, 05:00–22:00). Si un bloque queda fuera, no se borra: sigue contando en el «Reparto de horas» y aparece un aviso debajo.
- **Etiquetas:** nombre y color editables; «Otro» no se puede borrar porque recoge los bloques de las etiquetas eliminadas.

## Estructura

```
planner-semanal/
├── index.html              → Página de la app
├── assets/
│   ├── css/styles.css      → Estilos (tema claro y oscuro)
│   └── js/app.js           → Lógica (cuadrícula, bloques, guardado, exportación)
├── README.md
└── LICENSE
```

Para probarla en local, sirve la raíz de Bibliotek (`python -m http.server 8080`) y abre `http://localhost:8080/tools/planner-semanal/`.

## Guardado de datos

La app guarda tu horario automáticamente en el `localStorage` del navegador cada vez que creas, editas o borras un bloque. Por eso:

- Los datos persisten aunque cierres la pestaña o el navegador.
- Se guardan **por navegador y dispositivo**, no en la nube.
- Si borras los datos de navegación, el horario se pierde: descarga de vez en cuando el archivo `.json` como copia.

## Descargar e importar

- **Imagen (PNG):** el horario en alta resolución, con colores claros, listo para imprimir. Usa [html2canvas](https://github.com/niklasvh/html2canvas) 1.4.1, cargado con versión fija y comprobación de integridad (SRI).
- **Archivo (.json):** horario, rango de horas y etiquetas, para continuar en otro navegador o compartirlo.
- **Importar:** reemplaza todo por el contenido del archivo. Los bloques con datos no válidos (día u horas imposibles) se descartan y se avisa; los textos y colores importados se escapan, así que un archivo manipulado no puede ejecutar código en la página.
