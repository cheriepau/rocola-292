// Rocola 292: capa de datos sobre Supabase.
// Expone window.R292.use('db' | 'user') con la misma forma que usa la app
// (doc(path).set/delete/onSnapshot y collection(name).onSnapshot).
// Todo vive en una sola tabla `docs` (col, id, data). Ver schema.sql.
(function () {
  const cfg = window.R292_CONFIG || {};
  const ready = !!(cfg.url && cfg.key && !/^TU_/.test(cfg.url) && !/^TU_/.test(cfg.key) && window.supabase);
  const sb = ready ? window.supabase.createClient(cfg.url, cfg.key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' }
  }) : null;

  const subs = {}, cache = {}, loading = {};
  function emit(col) { (subs[col] || []).forEach(f => { try { f(cache[col]) } catch (e) { console.error(e) } }) }
  async function load(col) {
    if (loading[col]) return loading[col];
    loading[col] = (async () => {
      try {
        const { data, error } = await sb.from('docs').select('id,data').eq('col', col);
        if (error) throw error;
        cache[col] = data || []; emit(col);
      } finally { loading[col] = null }
    })();
    return loading[col];
  }
  function sub(col, f, onErr) {
    (subs[col] = subs[col] || new Set()).add(f);
    if (cache[col]) f(cache[col]); else load(col).catch(e => onErr && onErr(e));
    return () => subs[col].delete(f);
  }
  const split = p => { const i = p.indexOf('/'); return [p.slice(0, i), p.slice(i + 1)] };

  const db = {
    doc(path) {
      const [col, id] = split(path);
      return {
        async set(v) {
          const { error } = await sb.from('docs').upsert({ col, id, data: v, updated_at: new Date().toISOString() });
          if (error) throw error;
          const rows = (cache[col] || []).filter(r => r.id !== id).concat({ id, data: v });
          cache[col] = rows; emit(col);
        },
        async delete() {
          const { error } = await sb.from('docs').delete().eq('col', col).eq('id', id);
          if (error) throw error;
          cache[col] = (cache[col] || []).filter(r => r.id !== id); emit(col);
        },
        onSnapshot(cb, onErr) {
          return sub(col, rows => { const r = rows.find(x => x.id === id); cb({ exists: !!r, data: () => r ? r.data : undefined, metadata: {} }) }, onErr);
        }
      };
    },
    collection(col) {
      return { onSnapshot(cb, onErr) { return sub(col, rows => cb({ docs: rows.map(r => ({ id: r.id, data: () => r.data })) }), onErr) } };
    }
  };

  let session = null, admin = false;
  const refreshAll = () => Object.keys(subs).forEach(c => { if (subs[c].size) load(c).catch(() => {}) });

  async function start() {
    if (!sb) return null;
    let { data } = await sb.auth.getSession();
    session = data.session;
    if (!session) {
      const r = await sb.auth.signInAnonymously();
      if (r.error) throw r.error;
      session = r.data.session;
    }
    if (session.user.email) {
      const r = await sb.rpc('is_admin');
      admin = !r.error && r.data === true;
    }
    // Tiempo real: ante cualquier cambio, se recarga esa colección (son pocos datos).
    sb.channel('docs').on('postgres_changes', { event: '*', schema: 'public', table: 'docs' }, p => {
      const c = (p.new && p.new.col) || (p.old && p.old.col);
      if (c && subs[c] && subs[c].size) load(c).catch(() => {}); else if (!c) refreshAll();
    }).subscribe();
    // Respaldo por si el tiempo real se corta.
    setInterval(refreshAll, 20000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshAll() });
    return true;
  }
  const started = start().catch(e => { console.error('Rocola 292: no se pudo conectar', e); return null });

  window.R292 = {
    configured: ready,
    async use(cap) {
      const ok = await started;
      if (!ok) return null;
      if (cap === 'db') return db;
      if (cap === 'user') return { id: async () => session.user.id, isOwner: async () => admin, canEdit: async () => false, email: () => session.user.email || '' };
      return null;
    },
    async sendAdminLink(email) {
      if (!sb) throw new Error('sin configurar');
      const to = location.origin + location.pathname;
      const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: to } });
      if (error) throw error;
    },
    async signOut() {
      if (!sb) return;
      await sb.auth.signOut();
      location.hash = 'catalogo';
      location.reload();
    }
  };
})();
