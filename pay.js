// Munjiz AI — PayPal monthly subscriptions. Needs auth.js.
(function () {
  const CLIENT_ID = 'BAASTtgzD2VTpaKne8mjQ2PzPsMPvDb18b8isz5uD8t0YV8kqzn04nIzVOmqyNP-vqgtW700BboUPf9JzM';
  const NAMES = { basic: 'الأساسي — $35 بالشهر', pro: 'الاحترافي — $100 بالشهر', premium: 'بريميوم — $150 بالشهر' };
  const $ = id => document.getElementById(id);
  let sdk = null;

  function loadSdk() {
    if (sdk) return sdk;
    sdk = new Promise((ok, bad) => {
      const s = document.createElement('script');
      s.src = 'https://www.paypal.com/sdk/js?client-id=' + encodeURIComponent(CLIENT_ID) + '&vault=true&intent=subscription&currency=USD';
      s.onload = () => ok(window.paypal); s.onerror = () => { sdk = null; bad(new Error('sdk')); };
      document.head.appendChild(s);
    });
    return sdk;
  }

  function dialog() {
    let d = $('subDlg');
    if (d) return d;
    d = document.createElement('dialog');
    d.id = 'subDlg';
    d.innerHTML = '<h3 id="subTitle"></h3><p style="margin:0 0 14px;color:var(--mut)">الدفع آمن عبر PayPal، بالحساب أو بالبطاقة. الاشتراك بيتجدد كل شهر، وبتقدر تلغيه من PayPal بأي وقت.</p>' +
      '<div id="ppBox" style="min-height:60px"></div><p id="subMsg" style="min-height:1.5em;margin:10px 0"></p>' +
      '<button class="btn alt" type="button" id="subClose">سكّر</button>';
    document.body.appendChild(d);
    $('subClose').onclick = () => d.close();
    return d;
  }

  async function subscribe(plan) {
    const A = window.munjizAuth;
    if (!A) return;
    const session = A.getSession();
    if (!session) { A.openLogin(); return; }
    const d = dialog();
    $('subTitle').textContent = 'اشتراك ' + NAMES[plan];
    $('subMsg').textContent = 'عم يحمّل...';
    $('ppBox').innerHTML = '';
    d.showModal();
    try {
      const { data, error } = await A.sb.from('paypal_plans').select('paypal_plan_id').eq('plan', plan).single();
      if (error || !data) throw new Error('plan');
      const paypal = await loadSdk();
      $('subMsg').textContent = '';
      await paypal.Buttons({
        style: { shape: 'pill', label: 'subscribe', layout: 'vertical' },
        createSubscription: (_d, actions) => actions.subscription.create({ plan_id: data.paypal_plan_id, custom_id: session.user.id }),
        onApprove: async (res) => {
          $('subMsg').textContent = 'عم نفعّل اشتراكك...';
          const r = await A.realFetch('/api/paypal-activate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + A.getSession().access_token },
            body: JSON.stringify({ subscriptionID: res.subscriptionID }),
          });
          const j = await r.json().catch(() => ({}));
          if (r.ok) { $('subMsg').textContent = 'تم! اشتراكك فعّال هلأ، أسئلتك صارت بلا حدود.'; $('ppBox').innerHTML = ''; A.status(); }
          else $('subMsg').textContent = 'الدفع تم بس صار خطأ بالتفعيل. تواصل معنا ومعك رقم الاشتراك: ' + res.subscriptionID;
        },
        onError: () => { $('subMsg').textContent = 'صار خطأ بالدفع، جرّب كمان مرة.'; },
      }).render('#ppBox');
    } catch (e) {
      $('subMsg').textContent = 'الدفع مش جاهز هلأ، جرّب بعد شوي.';
    }
  }

  function planFrom(text) {
    if (/الأساسي/.test(text)) return 'basic';
    if (/الاحترافي/.test(text)) return 'pro';
    if (/بريميوم/.test(text)) return 'premium';
    return null;
  }

  document.addEventListener('click', e => {
    const a = e.target.closest('#planGrid a');
    if (!a) return;
    const plan = planFrom(a.textContent);
    if (!plan) return;
    e.preventDefault();
    subscribe(plan);
  });
  window.munjizSubscribe = subscribe;
})();
