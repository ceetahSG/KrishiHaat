/* ==========================================================================
   KrishiHaat Design System — showcase interactions
   Vanilla JS, no dependencies. Everything here demonstrates behaviour for the
   specimen book; shipping product code lives in the future client repo.
   ========================================================================== */
(() => {
  'use strict';

  const doc = document;
  const root = doc.documentElement;
  root.classList.add('js');

  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nf = new Intl.NumberFormat('en-US');

  /* ------------------------------------------------------------------------
     Scroll reveal (set up first so content can never be left hidden)
     ------------------------------------------------------------------------ */
  const revealEls = Array.from(doc.querySelectorAll('.reveal'));
  function revealAll() {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }
  if (!('IntersectionObserver' in window) || reduceMotion) {
    revealAll();
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -36px 0px', threshold: 0.01 }
    );
    revealEls.forEach((el) => revealObserver.observe(el));
  }

  /* ------------------------------------------------------------------------
     Demo toasts (never use alert())
     ------------------------------------------------------------------------ */
  const toastRegion = doc.getElementById('demo-toasts');
  const TOAST_LIMIT = 3;

  function showToast(title, desc, opts = {}) {
    if (!toastRegion) return;
    while (toastRegion.children.length >= TOAST_LIMIT) {
      toastRegion.firstElementChild.remove();
    }

    const toast = doc.createElement('div');
    toast.className = 'toast' + (opts.danger ? ' toast--danger' : '');
    toast.setAttribute('role', 'status');

    const iconWrap = doc.createElement('span');
    iconWrap.className = 'toast__icon';
    iconWrap.innerHTML =
      '<svg class="icon" aria-hidden="true"><use href="#' +
      (opts.danger ? 'i-alert' : 'i-check') +
      '"></use></svg>';

    const body = doc.createElement('div');
    body.className = 'toast__body';
    const strong = doc.createElement('strong');
    strong.className = 'toast__title';
    strong.textContent = title;
    body.appendChild(strong);
    if (desc) {
      const span = doc.createElement('span');
      span.className = 'toast__desc';
      span.textContent = desc;
      body.appendChild(span);
    }

    const close = doc.createElement('button');
    close.type = 'button';
    close.className = 'icon-btn toast__close';
    close.setAttribute('aria-label', 'Dismiss notification');
    close.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-close"></use></svg>';

    toast.append(iconWrap, body, close);
    toastRegion.appendChild(toast);

    let timer = window.setTimeout(remove, 5200);
    function remove() {
      window.clearTimeout(timer);
      toast.remove();
    }
    close.addEventListener('click', remove);
    toast.addEventListener('mouseenter', () => window.clearTimeout(timer));
    toast.addEventListener('mouseleave', () => {
      timer = window.setTimeout(remove, 2200);
    });
  }

  /* ------------------------------------------------------------------------
     Public navbar specimen: guest / user, account menu, mobile sheet
     ------------------------------------------------------------------------ */
  const navDemo = doc.getElementById('nav-demo');
  const navUser = navDemo ? navDemo.querySelector('.nav-user') : null;
  const accountToggle = navDemo ? navDemo.querySelector('[data-account-toggle]') : null;
  const navToggle = navDemo ? navDemo.querySelector('[data-nav-toggle]') : null;

  function closeAccountMenu(refocus = false) {
    if (!navUser || !navUser.classList.contains('is-open')) return;
    navUser.classList.remove('is-open');
    if (accountToggle) {
      accountToggle.setAttribute('aria-expanded', 'false');
      if (refocus) accountToggle.focus();
    }
  }

  function closeMobileNav(refocus = false) {
    if (!navDemo || !navDemo.classList.contains('is-open')) return;
    navDemo.classList.remove('is-open');
    if (navToggle) {
      navToggle.setAttribute('aria-expanded', 'false');
      navToggle.setAttribute('aria-label', 'Open menu');
      if (refocus) navToggle.focus();
    }
  }

  function setNavAuth(state) {
    if (!navDemo) return;
    navDemo.dataset.auth = state;
    doc.querySelectorAll('[data-nav-state]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.navState === state));
    });
    closeAccountMenu();
    closeMobileNav();
  }

  if (navDemo) {
    doc.querySelectorAll('[data-nav-state]').forEach((btn) => {
      btn.addEventListener('click', () => setNavAuth(btn.dataset.navState));
    });

    if (accountToggle && navUser) {
      accountToggle.addEventListener('click', () => {
        const open = navUser.classList.toggle('is-open');
        accountToggle.setAttribute('aria-expanded', String(open));
        if (open) closeMobileNav();
      });
      navUser.querySelectorAll('.nav-dropdown__item').forEach((item) => {
        item.addEventListener('click', () => closeAccountMenu());
      });
    }

    if (navToggle) {
      navToggle.addEventListener('click', () => {
        const open = navDemo.classList.toggle('is-open');
        navToggle.setAttribute('aria-expanded', String(open));
        navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
        if (open) closeAccountMenu();
      });
      navDemo
        .querySelectorAll('.kh-nav__mobile-link, .kh-nav__mobile-auth a, .kh-nav__mobile-auth button')
        .forEach((el) => {
          el.addEventListener('click', () => closeMobileNav());
        });
    }
  }

  /* ------------------------------------------------------------------------
     Batch category filter (chapter 03)
     ------------------------------------------------------------------------ */
  const filterScope = doc.getElementById('ch-03');
  if (filterScope) {
    const chips = Array.from(filterScope.querySelectorAll('[data-filter]'));
    const cards = Array.from(filterScope.querySelectorAll('#batch-grid .batch-card'));
    const countEl = filterScope.querySelector('#batch-count');

    const applyFilter = (filter) => {
      let shown = 0;
      cards.forEach((card) => {
        const match = filter === 'all' || card.dataset.category === filter;
        card.hidden = !match;
        if (match) shown += 1;
      });
      chips.forEach((chip) => {
        chip.setAttribute('aria-pressed', String(chip.dataset.filter === filter));
      });
      if (countEl) {
        countEl.innerHTML = 'Showing <strong>' + shown + '</strong> of ' + cards.length + ' open harvests';
      }
    };

    chips.forEach((chip) => {
      chip.addEventListener('click', () => applyFilter(chip.dataset.filter));
    });

    doc.querySelectorAll('[data-filter-jump]').forEach((link) => {
      link.addEventListener('click', () => applyFilter(link.dataset.filterJump));
    });
  }

  /* ------------------------------------------------------------------------
     Pre-order calculator + validation (chapter 05)
     ------------------------------------------------------------------------ */
  const preForm = doc.getElementById('preorder-form');
  const qtyInput = doc.getElementById('pre-qty');
  const summary = doc.querySelector('.summary-card[data-price]');

  if (preForm && qtyInput && summary) {
    const price = Number(summary.dataset.price) || 120;
    const delivery = Number(summary.dataset.delivery) || 60;
    const minQty = Number(summary.dataset.min) || 5;
    const maxQty = Number(summary.dataset.available) || 420;

    const qtyWrap = qtyInput.closest('.qty');
    const msgEl = doc.getElementById('qty-msg');
    const defaultMsg = msgEl ? msgEl.textContent : 'Whole kilograms, ' + minQty + ' to ' + maxQty + ' kg.';
    const submitBtn = doc.getElementById('pre-submit');
    const stepDown = preForm.querySelector('[data-qty-step="-1"]');
    const stepUp = preForm.querySelector('[data-qty-step="1"]');
    const presets = Array.from(preForm.querySelectorAll('[data-qty-preset]'));
    const out = {
      qty: summary.querySelector('[data-summary="qty"]'),
      subtotal: summary.querySelector('[data-summary="subtotal"]'),
      delivery: summary.querySelector('[data-summary="delivery"]'),
      total: summary.querySelector('[data-summary="total"]')
    };

    let lastValid = Number(qtyInput.value) || minQty;

    function validate(rawValue) {
      const raw = String(rawValue).trim();
      if (raw === '') return { valid: false, message: 'Enter a quantity in whole kilograms.' };
      const num = Number(raw);
      if (!Number.isFinite(num)) return { valid: false, message: 'Enter a quantity in whole kilograms.' };
      if (!Number.isInteger(num)) return { valid: false, message: 'Whole kilograms only — no fractions.' };
      if (num < minQty) return { valid: false, message: 'Minimum order is ' + minQty + ' kg for this harvest.' };
      if (num > maxQty) return { valid: false, message: 'Only ' + maxQty + ' kg are still available in this batch.' };
      return { valid: true, qty: num };
    }

    function sync() {
      const state = validate(qtyInput.value);
      const invalid = !state.valid;

      qtyInput.setAttribute('aria-invalid', String(invalid));
      if (qtyWrap) qtyWrap.classList.toggle('is-invalid', invalid);
      if (msgEl) {
        msgEl.textContent = invalid ? state.message : defaultMsg;
        msgEl.classList.toggle('is-error', invalid);
        msgEl.classList.toggle('is-ok', false);
      }
      if (submitBtn) submitBtn.disabled = invalid;

      presets.forEach((btn) => {
        const active = state.valid && Number(btn.dataset.qtyPreset) === state.qty;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });

      if (stepDown) stepDown.disabled = state.valid && state.qty <= minQty;
      if (stepUp) stepUp.disabled = state.valid && state.qty >= maxQty;

      if (state.valid) {
        lastValid = state.qty;
        const subtotal = state.qty * price;
        const total = subtotal + delivery;
        if (out.qty) out.qty.textContent = String(state.qty);
        if (out.subtotal) out.subtotal.textContent = '৳' + nf.format(subtotal);
        if (out.delivery) out.delivery.textContent = '৳' + nf.format(delivery);
        if (out.total) out.total.textContent = nf.format(total);
      }
      return state;
    }

    function setQty(value) {
      qtyInput.value = String(Math.min(maxQty, Math.max(minQty, value)));
      sync();
    }

    function stepQty(direction) {
      const current = validate(qtyInput.value);
      const base = current.valid ? current.qty : lastValid;
      setQty(base + direction);
    }

    qtyInput.addEventListener('input', sync);
    qtyInput.addEventListener('change', sync);

    presets.forEach((btn) => {
      btn.addEventListener('click', () => setQty(Number(btn.dataset.qtyPreset)));
    });
    if (stepDown) stepDown.addEventListener('click', () => stepQty(-1));
    if (stepUp) stepUp.addEventListener('click', () => stepQty(1));

    preForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const state = sync();
      if (!state.valid) {
        qtyInput.focus();
        return;
      }
      if (typeof preForm.reportValidity === 'function' && !preForm.reportValidity()) return;
      const total = state.qty * price + delivery;
      showToast(
        'Ready for secure payment',
        state.qty +
          ' kg of Himsagar Mango · ৳' +
          nf.format(total) +
          ' would now redirect to SSLCommerz. This showcase does not start a payment.'
      );
    });

    sync();
  }

  /* ------------------------------------------------------------------------
     Save-to-harvests toggle (chapter 04)
     ------------------------------------------------------------------------ */
  doc.querySelectorAll('[data-save-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pressed = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', String(pressed));
      btn.setAttribute('aria-label', pressed ? 'Remove from saved harvests' : 'Save this harvest');
      if (pressed) {
        showToast('Saved to your harvests', 'Himsagar Mango is now in your saved list.');
      } else {
        showToast('Removed from saved harvests', 'Himsagar Mango was removed from your saved list.');
      }
    });
  });

  /* ------------------------------------------------------------------------
     Scrollable tables: keyboard access + named region only when they overflow
     ------------------------------------------------------------------------ */
  const syncScrollRegions = () => {
    doc.querySelectorAll('.table-wrap').forEach((wrap) => {
      const heading = wrap.closest('.dash-card, .handoff-card, .kit-card');
      const title = heading ? heading.querySelector('.dash-card__title, .handoff-card__title, .kit-card__title') : null;
      if (!wrap.hasAttribute('role')) wrap.setAttribute('role', 'region');
      if (!wrap.hasAttribute('aria-label')) {
        wrap.setAttribute('aria-label', (title ? title.textContent.trim() : 'Data table') + ' — scroll horizontally to see every column');
      }
      if (wrap.scrollWidth > wrap.clientWidth + 2) wrap.setAttribute('tabindex', '0');
      else wrap.removeAttribute('tabindex');
    });
  };

  syncScrollRegions();
  window.addEventListener('resize', syncScrollRegions);
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(syncScrollRegions).catch(() => {});

  /* ------------------------------------------------------------------------
     Dashboard side links: tooltip + accessible name when the rail collapses
     ------------------------------------------------------------------------ */
  doc.querySelectorAll('.kh-app .side-link').forEach((link) => {
    if (link.title || link.getAttribute('aria-label')) return;
    const label = link.querySelector('.side-link__label');
    const text = (label ? label.textContent : link.textContent).replace(/\s+/g, ' ').trim();
    if (text) link.title = text;
  });

  /* ------------------------------------------------------------------------
     Dashboards: device preview, sidebar collapse, off-canvas menu, verification
     ------------------------------------------------------------------------ */
  function syncDashboardMenu(app) {
    const btn = app.querySelector('[data-dashboard-menu]');
    if (btn) btn.setAttribute('aria-expanded', String(app.classList.contains('is-menu-open')));
  }

  doc.querySelectorAll('[data-dashboard]').forEach((panel) => {
    const app = panel.querySelector('.kh-app');
    const viewport = panel.querySelector('.dash-viewport');
    if (!app || !viewport) return;

    // Device preview toggles
    const deviceButtons = Array.from(panel.querySelectorAll('[data-device-toggle] [data-set-device]'));
    deviceButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        viewport.dataset.device = btn.dataset.setDevice;
        deviceButtons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        app.classList.remove('is-menu-open');
        syncDashboardMenu(app);
        syncScrollRegions();
      });
    });

    // Sidebar collapse (desktop)
    panel.querySelectorAll('[data-sidebar-collapse]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const collapsed = app.classList.toggle('is-collapsed');
        btn.setAttribute('aria-expanded', String(!collapsed));
        const label = collapsed ? 'Expand sidebar' : 'Collapse sidebar';
        btn.setAttribute('aria-label', label);
        btn.title = label;
        app.classList.remove('is-menu-open');
        syncDashboardMenu(app);
        syncScrollRegions();
      });
    });

    // Off-canvas menu (mobile container)
    const menuBtn = panel.querySelector('[data-dashboard-menu]');
    if (menuBtn) {
      menuBtn.addEventListener('click', () => {
        app.classList.toggle('is-menu-open');
        syncDashboardMenu(app);
      });
    }
    panel.querySelectorAll('[data-dashboard-close-scrim]').forEach((scrim) => {
      scrim.addEventListener('click', () => {
        app.classList.remove('is-menu-open');
        syncDashboardMenu(app);
      });
    });
    app.querySelectorAll('.side-link').forEach((link) => {
      link.addEventListener('click', () => {
        app.classList.remove('is-menu-open');
        syncDashboardMenu(app);
      });
    });

    // Operator verification state
    const verifyButtons = Array.from(panel.querySelectorAll('[data-verified-toggle] [data-set-verified]'));
    const verifyGatedControls = Array.from(app.querySelectorAll('.needs-verify'));

    function syncVerifyControls(pending) {
      verifyGatedControls.forEach((control) => {
        if (pending) {
          control.setAttribute('tabindex', '-1');
          control.setAttribute('aria-disabled', 'true');
        } else {
          control.removeAttribute('tabindex');
          control.removeAttribute('aria-disabled');
        }
      });
    }

    verifyButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const pending = btn.dataset.setVerified === 'false';
        app.dataset.verified = String(!pending);
        verifyButtons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        syncVerifyControls(pending);
        const active = doc.activeElement;
        if (pending && active && active.closest && active.closest('.needs-verify')) {
          active.blur();
        }
      });
    });

    syncVerifyControls(app.dataset.verified === 'false');
  });

  /* ------------------------------------------------------------------------
     Global escape handling
     ------------------------------------------------------------------------ */
  doc.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;

    if (navUser && navUser.classList.contains('is-open')) {
      closeAccountMenu(true);
      return;
    }
    if (navDemo && navDemo.classList.contains('is-open')) {
      closeMobileNav(true);
      return;
    }
    const openApps = Array.from(doc.querySelectorAll('.kh-app.is-menu-open'));
    if (openApps.length) {
      openApps.forEach((app) => {
        app.classList.remove('is-menu-open');
        syncDashboardMenu(app);
      });
      const menuBtn = openApps.length === 1 ? openApps[0].querySelector('[data-dashboard-menu]') : null;
      if (menuBtn) menuBtn.focus();
    }
  });

  /* ------------------------------------------------------------------------
     Outside clicks close popovers and sheets
     ------------------------------------------------------------------------ */
  doc.addEventListener('click', (event) => {
    const target = event.target;
    if (navDemo && !navDemo.contains(target)) {
      closeAccountMenu();
      closeMobileNav();
    }
    doc.querySelectorAll('.kh-app.is-menu-open').forEach((app) => {
      if (target && target.closest && target.closest('.kh-app') === app) return;
      app.classList.remove('is-menu-open');
      syncDashboardMenu(app);
    });
  });

  /* ------------------------------------------------------------------------
     Delegated demo actions: toasts, dismiss buttons, navbar logout
     ------------------------------------------------------------------------ */
  doc.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    const dismiss = target.closest('[data-dismiss-toast]');
    if (dismiss) {
      const toast = dismiss.closest('.toast');
      if (toast) toast.remove();
      return;
    }

    const logout = target.closest('[data-logout-nav]');
    if (logout) {
      setNavAuth('guest');
      showToast('Signed out.', "You're back in the logged-out navbar state.");
      return;
    }

    const demo = target.closest('[data-demo-toast]');
    if (demo) {
      const message = demo.getAttribute('data-demo-toast') || '';
      const title = demo.getAttribute('data-toast-title');
      if (title) showToast(title, message);
      else showToast(message);
    }
  });

  /* ------------------------------------------------------------------------
     Guide-bar overflow hint (mobile horizontal scroll)
     ------------------------------------------------------------------------ */
  const barNav = doc.querySelector('.spec-bar__nav');
  if (barNav) {
    const syncBarNav = () => {
      const hasOverflow = barNav.scrollWidth > barNav.clientWidth + 1;
      const atEnd = !hasOverflow || barNav.scrollLeft + barNav.clientWidth >= barNav.scrollWidth - 2;
      barNav.classList.toggle('has-overflow', hasOverflow);
      barNav.classList.toggle('is-end', atEnd);
    };
    barNav.addEventListener('scroll', syncBarNav, { passive: true });
    window.addEventListener('resize', syncBarNav);
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(syncBarNav).catch(() => {});
    syncBarNav();
  }

  /* ------------------------------------------------------------------------
     Guide-bar scrollspy
     ------------------------------------------------------------------------ */
  const spyLinks = Array.from(doc.querySelectorAll('.spec-bar__nav a[data-spy]'));
  const spyTargets = spyLinks
    .map((link) => {
      const id = (link.getAttribute('href') || '').replace(/^#/, '');
      const section = id ? doc.getElementById(id) : null;
      return section ? { link, section } : null;
    })
    .filter(Boolean);

  if (spyTargets.length) {
    let spyTicking = false;
    const updateSpy = () => {
      spyTicking = false;
      const probe = window.scrollY + Math.min(180, window.innerHeight * 0.3);
      let activeId = '';
      spyTargets.forEach(({ section }) => {
        const top = section.getBoundingClientRect().top + window.scrollY;
        if (top <= probe) activeId = section.id;
      });
      if (window.innerHeight + window.scrollY >= root.scrollHeight - 6) {
        activeId = spyTargets[spyTargets.length - 1].section.id;
      }
      spyTargets.forEach(({ link, section }) => {
        const active = section.id === activeId;
        link.classList.toggle('is-active', active);
        if (active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    };
    const requestSpy = () => {
      if (spyTicking) return;
      spyTicking = true;
      window.requestAnimationFrame(updateSpy);
    };
    window.addEventListener('scroll', requestSpy, { passive: true });
    window.addEventListener('resize', requestSpy);
    window.addEventListener('hashchange', requestSpy);
    updateSpy();
  }
})();
