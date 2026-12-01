(() => {
  const trigger = document.querySelector('[data-open-signal]');
  const dialog = document.querySelector('#signal-dialog');
  if (!trigger || !dialog) return;
  const card = trigger.closest('.about-card');
  if (card) {
    const fill = document.createElement('span');
    fill.className = 'signal-card-fill';
    fill.setAttribute('aria-hidden', 'true');
    card.prepend(fill);
    const measureButton = () => {
      const bounds = card.getBoundingClientRect();
      const button = trigger.getBoundingClientRect();
      card.style.setProperty('--signal-x', `${button.left - bounds.left}px`);
      card.style.setProperty('--signal-y', `${button.top - bounds.top}px`);
      card.style.setProperty('--signal-width', `${button.width}px`);
      card.style.setProperty('--signal-height', `${button.height}px`);
    };
    new ResizeObserver(measureButton).observe(card);
    new ResizeObserver(measureButton).observe(trigger);
    trigger.addEventListener('pointerenter', event => {
      if (event.pointerType === 'touch') return;
      measureButton();card.classList.add('is-signal-hover');
    });
    card.addEventListener('pointerleave', () => card.classList.remove('is-signal-hover'));
    trigger.addEventListener('focus', () => { measureButton();card.classList.add('is-signal-hover'); });
    trigger.addEventListener('blur', () => card.classList.remove('is-signal-hover'));
    measureButton();
  }
  const body = dialog.querySelector('[data-signal-scroll]');
  const rail = dialog.querySelector('.signal-dialog__rail');
  const thumb = rail.firstElementChild;
  const status = dialog.querySelector('[data-signal-status]');
  const host = dialog.querySelector('[data-signal-comments]');
  let loaded = false, closeTimer, loadTimer, savedOverflow;
  const update = () => {
    const max = body.scrollHeight - body.clientHeight;
    const travel = rail.clientHeight - 36;
    rail.hidden = max <= 1;
    thumb.style.transform = `translateY(${max > 0 ? body.scrollTop / max * travel : 0}px)`;
  };
  body.addEventListener('scroll', update, { passive:true });
  new ResizeObserver(update).observe(body);
  new MutationObserver(update).observe(host, { subtree:true, childList:true, attributes:true });
  let drag;
  rail.addEventListener('pointerdown', event => {
    event.preventDefault();
    if(event.target !== thumb) body.scrollTop = (event.clientY - rail.getBoundingClientRect().top - 18) / (rail.clientHeight - 36) * (body.scrollHeight - body.clientHeight);
    drag = { y:event.clientY, top:body.scrollTop };
    rail.setPointerCapture(event.pointerId);
  });
  rail.addEventListener('pointermove', event => {
    if(drag) body.scrollTop = drag.top + (event.clientY - drag.y) / (rail.clientHeight - 36) * (body.scrollHeight - body.clientHeight);
  });
  rail.addEventListener('lostpointercapture', () => drag = null);
  rail.addEventListener('pointerup', () => drag = null);
  rail.addEventListener('pointercancel', () => drag = null);
  const fail = () => {
    status.hidden = false;
    status.innerHTML = '<p>留言板暂时未能连接，请稍后重新打开。</p><a href="https://github.com/Hycrich/Faded.github.io/issues" target="_blank" rel="noopener noreferrer">前往 GitHub 查看或留下留言</a>';
    loaded = false;
  };
  const loadComments = () => {
    if(loaded) return;
    loaded = true;
    host.replaceChildren();
    status.hidden = false;
    status.textContent = '正在连接留言板…';
    const script = document.createElement('script');
    script.src = 'https://utteranc.es/client.js';
    script.setAttribute('repo', 'Hycrich/Faded.github.io');
    script.setAttribute('issue-term', 'Faded · 留下信号 / Guestbook');
    script.setAttribute('theme', dialog.dataset.theme === 'dark' ? 'github-dark' : 'github-light');
    script.crossOrigin = 'anonymous';
    script.async = true;
    script.onerror = fail;
    host.append(script);
    loadTimer = setTimeout(fail, 20000);
  };
  window.addEventListener('message', event => {
    const frame = host.querySelector('iframe');
    if(event.origin !== 'https://utteranc.es' || !frame || event.source !== frame.contentWindow) return;
    if(event.data?.type === 'resize' && Number(event.data.height) > 0) {
      clearTimeout(loadTimer);
      status.hidden = true;
      update();
    }
  });
  const anonymousHost = dialog.querySelector('[data-anonymous-comments]');
  const anonymousPreview = dialog.querySelector('[data-anonymous-preview]');
  const anonymousStatus = dialog.querySelector('[data-anonymous-status]');
  let anonymousComments, anonymousLoading = false;
  async function loadAnonymous() {
    if (anonymousComments || anonymousLoading) return;
    const serverURL = window.FADED_COMMENTS?.serverURL?.trim();
    if (!serverURL) return;
    anonymousLoading = true;
    anonymousStatus.textContent = '正在连接昵称留言板…';
    try {
      const endpoint = new URL(serverURL);
      if (!['https:', 'http:'].includes(endpoint.protocol)) throw new Error('Invalid endpoint');
      if (!document.querySelector('[data-waline-style]')) {
        const style = document.createElement('link');
        style.rel = 'stylesheet';
        style.href = 'https://unpkg.com/@waline/client@3.1.3/dist/waline.css';
        style.dataset.walineStyle = '';
        document.head.append(style);
      }
      const { init } = await import('https://unpkg.com/@waline/client@3.1.3/dist/waline.js');
      anonymousComments = init({
        el: anonymousHost, serverURL: endpoint.href.replace(/\/$/, ''), path: '/guestbook',
        lang: 'zh-CN', meta: ['nick'], requiredMeta: ['nick'], login: 'disable',
        dark: '.signal-dialog[data-theme="dark"]', wordLimit: [1, 2000],
        imageUploader: false, emoji: false, search: false, reaction: false, pageview: false, comment: false,
        locale: { nick: '昵称', nickError: '请填写昵称', placeholder: '写下你想留下的话…', submit: '发布留言', sofa: '还没有留言，来留下第一句问候吧。' }
      });
      anonymousPreview.hidden = true;
      anonymousStatus.hidden = true;
    } catch {
      anonymousStatus.hidden = false;
      anonymousStatus.textContent = '昵称留言板暂时无法连接，请稍后重试。';
    } finally { anonymousLoading = false; update(); }
  }
  new MutationObserver(update).observe(anonymousHost, { subtree: true, childList: true, attributes: true });
  const tabs = [...dialog.querySelectorAll('[data-signal-mode]')];
  let mode = 'anonymous';
  function selectMode(nextMode) {
    mode = nextMode;
    tabs.forEach(tab => {
      const selected = tab.dataset.signalMode === mode;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });
    dialog.querySelector('#signal-anonymous').hidden = mode !== 'anonymous';
    dialog.querySelector('#signal-github').hidden = mode !== 'github';
    if (mode === 'anonymous') loadAnonymous(); else loadComments();
    update();
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectMode(tab.dataset.signalMode));
    tab.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
      tabs[next].focus(); selectMode(tabs[next].dataset.signalMode);
    });
  });
  trigger.addEventListener('click', () => {
    clearTimeout(closeTimer);
    dialog.dataset.theme = document.querySelector('.site-shell')?.dataset.theme || 'light';
    if(!dialog.open) {
      savedOverflow = document.documentElement.style.overflow;
      document.documentElement.style.overflow = 'hidden';
      dialog.showModal();
    }
    requestAnimationFrame(() => requestAnimationFrame(() => dialog.classList.add('is-open')));
    selectMode(mode);
    const frame = host.querySelector('iframe');
    frame?.contentWindow.postMessage({type:'set-theme',theme:dialog.dataset.theme === 'dark' ? 'github-dark' : 'github-light'},'https://utteranc.es');
  });
  const close = () => {
    dialog.classList.remove('is-open');
    closeTimer = setTimeout(() => {dialog.close();document.documentElement.style.overflow = savedOverflow;trigger.focus({preventScroll:true});}, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 320);
  };
  dialog.querySelector('[data-close-signal]').addEventListener('click', close);
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  dialog.addEventListener('click', event => {
    const rect = dialog.getBoundingClientRect();
    if(event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) close();
  });
})();