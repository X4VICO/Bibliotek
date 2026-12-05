// Import / export de Excel y CSV, común a toda la suite. Usa SheetJS (window.XLSX).
const GV_IO = (() => {

  // Lee un libro. Las celdas se leen "en crudo": las fechas de Excel llegan como su
  // número de serie y excelDateToISO las convierte sin depender del formato de
  // visualización ni de la zona horaria. En CSV no se interpreta nada (un
  // "03/04/2024" se queda como texto y se lee como día/mes, no como mes/día).
  function readWorkbook(data, filename) {
    const isCsv = /\.csv$/i.test(filename || '');
    return XLSX.read(data, { type: 'array', cellDates: false, raw: isCsv });
  }

  function readWorkbookFromFile(file) {
    return file.arrayBuffer().then(buf => readWorkbook(buf, file.name));
  }

  // Busca la primera hoja cuyo nombre contenga alguno de los "candidates" (case-insensitive).
  // Si no hay coincidencia, usa la primera hoja del libro.
  function findSheet(workbook, candidates) {
    const match = workbook.SheetNames.find(name =>
      candidates.some(c => name.toLowerCase().includes(c.toLowerCase()))
    );
    const name = match || workbook.SheetNames[0];
    return { name, sheet: workbook.Sheets[name] };
  }

  function sheetToRows(sheet) {
    if (!sheet) return [];
    return XLSX.utils.sheet_to_json(sheet, { defval: '', raw: true });
  }

  const p2 = n => String(n).padStart(2, '0');
  function validYMD(y, m, d) {
    const dt = new Date(y, m - 1, d);
    return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
  }

  // Número de serie de Excel, Date, "aaaa-mm-dd", "dd/mm/aaaa" o "dd/mm/aa" -> "aaaa-mm-dd" ('' si no es fecha).
  function excelDateToISO(value) {
    if (value === '' || value === null || value === undefined) return '';
    if (typeof value === 'number') {
      const c = XLSX.SSF.parse_date_code(value);
      return c && c.y > 1900 ? `${c.y}-${p2(c.m)}-${p2(c.d)}` : '';
    }
    if (value instanceof Date && !isNaN(value)) {
      return `${value.getFullYear()}-${p2(value.getMonth() + 1)}-${p2(value.getDate())}`;
    }
    const s = String(value).trim();
    let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
    if (m && validYMD(+m[1], +m[2], +m[3])) return `${m[1]}-${p2(m[2])}-${p2(m[3])}`;
    m = /^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2}|\d{4})$/.exec(s);
    if (m) {
      const y = m[3].length === 2 ? 2000 + +m[3] : +m[3];
      if (validYMD(y, +m[2], +m[1])) return `${y}-${p2(m[2])}-${p2(m[1])}`;
    }
    return '';
  }

  // Acepta números y texto en formato español o inglés: "1.234,56", "1234.56", "48 €".
  function toNumber(value) {
    if (value === '' || value === null || value === undefined) return null;
    if (typeof value === 'number') return isFinite(value) ? value : null;
    let s = String(value).replace(/[€\s ]/g, '');
    if (!s) return null;
    const lastComma = s.lastIndexOf(','), lastDot = s.lastIndexOf('.');
    if (lastComma > -1 && lastDot > -1) {
      // el separador que aparece el último es el decimal
      s = lastComma > lastDot ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    } else if (lastComma > -1) {
      s = s.replace(',', '.');
    } else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) {
      s = s.replace(/\./g, '');          // "1.234" = mil doscientos treinta y cuatro
    }
    const n = parseFloat(s);
    return isNaN(n) ? null : n;
  }

  function sheetFromRows(rows) {
    const ws = XLSX.utils.json_to_sheet(rows);
    const cols = Object.keys(rows[0] || {});
    ws['!cols'] = cols.map(c => ({ wch: Math.max(12, c.length + 2) }));
    return ws;
  }

  // sheets: [{ name, rows: [obj, obj...] }] -> objeto Workbook de SheetJS (sin descargar)
  function buildWorkbook(sheets) {
    const wb = XLSX.utils.book_new();
    sheets.forEach(s => XLSX.utils.book_append_sheet(wb, sheetFromRows(s.rows), s.name.substring(0, 31)));
    return wb;
  }

  function workbookToArrayBuffer(wb) {
    return XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
  }

  function downloadWorkbook(sheets, filename) {
    XLSX.writeFile(buildWorkbook(sheets), filename);
  }

  // Descarga un Blob. La URL se libera un poco después: si se libera en el mismo
  // instante, Firefox puede cancelar la descarga.
  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  function downloadCSV(rows, filename) {
    const csv = XLSX.utils.sheet_to_csv(XLSX.utils.json_to_sheet(rows));
    downloadBlob(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' }), filename);
  }

  // Lee el contenido actual de un FileSystemFileHandle como Workbook (o null si no existe / está vacío / no se puede leer).
  async function readWorkbookFromHandle(handle) {
    if (!handle) return null;
    try {
      const file = await handle.getFile();
      if (!file || file.size === 0) return null;
      return readWorkbook(await file.arrayBuffer(), file.name);
    } catch (e) {
      return null;
    }
  }

  // Reconstruye un Workbook conservando TODAS las hojas de "existingWb" salvo las que
  // pertenecen a esta app (ownSheetNames), y añade las hojas nuevas en su lugar.
  // Así, guardar desde una app nunca borra las hojas de las demás en un Excel compartido.
  function mergeAndBuildWorkbook(existingWb, ownSheetNames, newSheets) {
    const wb = XLSX.utils.book_new();
    if (existingWb) {
      existingWb.SheetNames.forEach(name => {
        if (!ownSheetNames.includes(name)) {
          XLSX.utils.book_append_sheet(wb, existingWb.Sheets[name], name.substring(0, 31));
        }
      });
    }
    newSheets.forEach(s => XLSX.utils.book_append_sheet(wb, sheetFromRows(s.rows), s.name.substring(0, 31)));
    return wb;
  }

  return {
    readWorkbook, readWorkbookFromFile, findSheet, sheetToRows, excelDateToISO, toNumber,
    buildWorkbook, workbookToArrayBuffer, downloadWorkbook, downloadBlob, downloadCSV,
    readWorkbookFromHandle, mergeAndBuildWorkbook
  };
})();
