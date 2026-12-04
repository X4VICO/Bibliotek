# Juego de la Vida

Implementación web del **autómata celular de Conway**, dentro de [Bibliotek](https://x4vico.github.io/Bibliotek/) en `tools/juego-de-la-vida/`. Cuadrícula toroidal de 35×35 sobre `<canvas>`, sin dependencias.

## Cómo se usa

- **Dibujar:** con la simulación en pausa, toca o arrastra sobre la cuadrícula para encender o apagar células (el primer toque decide si pintas o borras).
- **Patrones:** el selector **🧬 Patrones…** coloca un patrón clásico centrado (planeador, nave ligera, parpadeador, sapo, faro, bloque o púlsar).
- **Controles:** Iniciar/Pausar, Paso (una generación), Aleatorio y Limpiar. El deslizador ajusta la velocidad (izquierda = lento, derecha = rápido).
- **Pausa automática:** la simulación se detiene sola y avisa cuando todas las células mueren o el patrón se queda fijo.

## Reglas

Cada célula mira sus 8 vecinas (los bordes se conectan, cuadrícula toroidal):

1. Una célula **muerta** con exactamente **3 vecinas vivas** nace.
2. Una célula **viva** con **menos de 2** o **más de 3** vecinas muere.
3. En cualquier otro caso, mantiene su estado.

## Origen (versión Python)

El botón **🐍 Descargar .py** entrega `juego_de_la_vida.py`, la versión original del proyecto en
**pygame + numpy** (de donde nació esta web). Para ejecutarla:

```bash
pip install pygame numpy
python juego_de_la_vida.py
```

## Estructura

```
juego-de-la-vida/
├── index.html
├── style.css
├── script.js              → Lógica web (canvas, reglas, patrones, controles)
└── juego_de_la_vida.py    → Versión original en pygame (descargable)
```

Para probarla en local, sirve la raíz de Bibliotek (`python -m http.server 8080`) y abre
`http://localhost:8080/tools/juego-de-la-vida/`.
