document.addEventListener("DOMContentLoaded", () => {
  "use strict";

  // ===========================================================================
  // CONFIGURACIÓN GLOBAL (localStorage)
  // ===========================================================================
  const CFG_DEFAULTS = {
    lhost: '',                 // tu IP (atacante)
    rhost: '',                 // IP objetivo
    lport: '4444',
    wordlist: '/usr/share/wordlists/dirb/common.txt'
  };

  function getGlobalConfig() {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem('0xflag_config')) || {}; } catch (e) { saved = {}; }
    return Object.assign({}, CFG_DEFAULTS, saved);
  }

  function saveGlobalConfig(config) {
    localStorage.setItem('0xflag_config', JSON.stringify(config));
  }

  const globalConfig = getGlobalConfig();

  // Escapa texto antes de meterlo en innerHTML (historial, etc.)
  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  // Rellena una plantilla sustituyendo {ip}, {port}, {url}, {wordlist}...
  function fillTemplate(tpl, vars) {
    return String(tpl).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
  }

  // Codifica un script en Base64 UTF-16LE para `powershell -EncodedCommand`.
  function toPsEncoded(script) {
    let bin = '';
    for (let i = 0; i < script.length; i++) {
      const code = script.charCodeAt(i);
      bin += String.fromCharCode(code & 0xff, (code >> 8) & 0xff);
    }
    return btoa(bin);
  }

  // ===========================================================================
  // README (modal de la portada): se carga y renderiza una sola vez al abrir
  // ===========================================================================
  const readmeModal = document.getElementById('readmeModal');
  if (readmeModal) {
    const readmeContent = document.getElementById('readme-content');
    let readmeLoaded = false;

    readmeModal.addEventListener('show.bs.modal', async () => {
      if (readmeLoaded || !readmeContent) return;
      readmeLoaded = true;
      try {
        const res = await fetch('./README.md');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const text = await res.text();
        readmeContent.innerHTML = (typeof marked !== 'undefined')
          ? marked.parse(text)
          : `<pre class="readme-raw">${escapeHtml(text)}</pre>`;
      } catch (err) {
        readmeLoaded = false; // permite reintentar en la próxima apertura
        readmeContent.innerHTML =
          '<div class="alert alert-warning font-monospace mb-0">' +
          '⚠️ No se pudo cargar el README.md. ' +
          'Sirve la herramienta por HTTP (no <code>file://</code>) o ábrelo en GitHub.<br>' +
          `<small>${escapeHtml(err.message)}</small></div>`;
      }
    });
  }

  // ===========================================================================
  // HISTORIAL
  // ===========================================================================
  function logToHistory(commandText, moduleName = null) {
    if (!commandText) return;
    const cleanCmd = commandText.trim();
    if (!cleanCmd || cleanCmd.startsWith("Completa") || cleanCmd.startsWith("Esperando")) return;

    if (!moduleName) {
      const t = document.title || '';
      if (t.includes('Nmap')) moduleName = 'Nmap';
      else if (t.includes('Reverse')) moduleName = 'Reverse Shell';
      else if (t.includes('TTY')) moduleName = 'TTY Assistant';
      else if (t.includes('Discovery')) moduleName = 'Discovery';
      else if (t.includes('PEASS')) moduleName = 'PEASS-ng';
      else moduleName = 'General';
    }

    let history = [];
    try { history = JSON.parse(localStorage.getItem('0xflag_history')) || []; } catch (e) { history = []; }

    const newEntry = {
      module: moduleName,
      command: cleanCmd,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      date: new Date().toLocaleDateString()
    };

    if (history.length === 0 || history[0].command !== cleanCmd) {
      history.unshift(newEntry);
      if (history.length > 50) history.pop();
      localStorage.setItem('0xflag_history', JSON.stringify(history));
    }
  }

  // ===========================================================================
  // COPIAR AL PORTAPAPELES (API moderna + reserva execCommand)
  // ===========================================================================
  function flashCopied(btn) {
    if (!btn) return;
    const original = btn.innerHTML;
    btn.classList.add("copiado");
    btn.innerHTML = '<i class="bi bi-check-lg"></i> Copiado';
    setTimeout(() => { btn.classList.remove("copiado"); btn.innerHTML = original; }, 1500);
  }

  function legacyCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function copyText(text, btnElement) {
    if (!text) return;
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(
        () => flashCopied(btnElement),
        () => { if (legacyCopy(text)) flashCopied(btnElement); }
      );
    } else {
      if (legacyCopy(text)) flashCopied(btnElement);
    }
  }

  // Botones de copia declarativos (data-target apunta al id del campo/div)
  document.querySelectorAll(".btn-copy").forEach(btn => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-target");
      const el = targetId && document.getElementById(targetId);
      if (!el) return;
      const text = (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') ? el.value : el.innerText;
      copyText(text, btn);
      logToHistory(text);
    });
  });

  // ===========================================================================
  // HISTORIAL (history.html): render, búsqueda, filtro y limpieza
  // ===========================================================================
  const historyTableBody = document.getElementById('history-table-body');
  if (historyTableBody) {
    const searchInput = document.getElementById('history-search');
    const moduleFilter = document.getElementById('history-filter');
    const btnClearHistory = document.getElementById('btn-clear-history');

    function readHistory() {
      try { return JSON.parse(localStorage.getItem('0xflag_history')) || []; } catch (e) { return []; }
    }

    function fillModuleFilter(history) {
      if (!moduleFilter) return;
      const current = moduleFilter.value;
      const modules = Array.from(new Set(history.map(h => h.module || 'General'))).sort();
      moduleFilter.innerHTML = '<option value="">Todos los módulos</option>' +
        modules.map(m => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`).join('');
      if (modules.includes(current)) moduleFilter.value = current;
    }

    function renderHistoryTable() {
      const history = readHistory();
      const q = (searchInput && searchInput.value.trim().toLowerCase()) || '';
      const mod = (moduleFilter && moduleFilter.value) || '';
      const rows = history.filter(h =>
        (!mod || (h.module || 'General') === mod) &&
        (!q || (h.command || '').toLowerCase().includes(q))
      );

      historyTableBody.innerHTML = '';
      if (rows.length === 0) {
        const msg = history.length === 0 ? 'No hay comandos registrados aún.' : 'Ningún comando coincide con el filtro.';
        historyTableBody.innerHTML = `<tr><td colspan="4" class="text-center py-4 text-white-50">${msg}</td></tr>`;
        return;
      }

      const frag = document.createDocumentFragment();
      rows.forEach(item => {
        const tr = document.createElement('tr');

        const tdTime = document.createElement('td');
        tdTime.className = 'text-white-50';
        tdTime.textContent = item.timestamp || '--:--';

        const tdModule = document.createElement('td');
        const badge = document.createElement('span');
        badge.className = 'badge bg-dark text-success border border-success';
        badge.textContent = item.module || 'General';
        tdModule.appendChild(badge);

        const tdCommand = document.createElement('td');
        tdCommand.className = 'text-break font-monospace';
        tdCommand.textContent = item.command;

        const tdAction = document.createElement('td');
        tdAction.className = 'text-end';
        const copyBtn = document.createElement('button');
        copyBtn.className = 'btn btn-sm btn-outline-success';
        copyBtn.innerHTML = '<i class="bi bi-clipboard"></i>';
        copyBtn.title = 'Copiar comando';
        copyBtn.addEventListener('click', () => copyText(item.command, copyBtn));
        tdAction.appendChild(copyBtn);

        tr.append(tdTime, tdModule, tdCommand, tdAction);
        frag.appendChild(tr);
      });
      historyTableBody.appendChild(frag);
    }

    fillModuleFilter(readHistory());
    renderHistoryTable();

    if (searchInput) searchInput.addEventListener('input', renderHistoryTable);
    if (moduleFilter) moduleFilter.addEventListener('change', renderHistoryTable);
    if (btnClearHistory) {
      btnClearHistory.addEventListener('click', () => {
        if (!readHistory().length || confirm('¿Vaciar todo el historial de comandos?')) {
          localStorage.removeItem('0xflag_history');
          fillModuleFilter([]);
          renderHistoryTable();
        }
      });
    }
  }

  // ===========================================================================
  // CONFIGURACIÓN (settings.html)
  // ===========================================================================
  const settingsForm = document.getElementById('settings-form');
  if (settingsForm) {
    const cfgRhost = document.getElementById('cfg_target_ip');
    const cfgLhost = document.getElementById('cfg_attacker_ip');
    const cfgLport = document.getElementById('cfg_default_port');
    const cfgWordlist = document.getElementById('cfg_wordlist');
    const alertBox = document.getElementById('settings-alert');
    const btnReset = document.getElementById('btn-reset-settings');

    function fillForm(cfg) {
      if (cfgRhost) cfgRhost.value = cfg.rhost || '';
      if (cfgLhost) cfgLhost.value = cfg.lhost || '';
      if (cfgLport) cfgLport.value = cfg.lport || '4444';
      if (cfgWordlist) cfgWordlist.value = cfg.wordlist || CFG_DEFAULTS.wordlist;
    }

    let alertTimer = null;
    function showAlert(msg, kind) {
      if (!alertBox) return;
      alertBox.textContent = msg;
      alertBox.classList.remove('d-none', 'alert-success', 'alert-warning');
      alertBox.classList.add(kind === 'warn' ? 'alert-warning' : 'alert-success');
      clearTimeout(alertTimer);
      alertTimer = setTimeout(() => alertBox.classList.add('d-none'), 2500);
    }

    fillForm(globalConfig);

    settingsForm.addEventListener('submit', (e) => {
      e.preventDefault();
      saveGlobalConfig({
        rhost: cfgRhost ? cfgRhost.value.trim() : globalConfig.rhost,
        lhost: cfgLhost ? cfgLhost.value.trim() : globalConfig.lhost,
        lport: cfgLport ? cfgLport.value.trim() : globalConfig.lport,
        wordlist: cfgWordlist ? cfgWordlist.value.trim() : globalConfig.wordlist
      });
      showAlert('✓ Configuración guardada en este navegador.', 'ok');
    });

    if (btnReset) {
      btnReset.addEventListener('click', () => {
        if (!confirm('¿Restablecer la configuración a los valores por defecto?')) return;
        saveGlobalConfig(Object.assign({}, CFG_DEFAULTS));
        fillForm(CFG_DEFAULTS);
        showAlert('Configuración restablecida.', 'warn');
      });
    }
  }

  // ===========================================================================
  // NMAP
  // ===========================================================================
  const nmapIpInput = document.getElementById('nmap_ip');
  const nmapSelect = document.getElementById('nmap_type');
  if (nmapIpInput && nmapSelect && window.nmapDataDB) {
    const container = document.getElementById('nmap-output-container');
    const output = document.getElementById('nmap-output-text');

    if (!nmapIpInput.value && globalConfig.rhost) nmapIpInput.value = globalConfig.rhost;

    function updateNmap() {
      const key = nmapSelect.value;
      const ip = nmapIpInput.value.trim() || "{target_ip}";
      const tpl = window.nmapDataDB[key];
      if (!key || !tpl) { if (container) container.style.display = 'none'; return; }
      if (container && output) {
        container.style.display = 'block';
        output.value = fillTemplate(tpl, { ip });
      }
    }

    nmapSelect.addEventListener('change', updateNmap);
    nmapIpInput.addEventListener('input', updateNmap);
    updateNmap();
  }

  // ===========================================================================
  // REVERSE SHELL
  // ===========================================================================
  const rsHost = document.getElementById("lhost");
  if (rsHost && window.reverseShellsDB) {
    const rsPort = document.getElementById("lport");
    const rsOutput = document.getElementById("output");
    const rsListener = document.getElementById("listener");
    const rsUrlEncode = document.getElementById("urlencode");
    const rsBase64 = document.getElementById("base64");
    const rsCards = document.querySelectorAll(".shell-card");

    if (!rsHost.value && globalConfig.lhost) rsHost.value = globalConfig.lhost;
    if (rsPort && (!rsPort.value || rsPort.value === '4444') && globalConfig.lport) rsPort.value = globalConfig.lport;

    function activeShellKey() {
      const checked = document.querySelector(".shell-card.active input") ||
                      document.querySelector("input[name='shell_type']:checked");
      return (checked && checked.value) || 'bash';
    }

    function generateShell() {
      if (!rsHost.value || !rsPort.value) {
        if (rsOutput) rsOutput.innerText = "Completa IP y Puerto arriba...";
        if (rsListener) rsListener.innerText = "nc -lvnp <PUERTO>";
        return;
      }
      const ip = rsHost.value.trim();
      const port = rsPort.value.trim();
      const shell = window.reverseShellsDB[activeShellKey()] || window.reverseShellsDB.bash;

      let command = fillTemplate(shell.payload, { ip, port });
      const listener = fillTemplate(shell.listener || "nc -lvnp {port}", { ip, port });

      // Base64. En PowerShell -> -EncodedCommand (UTF-16LE); en el resto,
      // `echo ... | base64 -d | bash` (comandos de una línea ejecutables en bash).
      if (rsBase64 && rsBase64.checked) {
        try {
          if (activeShellKey() === 'powershell' && shell.psScript) {
            const enc = toPsEncoded(fillTemplate(shell.psScript, { ip, port }));
            command = `powershell -nop -e ${enc}`;
          } else {
            const b64 = btoa(unescape(encodeURIComponent(command)));
            command = `echo ${b64} | base64 -d | bash`;
          }
        } catch (e) { /* si falla, se deja el comando tal cual */ }
      }
      // URL-encode sobre el comando completo (para meterlo en una URL/parámetro web).
      if (rsUrlEncode && rsUrlEncode.checked) {
        command = encodeURIComponent(command);
      }

      if (rsOutput) rsOutput.innerText = command;
      if (rsListener) rsListener.innerText = listener;
    }

    rsCards.forEach(card => {
      card.addEventListener("click", () => {
        rsCards.forEach(c => c.classList.remove("active"));
        card.classList.add("active");
        const radio = card.querySelector("input");
        if (radio) radio.checked = true;
        generateShell();
      });
    });

    [rsHost, rsPort, rsUrlEncode, rsBase64].forEach(el => {
      if (el) {
        el.addEventListener("input", generateShell);
        el.addEventListener("change", generateShell);
      }
    });

    generateShell();
  }

  // ===========================================================================
  // DISCOVERY
  // ===========================================================================
  const discoUrl = document.getElementById("disco_url");
  if (discoUrl && window.discoveryToolsDB) {
    const discoWordlist = document.getElementById("disco_wordlist");
    const discoExt = document.getElementById("disco_extensions");
    const discoTool = document.getElementById("disco_tool");
    const container = document.getElementById("disco-output-container");
    const output = document.getElementById("disco-output-text");

    if (!discoUrl.value && globalConfig.rhost) discoUrl.value = globalConfig.rhost;
    if (discoWordlist && globalConfig.wordlist) discoWordlist.value = globalConfig.wordlist;

    // Lista de extensiones -> "php,txt" (sin punto) o ".php,.txt" (con punto)
    function splitExt(raw, withDot) {
      return raw.split(',').map(e => e.trim().replace(/^\./, '')).filter(Boolean)
        .map(e => withDot ? '.' + e : e).join(',');
    }

    function updateDiscovery() {
      let url = discoUrl.value.trim();
      const wordlist = (discoWordlist && discoWordlist.value.trim()) || CFG_DEFAULTS.wordlist;
      const extensions = discoExt ? discoExt.value.trim() : "";
      const toolKey = (discoTool && discoTool.value) || "gobuster";

      if (!url) { if (container) container.style.display = "none"; return; }
      // Si no hay esquema, se asume http:// (gobuster/ffuf lo necesitan).
      if (!/^https?:\/\//i.test(url) && !url.includes('FUZZ')) url = 'http://' + url;

      const tpl = window.discoveryToolsDB[toolKey];
      if (!tpl) return;

      let extString = "";
      if (toolKey === 'ffuf') {
        if (!url.includes("FUZZ")) url = url.endsWith("/") ? `${url}FUZZ` : `${url}/FUZZ`;
        if (extensions) extString = `-e ${splitExt(extensions, true)}`;
      } else if (toolKey === 'gobuster') {
        if (extensions) extString = `-x ${splitExt(extensions, false)}`;   // gobuster: -x sin punto
      } else if (toolKey === 'dirsearch') {
        if (extensions) extString = `-e ${splitExt(extensions, false)}`;   // dirsearch: -e (no -x, que excluye estados)
      }

      let cmd = fillTemplate(tpl, { url, wordlist, extensions: extString }).replace(/\s+/g, ' ').trim();
      if (container && output) {
        container.style.display = "block";
        output.innerText = cmd;
      }
    }

    [discoUrl, discoWordlist, discoExt, discoTool].forEach(el => {
      if (el) {
        el.addEventListener("input", updateDiscovery);
        el.addEventListener("change", updateDiscovery);
      }
    });

    updateDiscovery();
  }

  // ===========================================================================
  // PEASS-ng
  // ===========================================================================
  const peassOs = document.getElementById('peass_os');
  if (peassOs && window.peassDB) {
    const peassIp = document.getElementById('peass_ip');
    const peassPort = document.getElementById('peass_port');
    const srvCmd = document.getElementById('peass_srv_cmd');
    const execList = document.getElementById('peass-exec-list');

    if (peassIp && !peassIp.value && globalConfig.lhost) peassIp.value = globalConfig.lhost;

    function updatePeass() {
      const ip = (peassIp && peassIp.value.trim()) || "{LHOST}";
      const port = (peassPort && peassPort.value.trim()) || "8000";
      const data = window.peassDB[peassOs.value] || window.peassDB.linpeas;

      if (srvCmd) srvCmd.value = fillTemplate(data.server, { ip, port });

      if (execList) {
        execList.innerHTML = '';
        const frag = document.createDocumentFragment();
        data.exec.forEach(item => {
          const cmd = fillTemplate(item.cmd, { ip, port });

          const wrap = document.createElement('div');
          wrap.className = 'mb-3';

          const label = document.createElement('div');
          label.className = 'small text-white-50 font-monospace mb-1';
          label.textContent = '> ' + item.label;

          const group = document.createElement('div');
          group.className = 'input-group';

          const input = document.createElement('input');
          input.type = 'text';
          input.readOnly = true;
          input.className = 'form-control bg-dark text-success border-secondary font-monospace';
          input.value = cmd;

          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'btn btn-outline-success font-monospace';
          btn.innerHTML = '<i class="bi bi-clipboard"></i> Copiar';
          btn.addEventListener('click', () => { copyText(cmd, btn); logToHistory(cmd, 'PEASS-ng'); });

          group.append(input, btn);
          wrap.append(label, group);
          frag.appendChild(wrap);
        });
        execList.appendChild(frag);
      }
    }

    [peassIp, peassPort, peassOs].forEach(el => {
      if (el) {
        el.addEventListener('input', updatePeass);
        el.addEventListener('change', updatePeass);
      }
    });

    updatePeass();
  }
});
