// Helpers comunes a las cuatro apps (antes estaban copiados en cada una).
// Fechas: la app guarda siempre texto ISO "aaaa-mm-dd" y trabaja en HORA LOCAL.
// (new Date().toISOString() da la fecha en UTC: entre las 00:00 y las 02:00 en
// España devolvía el día anterior.)

function gvHtmlEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
const gvAttrEsc = gvHtmlEsc;

// Solo deja pasar colores hexadecimales: el color de un vehículo viene del Excel
// y acaba dentro de un atributo style="...".
function gvSafeColor(c, fallback = '#00d084') {
  return /^#[0-9a-f]{3,8}$/i.test(String(c || '').trim()) ? String(c).trim() : fallback;
}

// ---------- fechas ----------
function gvToISO(d) {
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
function gvToday() { return gvToISO(new Date()); }
// "aaaa-mm-dd" -> Date a medianoche LOCAL (new Date("aaaa-mm-dd") la crea en UTC).
function gvParseISO(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
}
function gvAddMonths(iso, months) {
  const d = gvParseISO(iso);
  if (!d) return '';
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + Number(months));
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, last));   // 31 ene + 1 mes = 28/29 feb, no 3 mar
  return gvToISO(d);
}
function gvDaysDiff(fromISO, toISO) {
  const a = gvParseISO(fromISO), b = gvParseISO(toISO);
  if (!a || !b) return NaN;
  return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000);
}
function gvFormatDate(iso) {
  if (!iso) return '—';
  const [y, m, d] = String(iso).split('-');
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
}

// ---------- números ----------
function gvFormatMoney(n) {
  if (n === null || n === undefined || n === '') return '—';
  return Number(n).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
}
function gvRound2(n) { return Math.round((Number(n) + Number.EPSILON) * 100) / 100; }

// ---------- tablas / UI ----------
function gvRowsOrHeader(rows, headers) {
  if (rows.length) return rows;
  const o = {}; headers.forEach(h => o[h] = ''); return [o];
}
let gvToastTimer = null;
function gvToast(msg) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(gvToastTimer);
  gvToastTimer = setTimeout(() => t.classList.remove('show'), 1600);
}
function gvOpenModal(id) { document.getElementById(id).classList.add('open'); }
function gvCloseModal(id) { document.getElementById(id).classList.remove('open'); }
