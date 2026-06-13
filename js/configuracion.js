/* ============================================================
   CONFIGURACIÓN — usuario, conexión, datos
   ============================================================ */

(async function () {
  await Store.init();
  const user = await App.requireUser();
  if (!user) return;
  App.mountNav('configuracion');

  const av = document.getElementById('avatar');
  av.textContent = App.iniciales(user.nombre);
  av.style.background = user.color;
  av.addEventListener('click', () => { App.clearUser(); location.href = 'index.html'; });

  // Usuario activo
  document.getElementById('user-info').innerHTML = `
    <div class="avatar" style="background:${user.color}; cursor:default;">${App.iniciales(user.nombre)}</div>
    <div><div style="font-weight:700;">${App.esc(user.nombre)}</div><div class="tiny muted">Sesión activa</div></div>`;
  document.getElementById('switch').addEventListener('click', () => { App.clearUser(); location.href = 'index.html'; });

  // Conexión
  const esSB = Store.backend === 'supabase';
  const badge = document.getElementById('conn-badge');
  badge.textContent = esSB ? 'Supabase' : 'Local';
  badge.className = 'badge ' + (esSB ? 'green' : 'gray');
  document.getElementById('conn-text').textContent = esSB
    ? 'Tus datos se guardan en la nube y se sincronizan entre dispositivos.'
    : 'Estás en modo local: los datos viven en este navegador. Conectá Supabase para sincronizar.';
  if (!esSB) document.getElementById('sb-help').style.display = 'block';

  // Lista de usuarios
  async function renderUsers() {
    const users = await Store.getUsuarios();
    document.getElementById('users-list').innerHTML = users.map(u => `
      <div class="habit" data-id="${u.id}">
        <div class="avatar" style="width:34px;height:34px;font-size:.8rem;background:${u.color};cursor:default;">${App.iniciales(u.nombre)}</div>
        <div class="h-main"><div class="h-name" style="font-size:.9rem;">${App.esc(u.nombre)}</div></div>
        ${u.id === user.id ? '<span class="badge green">activo</span>' :
          `<button class="btn ghost sm" data-go="${u.id}">Entrar</button>`}
      </div>`).join('');
    document.querySelectorAll('[data-go]').forEach(b =>
      b.addEventListener('click', () => { App.setUserId(b.dataset.go); location.href = 'dashboard.html'; }));
  }

  document.getElementById('add-user').addEventListener('submit', async e => {
    e.preventDefault();
    const inp = document.getElementById('new-user');
    const nombre = inp.value.trim();
    if (!nombre) return;
    const color = window.COLORES[Math.floor(Math.random() * window.COLORES.length)];
    await Store.addUsuario(nombre, color);
    inp.value = '';
    App.toast('Usuario creado 🎉');
    renderUsers();
  });

  // Export
  document.getElementById('export').addEventListener('click', async () => {
    let data;
    if (Store.backend === 'local') {
      data = Store.exportarLocal();
    } else {
      // export desde Supabase del usuario activo
      const [habitos, registros, notas] = await Promise.all([
        Store.getHabitos(user.id),
        Store.getRegistros(user.id, '2000-01-01', App.todayISO()),
        Store.getNotas(user.id)
      ]);
      data = { usuario: user, habitos, registros, notas };
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `habit-tracker-backup-${App.todayISO()}.json`;
    a.click();
    App.toast('Copia descargada');
  });

  // Reset local
  document.getElementById('reset').addEventListener('click', () => {
    if (Store.backend !== 'local') { App.toast('No aplica con Supabase'); return; }
    if (confirm('¿Borrar TODOS los datos locales? Esta acción no se puede deshacer.')) {
      Store.resetLocal();
      App.clearUser();
      location.href = 'index.html';
    }
  });

  renderUsers();
})();
