/* ============================================================
   APP — utilidades compartidas, sesión, navegación, cálculos
   ============================================================ */

const App = {
  /* ---------- Sesión (usuario seleccionado) ---------- */
  USER_KEY: 'habit_tracker_user',

  getUserId() { return localStorage.getItem(this.USER_KEY); },
  setUserId(id) { localStorage.setItem(this.USER_KEY, id); },
  clearUser() { localStorage.removeItem(this.USER_KEY); },

  async requireUser() {
    const id = this.getUserId();
    if (!id) { location.href = 'index.html'; return null; }
    const users = await Store.getUsuarios();
    const u = users.find(x => x.id === id);
    if (!u) { this.clearUser(); location.href = 'index.html'; return null; }
    this.user = u;
    return u;
  },

  /* ---------- Fechas ---------- */
  todayISO() {
    const d = new Date();
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  },
  iso(date) {
    return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  },
  addDays(iso, n) {
    const d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + n); return this.iso(d);
  },
  fmtLargo(iso) {
    const d = new Date(iso + 'T00:00:00');
    const dias = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
    const meses = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
    return `${dias[d.getDay()]} ${d.getDate()} de ${meses[d.getMonth()]}`;
  },
  fmtCorto(iso) {
    const d = new Date(iso + 'T00:00:00');
    return d.toLocaleDateString('es-AR', { day: '2-digit', month: 'short' });
  },
  saludo() {
    const h = new Date().getHours();
    if (h < 6) return 'Buenas noches';
    if (h < 13) return 'Buen día';
    if (h < 20) return 'Buenas tardes';
    return 'Buenas noches';
  },

  /* ---------- Peso por estado ---------- */
  peso(estado) {
    if (estado === 'completado') return 1;
    if (estado === 'parcial') return 0.5;
    return 0;
  },

  /* ---------- Cálculo: cumplimiento de un día ---------- */
  // regs: registros de ESE día. total: nº de hábitos activos.
  cumplimientoDia(regs, total) {
    if (!total) return { pct: 0, completados: 0, parciales: 0, suma: 0, total: 0 };
    let completados = 0, parciales = 0, suma = 0;
    regs.forEach(r => {
      if (r.estado === 'completado') { completados++; suma += 1; }
      else if (r.estado === 'parcial') { parciales++; suma += 0.5; }
    });
    return { pct: Math.round((suma / total) * 100), completados, parciales, suma, total };
  },

  /* ---------- Serie diaria de cumplimiento ---------- */
  // Devuelve mapa fechaISO -> { pct, suma, total } para el rango.
  serieDiaria(habitos, registros, desdeISO, hastaISO) {
    const total = habitos.length;
    const porFecha = {};
    registros.forEach(r => {
      (porFecha[r.fecha] = porFecha[r.fecha] || []).push(r);
    });
    const out = {};
    let cur = desdeISO;
    while (cur <= hastaISO) {
      const regs = porFecha[cur] || [];
      out[cur] = this.cumplimientoDia(regs, total);
      cur = this.addDays(cur, 1);
    }
    return out;
  },

  /* ---------- Racha global ---------- */
  // Cuenta días consecutivos (terminando hoy) con pct >= umbral.
  rachaGlobal(serie, hastaISO, umbral) {
    umbral = (umbral != null ? umbral : window.UMBRAL_RACHA) * 100;
    let actual = 0, mejor = 0, run = 0;
    const fechas = Object.keys(serie).sort();
    fechas.forEach(f => {
      if (serie[f].pct >= umbral) { run++; mejor = Math.max(mejor, run); }
      else run = 0;
    });
    // racha actual: desde hoy hacia atrás
    let cur = hastaISO;
    while (serie[cur] && serie[cur].pct >= umbral) { actual++; cur = this.addDays(cur, -1); }
    return { actual, mejor };
  },

  /* ---------- Racha por hábito ---------- */
  // registros del hábito (todas las fechas), considera completado o parcial como "cumplido".
  rachaHabito(regsHabito, hastaISO) {
    const set = {};
    regsHabito.forEach(r => { if (r.estado === 'completado' || r.estado === 'parcial') set[r.fecha] = true; });
    let actual = 0, cur = hastaISO;
    while (set[cur]) { actual++; cur = this.addDays(cur, -1); }
    // mejor racha histórica
    const fechas = Object.keys(set).sort();
    let mejor = 0, run = 0, prev = null;
    fechas.forEach(f => {
      if (prev && this.addDays(prev, 1) === f) run++;
      else run = 1;
      mejor = Math.max(mejor, run); prev = f;
    });
    return { actual, mejor };
  },

  /* ---------- Anillo SVG de progreso ---------- */
  ringSVG(pct, size, stroke) {
    size = size || 116; stroke = stroke || 11;
    const r = (size - stroke) / 2;
    const c = 2 * Math.PI * r;
    const off = c * (1 - Math.min(pct, 100) / 100);
    const col = pct >= 80 ? 'var(--accent)' : pct >= 50 ? 'var(--secondary)' : 'var(--warn)';
    return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="var(--bg-2)" stroke-width="${stroke}"/>
      <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${col}" stroke-width="${stroke}"
        stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}"
        style="transition: stroke-dashoffset .7s cubic-bezier(.22,1,.36,1)"/>
    </svg>`;
  },

  /* ---------- Iniciales para avatar ---------- */
  iniciales(nombre) {
    return nombre.split(' ').map(p => p[0]).slice(0, 2).join('').toUpperCase();
  },

  /* ---------- Navegación inferior ---------- */
  navHTML(active) {
    const items = [
      { id: 'dashboard',     label: 'Inicio',  href: 'dashboard.html',     icon: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10' },
      { id: 'habitos',       label: 'Hábitos', href: 'habitos.html',       icon: 'M9 11l3 3L22 4M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11' },
      { id: 'estadisticas',  label: 'Stats',   href: 'estadisticas.html',  icon: 'M3 3v18h18M7 14l4-4 3 3 5-6' },
      { id: 'diario',        label: 'Diario',  href: 'diario.html',        icon: 'M4 19.5A2.5 2.5 0 016.5 17H20M4 4.5A2.5 2.5 0 016.5 2H20v20H6.5A2.5 2.5 0 014 19.5z' },
      { id: 'configuracion', label: 'Ajustes', href: 'configuracion.html', icon: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06A1.65 1.65 0 004.6 15a1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06A1.65 1.65 0 009 4.6a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z' }
    ];
    return `<nav class="nav"><div class="nav-inner">${items.map(it => `
      <a href="${it.href}" class="${it.id === active ? 'active' : ''}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${it.icon}"/></svg>
        <span>${it.label}</span>
      </a>`).join('')}</div></nav>`;
  },

  mountNav(active) {
    document.body.insertAdjacentHTML('beforeend', this.navHTML(active));
  },

  /* ---------- Toast ---------- */
  toast(msg) {
    let t = document.querySelector('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(this._tt);
    this._tt = setTimeout(() => t.classList.remove('show'), 2200);
  },

  /* ---------- Escape HTML ---------- */
  esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
};

window.App = App;
