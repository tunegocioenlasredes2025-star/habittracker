/* ============================================================
   HÁBITOS — crear, editar, eliminar
   ============================================================ */

(async function () {
  await Store.init();
  const user = await App.requireUser();
  if (!user) return;
  App.mountNav('habitos');

  const av = document.getElementById('avatar');
  av.textContent = App.iniciales(user.nombre);
  av.style.background = user.color;
  av.addEventListener('click', () => { App.clearUser(); location.href = 'index.html'; });

  const content = document.getElementById('content');
  const hoy = App.todayISO();
  let filtro = 'Todas';
  let colorSel = window.COLORES[0];

  // Selector de categoría
  const sel = document.getElementById('f-categoria');
  sel.innerHTML = window.CATEGORIAS.map(c => `<option value="${c.nombre}">${c.icon} ${c.nombre}</option>`).join('');

  // Swatches de color
  const swWrap = document.getElementById('f-colores');
  function renderSwatches() {
    swWrap.innerHTML = window.COLORES.map(c =>
      `<div class="swatch ${c === colorSel ? 'sel' : ''}" data-c="${c}" style="background:${c}"></div>`).join('');
    swWrap.querySelectorAll('.swatch').forEach(s =>
      s.addEventListener('click', () => { colorSel = s.dataset.c; renderSwatches(); }));
  }

  // Filtros por categoría (segmented)
  function renderFiltros(habitos) {
    const cats = ['Todas', ...new Set(habitos.map(h => h.categoria))];
    const f = document.getElementById('filtros');
    f.innerHTML = cats.map(c => `<button class="${c === filtro ? 'active' : ''}" data-c="${c}">${c}</button>`).join('');
    f.querySelectorAll('button').forEach(b =>
      b.addEventListener('click', () => { filtro = b.dataset.c; render(); }));
  }

  async function render() {
    const habitos = await Store.getHabitos(user.id);
    renderFiltros(habitos);

    if (habitos.length === 0) {
      content.innerHTML = `<div class="empty card"><div class="em-ico">📋</div>
        <h3>Sin hábitos todavía</h3>
        <p class="muted small" style="margin-top:8px;">Tocá el botón <b>+</b> para crear el primero.</p></div>`;
      return;
    }

    const registros = await Store.getRegistros(user.id, App.addDays(hoy, -400), hoy);
    const visibles = habitos.filter(h => filtro === 'Todas' || h.categoria === filtro);

    content.innerHTML = visibles.map(h => {
      const regsH = registros.filter(r => r.habito_id === h.id);
      const rh = App.rachaHabito(regsH, hoy);
      const totalCumplidos = regsH.filter(r => r.estado === 'completado' || r.estado === 'parcial').length;
      return `
        <div class="habit fade-up" data-id="${h.id}">
          <span class="dot" style="background:${h.color}"></span>
          <div class="h-main">
            <div class="h-name">${App.esc(h.nombre)}</div>
            <div class="h-meta">
              <span class="cat-chip">${window.catIcon(h.categoria)} ${App.esc(h.categoria)}</span>
              <span>🔥 ${rh.actual} · ✓ ${totalCumplidos}</span>
            </div>
          </div>
          <button class="icon-btn" data-edit="${h.id}">✎</button>
        </div>`;
    }).join('');

    content.querySelectorAll('[data-edit]').forEach(b =>
      b.addEventListener('click', () => openModal(habitos.find(h => h.id === b.dataset.edit))));
  }

  /* ----- Modal ----- */
  const overlay = document.getElementById('overlay');
  const form = document.getElementById('habit-form');
  const delBtn = document.getElementById('f-delete');

  function openModal(habito) {
    form.reset();
    if (habito) {
      document.getElementById('modal-title').textContent = 'Editar hábito';
      document.getElementById('f-id').value = habito.id;
      document.getElementById('f-nombre').value = habito.nombre;
      document.getElementById('f-categoria').value = habito.categoria;
      document.getElementById('f-desc').value = habito.descripcion || '';
      colorSel = habito.color || window.COLORES[0];
      delBtn.style.display = 'block';
    } else {
      document.getElementById('modal-title').textContent = 'Nuevo hábito';
      document.getElementById('f-id').value = '';
      colorSel = window.COLORES[0];
      delBtn.style.display = 'none';
    }
    renderSwatches();
    overlay.classList.add('open');
  }
  function closeModal() { overlay.classList.remove('open'); }

  document.getElementById('fab').addEventListener('click', () => openModal(null));
  document.getElementById('close-modal').addEventListener('click', closeModal);
  overlay.addEventListener('click', e => { if (e.target === overlay) closeModal(); });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const id = document.getElementById('f-id').value;
    const datos = {
      nombre: document.getElementById('f-nombre').value.trim(),
      categoria: document.getElementById('f-categoria').value,
      descripcion: document.getElementById('f-desc').value.trim(),
      color: colorSel
    };
    if (!datos.nombre) return;
    if (id) {
      await Store.updateHabito(id, datos);
      App.toast('Hábito actualizado');
    } else {
      const habitos = await Store.getHabitos(user.id);
      await Store.addHabito({ ...datos, usuario_id: user.id, orden: habitos.length });
      App.toast('Hábito creado 🌱');
    }
    closeModal();
    render();
  });

  delBtn.addEventListener('click', async () => {
    const id = document.getElementById('f-id').value;
    if (!id) return;
    if (confirm('¿Eliminar este hábito? El historial se conserva.')) {
      await Store.deleteHabito(id);
      App.toast('Hábito eliminado');
      closeModal();
      render();
    }
  });

  render();
})();
