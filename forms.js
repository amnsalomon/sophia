'use strict';
(() => {
  const RECEIPT = 'sophia_confirmed_lead_v1';
  const EN = (document.documentElement.lang || '').toLowerCase().startsWith('en');
  const L = (pt, en) => (EN ? en : pt);
  const CONSENT = 'sophia_marketing_choice_v1';
  // Formulário próprio (Cloudflare): leadEndpoint no config.js. O Formspree continua aceito como alternativa.
  const own = (window.SOPHIA_CONFIG?.leadEndpoint || '').trim();
  const ownConfigured = /^\/api\/[a-z-]{2,40}$/.test(own);
  const formspree = (window.SOPHIA_CONFIG?.formspreeEndpoint || '').trim();
  const endpoint = ownConfigured ? own : formspree;
  const configured = ownConfigured || (/^https:\/\/formspree\.io\/f\/[a-zA-Z0-9]{6,32}$/.test(formspree) && !/SEU_ID|YOUR|EXAMPLE/i.test(formspree));
  // Antispam invisível (Cloudflare Turnstile): só aparece para o visitante se o Cloudflare precisar de uma confirmação.
  const siteKey = ownConfigured && /^0x[A-Za-z0-9_-]{10,60}$/.test(window.SOPHIA_CONFIG?.turnstileSiteKey || '') ? window.SOPHIA_CONFIG.turnstileSiteKey : '';
  let turnstileLoad = null;
  const loadTurnstile = () => turnstileLoad || (turnstileLoad = new Promise((resolve, reject) => {
    if (window.turnstile) { resolve(window.turnstile); return; }
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true; script.defer = true;
    script.onload = () => window.turnstile ? resolve(window.turnstile) : reject(new Error('turnstile'));
    script.onerror = () => reject(new Error('turnstile'));
    document.head.appendChild(script);
  }));
  const permitted = () => { try { return localStorage.getItem(CONSENT) === 'accepted'; } catch { return false; } };
  const readReceipt = () => {
    try {
      const r = JSON.parse(sessionStorage.getItem(RECEIPT));
      const age = Date.now() - r.at;
      return r && /^[a-zA-Z0-9-]{12,100}$/.test(r.id) && ['leads', 'homepage'].includes(r.source) && age >= 0 && age < 1800000 ? r : null;
    } catch { return null; }
  };
  const saveReceipt = r => { try { sessionStorage.setItem(RECEIPT, JSON.stringify(r)); return true; } catch { return false; } };
  const measure = r => {
    if (!r || r.measured || !r.consentAtSubmission || !permitted()) return;
    if (window.SophiaTracking?.formSuccess(r)) { r.measured = true; saveReceipt(r); }
  };
  // Abrir ou atualizar a página de agradecimento não cria uma conversão.
  if (document.body.hasAttribute('data-lead-thanks')) {
    const receipt = readReceipt();
    if (receipt) {
      document.querySelector('#thanks-neutral').hidden = true;
      document.querySelector('#thanks-confirmed').hidden = false;
      measure(receipt);
    }
  }
  document.querySelectorAll('#contact-form, [data-lead-form]').forEach(form => {
    const landing = form.hasAttribute('data-lead-form');
    const status = form.querySelector('.form-status');
    const button = form.querySelector('[type="submit"]');
    const success = document.querySelector('#lead-inline-success');
    if (!configured) return; // Sem configuração, o script.js mantém o envio nativo pelo action do HTML.
    form.setAttribute('data-formspree-active', '');
    form.action = endpoint;
    // Turnstile: o token é gerado em segundo plano e usado uma única vez por envio.
    let token = '';
    let widgetId = null;
    let tokenWaiters = [];
    const deliver = value => { token = value || ''; const waiters = tokenWaiters; tokenWaiters = []; waiters.forEach(fn => fn(token)); };
    const waitToken = ms => token ? Promise.resolve(token) : new Promise(resolve => {
      tokenWaiters.push(resolve);
      setTimeout(() => resolve(token), ms);
    });
    const resetTurnstile = () => { token = ''; if (widgetId !== null && window.turnstile) { try { window.turnstile.reset(widgetId); } catch {} } };
    if (siteKey) {
      const holder = document.createElement('div');
      holder.className = 'form-turnstile';
      button.parentNode.insertBefore(holder, button);
      loadTurnstile().then(ts => {
        widgetId = ts.render(holder, {
          sitekey: siteKey, action: landing ? 'leads' : 'homepage', appearance: 'interaction-only',
          language: EN ? 'en' : 'pt-br', 'refresh-expired': 'auto',
          callback: value => deliver(value),
          'expired-callback': () => { token = ''; },
          'error-callback': () => { token = ''; return true; }
        });
      }).catch(() => {});
    }
    button.disabled = false;
    const note = form.querySelector('.form-note');
    if (note) note.textContent = L('* Campos obrigatórios. Envie seu contato sem sair do site.', '* Required fields. Send your details without leaving the site.');
    const name = form.querySelector('#name');
    const phone = form.querySelector('#phone');
    const email = form.querySelector('#email');
    const company = form.querySelector('#company');
    const initialButton = button.innerHTML;
    let pending = false;
    let completed = false;
    function validate() {
      name.setCustomValidity(name.value.trim().length >= 2 ? '' : L('Informe seu nome.', 'Please enter your name.'));
      const digits = phone.value.replace(/\D/g, '');
      phone.setCustomValidity(digits.length >= 10 && digits.length <= 15 ? '' : L('Informe um telefone com DDD, entre 10 e 15 dígitos.', 'Enter a phone number with area code (and country code if outside Brazil), 10 to 15 digits.'));
    }
    [name, phone].forEach(field => field.addEventListener('input', validate));
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (pending || completed) return;
      name.value = name.value.trim(); email.value = email.value.trim();
      validate();
      if (!form.reportValidity()) return;
      if (location.protocol === 'file:') {
        status.textContent = L('Para enviar, acesse o site publicado ou fale pelo WhatsApp.', 'To send, use the published site or contact us on WhatsApp.');
        return;
      }
      const honeypot = form.querySelector('[name="_gotcha"], [name="_honey"]');
      if (honeypot?.value) { status.textContent = L('Não foi possível enviar. Recarregue a página e tente novamente.', 'We could not send your details. Reload the page and try again.'); return; }
      pending = true; button.disabled = true;
      button.textContent = L('Enviando…', 'Sending…'); form.setAttribute('aria-busy', 'true');
      status.textContent = L('Estamos enviando seu contato. Aguarde a confirmação.', 'Sending your details. Please wait for confirmation.');
      let securityToken = '';
      if (siteKey) {
        securityToken = await waitToken(15000);
        if (!securityToken) {
          status.textContent = L('A verificação de segurança ainda não terminou. Se aparecer uma caixa de confirmação acima do botão, conclua e envie de novo.', 'The security check has not finished yet. If a confirmation box appears above the button, complete it and send again.');
          pending = false; button.disabled = false; button.innerHTML = initialButton; form.removeAttribute('aria-busy');
          return;
        }
      }
      const source = landing ? 'leads' : 'homepage';
      window.SophiaTracking?.formAttempt(form.id);
      const id = globalThis.crypto?.randomUUID?.() || `lead-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const data = new FormData();
      data.set('name', name.value); data.set('email', email.value);
      data.set('Telefone_WhatsApp', phone.value.trim()); data.set('Empresa', company.value.trim());
      data.set('_subject', `SophIA | Novo contato — ${landing ? 'Página de leads' : 'Site principal'}${EN ? ' (inglês)' : ''}`);
      data.set('_gotcha', ''); data.set('lead_id', id);
      data.set('Origem', location.origin + location.pathname);
      data.set('Solicitacao', 'Conhecer a SophIA e receber contato comercial.');
      data.set('Aviso_de_privacidade', 'https://starmindai.ai/privacy.html');
      if (EN) data.set('Idioma', 'Inglês');
      if (securityToken) data.set('cf-turnstile-response', securityToken);
      if (permitted()) {
        const params = new URLSearchParams(location.search);
        for (const key of ['utm_source','utm_medium','utm_campaign','utm_content','utm_term','gclid','gbraid','wbraid']) {
          const value = params.get(key);
          if (value) data.set(key, value.slice(0, 250));
        }
      }
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 25000);
      try {
        const response = await fetch(endpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' }, signal: controller.signal });
        const payload = await response.json().catch(() => null);
        if (!response.ok || payload?.ok !== true || payload?.errors?.length) {
          status.textContent = response.status === 429
            ? L('O envio está temporariamente indisponível. Tente novamente mais tarde ou fale pelo WhatsApp.', 'Sending is temporarily unavailable. Please try again later or contact us on WhatsApp.')
            : L('Não foi possível confirmar o envio. Seus dados continuam preenchidos. Tente novamente ou fale pelo WhatsApp.', 'We could not confirm that your details were sent. Your information is still filled in. Please try again or contact us on WhatsApp.');
          return;
        }
        completed = true;
        button.textContent = L('Contato enviado', 'Details sent');
        const receipt = { id, at: Date.now(), source, consentAtSubmission: permitted(), measured: false };
        status.textContent = L('Seu contato foi recebido. Obrigado pelo interesse na SophIA!', 'We received your details. Thank you for your interest in SophIA!');
        form.reset();
        if (saveReceipt(receipt)) {
          // Caminho absoluto: vale para a home em português, a home em inglês (/en/) e a página /leads/.
          const destination = new URL('/leads/obrigado/', location.href);
          location.assign(destination.href);
        } else {
          measure(receipt);
          if (success) { success.hidden = false; success.focus(); }
        }
      } catch (error) {
        status.textContent = error.name === 'AbortError'
          ? L('A confirmação demorou mais que o esperado. Não foi possível verificar o envio. Você pode tentar novamente ou falar pelo WhatsApp.', 'Confirmation is taking longer than expected and we could not verify that your details were sent. You can try again or contact us on WhatsApp.')
          : L('Não foi possível confirmar o envio. Verifique sua conexão e tente novamente. Seus dados continuam preenchidos.', 'We could not confirm that your details were sent. Check your connection and try again. Your information is still filled in.');
      } finally {
        clearTimeout(timeout); pending = false; form.removeAttribute('aria-busy');
        if (!completed) { button.disabled = false; button.innerHTML = initialButton; resetTurnstile(); }
      }
    });
  });
})();
