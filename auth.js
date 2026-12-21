// Munjiz AI — sign-in with Supabase. Loaded before the page's main script.
(function () {
  const SB_URL = 'https://aciiccbuncqvrjsfhuzk.supabase.co';
  const SB_KEY = 'sb_publishable_k33QyDNwE6OkFXVQMw2B1Q_XfRDn9oh'; // public "anon / publishable" key — safe in the browser
  try { localStorage.setItem('mj_left', '999999'); } catch (e) {}

  let sb = null, session = null, label = '';
  const $ = id => document.getElementById(id);

  // Attach the user's sign-in token to every call to the AI.
  const realFetch = window.fetch.bind(window);
  window.fetch = async (u, o = {}) => {
    if (typeof u === 'string' && u.startsWith('/api/chat')) {
      if (!session) { openLogin(); throw { code: 'login' }; }
      o.headers = Object.assign({}, o.headers, { Authorization: 'Bearer ' + session.access_token });
      const r = await realFetch(u, o);
      if (r.status === 401) openLogin();
      if (r.status === 402) { const d = $('pay'); if (d && !d.open) d.showModal(); }
      setTimeout(status, 400);
      return r;
    }
    return realFetch(u, o);
  };

  function setLabel(t) { label = t; const c = $('credits'); if (c && c.textContent !== t) c.textContent = t; }

  async function status() {
    if (!session) { setLabel('سجّل لتبلش'); return; }
    try {
      const { data, error } = await sb.rpc('get_status');
      if (error) throw error;
      setLabel(data.plan === 'free' ? data.left + ' أسئلة مجانية' : 'اشتراك ' + data.plan);
    } catch (e) { setLabel(''); }
  }

  function ui() {
    const b = $('authBtn'); if (!b) return;
    b.textContent = session ? 'تسجيل خروج' : 'تسجيل دخول';
  }

  let mode = 'in';
  function openLogin() { const d = $('login'); if (d && !d.open) { $('lErr').textContent = ''; d.showModal(); } }
  function setMode(m) {
    mode = m;
    $('lTitle').textContent = m === 'in' ? 'تسجيل الدخول' : 'حساب جديد';
    $('lGo').textContent = m === 'in' ? 'دخول' : 'سجّل';
    $('lSwitch').textContent = m === 'in' ? 'ما عندك حساب؟ سجّل هون' : 'عندك حساب؟ ادخل هون';
    $('lErr').textContent = '';
  }

  function build() {
    const head = document.querySelector('header .wrap');
    const b = document.createElement('button');
    b.id = 'authBtn'; b.className = 'btn'; b.type = 'button';
    b.style.cssText = 'min-height:38px;padding:0 14px;font-size:15px';
    head.appendChild(b);
    b.onclick = async () => { if (session) { await sb.auth.signOut(); } else { setMode('in'); openLogin(); } };

    const d = document.createElement('dialog');
    d.id = 'login';
    d.innerHTML = '<h3 id="lTitle">تسجيل الدخول</h3><p style="margin:0 0 14px;color:var(--mut)">سجّل ببلاش وخذ 5 أسئلة تجربة.</p>' +
      '<form id="lForm"><label for="lEmail" style="display:block;font-weight:700">الإيميل</label>' +
      '<input id="lEmail" type="email" required autocomplete="email" style="width:100%;min-height:44px;margin:4px 0 12px;border:1.5px solid var(--line);border-radius:12px;padding:8px 12px;background:var(--bg);color:var(--ink)">' +
      '<label for="lPass" style="display:block;font-weight:700">كلمة السر</label>' +
      '<input id="lPass" type="password" required minlength="6" autocomplete="current-password" style="width:100%;min-height:44px;margin:4px 0 12px;border:1.5px solid var(--line);border-radius:12px;padding:8px 12px;background:var(--bg);color:var(--ink)">' +
      '<p id="lErr" style="color:var(--coral);min-height:1.5em;margin:0 0 8px"></p>' +
      '<div class="row"><button class="btn" id="lGo">دخول</button><button class="btn alt" type="button" id="lClose">إلغاء</button></div>' +
      '<button type="button" id="lSwitch" style="background:none;border:0;color:inherit;text-decoration:underline;margin-top:14px;cursor:pointer;min-height:44px">ما عندك حساب؟ سجّل هون</button></form>';
    document.body.appendChild(d);
    $('lClose').onclick = () => d.close();
    $('lSwitch').onclick = () => setMode(mode === 'in' ? 'up' : 'in');
    $('lForm').onsubmit = async e => {
      e.preventDefault();
      const email = $('lEmail').value.trim(), password = $('lPass').value;
      $('lGo').disabled = true; $('lErr').textContent = '';
      try {
        if (mode === 'in') {
          const { error } = await sb.auth.signInWithPassword({ email, password });
          if (error) throw error;
          d.close();
        } else {
          const { data, error } = await sb.auth.signUp({ email, password, options: { emailRedirectTo: location.origin } });
          if (error) throw error;
          if (data.session) d.close();
          else $('lErr').textContent = 'بعتنالك إيميل تأكيد. افتحه واكبس الرابط، وبعدين ادخل.';
        }
      } catch (err) {
        const m = String(err && err.message || '');
        $('lErr').textContent = /Invalid login/i.test(m) ? 'الإيميل أو كلمة السر غلط.'
          : /not confirmed/i.test(m) ? 'لازم تأكد إيميلك أول، شوف بريدك.'
          : /already registered/i.test(m) ? 'هالإيميل مسجل، ادخل بدل ما تسجل.'
          : 'صار خطأ: ' + m;
      }
      $('lGo').disabled = false;
    };

    // Keep the header label ours even when the page script rewrites it.
    const c = $('credits');
    if (c) new MutationObserver(() => { if (label && c.textContent !== label) c.textContent = label; })
      .observe(c, { childList: true, characterData: true, subtree: true });
  }

  function start() {
    build();
    if (!window.supabase) { setLabel('تعذّر تحميل التسجيل'); return; }
    sb = window.supabase.createClient(SB_URL, SB_KEY);
    window.munjizAuth = { sb, getSession: () => session, openLogin, status, realFetch };
    sb.auth.onAuthStateChange((_e, s) => { session = s; ui(); status(); });
    sb.auth.getSession().then(({ data }) => { session = data.session; ui(); status(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
