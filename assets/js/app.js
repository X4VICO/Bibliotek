// Escapa texto antes de meterlo en HTML (los datos vienen de registry.json)
function escapeHTML(str) {
  return String(str ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
}

// Aviso discreto en la esquina (sustituye a alert())
let toastTimer = null;
function showToast(msg, isError = false) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.toggle('toast-error', isError);
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2500);
}

let isReadmeOpen = false;

window.toggleReadme = async function () {
  const readmeCard = document.getElementById('readmeCard');
  const readmeContent = document.getElementById('readmeContent');
  const readmeBtn = document.getElementById('readmeBtn');
  if (!readmeCard || !readmeContent || !readmeBtn) return;

  if (isReadmeOpen) {
    readmeCard.hidden = true;
    readmeBtn.textContent = '📖 Ver README';
    readmeBtn.classList.remove('active');
    isReadmeOpen = false;
    return;
  }

  readmeCard.hidden = false;
  readmeBtn.textContent = '❌ Ocultar README';
  readmeBtn.classList.add('active');
  readmeContent.innerHTML = '<p>⏳ Cargando README.md...</p>';
  isReadmeOpen = true;
  readmeCard.scrollIntoView({ behavior: 'smooth', block: 'start' });

  try {
    const res = await fetch('./README.md');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    readmeContent.innerHTML = typeof marked !== 'undefined'
      ? marked.parse(text)
      : `<pre class="readme-raw">${escapeHTML(text)}</pre>`;
  } catch (err) {
    console.error('Error al cargar README.md:', err);
    readmeContent.innerHTML = `
      <div class="error-box">
        ⚠️ <strong>No se pudo cargar el README.md automáticamente.</strong><br>
        <small>${escapeHTML(err.message)}</small>
      </div>`;
  }
};

async function copyCloneCmd(cmd) {
  try {
    await navigator.clipboard.writeText(cmd);
    showToast('📋 Copiado: ' + cmd);
  } catch {
    showToast('No se pudo copiar. Cópialo a mano: ' + cmd, true);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const grid = document.getElementById('toolsGrid');
  const searchInput = document.getElementById('searchInput');
  const filterPills = document.querySelectorAll('.filter-pills .pill');
  if (!grid) return;

  let currentCategory = 'all';
  let registryData = [];

  fetch('./assets/data/registry.json')
    .then(response => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json();
    })
    .then(data => {
      registryData = data;
      updatePillCounts();
      renderCards();
    })
    .catch(err => {
      grid.innerHTML = `
        <div class="empty-state error-box">
          ⚠️ <strong>Error al cargar las herramientas:</strong><br>${escapeHTML(err.message)}
        </div>`;
    });

  // Añade el número de elementos a cada filtro: "Minijuegos (2)"
  function updatePillCounts() {
    filterPills.forEach(pill => {
      if (!pill.dataset.label) pill.dataset.label = pill.textContent.trim();
      const cat = pill.dataset.filter;
      const n = cat === 'all'
        ? registryData.length
        : registryData.filter(item => item.category === cat).length;
      pill.textContent = `${pill.dataset.label} (${n})`;
    });
  }

  function matches(item, query) {
    if (!query) return true;
    const haystack = [item.title, item.description, ...(item.tags || [])]
      .join(' ')
      .toLowerCase();
    return haystack.includes(query);
  }

  function renderCards() {
    const query = searchInput ? searchInput.value.trim().toLowerCase() : '';
    const filtered = registryData.filter(item =>
      (currentCategory === 'all' || item.category === currentCategory) && matches(item, query)
    );

    grid.innerHTML = '';
    if (filtered.length === 0) {
      grid.innerHTML = '<div class="empty-state">No se encontraron elementos que coincidan con la búsqueda.</div>';
      return;
    }

    filtered.forEach(item => {
      const card = document.createElement('div');
      card.className = 'card';

      const isWeb = item.type === 'web';
      const badgeClass = isWeb ? 'badge-web' : 'badge-repo';
      const badgeText = isWeb ? '🌐 Web Online' : '🖥️ Local / Repo';

      const tagsHTML = (item.tags || []).map(t => `<span class="tag">${escapeHTML(t)}</span>`).join('');
      const reqsHTML = item.requirements ? `<div class="requirements">${escapeHTML(item.requirements)}</div>` : '';

      let actionsHTML;
      if (isWeb) {
        actionsHTML = `<a href="${escapeHTML(item.path)}" class="btn btn-primary">Abrir App ➡️</a>`;
        if (item.github) {
          actionsHTML += `<a href="${escapeHTML(item.github)}" target="_blank" rel="noopener" class="btn btn-secondary btn-icon" aria-label="Ver código" title="Ver código"><i class="fa-brands fa-github"></i></a>`;
        }
      } else {
        actionsHTML = `
          <a href="${escapeHTML(item.github)}" target="_blank" rel="noopener" class="btn btn-primary">Ver Repo 👁️</a>
          <button type="button" class="btn btn-secondary" data-clone="${escapeHTML(item.cloneCmd)}">Git clone 📋</button>`;
      }

      card.innerHTML = `
        <div>
          <div class="card-header">
            <h2 class="card-title">${escapeHTML(item.title)}</h2>
            <span class="badge ${badgeClass}">${badgeText}</span>
          </div>
          <p class="card-description">${escapeHTML(item.description)}</p>
          ${reqsHTML}
          <div class="tags">${tagsHTML}</div>
        </div>
        <div class="card-actions">${actionsHTML}</div>`;

      grid.appendChild(card);
    });
  }

  grid.addEventListener('click', e => {
    const btn = e.target.closest('[data-clone]');
    if (btn) copyCloneCmd(btn.dataset.clone);
  });

  if (searchInput) searchInput.addEventListener('input', renderCards);

  filterPills.forEach(pill => {
    pill.addEventListener('click', () => {
      filterPills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      currentCategory = pill.dataset.filter;
      renderCards();
    });
  });
});
