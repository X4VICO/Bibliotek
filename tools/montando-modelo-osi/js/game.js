const LAYERS = [
  { n: 7, name: "Aplicación", protocols: "HTTP, FTP, SMTP, DNS", hint: "Es la capa más cercana al usuario: aquí viven las apps y protocolos que usas a diario (navegador, correo, DNS)." },
  { n: 6, name: "Presentación", protocols: "SSL/TLS, JPEG, ASCII", hint: "Traduce, cifra y comprime los datos para que el receptor pueda interpretarlos correctamente." },
  { n: 5, name: "Sesión", protocols: "NetBIOS, RPC, PPTP", hint: "Abre, mantiene y cierra la 'conversación' entre dos dispositivos durante el tiempo que dura la comunicación." },
  { n: 4, name: "Transporte", protocols: "TCP, UDP", hint: "Divide los datos en segmentos, controla errores y asegura (o no, si es UDP) que todo llegue completo y en orden." },
  { n: 3, name: "Red", protocols: "IP, ICMP, routers", hint: "Se encarga del direccionamiento lógico (IP) y de decidir la mejor ruta entre redes distintas." },
  { n: 2, name: "Enlace de datos", protocols: "Ethernet, switches, MAC", hint: "Empaqueta bits en tramas y gestiona direcciones MAC dentro de una misma red local." },
  { n: 1, name: "Física", protocols: "Cables, fibra, Wi-Fi, hubs", hint: "El nivel más bajo: bits convertidos en señales eléctricas, ópticas o de radio sobre el medio físico." },
];

// Protocolos/elementos concretos para la ronda de preguntas (capa a la que pertenecen).
const PROTO_BANK = [
  { q: "HTTP",      n: 7 }, { q: "DNS",       n: 7 }, { q: "SMTP",      n: 7 }, { q: "FTP", n: 7 },
  { q: "SSL/TLS",   n: 6 }, { q: "JPEG",      n: 6 }, { q: "ASCII",     n: 6 },
  { q: "NetBIOS",   n: 5 }, { q: "RPC",       n: 5 }, { q: "PPTP",      n: 5 },
  { q: "TCP",       n: 4 }, { q: "UDP",       n: 4 },
  { q: "IP",        n: 3 }, { q: "ICMP",      n: 3 }, { q: "un router", n: 3 },
  { q: "Ethernet",  n: 2 }, { q: "un switch", n: 2 }, { q: "la dirección MAC", n: 2 },
  { q: "un cable de fibra", n: 1 }, { q: "el Wi-Fi", n: 1 }, { q: "un hub", n: 1 },
];

// Secuencia de rondas: montaje con tiempo decreciente + una ronda de protocolos.
const ROUNDS = [
  { type: 'stack',     time: 45 },
  { type: 'protocols', time: 40, questions: 6 },
  { type: 'stack',     time: 30 },
];
const TOTAL_ROUNDS = ROUNDS.length;
const BEST_KEY = 'montando-osi:best';

let round = 1;
let score = 0;
let lives = 3;
let best = 0;
let timeLeft = 0;
let roundTime = 45;
let timerInterval = null;
let lastWon = false;

// Interacción unificada (ratón, tacto, teclado)
let selectedCard = null;   // ficha elegida pendiente de colocar
let draggedCard = null;    // ficha en arrastre (ratón)

// Estado de la ronda de protocolos
let protoQueue = [];
let protoPos = 0;
let protoRoundScore = 0;

const studyView = document.getElementById('studyView');
const gameView = document.getElementById('gameView');
const stackStudy = document.getElementById('stackStudy');
const poolEl = document.getElementById('pool');
const slotsEl = document.getElementById('slots');
const hintEl = document.getElementById('hintText');
const overlay = document.getElementById('overlay');
const stackArea = document.getElementById('stackArea');
const protoArea = document.getElementById('protoArea');
const stackActions = document.getElementById('stackActions');
const protoOptionsEl = document.getElementById('protoOptions');

/* ---------- Mejor puntuación ---------- */
function loadBest() {
  const v = parseInt(localStorage.getItem(BEST_KEY), 10);
  best = Number.isFinite(v) && v > 0 ? v : 0;
}
function saveBestIfNeeded() {
  if (score > best) {
    best = score;
    try { localStorage.setItem(BEST_KEY, String(best)); } catch (e) {}
  }
}

/* ---------- Vista de estudio: tarjetas que se giran ---------- */
function buildStudyCards() {
  stackStudy.innerHTML = '';
  LAYERS.forEach(layer => {
    const card = document.createElement('div');
    card.className = 'flip-card';
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', `Capa ${layer.n}, ${layer.name}. Activa para ver detalles.`);
    card.innerHTML = `
      <div class="flip-inner">
        <div class="flip-front">
          <span class="layer-tag">CAPA ${layer.n}</span>
          <h3>${layer.name}</h3>
          <span class="flip-hint">Toca para ver detalles</span>
        </div>
        <div class="flip-back">
          <p>${layer.hint}</p>
          <span class="protocols">Ejemplos: ${layer.protocols}</span>
        </div>
      </div>`;
    const flip = () => card.classList.toggle('flipped');
    card.addEventListener('click', flip);
    card.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); }
    });
    stackStudy.appendChild(card);
  });
}

/* ---------- Cambio de vista ---------- */
document.getElementById('startBtn').addEventListener('click', () => {
  studyView.classList.add('hidden');
  gameView.classList.remove('hidden');
  resetGame();
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

document.getElementById('backBtn').addEventListener('click', () => {
  stopTimer();
  overlay.classList.remove('show');
  gameView.classList.add('hidden');
  studyView.classList.remove('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

/* ---------- Utilidades ---------- */
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function setSelected(card) {
  if (selectedCard && selectedCard !== card) selectedCard.classList.remove('selected');
  selectedCard = card;
  if (card) {
    card.classList.add('selected');
    showHint(parseInt(card.dataset.n, 10));
  }
}
function clearSelection() {
  if (selectedCard) selectedCard.classList.remove('selected');
  selectedCard = null;
}

/* ---------- Tablero del juego (ronda de montaje) ---------- */
function makeCard(layer) {
  const card = document.createElement('div');
  card.className = 'layer-card';
  card.draggable = true;
  card.id = 'layer-' + layer.n;
  card.dataset.n = layer.n;
  card.textContent = layer.name;
  card.tabIndex = 0;
  card.setAttribute('role', 'button');
  card.setAttribute('aria-label', layer.name + '. Selecciónala y elige un hueco.');

  // Ratón: arrastrar
  card.addEventListener('dragstart', e => {
    draggedCard = card;
    card.classList.add('dragging');
    e.dataTransfer.setData('text/plain', card.dataset.n);
    e.dataTransfer.effectAllowed = 'move';
    setSelected(card);
  });
  card.addEventListener('dragend', () => { draggedCard = null; card.classList.remove('dragging'); });

  // Tacto / clic: seleccionar (o devolver al banco si ya estaba colocada y re-pulsas)
  card.addEventListener('click', e => {
    e.stopPropagation();
    if (selectedCard === card) {
      if (card.parentElement && card.parentElement.classList.contains('slot')) returnToPool(card);
      clearSelection();
    } else {
      setSelected(card);
    }
  });

  // Teclado
  card.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (selectedCard === card) { clearSelection(); }
      else setSelected(card);
    } else if (e.key === 'Escape') {
      clearSelection();
    }
  });

  return card;
}

function buildBoard() {
  poolEl.innerHTML = '';
  slotsEl.innerHTML = '';
  clearSelection();

  shuffle(LAYERS).forEach(layer => poolEl.appendChild(makeCard(layer)));

  for (let i = 7; i >= 1; i--) {
    const slot = document.createElement('div');
    slot.className = 'slot';
    slot.dataset.expected = i;
    slot.tabIndex = 0;
    slot.setAttribute('role', 'button');
    slot.setAttribute('aria-label', 'Hueco de la capa ' + i);
    slot.innerHTML = `<span class="slot-num">${i}</span><span class="slot-placeholder">Toca o arrastra una capa aquí</span>`;

    slot.addEventListener('dragover', e => { e.preventDefault(); slot.classList.add('drag-over'); });
    slot.addEventListener('dragleave', () => slot.classList.remove('drag-over'));
    slot.addEventListener('drop', e => {
      e.preventDefault();
      slot.classList.remove('drag-over');
      if (draggedCard) placeInSlot(draggedCard, slot);
    });
    // Tacto / clic / teclado: colocar la ficha seleccionada, o sacar la que ya hay
    slot.addEventListener('click', () => {
      if (selectedCard) placeInSlot(selectedCard, slot);
      else {
        const inside = slot.querySelector('.layer-card');
        if (inside) setSelected(inside);
      }
    });
    slot.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (selectedCard) placeInSlot(selectedCard, slot);
        else { const inside = slot.querySelector('.layer-card'); if (inside) setSelected(inside); }
      }
    });

    slotsEl.appendChild(slot);
  }
}

// Clic en el banco: devuelve al banco la ficha seleccionada que venga de un hueco.
// Se registra una sola vez (buildBoard se llama en cada ronda).
poolEl.addEventListener('click', () => {
  if (selectedCard && selectedCard.parentElement && selectedCard.parentElement.classList.contains('slot')) {
    returnToPool(selectedCard);
    clearSelection();
  }
});
// Soltar arrastrando sobre el banco también devuelve la ficha
poolEl.addEventListener('dragover', e => e.preventDefault());
poolEl.addEventListener('drop', e => {
  e.preventDefault();
  if (draggedCard && draggedCard.parentElement && draggedCard.parentElement.classList.contains('slot')) {
    returnToPool(draggedCard);
    clearSelection();
  }
});

// Marca un hueco como lleno/vacío (placeholder visible solo si está vacío)
function refreshSlot(slot) {
  const hasCard = !!slot.querySelector('.layer-card');
  slot.classList.toggle('filled', hasCard);
  const ph = slot.querySelector('.slot-placeholder');
  if (ph) ph.style.display = hasCard ? 'none' : '';
}

function placeInSlot(card, slot) {
  const existing = slot.querySelector('.layer-card');
  const fromSlot = card.parentElement && card.parentElement.classList.contains('slot') ? card.parentElement : null;

  if (existing && existing !== card) {
    // Intercambio: la ficha que estaba vuelve de donde venía la nueva (hueco o banco)
    if (fromSlot) { fromSlot.appendChild(existing); refreshSlot(fromSlot); }
    else poolEl.appendChild(existing);
  }
  slot.insertBefore(card, slot.querySelector('.slot-placeholder'));
  slot.classList.remove('correct', 'wrong');
  refreshSlot(slot);
  if (fromSlot && fromSlot !== slot) refreshSlot(fromSlot);
  clearSelection();
}

function returnToPool(card) {
  const fromSlot = card.parentElement;
  poolEl.appendChild(card);
  if (fromSlot && fromSlot.classList.contains('slot')) { fromSlot.classList.remove('correct', 'wrong'); refreshSlot(fromSlot); }
}

function showHint(n) {
  const l = LAYERS.find(x => x.n === n);
  if (!l) return;
  hintEl.innerHTML = `<strong style="color:var(--text)">${l.name}</strong><br><br>${l.hint}<br><br><span style="color:var(--magenta)">Ejemplos:</span> ${l.protocols}`;
}

/* ---------- Comprobación (montaje) ---------- */
document.getElementById('checkBtn').addEventListener('click', checkOrder);

function checkOrder() {
  const slots = document.querySelectorAll('#slots .slot');
  let allFilled = true;
  let allCorrect = true;

  slots.forEach(slot => {
    const card = slot.querySelector('.layer-card');
    slot.classList.remove('correct', 'wrong');
    if (!card) { allFilled = false; return; }
    if (parseInt(card.dataset.n, 10) === parseInt(slot.dataset.expected, 10)) {
      slot.classList.add('correct');
    } else {
      slot.classList.add('wrong');
      allCorrect = false;
    }
  });

  if (!allFilled) {
    hintEl.innerHTML = '<span style="color:var(--amber)">Coloca las 7 capas antes de comprobar el orden.</span>';
    return;
  }

  if (allCorrect) {
    stopTimer();
    const bonus = Math.round(timeLeft * 4);
    score += 100 + bonus;
    updateHud();
    showResult(true, bonus);
  } else {
    lives--;
    updateHud();
    if (lives <= 0) { stopTimer(); showResult(false); }
    else hintEl.innerHTML = '<span style="color:var(--red)">Alguna capa no está en su sitio (marcadas en rojo). Tócala para moverla y vuelve a comprobar.</span>';
  }
}

/* ---------- Ronda de protocolos ---------- */
function buildProtoRound(cfg) {
  protoQueue = shuffle(PROTO_BANK).slice(0, cfg.questions || 5);
  protoPos = 0;
  protoRoundScore = 0;
  document.getElementById('protoTotal').textContent = protoQueue.length;
  renderProtoQuestion();
}

function renderProtoQuestion() {
  const item = protoQueue[protoPos];
  document.getElementById('protoIdx').textContent = protoPos + 1;
  document.getElementById('protoName').textContent = item.q;
  hintEl.innerHTML = '<span style="color:var(--text-dim)">Elige la capa del modelo OSI a la que pertenece. Acierta las ' + protoQueue.length + ' antes de que acabe el tiempo.</span>';

  protoOptionsEl.innerHTML = '';
  LAYERS.forEach(layer => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'proto-opt';
    btn.innerHTML = `<span class="proto-opt-n">${layer.n}</span> ${layer.name}`;
    btn.addEventListener('click', () => answerProto(btn, layer.n, item));
    protoOptionsEl.appendChild(btn);
  });
}

function answerProto(btn, chosen, item) {
  if (chosen === item.n) {
    btn.classList.add('correct');
    protoRoundScore += 20;
    score += 20;
    updateHud();
    const l = LAYERS.find(x => x.n === item.n);
    hintEl.innerHTML = `<strong style="color:var(--cyan)">¡Correcto!</strong> ${item.q} → capa ${l.n} (${l.name}).<br><br>${l.hint}`;
    protoOptionsEl.querySelectorAll('.proto-opt').forEach(b => b.disabled = true);
    protoPos++;
    setTimeout(() => {
      if (protoPos >= protoQueue.length) {
        stopTimer();
        score += 40; // bonus por completar la ronda
        updateHud();
        showResult(true, 40, false, true);
      } else {
        renderProtoQuestion();
      }
    }, 650);
  } else {
    btn.classList.add('wrong');
    btn.disabled = true;
    const l = LAYERS.find(x => x.n === item.n);
    hintEl.innerHTML = `<span style="color:var(--red)">Esa no.</span> Prueba otra capa. Pista: ${l.hint}`;
  }
}

/* ---------- HUD ---------- */
function updateHud() {
  document.getElementById('score').textContent = score;
  document.getElementById('best').textContent = Math.max(best, score);
  document.getElementById('round').textContent = Math.min(round, TOTAL_ROUNDS);
  document.getElementById('hearts').textContent = ('♥ '.repeat(Math.max(lives, 0)) + '♡ '.repeat(Math.max(0, 3 - lives))).trim();
}

/* ---------- Temporizador ---------- */
function startTimer() {
  timeLeft = roundTime;
  const fill = document.getElementById('timerFill');
  fill.style.width = '100%';
  fill.style.background = 'var(--cyan)';
  clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    timeLeft--;
    const pct = Math.max(0, (timeLeft / roundTime) * 100);
    fill.style.width = pct + '%';
    if (pct < 30) fill.style.background = 'var(--red)';
    else if (pct < 60) fill.style.background = 'var(--amber)';
    if (timeLeft <= 0) {
      clearInterval(timerInterval);
      lives--;
      updateHud();
      showResult(false, 0, true);
    }
  }, 1000);
}

function stopTimer() { clearInterval(timerInterval); }

/* ---------- Resultado de ronda ---------- */
function showResult(won, bonus = 0, timeUp = false, wasProto = false) {
  const card = document.getElementById('resultCard');
  const title = document.getElementById('resultTitle');
  const msg = document.getElementById('resultMsg');
  const btn = document.getElementById('resultBtn');
  const scoreLine = document.getElementById('resultScore');

  saveBestIfNeeded();
  updateHud();

  card.className = 'result-card ' + (won ? 'win' : 'lose');
  lastWon = won;

  if (won) {
    title.textContent = wasProto ? '¡Ronda de protocolos superada!' : '¡Stack completo!';
    const gained = wasProto ? (protoRoundScore + bonus) : (100 + bonus);
    scoreLine.textContent = '+' + gained + ' pts';
    msg.textContent = wasProto
      ? `Acertaste todos los protocolos. Bonus: ${bonus} pts.`
      : `Ordenaste las 7 capas correctamente. Bonus por tiempo: ${bonus} pts.`;
    btn.textContent = round >= TOTAL_ROUNDS ? 'Ver puntuación final' : 'Siguiente ronda';
  } else if (lives <= 0) {
    title.textContent = 'Te quedaste sin vidas';
    scoreLine.textContent = score + ' pts';
    msg.textContent = (score >= best && score > 0)
      ? '¡Nuevo récord! El modelo OSI ya se te da mejor. ¿Otra partida?'
      : 'No pasa nada, el modelo OSI cuesta al principio. ¿Repetimos desde cero?';
    btn.textContent = 'Volver a intentarlo';
  } else {
    title.textContent = 'Se acabó el tiempo';
    scoreLine.textContent = score + ' pts';
    msg.textContent = 'Perdiste una vida por el reloj. Sigamos con la misma ronda.';
    btn.textContent = 'Reintentar ronda';
  }

  overlay.classList.add('show');
  btn.focus();
}

document.getElementById('resultBtn').addEventListener('click', () => {
  overlay.classList.remove('show');
  if (lastWon) {
    if (round >= TOTAL_ROUNDS) resetGame();
    else { round++; startRound(); }
  } else if (lives <= 0) {
    resetGame();
  } else {
    startRound();
  }
});

document.getElementById('resetRoundBtn').addEventListener('click', () => startRound());

/* ---------- Flujo de rondas ---------- */
function startRound() {
  const cfg = ROUNDS[Math.min(round, TOTAL_ROUNDS) - 1];
  roundTime = cfg.time;
  overlay.classList.remove('show');

  const lede = document.getElementById('gameLede');
  if (cfg.type === 'protocols') {
    stackArea.classList.add('hidden');
    stackActions.classList.add('hidden');
    protoArea.classList.remove('hidden');
    if (lede) lede.textContent = 'Ronda de protocolos: di a qué capa pertenece cada uno antes de que se acabe el tiempo.';
    buildProtoRound(cfg);
  } else {
    protoArea.classList.add('hidden');
    stackArea.classList.remove('hidden');
    stackActions.classList.remove('hidden');
    if (lede) lede.textContent = 'Coloca cada capa en su posición correcta: tócala y elige su hueco, o arrástrala.';
    buildBoard();
    hintEl.textContent = 'Toca o arrastra una ficha para ver aquí su función y ejemplos.';
  }

  startTimer();
  updateHud();
}

function resetGame() {
  round = 1;
  score = 0;
  lives = 3;
  overlay.classList.remove('show');
  startRound();
}

/* ---------- Arranque ---------- */
document.getElementById('totalRounds').textContent = TOTAL_ROUNDS;
loadBest();
updateHud();
buildStudyCards();
