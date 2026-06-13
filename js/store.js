/* ============================================================
   STORE — capa de datos unificada
   ------------------------------------------------------------
   Usa Supabase si window.SUPABASE_CONFIG está completo.
   Si no, cae automáticamente a localStorage (modo demo/local).
   Toda la app habla SOLO con este módulo (async/await).
   ============================================================ */

(function () {
  const cfg = window.SUPABASE_CONFIG || {};
  const USE_SB = !!(cfg.url && cfg.anonKey && window.supabase);

  let sb = null;
  if (USE_SB) {
    sb = window.supabase.createClient(cfg.url, cfg.anonKey);
  }

  const uid = () => (crypto.randomUUID ? crypto.randomUUID()
    : 'id-' + Date.now() + '-' + Math.random().toString(16).slice(2));

  /* ---------------- Backend localStorage ---------------- */
  const LS_KEY = 'habit_tracker_db_v1';
  const local = {
    read() {
      try { return JSON.parse(localStorage.getItem(LS_KEY)) || null; }
      catch { return null; }
    },
    write(db) { localStorage.setItem(LS_KEY, JSON.stringify(db)); },
    db() {
      let db = this.read();
      if (!db) { db = { usuarios: [], habitos: [], registros: [], notas: [], config: [] }; this.write(db); }
      return db;
    }
  };

  /* ---------------- API pública ---------------- */
  const Store = {
    backend: USE_SB ? 'supabase' : 'local',

    async init() {
      await this.ensureSeed();
    },

    /* ----- Usuarios ----- */
    async getUsuarios() {
      if (USE_SB) {
        const { data, error } = await sb.from('usuarios').select('*').order('created_at');
        if (error) throw error; return data;
      }
      return local.db().usuarios;
    },

    async ensureSeed() {
      const users = await this.getUsuarios();
      if (users.length === 0) {
        for (const u of window.USUARIOS_SEED) {
          await this.addUsuario(u.nombre, u.color);
        }
      }
      // Sembrar hábitos de Mateo si todavía no tiene ninguno
      const all = await this.getUsuarios();
      const mateo = all.find(u => u.nombre === 'Mateo');
      if (mateo) {
        const hs = await this.getHabitos(mateo.id);
        if (hs.length === 0) {
          let orden = 0;
          for (const h of window.HABITOS_MATEO) {
            await this.addHabito({ ...h, usuario_id: mateo.id, orden: orden++ });
          }
        }
      }
    },

    async addUsuario(nombre, color) {
      const rec = { id: uid(), nombre, color: color || '#22c55e', avatar: null, created_at: new Date().toISOString() };
      if (USE_SB) {
        const { data, error } = await sb.from('usuarios').insert({ nombre: rec.nombre, color: rec.color }).select().single();
        if (error) throw error; return data;
      }
      const db = local.db(); db.usuarios.push(rec); local.write(db); return rec;
    },

    /* ----- Hábitos ----- */
    async getHabitos(usuarioId) {
      if (USE_SB) {
        const { data, error } = await sb.from('habitos').select('*')
          .eq('usuario_id', usuarioId).eq('activo', true).order('orden');
        if (error) throw error; return data;
      }
      return local.db().habitos
        .filter(h => h.usuario_id === usuarioId && h.activo !== false)
        .sort((a, b) => (a.orden || 0) - (b.orden || 0));
    },

    async addHabito(h) {
      const rec = {
        id: uid(), usuario_id: h.usuario_id, nombre: h.nombre,
        categoria: h.categoria || 'Personal', descripcion: h.descripcion || '',
        color: h.color || '#22c55e', orden: h.orden || 0, activo: true,
        created_at: new Date().toISOString()
      };
      if (USE_SB) {
        const payload = { usuario_id: rec.usuario_id, nombre: rec.nombre, categoria: rec.categoria,
          descripcion: rec.descripcion, color: rec.color, orden: rec.orden, activo: true };
        const { data, error } = await sb.from('habitos').insert(payload).select().single();
        if (error) throw error; return data;
      }
      const db = local.db(); db.habitos.push(rec); local.write(db); return rec;
    },

    async updateHabito(id, changes) {
      if (USE_SB) {
        const { error } = await sb.from('habitos').update(changes).eq('id', id);
        if (error) throw error; return;
      }
      const db = local.db();
      const h = db.habitos.find(x => x.id === id);
      if (h) Object.assign(h, changes);
      local.write(db);
    },

    async deleteHabito(id) {
      // borrado lógico (preserva historial de registros)
      if (USE_SB) {
        const { error } = await sb.from('habitos').update({ activo: false }).eq('id', id);
        if (error) throw error; return;
      }
      const db = local.db();
      const h = db.habitos.find(x => x.id === id);
      if (h) h.activo = false;
      local.write(db);
    },

    /* ----- Registros (estado por día) ----- */
    // estados: 'completado' | 'parcial' | 'pendiente'
    async getRegistros(usuarioId, desdeISO, hastaISO) {
      if (USE_SB) {
        let q = sb.from('registros_habitos').select('*').eq('usuario_id', usuarioId);
        if (desdeISO) q = q.gte('fecha', desdeISO);
        if (hastaISO) q = q.lte('fecha', hastaISO);
        const { data, error } = await q;
        if (error) throw error; return data;
      }
      return local.db().registros.filter(r =>
        r.usuario_id === usuarioId &&
        (!desdeISO || r.fecha >= desdeISO) &&
        (!hastaISO || r.fecha <= hastaISO));
    },

    async getRegistrosFecha(usuarioId, fecha) {
      return this.getRegistros(usuarioId, fecha, fecha);
    },

    async setRegistro(usuarioId, habitoId, fecha, estado) {
      if (USE_SB) {
        if (estado === 'pendiente') {
          const { error } = await sb.from('registros_habitos').delete()
            .eq('habito_id', habitoId).eq('fecha', fecha);
          if (error) throw error; return;
        }
        const { error } = await sb.from('registros_habitos')
          .upsert({ usuario_id: usuarioId, habito_id: habitoId, fecha, estado },
                  { onConflict: 'habito_id,fecha' });
        if (error) throw error; return;
      }
      const db = local.db();
      const i = db.registros.findIndex(r => r.habito_id === habitoId && r.fecha === fecha);
      if (estado === 'pendiente') {
        if (i >= 0) db.registros.splice(i, 1);
      } else if (i >= 0) {
        db.registros[i].estado = estado;
      } else {
        db.registros.push({ id: uid(), usuario_id: usuarioId, habito_id: habitoId, fecha, estado, created_at: new Date().toISOString() });
      }
      local.write(db);
    },

    /* ----- Notas / Diario ----- */
    async getNota(usuarioId, fecha) {
      if (USE_SB) {
        const { data, error } = await sb.from('notas_diarias').select('*')
          .eq('usuario_id', usuarioId).eq('fecha', fecha).maybeSingle();
        if (error) throw error; return data;
      }
      return local.db().notas.find(n => n.usuario_id === usuarioId && n.fecha === fecha) || null;
    },

    async getNotas(usuarioId) {
      if (USE_SB) {
        const { data, error } = await sb.from('notas_diarias').select('*')
          .eq('usuario_id', usuarioId).order('fecha', { ascending: false });
        if (error) throw error; return data;
      }
      return local.db().notas.filter(n => n.usuario_id === usuarioId)
        .sort((a, b) => b.fecha.localeCompare(a.fecha));
    },

    async saveNota(usuarioId, fecha, campos) {
      const payload = { usuario_id: usuarioId, fecha,
        bien: campos.bien || '', mal: campos.mal || '',
        aprendi: campos.aprendi || '', mejorar: campos.mejorar || '',
        libre: campos.libre || '' };
      if (USE_SB) {
        const { error } = await sb.from('notas_diarias')
          .upsert(payload, { onConflict: 'usuario_id,fecha' });
        if (error) throw error; return;
      }
      const db = local.db();
      const i = db.notas.findIndex(n => n.usuario_id === usuarioId && n.fecha === fecha);
      if (i >= 0) Object.assign(db.notas[i], payload);
      else db.notas.push({ id: uid(), ...payload, created_at: new Date().toISOString() });
      local.write(db);
    },

    /* ----- Configuración (clave/valor por usuario) ----- */
    async getConfig(usuarioId, clave) {
      if (USE_SB) {
        const { data, error } = await sb.from('configuracion').select('*')
          .eq('usuario_id', usuarioId).eq('clave', clave).maybeSingle();
        if (error) throw error; return data ? data.valor : null;
      }
      const c = local.db().config.find(x => x.usuario_id === usuarioId && x.clave === clave);
      return c ? c.valor : null;
    },

    async setConfig(usuarioId, clave, valor) {
      if (USE_SB) {
        const { error } = await sb.from('configuracion')
          .upsert({ usuario_id: usuarioId, clave, valor }, { onConflict: 'usuario_id,clave' });
        if (error) throw error; return;
      }
      const db = local.db();
      const c = db.config.find(x => x.usuario_id === usuarioId && x.clave === clave);
      if (c) c.valor = valor;
      else db.config.push({ id: uid(), usuario_id: usuarioId, clave, valor });
      local.write(db);
    },

    /* ----- Export / Reset (sólo local) ----- */
    exportarLocal() { return local.read(); },
    resetLocal() { localStorage.removeItem(LS_KEY); }
  };

  window.Store = Store;
})();
