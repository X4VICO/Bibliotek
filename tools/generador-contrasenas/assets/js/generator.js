// Generador de contraseñas — todo ocurre en el navegador.
// Aleatoriedad: crypto.getRandomValues con muestreo por rechazo (sin sesgo de módulo).
(function () {
  'use strict';

  const SETS = {
    lower: 'abcdefghijklmnopqrstuvwxyz',
    upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    digits: '0123456789',
    symbols: '!@#$%^&*()-_=+[]{};:,.?/~',
  };
  const AMBIGUOUS = /[0Ol1I|]/g;

  // Ataque offline con hardware potente: ~1e11 intentos/segundo (estimación conservadora).
  const GUESSES_PER_SECOND = 1e11;

  const $ = id => document.getElementById(id);
  const els = {
    output: $('output'), copyBtn: $('copyBtn'), regenBtn: $('regenBtn'), toggleBtn: $('toggleBtn'),
    meterFill: $('meterFill'), strengthLabel: $('strengthLabel'), entropyLabel: $('entropyLabel'),
    crackTime: $('crackTime'),
    length: $('length'), lengthValue: $('lengthValue'),
    lower: $('lower'), upper: $('upper'), digits: $('digits'), symbols: $('symbols'),
    noAmbiguous: $('noAmbiguous'),
    words: $('words'), wordsValue: $('wordsValue'), separator: $('separator'),
    capitalize: $('capitalize'), addNumber: $('addNumber'),
    passwordOptions: $('passwordOptions'), passphraseOptions: $('passphraseOptions'),
    toast: $('toast'),
  };

  let mode = 'password';
  let wordlist = null;
  let current = '';
  let hidden = false;

  /* ---------- Aleatoriedad ---------- */

  // Entero uniforme en [0, max) sin sesgo.
  function randomInt(max) {
    if (max <= 0 || max > 2 ** 32) throw new RangeError('max fuera de rango');
    const limit = Math.floor(2 ** 32 / max) * max;
    const buf = new Uint32Array(1);
    let x;
    do {
      crypto.getRandomValues(buf);
      x = buf[0];
    } while (x >= limit);
    return x % max;
  }

  function pick(str) {
    return str[randomInt(str.length)];
  }

  // Fisher–Yates con randomInt
  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = randomInt(i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  /* ---------- Generadores ---------- */

  function activeSets() {
    const sets = [];
    for (const key of ['lower', 'upper', 'digits', 'symbols']) {
      if (!els[key].checked) continue;
      let chars = SETS[key];
      if (els.noAmbiguous.checked) chars = chars.replace(AMBIGUOUS, '');
      sets.push(chars);
    }
    return sets;
  }

  function generatePassword() {
    const sets = activeSets();
    if (sets.length === 0) return { value: '', bits: 0 };
    const length = Number(els.length.value);
    const pool = sets.join('');

    // Uno de cada tipo marcado, el resto del conjunto completo, y se baraja.
    const chars = sets.map(pick);
    while (chars.length < length) chars.push(pick(pool));
    shuffle(chars);

    // Entropía aproximada: longitud × log2(tamaño del conjunto)
    return { value: chars.join(''), bits: length * Math.log2(pool.length) };
  }

  function generatePassphrase() {
    if (!wordlist) return { value: 'Cargando lista de palabras…', bits: 0, loading: true };
    const n = Number(els.words.value);
    const words = [];
    for (let i = 0; i < n; i++) {
      let w = wordlist[randomInt(wordlist.length)];
      if (els.capitalize.checked) w = w[0].toUpperCase() + w.slice(1);
      words.push(w);
    }
    let bits = n * Math.log2(wordlist.length);
    if (els.addNumber.checked) {
      words.push(String(randomInt(100)));
      bits += Math.log2(100);
    }
    return { value: words.join(els.separator.value), bits };
  }

  /* ---------- Fuerza ---------- */

  function strengthOf(bits) {
    if (bits < 40) return { label: 'Muy débil', cls: 's0' };
    if (bits < 60) return { label: 'Débil', cls: 's1' };
    if (bits < 80) return { label: 'Aceptable', cls: 's2' };
    if (bits < 100) return { label: 'Fuerte', cls: 's3' };
    return { label: 'Muy fuerte', cls: 's4' };
  }

  function humanTime(seconds) {
    if (!isFinite(seconds) || seconds > 1e15 * 31557600) return 'más que la edad del universo';
    const units = [
      ['año', 31557600], ['día', 86400], ['hora', 3600], ['minuto', 60], ['segundo', 1],
    ];
    for (const [name, s] of units) {
      if (seconds >= s) {
        const v = seconds / s;
        if (name === 'año' && v >= 1e6) {
          return `${v.toExponential(1).replace('e+', ' × 10^')} años`;
        }
        const r = Math.round(v);
        return `${r.toLocaleString('es-ES')} ${name}${r === 1 ? '' : 's'}`;
      }
    }
    return 'menos de un segundo';
  }

  function renderStrength(bits) {
    const s = strengthOf(bits);
    els.meterFill.className = 'meter-fill ' + s.cls;
    els.meterFill.style.width = Math.min(100, (bits / 128) * 100) + '%';
    els.strengthLabel.textContent = bits ? s.label : '—';
    els.strengthLabel.className = 'strength-label ' + s.cls;
    els.entropyLabel.textContent = `${Math.round(bits)} bits`;
    // De media se encuentra a mitad del espacio de búsqueda
    const seconds = bits ? 2 ** (bits - 1) / GUESSES_PER_SECOND : 0;
    els.crackTime.textContent = bits
      ? `Tiempo medio para romperla por fuerza bruta offline (10¹¹ intentos/s): ${humanTime(seconds)}.`
      : 'Marca al menos un tipo de carácter.';
  }

  /* ---------- UI ---------- */

  function render() {
    els.output.textContent = current ? (hidden ? '•'.repeat(Math.min(current.length, 40)) : current) : '—';
  }

  function generate() {
    const res = mode === 'password' ? generatePassword() : generatePassphrase();
    current = res.loading ? '' : res.value;
    if (res.loading) els.output.textContent = res.value;
    else render();
    renderStrength(res.bits);
  }

  let toastTimer;
  function toast(msg, isError) {
    els.toast.textContent = msg;
    els.toast.classList.toggle('toast-error', !!isError);
    els.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove('show'), 2000);
  }

  async function copy() {
    if (!current) return;
    try {
      await navigator.clipboard.writeText(current);
      toast('📋 Copiada al portapapeles');
    } catch {
      toast('No se pudo copiar: selecciónala y cópiala a mano', true);
    }
  }

  function setMode(newMode) {
    mode = newMode;
    document.querySelectorAll('.tab').forEach(t => {
      const on = t.dataset.mode === mode;
      t.classList.toggle('active', on);
      t.setAttribute('aria-selected', String(on));
    });
    els.passwordOptions.classList.toggle('hidden', mode !== 'password');
    els.passphraseOptions.classList.toggle('hidden', mode !== 'passphrase');
    generate();
  }

  async function loadWordlist() {
    try {
      const res = await fetch('./data/eff_large_wordlist.txt');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      wordlist = text.split('\n').map(w => w.trim()).filter(Boolean);
      if (mode === 'passphrase') generate();
    } catch (err) {
      console.error(err);
      if (mode === 'passphrase') {
        els.output.textContent = 'No se pudo cargar la lista de palabras (¿abierto con file://? usa un servidor local).';
      }
    }
  }

  // Eventos
  els.copyBtn.addEventListener('click', copy);
  els.regenBtn.addEventListener('click', generate);
  els.toggleBtn.addEventListener('click', () => {
    hidden = !hidden;
    els.toggleBtn.setAttribute('aria-pressed', String(hidden));
    els.toggleBtn.textContent = hidden ? '👁️' : '🙈';
    render();
  });
  document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => setMode(t.dataset.mode)));

  els.length.addEventListener('input', () => { els.lengthValue.textContent = els.length.value; generate(); });
  els.words.addEventListener('input', () => { els.wordsValue.textContent = els.words.value; generate(); });
  ['lower', 'upper', 'digits', 'symbols', 'noAmbiguous', 'capitalize', 'addNumber', 'separator']
    .forEach(k => els[k].addEventListener('change', generate));

  // Espacio = otra (si no se está escribiendo en un control)
  document.addEventListener('keydown', e => {
    if (e.code === 'Space' && !['INPUT', 'SELECT', 'BUTTON', 'TEXTAREA'].includes(e.target.tagName)) {
      e.preventDefault();
      generate();
    }
  });

  // Enlace directo al modo frase de paso: .../generador-contrasenas/#frase
  window.addEventListener('hashchange', () => setMode(location.hash === '#frase' ? 'passphrase' : 'password'));

  loadWordlist();
  if (location.hash === '#frase') setMode('passphrase');
  else generate();
})();
