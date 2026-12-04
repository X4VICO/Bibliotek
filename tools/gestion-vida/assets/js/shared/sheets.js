// Cómo se escribe cada app en hojas de Excel. Lo usan las propias apps al guardar
// y el hub para la copia de seguridad completa (las cuatro apps en un solo archivo).
const GV_SHEETS = (() => {

  function garaje(gastos, vehiculos) {
    const gastosHeaders = ['Vehículo', 'Categoría', 'Descripción', 'Coste (€)', 'Fecha inicio', 'Fecha final', 'Kilometraje', 'Proveedor / Link', 'Notas'];
    const gastosRows = (gastos || []).map(g => ({
      'Vehículo': g.vehiculo, 'Categoría': g.categoria, 'Descripción': g.descripcion,
      'Coste (€)': g.coste, 'Fecha inicio': g.fechaInicio, 'Fecha final': g.fechaFinal,
      'Kilometraje': g.kilometraje, 'Proveedor / Link': g.proveedor, 'Notas': g.notas
    }));
    const vehHeaders = ['Vehículo', 'Marca / Modelo', 'Matrícula', 'Neumáticos', 'Batería', 'Aceite', 'Fecha alta', 'Color', 'Notas'];
    const vehRows = (vehiculos || []).map(v => ({
      'Vehículo': v.nombre, 'Marca / Modelo': v.marcaModelo, 'Matrícula': v.matricula,
      'Neumáticos': v.neumaticos, 'Batería': v.bateria, 'Aceite': v.aceite, 'Fecha alta': v.fechaAlta,
      'Color': v.color, 'Notas': v.notas
    }));
    return { gastosHeaders, gastosRows, vehHeaders, vehRows };
  }

  function inventario(items) {
    const headers = ['Categoría', 'Artículo', 'Marca / Modelo', 'Fecha compra', 'Precio (€)', 'Vendedor / Tienda', 'Garantía (meses)', 'Estado', 'Fecha baja', 'Observaciones'];
    const rows = (items || []).map(i => ({
      'Categoría': i.categoria, 'Artículo': i.articulo, 'Marca / Modelo': i.marcaModelo,
      'Fecha compra': i.fechaCompra, 'Precio (€)': i.precio, 'Vendedor / Tienda': i.vendedor,
      'Garantía (meses)': i.garantiaMeses, 'Estado': i.estado === 'baja' ? 'De baja' : 'Activo',
      'Fecha baja': i.fechaBaja, 'Observaciones': i.observaciones
    }));
    return { headers, rows };
  }

  function deudas(items) {
    const headers = ['Asunto', 'Persona', 'Dirección', 'Cantidad (€)', 'Fecha inicio', 'Fecha límite', 'Pagado', 'Fecha pago', 'Notas'];
    const rows = (items || []).map(i => ({
      'Asunto': i.asunto, 'Persona': i.persona, 'Dirección': i.direccion === 'yo_debo' ? 'Yo debo' : 'Me deben',
      'Cantidad (€)': i.cantidad, 'Fecha inicio': i.fechaInicio, 'Fecha límite': i.fechaLimite,
      'Pagado': i.estado === 'pagado' ? 'TRUE' : 'FALSE', 'Fecha pago': i.fechaPago, 'Notas': i.notas
    }));
    return { headers, rows };
  }

  function laboral(items) {
    const headers = ['Empresa', 'Puesto', 'Fecha inicio', 'Fecha final', 'Tipo de contrato', 'Modalidad', 'Notas'];
    const rows = (items || []).map(i => ({
      'Empresa': i.empresa, 'Puesto': i.puesto, 'Fecha inicio': i.fechaInicio, 'Fecha final': i.fechaFin,
      'Tipo de contrato': i.tipoContrato, 'Modalidad': i.modalidad, 'Notas': i.notas
    }));
    return { headers, rows };
  }

  // Todas las hojas a partir de lo guardado en el navegador (localStorage).
  function allFromStore() {
    const g = garaje(GV_STORE.get('gv_garaje_gastos', []), GV_STORE.get('gv_garaje_vehiculos', []));
    const inv = inventario(GV_STORE.get('gv_inventario_items', []));
    const deu = deudas(GV_STORE.get('gv_deudas_items', []));
    const lab = laboral(GV_STORE.get('gv_laboral_items', []));
    const sheets = [
      { name: 'Garaje - Gastos', rows: gvRowsOrHeader(g.gastosRows, g.gastosHeaders) },
      { name: 'Garaje - Vehículos', rows: gvRowsOrHeader(g.vehRows, g.vehHeaders) },
      { name: 'Inventario', rows: gvRowsOrHeader(inv.rows, inv.headers) },
      { name: 'Deudas', rows: gvRowsOrHeader(deu.rows, deu.headers) },
      { name: 'Vida Laboral', rows: gvRowsOrHeader(lab.rows, lab.headers) }
    ];
    const total = g.gastosRows.length + g.vehRows.length + inv.rows.length + deu.rows.length + lab.rows.length;
    return { sheets, total };
  }

  return { garaje, inventario, deudas, laboral, allFromStore };
})();
