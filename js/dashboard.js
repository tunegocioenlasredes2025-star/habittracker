/* ============================================================
   DASHBOARD — tablero principal del día
   ============================================================ */

(async function () {
  await Store.init();
  const user = await App.requireUser();
  if (!user) return;
  App.mountNav('dashboard');

  const hoy = App.todayISO();

  // Header
  document.getElementById('hi').textContent = `${App.saludo()}, ${user.nombre.split(' ')[0]}`;
  document.getElementById('date').textContent = App.fmtLargo(hoy);
  const av = document.getElementById('avatar');
  av.textContent = App.iniciales(user.nombre);
  av.style.background = user.color;
  av.addEventListener('click', () => { App.clearUser(); location.href = 'index.html'; });

  const content = document.getElementById('content');

  // Estado de toggles: completado -> parcial -> pendiente -> completado
  const next = { 'pendiente': 'completado', 'completado': 'parcial', 'parcial': 'pendiente' };
  const icono = { 'completado': '✓', 'parcial': '½', 'pendiente': '' };

  async function render() {
    const habitos = await Store.getHabitos(user.id);

    if (habitos.length === 0) {
      content.innerHTML = `
        <div class="empty card fade-up">
          <div class="em-ico">🌱</div>
          <h3>Todavía no tenés hábitos</h3>
          <p class="muted small" style="margin:8px 0 16px;">Creá tu primer hábito para empezar a construir disciplina.</p>
          <a class="btn" href="habitos.html">Crear hábito</a>
        </div>`;
      return;
    }

    // Registros: rango amplio para rachas (último año) + hoy
    const desde = App.addDays(hoy, -400);
    const registros = await Store.getRegistros(user.id, desde, hoy);
    const regHoy = registros.filter(r => r.fecha === hoy);
    const estadoDe = {};
    regHoy.forEach(r => estadoDe[r.habito_id] = r.estado);

    const cmp = App.cumplimientoDia(regHoy, habitos.length);
    const serie = App.serieDiaria(habitos, registros, desde, hoy);
    const racha = App.rachaGlobal(serie, hoy);

    const frase = window.fraseDelDia(hoy);
    const pendientes = habitos.length - cmp.completados - cmp.parciales;

    content.innerHTML = `
      <!-- HERO ring -->
      <div class="hero fade-up">
        <div class="ring-wrap">
          ${App.ringSVG(cmp.pct)}
          <div class="ring-label">
            <div>
              <div class="ring-pct">${cmp.pct}%</div>
              <div class="ring-sub">${cmp.completados + cmp.parciales}/${habitos.length} hábitos</div>
            </div>
          </div>
        </div>
        <div class="hero-meta">
          <div class="eyebrow">Cumplimiento de hoy</div>
          <div class="big" style="margin:4px 0 10px;">${mensajeDelDia(cmp.pct)}</div>
          <div class="bar-track"><div class="bar-fill" style="width:${cmp.pct}%"></div></div>
        </div>
      </div>

      <!-- Rachas -->
      <div class="grid-2 fade-up">
        <div class="stat ${racha.actual > 0 ? 'accent' : ''}">
          <div class="label">🔥 Racha actual</div>
          <div class="value">${racha.actual} <small>${racha.actual === 1 ? 'día' : 'días'}</small></div>
        </div>
        <div class="stat">
          <div class="label">🏆 Mejor racha</div>
          <div class="value">${racha.mejor} <small>${racha.mejor === 1 ? 'día' : 'días'}</small></div>
        </div>
      </div>

      <!-- Quote -->
      <div class="quote fade-up">
        <div class="mark">"</div>
        <p>${App.esc(frase.texto)}</p>
        <div class="by">— ${App.esc(frase.autor)}</div>
      </div>

      <!-- Mini stats -->
      <div class="grid-2 fade-up">
        <div class="stat"><div class="label">✅ Completados</div><div class="value" style="color:var(--accent)">${cmp.completados}</div></div>
        <div class="stat"><div class="label">⏳ Pendientes</div><div class="value" style="color:var(--text-2)">${pendientes}</div></div>
      </div>

      <!-- Lista de hábitos -->
      <div class="fade-up">
        <div class="card-title"><h2>Hábitos de hoy</h2><span class="badge gray">${habitos.length}</span></div>
        <div class="list" id="habit-list"></div>
      </div>
    `;

    const list = content.querySelector('#habit-list');
    list.innerHTML = habitos.map(h => {
      const est = estadoDe[h.id] || 'pendiente';
      const regsH = registros.filter(r => r.habito_id === h.id);
      const rh = App.rachaHabito(regsH, hoy);
      return `
        <div class="habit" data-id="${h.id}">
          <span class="dot" style="background:${h.color}"></span>
          <div class="h-main">
            <div class="h-name ${est === 'completado' ? 'done' : ''}">${App.esc(h.nombre)}</div>
            <div class="h-meta">
              <span class="cat-chip">${window.catIcon(h.categoria)} ${App.esc(h.categoria)}</span>
              ${rh.actual > 0 ? `<span class="streak-badge">🔥 ${rh.actual}</span>` : ''}
            </div>
          </div>
          <button class="check ${est}" data-id="${h.id}" data-estado="${est}">${icono[est]}</button>
        </div>`;
    }).join('');

    list.querySelectorAll('.check').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        const nuevo = next[btn.dataset.estado];
        btn.classList.add('pop');
        await Store.setRegistro(user.id, id, hoy, nuevo);
        if (nuevo === 'completado') App.toast('¡Hábito completado! 🔥');
        render();
      });
    });
  }

  function mensajeDelDia(pct) {
    if (pct === 100) return '¡Día perfecto! 🎉';
    if (pct >= 80) return '¡Excelente ritmo!';
    if (pct >= 50) return 'Vas bien, seguí así';
    if (pct > 0) return 'Buen comienzo, dale';
    return 'Empezá tu día';
  }

  render();
})();
