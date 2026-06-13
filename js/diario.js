/* ============================================================
   DIARIO — reflexión diaria (qué salió bien/mal, aprendizajes)
   ============================================================ */

(async function () {
  await Store.init();
  const user = await App.requireUser();
  if (!user) return;
  App.mountNav('diario');

  const av = document.getElementById('avatar');
  av.textContent = App.iniciales(user.nombre);
  av.style.background = user.color;
  av.addEventListener('click', () => { App.clearUser(); location.href = 'index.html'; });

  const hoy = App.todayISO();
  const fechaInput = document.getElementById('fecha');
  fechaInput.value = hoy;
  fechaInput.max = hoy;

  const campos = ['bien', 'mal', 'aprendi', 'mejorar', 'libre'];
  const $ = id => document.getElementById(id);

  async function cargar(fecha) {
    const nota = await Store.getNota(user.id, fecha);
    campos.forEach(c => $(c).value = nota ? (nota[c] || '') : '');
  }

  async function renderHistorial() {
    const notas = await Store.getNotas(user.id);
    const cont = document.getElementById('historial');
    if (!notas.length) {
      cont.innerHTML = `<div class="empty"><div class="em-ico">📓</div><p class="muted small">Todavía no escribiste ninguna entrada.</p></div>`;
      return;
    }
    cont.innerHTML = notas.map(n => {
      const resumen = (n.bien || n.libre || n.aprendi || n.mejorar || n.mal || '').slice(0, 90);
      return `
        <div class="habit fade-up" data-fecha="${n.fecha}">
          <div class="h-main">
            <div class="h-name" style="font-size:.88rem;">${App.fmtLargo(n.fecha)}</div>
            <div class="h-meta"><span class="muted">${App.esc(resumen) || 'Sin texto'}${resumen.length >= 90 ? '…' : ''}</span></div>
          </div>
          <button class="icon-btn" data-open="${n.fecha}">›</button>
        </div>`;
    }).join('');
    cont.querySelectorAll('[data-open]').forEach(b =>
      b.addEventListener('click', () => {
        fechaInput.value = b.dataset.open;
        cargar(b.dataset.open);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }));
  }

  document.getElementById('nota-form').addEventListener('submit', async e => {
    e.preventDefault();
    const fecha = fechaInput.value || hoy;
    const datos = {};
    campos.forEach(c => datos[c] = $(c).value.trim());
    await Store.saveNota(user.id, fecha, datos);
    App.toast('Entrada guardada 📝');
    renderHistorial();
  });

  fechaInput.addEventListener('change', () => cargar(fechaInput.value));

  await cargar(hoy);
  renderHistorial();
})();
