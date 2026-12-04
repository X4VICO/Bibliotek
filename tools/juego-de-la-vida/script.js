document.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('lifeCanvas');
  const ctx = canvas.getContext('2d');

  const genCountEl = document.getElementById('genCount');
  const popCountEl = document.getElementById('popCount');
  const statusEl = document.getElementById('statusMsg');

  const playBtn = document.getElementById('playBtn');
  const stepBtn = document.getElementById('stepBtn');
  const randomBtn = document.getElementById('randomBtn');
  const clearBtn = document.getElementById('clearBtn');
  const speedInput = document.getElementById('speedInput');
  const patternSelect = document.getElementById('patternSelect');

  const cols = 35;
  const rows = 35;
  const cellWidth = canvas.width / cols;
  const cellHeight = canvas.height / rows;

  let grid = createGrid();
  let isRunning = false;
  let generation = 0;
  let timer = null;
  // El deslizador va de lento (izquierda) a rápido (derecha); se convierte a ms de intervalo.
  const msFromSlider = v => 540 - (parseInt(v, 10) || 340);
  let speed = speedInput ? msFromSlider(speedInput.value) : 200;

  // Control para pintar arrastrando el ratón / dedo
  let isMouseDown = false;
  let drawMode = 1; // 1 = pintar célula viva, 0 = borrar

  const COLOR_BG = 'rgb(32, 16, 38)';
  const COLOR_GRID = 'rgba(0, 255, 0, 0.10)';
  const COLOR_ALIVE = 'rgb(0, 255, 0)';

  // --- Patrones clásicos (arte ASCII: 'O' = célula viva) ---
  const PATTERNS = {
    glider: [
      ".O.",
      "..O",
      "OOO"
    ],
    blinker: [
      "OOO"
    ],
    block: [
      "OO",
      "OO"
    ],
    beacon: [
      "OO..",
      "OO..",
      "..OO",
      "..OO"
    ],
    toad: [
      ".OOO",
      "OOO."
    ],
    lwss: [
      "O..O.",
      "....O",
      "O...O",
      ".OOOO"
    ],
    pulsar: [
      "..OOO...OOO..",
      ".............",
      "O....O.O....O",
      "O....O.O....O",
      "O....O.O....O",
      "..OOO...OOO..",
      ".............",
      "..OOO...OOO..",
      "O....O.O....O",
      "O....O.O....O",
      "O....O.O....O",
      ".............",
      "..OOO...OOO.."
    ]
  };

  function createGrid() {
    return Array.from({ length: cols }, () => new Array(rows).fill(0));
  }

  function gridsEqual(a, b) {
    for (let x = 0; x < cols; x++)
      for (let y = 0; y < rows; y++)
        if (a[x][y] !== b[x][y]) return false;
    return true;
  }

  function setStatus(msg) {
    if (statusEl) statusEl.textContent = msg || '';
  }

  function randomizeGrid() {
    grid = Array.from({ length: cols }, () =>
      Array.from({ length: rows }, () => (Math.random() > 0.7 ? 1 : 0))
    );
    generation = 0;
    setStatus('');
    draw();
  }

  // Coloca un patrón centrado en la cuadrícula, partiendo de un tablero vacío
  function loadPattern(key) {
    const art = PATTERNS[key];
    if (!art) return;
    grid = createGrid();
    const h = art.length;
    const w = Math.max(...art.map(r => r.length));
    const offX = Math.floor((cols - w) / 2);
    const offY = Math.floor((rows - h) / 2);
    art.forEach((line, y) => {
      for (let x = 0; x < line.length; x++) {
        if (line[x] === 'O') {
          const gx = offX + x, gy = offY + y;
          if (gx >= 0 && gx < cols && gy >= 0 && gy < rows) grid[gx][gy] = 1;
        }
      }
    });
    generation = 0;
    setStatus('');
    draw();
  }

  function draw() {
    ctx.fillStyle = COLOR_BG;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    let population = 0;

    // Células vivas
    ctx.fillStyle = COLOR_ALIVE;
    for (let x = 0; x < cols; x++) {
      for (let y = 0; y < rows; y++) {
        if (grid[x][y] === 1) {
          population++;
          ctx.fillRect(x * cellWidth, y * cellHeight, cellWidth, cellHeight);
        }
      }
    }

    // Rejilla tenue siempre visible (ayuda a ver dónde dibujar)
    ctx.strokeStyle = COLOR_GRID;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= cols; x++) {
      ctx.moveTo(x * cellWidth, 0);
      ctx.lineTo(x * cellWidth, canvas.height);
    }
    for (let y = 0; y <= rows; y++) {
      ctx.moveTo(0, y * cellHeight);
      ctx.lineTo(canvas.width, y * cellHeight);
    }
    ctx.stroke();

    genCountEl.textContent = generation;
    popCountEl.textContent = population;
    return population;
  }

  function computeNext() {
    const nextGrid = createGrid();
    for (let x = 0; x < cols; x++) {
      for (let y = 0; y < rows; y++) {
        let neighbors = 0;
        for (let i = -1; i <= 1; i++) {
          for (let j = -1; j <= 1; j++) {
            if (i === 0 && j === 0) continue;
            const nx = (x + i + cols) % cols;
            const ny = (y + j + rows) % rows;
            neighbors += grid[nx][ny];
          }
        }
        if (grid[x][y] === 0 && neighbors === 3) nextGrid[x][y] = 1;
        else if (grid[x][y] === 1 && (neighbors < 2 || neighbors > 3)) nextGrid[x][y] = 0;
        else nextGrid[x][y] = grid[x][y];
      }
    }
    return nextGrid;
  }

  function update() {
    const nextGrid = computeNext();
    const stable = gridsEqual(nextGrid, grid);
    grid = nextGrid;
    generation++;
    const population = draw();

    // Pausa automática: todo muerto o patrón congelado (no corre el timer para siempre)
    if (population === 0) {
      if (isRunning) togglePlay();
      setStatus('☠️ Todas las células han muerto.');
    } else if (stable) {
      if (isRunning) togglePlay();
      setStatus('⏹️ Población estable: el patrón ya no cambia.');
    }
  }

  function setControlsEnabled(enabled) {
    [stepBtn, randomBtn, patternSelect].forEach(el => { if (el) el.disabled = !enabled; });
  }

  function togglePlay() {
    isRunning = !isRunning;
    if (isRunning) {
      playBtn.textContent = '⏸️ Pausar';
      playBtn.classList.remove('primary');
      setStatus('');
      setControlsEnabled(false);
      clearInterval(timer);
      timer = setInterval(update, speed);
    } else {
      playBtn.textContent = '▶️ Iniciar';
      playBtn.classList.add('primary');
      setControlsEnabled(true);
      clearInterval(timer);
    }
  }

  // --- Coordenadas de celda a partir del evento (ratón o tacto) ---
  function getCellCoords(e) {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = Math.floor(((clientX - rect.left) * scaleX) / cellWidth);
    const y = Math.floor(((clientY - rect.top) * scaleY) / cellHeight);
    return { x, y };
  }

  function handlePaintStart(e) {
    if (isRunning) return; // no se dibuja mientras corre la simulación
    const { x, y } = getCellCoords(e);
    if (x >= 0 && x < cols && y >= 0 && y < rows) {
      isMouseDown = true;
      drawMode = grid[x][y] === 1 ? 0 : 1; // pinta si estaba vacía, borra si estaba viva
      grid[x][y] = drawMode;
      setStatus('');
      draw();
    }
  }

  function handlePaintMove(e) {
    if (!isMouseDown) return;
    const { x, y } = getCellCoords(e);
    if (x >= 0 && x < cols && y >= 0 && y < rows && grid[x][y] !== drawMode) {
      grid[x][y] = drawMode;
      draw();
    }
  }

  function handlePaintEnd() { isMouseDown = false; }

  canvas.addEventListener('mousedown', handlePaintStart);
  canvas.addEventListener('mousemove', handlePaintMove);
  window.addEventListener('mouseup', handlePaintEnd);
  canvas.addEventListener('touchstart', (e) => { handlePaintStart(e); if (!isRunning) e.preventDefault(); }, { passive: false });
  canvas.addEventListener('touchmove', (e) => { handlePaintMove(e); if (isMouseDown) e.preventDefault(); }, { passive: false });
  window.addEventListener('touchend', handlePaintEnd);

  // --- Barra de herramientas ---
  playBtn.addEventListener('click', togglePlay);
  stepBtn.addEventListener('click', () => { if (!isRunning) update(); });
  randomBtn.addEventListener('click', () => { if (!isRunning) randomizeGrid(); });
  clearBtn.addEventListener('click', () => {
    if (isRunning) togglePlay();
    grid = createGrid();
    generation = 0;
    setStatus('');
    draw();
  });

  if (speedInput) {
    speedInput.addEventListener('input', () => {
      speed = msFromSlider(speedInput.value);
      if (isRunning) { clearInterval(timer); timer = setInterval(update, speed); }
    });
  }

  if (patternSelect) {
    patternSelect.addEventListener('change', () => {
      if (isRunning) return;
      if (patternSelect.value) loadPattern(patternSelect.value);
      patternSelect.selectedIndex = 0; // vuelve a "Patrones…"
    });
  }

  // Estado inicial aleatorio
  randomizeGrid();
});
