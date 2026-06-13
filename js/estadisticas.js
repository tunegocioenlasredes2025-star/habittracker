/* ============================================================
   ESTADÍSTICAS — dashboard analítico + calendario GitHub
   ============================================================ */

(async function () {
  await Store.init();
  const user = await App.requireUser();
  if (!user) return;
  App.mountNav('estadisticas');

  const av = document.getElementById('avatar');
  av.textContent = App.iniciales(user.nombre);
  av.style.background = user.color;
  av.addEventListener('click', () => { App.clearUser(); location.href = 'index.html'; });

  const content = document.getElementById('content');
  const hoy = App.todayISO();
  const desde = App.addDays(hoy, -364);

  const habitos = await Store.getHabitos(user.id);
  const registros = await Store.getRegistros(user.id, desde, hoy);

  if (habitos.length === 0) {
    content.innerHTML = `<div class="empty card"><div class="em-ico">📊</div>
      <h3>Sin datos todavía</h3>
      <p class="muted small" style="margin-top:8px;">Empezá a registrar hábitos para ver tus estadísticas.</p></div>`;
    return;
  }

  const serie = App.serieDiaria(habitos, registros, desde, hoy);
  const fechas = Object.keys(serie).sort();

  // ---- Promedios por ventana ----
  const promVentana = (n) => {
    const ult = fechas.slice(-n);
    if (!ult.length) return 0;
    return Math.round(ult.reduce((s, f) => s + serie[f].pct, 0) / ult.length);
  };
  const semanal = promVentana(7);
  const mensual = promVentana(30);
  const anual = promVentana(365);

  // promedio general (desde el primer registro)
  const primerReg = registros.length ? registros.map(r => r.fecha).sort()[0] : hoy;
  const tracked = fechas.filter(f => f >= primerReg);
  const promGeneral = tracked.length ? Math.round(tracked.reduce((s, f) => s + serie[f].pct, 0) / tracked.length) : 0;

  // ---- Mejor semana / mes (rolling) ----
  const mejorRolling = (n) => {
    let best = 0, bestEnd = null;
    for (let i = 0; i + n <= fechas.length; i++) {
      const win = fechas.slice(i, i + n);
      const avg = win.reduce((s, f) => s + serie[f].pct, 0) / n;
      if (avg > best) { best = avg; bestEnd = win[win.length - 1]; }
    }
    return { pct: Math.round(best), fin: bestEnd };
  };
  const mejorSemana = mejorRolling(7);
  const mejorMes = mejorRolling(30);

  // ---- Hábito más / menos cumplido ----
  const porHabito = habitos.map(h => {
    const regsH = registros.filter(r => r.habito_id === h.id);
    const suma = regsH.reduce((s, r) => s + App.peso(r.estado), 0);
    const diasTrack = tracked.length || 1;
    return { h, suma, ratio: Math.round((suma / diasTrack) * 100), rachas: App.rachaHabito(regsH, hoy) };
  }).sort((a, b) => b.ratio - a.ratio);
  const masCumplido = porHabito[0];
  const menosCumplido = porHabito[porHabito.length - 1];

  // ================= RENDER =================
  content.innerHTML = `
    <!-- KPIs principales -->
    <div class="grid-2 fade-up">
      <div class="stat accent"><div class="label">📅 Esta semana</div><div class="value">${semanal}<small>%</small></div></div>
      <div class="stat"><div class="label">🗓️ Este mes</div><div class="value">${mensual}<small>%</small></div></div>
      <div class="stat"><div class="label">📆 Este año</div><div class="value">${anual}<small>%</small></div></div>
      <div class="stat"><div class="label">⭐ Promedio gral.</div><div class="value">${promGeneral}<small>%</small></div></div>
    </div>

    <!-- Gráfico evolución -->
    <div class="card fade-up">
      <div class="card-title"><h2>Evolución</h2></div>
      <div class="seg" id="range-seg" style="margin-bottom:14px;">
        <button data-n="7" class="active">7 días</button>
        <button data-n="30">30 días</button>
        <button data-n="90">90 días</button>
        <button data-n="365">Año</button>
      </div>
      <div style="position:relative; height:200px;"><canvas id="chart-evo"></canvas></div>
    </div>

    <!-- Récords -->
    <div class="grid-2 fade-up">
      <div class="stat"><div class="label">🥇 Mejor semana</div><div class="value">${mejorSemana.pct}<small>%</small></div>
        <div class="tiny muted-2" style="margin-top:2px;">${mejorSemana.fin ? 'al ' + App.fmtCorto(mejorSemana.fin) : '—'}</div></div>
      <div class="stat"><div class="label">🏅 Mejor mes</div><div class="value">${mejorMes.pct}<small>%</small></div>
        <div class="tiny muted-2" style="margin-top:2px;">${mejorMes.fin ? 'al ' + App.fmtCorto(mejorMes.fin) : '—'}</div></div>
    </div>

    <!-- Mejor / peor hábito -->
    <div class="card fade-up">
      <div class="card-title"><h2>Por hábito</h2></div>
      <div class="row between" style="margin-bottom:6px;">
        <div class="row"><span class="dot" style="width:10px;height:10px;border-radius:50%;background:${masCumplido.h.color}"></span>
          <div><div style="font-weight:650; font-size:.9rem;">${App.esc(masCumplido.h.nombre)}</div><div class="tiny muted">Más constante</div></div></div>
        <span class="badge green">${masCumplido.ratio}%</span>
      </div>
      <hr class="divider"/>
      <div class="row between">
        <div class="row"><span class="dot" style="width:10px;height:10px;border-radius:50%;background:${menosCumplido.h.color}"></span>
          <div><div style="font-weight:650; font-size:.9rem;">${App.esc(menosCumplido.h.nombre)}</div><div class="tiny muted">A reforzar</div></div></div>
        <span class="badge gray">${menosCumplido.ratio}%</span>
      </div>
    </div>

    <!-- Ranking de hábitos (barras) -->
    <div class="card fade-up">
      <div class="card-title"><h2>Ranking de constancia</h2></div>
      <div class="list">
        ${porHabito.map(p => `
          <div>
            <div class="between" style="margin-bottom:5px;">
              <span class="small" style="font-weight:600;">${App.esc(p.h.nombre)}</span>
              <span class="tiny muted">${p.ratio}%</span>
            </div>
            <div class="bar-track"><div class="bar-fill" style="width:${p.ratio}%; background:${p.h.color}"></div></div>
          </div>`).join('')}
      </div>
    </div>

    <!-- Calendario tipo GitHub -->
    <div class="card fade-up">
      <div class="card-title"><h2>Año de actividad</h2></div>
      <div class="cal-scroll"><div class="cal-grid" id="cal"></div></div>
      <div class="cal-legend">
        <span>Menos</span>
        <span class="cal-cell heat-0"></span><span class="cal-cell heat-1"></span>
        <span class="cal-cell heat-2"></span><span class="cal-cell heat-3"></span>
        <span class="cal-cell heat-4"></span>
        <span>Más</span>
      </div>
    </div>
  `;

  // ---- Calendario GitHub ----
  function heat(pct) {
    if (pct <= 0) return 0;
    if (pct < 35) return 1;
    if (pct < 60) return 2;
    if (pct < 85) return 3;
    return 4;
  }
  const cal = document.getElementById('cal');
  // alinear inicio al domingo previo para grilla de 7 filas
  let start = desde;
  const dow = new Date(start + 'T00:00:00').getDay();
  start = App.addDays(start, -dow);
  let cells = '';
  let cur = start;
  while (cur <= hoy) {
    const s = serie[cur];
    const lvl = s ? heat(s.pct) : 0;
    const title = `${App.fmtCorto(cur)}: ${s ? s.pct : 0}%`;
    cells += `<span class="cal-cell heat-${lvl}" title="${title}"></span>`;
    cur = App.addDays(cur, 1);
  }
  cal.innerHTML = cells;

  // ---- Chart.js evolución ----
  Chart.defaults.color = '#94a3b8';
  Chart.defaults.font.family = 'Inter, sans-serif';
  let chart = null;

  function drawChart(n) {
    const ult = fechas.slice(-n);
    let labels, valores;
    if (n <= 90) {
      labels = ult.map(f => App.fmtCorto(f));
      valores = ult.map(f => serie[f].pct);
    } else {
      // agregación semanal para el año
      const semanas = [];
      for (let i = 0; i < ult.length; i += 7) {
        const win = ult.slice(i, i + 7);
        semanas.push({ label: App.fmtCorto(win[0]), val: Math.round(win.reduce((s, f) => s + serie[f].pct, 0) / win.length) });
      }
      labels = semanas.map(s => s.label);
      valores = semanas.map(s => s.val);
    }

    const ctx = document.getElementById('chart-evo');
    const grad = ctx.getContext('2d').createLinearGradient(0, 0, 0, 200);
    grad.addColorStop(0, 'rgba(34,197,94,0.35)');
    grad.addColorStop(1, 'rgba(34,197,94,0)');

    if (chart) chart.destroy();
    chart = new Chart(ctx, {
      type: 'line',
      data: { labels, datasets: [{
        data: valores, borderColor: '#22c55e', backgroundColor: grad,
        borderWidth: 2.5, fill: true, tension: 0.35,
        pointRadius: n <= 30 ? 3 : 0, pointBackgroundColor: '#22c55e',
        pointHoverRadius: 5
      }]},
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false },
          tooltip: { callbacks: { label: c => c.parsed.y + '% de cumplimiento' } } },
        scales: {
          y: { min: 0, max: 100, ticks: { stepSize: 25, callback: v => v + '%' },
               grid: { color: 'rgba(148,163,184,0.08)' } },
          x: { grid: { display: false }, ticks: { maxTicksLimit: 7, maxRotation: 0 } }
        }
      }
    });
  }

  document.querySelectorAll('#range-seg button').forEach(b =>
    b.addEventListener('click', () => {
      document.querySelectorAll('#range-seg button').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      drawChart(+b.dataset.n);
    }));

  drawChart(7);
})();
