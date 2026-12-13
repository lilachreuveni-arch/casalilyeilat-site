/* Casa Lily — site behaviour. No dependencies, no tracking, no cookies.
   localStorage keys: cl-lang (he|en), cl-favs (JSON array of place ids), cl-stay (suite|studio). */
(function () {
  'use strict';
  var doc = document.documentElement;
  var ROOT = doc.getAttribute('data-root') || '';
  var R = window.CL_RENDER;

  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function lang() { return doc.lang === 'en' ? 'en' : 'he'; }

  /* ---------- Language ---------- */
  function applyLang(l) {
    doc.lang = l; doc.dir = l === 'en' ? 'ltr' : 'rtl';
    store('cl-lang', l);
    var t = doc.getAttribute('data-title-' + l); if (t) document.title = t;
    document.querySelectorAll('[data-label-he]').forEach(function (el) {
      el.setAttribute('aria-label', el.getAttribute('data-label-' + l));
    });
    document.querySelectorAll('[data-ph-he]').forEach(function (el) {
      el.setAttribute('placeholder', el.getAttribute('data-ph-' + l));
    });
    document.querySelectorAll('a[data-wa-he]').forEach(function (a) {
      a.href = 'https://wa.me/972544332653?text=' + encodeURIComponent(a.getAttribute('data-wa-' + l));
    });
    updateCount();
  }
  document.querySelectorAll('[data-lang-toggle]').forEach(function (b) {
    b.addEventListener('click', function () { applyLang(lang() === 'he' ? 'en' : 'he'); });
  });

  /* ---------- Menu drawer ---------- */
  var drawer = document.getElementById('menu');
  var opener = null;
  function openMenu(e) {
    opener = e && e.currentTarget; drawer.hidden = false;
    document.body.classList.add('menu-open');
    requestAnimationFrame(function () { drawer.classList.add('open'); });
    var f = drawer.querySelector('[data-menu-close]'); if (f) f.focus();
    document.querySelectorAll('[data-menu-open]').forEach(function (b) { b.setAttribute('aria-expanded', 'true'); });
  }
  function closeMenu() {
    drawer.classList.remove('open'); document.body.classList.remove('menu-open');
    document.querySelectorAll('[data-menu-open]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
    setTimeout(function () { drawer.hidden = true; }, 250);
    if (opener) opener.focus();
  }
  if (drawer) {
    document.querySelectorAll('[data-menu-open]').forEach(function (b) { b.addEventListener('click', openMenu); });
    drawer.querySelectorAll('[data-menu-close]').forEach(function (b) { b.addEventListener('click', closeMenu); });
    drawer.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeMenu();
      if (e.key === 'Tab') { // focus trap
        var f = drawer.querySelectorAll('a,button'); var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* ---------- "My stay" remembers the apartment ---------- */
  var stayPage = doc.getAttribute('data-stay');
  if (stayPage) store('cl-stay', stayPage);
  var stay = store('cl-stay');
  if (stay === 'suite' || stay === 'studio') {
    document.querySelectorAll('a[data-my-stay]').forEach(function (a) { a.href = ROOT + stay + '/guest/' + (doc.getAttribute('data-index') || ''); });
    var hint = document.querySelector('[data-stay-last="' + stay + '"]'); if (hint) hint.classList.add('is-last');
  }

  /* ---------- Fade-in ---------- */
  function observe(scope) {
    var els = (scope || document).querySelectorAll('.reveal:not(.in)');
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      els.forEach(function (el) { el.classList.add('in'); }); return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Favourites ---------- */
  function favs() { try { return JSON.parse(store('cl-favs') || '[]'); } catch (e) { return []; } }
  function syncFavs() {
    var f = favs();
    document.querySelectorAll('[data-fav]').forEach(function (b) {
      b.setAttribute('aria-pressed', f.indexOf(b.getAttribute('data-fav')) > -1 ? 'true' : 'false');
    });
    var c = document.querySelector('[data-fav-count]'); if (c) c.textContent = f.length ? '(' + f.length + ')' : '';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-fav]');
    if (!b) return;
    var id = b.getAttribute('data-fav'), f = favs(), i = f.indexOf(id);
    if (i > -1) f.splice(i, 1); else f.push(id);
    store('cl-favs', JSON.stringify(f)); syncFavs();
    announce(i > -1 ? (lang() === 'he' ? 'הוסר מהמועדפים' : 'Removed from favourites') : (lang() === 'he' ? 'נשמר במועדפים' : 'Saved to favourites'));
    if (state.fav) runFilter();
  });

  var live = document.getElementById('live');
  function announce(msg) { if (live) { live.textContent = ''; setTimeout(function () { live.textContent = msg; }, 50); } }

  /* ---------- Guide: live data, search and filters ---------- */
  var grid = document.querySelector('[data-places]');
  var state = { q: '', cat: 'all', tag: 'all', fav: false };
  var countEl = document.querySelector('[data-count]');
  var emptyEl = document.querySelector('[data-empty]');

  function updateCount() {
    if (!grid || !countEl) return;
    var n = grid.querySelectorAll('.place:not([hidden])').length;
    countEl.textContent = lang() === 'he' ? (n === 1 ? 'מקום אחד' : n + ' מקומות') : (n === 1 ? '1 place' : n + ' places');
  }
  function runFilter() {
    if (!grid) return;
    var f = favs(), q = state.q.trim().toLowerCase();
    grid.querySelectorAll('.place').forEach(function (el) {
      var ok = true;
      if (state.cat !== 'all' && el.getAttribute('data-cat') !== state.cat) ok = false;
      if (state.tag !== 'all' && (' ' + el.getAttribute('data-tags') + ' ').indexOf(' ' + state.tag + ' ') < 0) ok = false;
      if (state.fav && f.indexOf(el.getAttribute('data-id')) < 0) ok = false;
      if (q && el.getAttribute('data-search').indexOf(q) < 0) ok = false;
      el.hidden = !ok;
    });
    var n = grid.querySelectorAll('.place:not([hidden])').length;
    if (emptyEl) emptyEl.hidden = n > 0;
    updateCount();
  }
  function setPressed(group, val) {
    document.querySelectorAll('[data-filter-' + group + ']').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-filter-' + group) === val ? 'true' : 'false');
    });
  }
  if (grid) {
    var scope = grid.getAttribute('data-places'); // all | food | family ...
    var search = document.querySelector('[data-search-input]');
    if (search) search.addEventListener('input', function () { state.q = search.value; runFilter(); });
    document.querySelectorAll('[data-filter-cat]').forEach(function (b) {
      b.addEventListener('click', function () { state.cat = b.getAttribute('data-filter-cat'); setPressed('cat', state.cat); runFilter(); });
    });
    document.querySelectorAll('[data-filter-tag]').forEach(function (b) {
      b.addEventListener('click', function () { state.tag = b.getAttribute('data-filter-tag'); setPressed('tag', state.tag); runFilter(); });
    });
    var favBtn = document.querySelector('[data-filter-fav]');
    if (favBtn) favBtn.addEventListener('click', function () {
      state.fav = !state.fav; favBtn.setAttribute('aria-pressed', state.fav ? 'true' : 'false'); runFilter();
    });
    var clear = document.querySelector('[data-clear]');
    if (clear) clear.addEventListener('click', function () {
      state = { q: '', cat: 'all', tag: 'all', fav: false };
      if (search) search.value = ''; setPressed('cat', 'all'); setPressed('tag', 'all');
      if (favBtn) favBtn.setAttribute('aria-pressed', 'false'); runFilter();
    });
    if (location.hash === '#favourites' && favBtn) favBtn.click();

    // Refresh from the live JSON so edits to data/places.json show without a rebuild.
    if (R && window.fetch && location.protocol !== 'file:') {
      fetch(ROOT + 'data/places.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (data) {
        if (!data) return;
        var filter = scope === 'all' ? null : scope === 'family'
          ? function (p) { return (p.tags || []).indexOf('kids') > -1; }
          : function (p) { return p.category === scope; };
        grid.innerHTML = R.list(data, filter, { root: ROOT });
        grid.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('in'); });
        syncFavs(); runFilter();
      }).catch(function () {});
    }
  }

  /* ---------- Galleries (from data/site.json) ---------- */
  var gal = document.querySelector('[data-gallery]');
  var heroSlot = document.querySelector('[data-hero-image]');
  var catSlots = document.querySelectorAll('[data-cat-image]');
  if ((gal || heroSlot || catSlots.length) && window.fetch && location.protocol !== 'file:') {
    fetch(ROOT + 'data/site.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (site) {
      if (!site) return;
      function src(s) { return /^https:\/\//i.test(s) ? s : ROOT + String(s).replace(/^\/+/, ''); }
      if (heroSlot && site.heroImage && site.heroImage.src) {
        var a = site.heroImage.alt || {};
        heroSlot.innerHTML = '<img src="' + R.esc(src(site.heroImage.src)) + '" alt="' + R.esc(a[lang()] || a.he || '') + '" fetchpriority="high" style="--fx:' + R.esc(site.heroImage.focus || '50% 50%') + ';--fxm:' + R.esc(site.heroImage.focusMobile || site.heroImage.focus || '50% 50%') + '">';
        heroSlot.closest('.hero').classList.add('has-image');
      }
      catSlots.forEach(function (el) {
        var s = site.categoryImages && site.categoryImages[el.getAttribute('data-cat-image')];
        if (s) { el.innerHTML = '<img src="' + R.esc(src(s)) + '" alt="" loading="lazy" decoding="async">'; el.classList.add('has-image'); }
      });
      if (gal) {
        var items = (site.galleries && site.galleries[gal.getAttribute('data-gallery')]) || [];
        if (!items.length) return;
        gal.innerHTML = items.map(function (it, i) {
          var a = it.alt || {};
          return '<li><button type="button" class="g-item" data-g="' + i + '"><img src="' + R.esc(src(it.src)) + '" alt="' + R.esc(a[lang()] || a.he || '') + '" loading="' + (i < 2 ? 'eager' : 'lazy') + '" decoding="async"></button></li>';
        }).join('');
        gal.classList.add('has-images');
        var empty = document.querySelector('[data-gallery-empty]'); if (empty) empty.hidden = true;
        setupLightbox(gal, items.map(function (it) { return { src: src(it.src), alt: (it.alt || {})[lang()] || (it.alt || {}).he || '' }; }));
      }
    }).catch(function () {});
  }

  function setupLightbox(galEl, items) {
    var lb = document.getElementById('lightbox'); if (!lb) return;
    var img = lb.querySelector('img'), cap = lb.querySelector('[data-lb-count]'), idx = 0, back = null;
    function show(i) { idx = (i + items.length) % items.length; img.src = items[idx].src; img.alt = items[idx].alt; cap.textContent = (idx + 1) + ' / ' + items.length; }
    function open(i) { back = document.activeElement; show(i); lb.hidden = false; document.body.classList.add('menu-open'); lb.querySelector('[data-lb-close]').focus(); }
    function close() { lb.hidden = true; document.body.classList.remove('menu-open'); if (back) back.focus(); }
    galEl.addEventListener('click', function (e) { var b = e.target.closest('[data-g]'); if (b) open(+b.getAttribute('data-g')); });
    lb.querySelector('[data-lb-close]').addEventListener('click', close);
    lb.querySelector('[data-lb-prev]').addEventListener('click', function () { show(idx - 1); });
    lb.querySelector('[data-lb-next]').addEventListener('click', function () { show(idx + 1); });
    lb.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') close();
      var rtl = doc.dir === 'rtl';
      if (e.key === 'ArrowLeft') show(idx + (rtl ? 1 : -1));
      if (e.key === 'ArrowRight') show(idx + (rtl ? -1 : 1));
    });
    var sx = null;
    lb.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (sx == null) return; var dx = e.changedTouches[0].clientX - sx; sx = null;
      if (Math.abs(dx) > 40) show(idx + ((dx < 0) !== (doc.dir === 'rtl') ? 1 : -1));
    });
  }

  /* ---------- Copy buttons (Wi-Fi network names, address) ---------- */
  document.querySelectorAll('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var v = b.getAttribute('data-copy');
      if (navigator.clipboard) navigator.clipboard.writeText(v).then(function () { announce(lang() === 'he' ? 'הועתק' : 'Copied'); b.classList.add('copied'); setTimeout(function () { b.classList.remove('copied'); }, 1500); });
    });
  });

  applyLang(store('cl-lang') === 'en' ? 'en' : (doc.lang === 'en' ? 'en' : 'he'));
  syncFavs(); runFilter(); observe();

  /* ---------- Availability form -> WhatsApp ---------- */
  var av = document.getElementById('avail');
  if (av) {
    var form = av.querySelector('[data-avail-form]'), avOpener = null;
    var errEl = av.querySelector('[data-avail-err]');
    var APT = { suite: { he: 'סוויטה (Casa Lily Suite)', en: 'the Suite (Casa Lily Suite)' }, studio: { he: 'סטודיו (Casa Lily Studio)', en: 'the Studio (Casa Lily Studio)' }, both: { he: 'שתי הדירות יחד (הסוויטה והסטודיו)', en: 'both apartments together (Suite and Studio)' } };
    function iso(d) { return d.toISOString().slice(0, 10); }
    function fmt(v) { var p = String(v).split('-'); return p.length === 3 ? p[2] + '.' + p[1] + '.' + p[0] : v; }
    function avFocusables() { return av.querySelectorAll('button, input, a[href]'); }
    function openAvail(e) {
      if (e) e.preventDefault();
      avOpener = e && e.currentTarget;
      var apt = avOpener && avOpener.getAttribute('data-avail');
      if (apt) { var r = form.querySelector('input[name=apt][value="' + apt + '"]'); if (r) r.checked = true; }
      var today = new Date(); form.elements['in'].min = iso(today); form.elements['out'].min = iso(new Date(today.getTime() + 864e5));
      errEl.hidden = true;
      av.hidden = false; document.body.classList.add('menu-open');
      requestAnimationFrame(function () { av.classList.add('open'); });
      var first = form.querySelector('input[name=apt]:checked'); if (first) first.focus();
    }
    function closeAvail() {
      av.classList.remove('open'); av.hidden = true; document.body.classList.remove('menu-open');
      if (avOpener) avOpener.focus();
    }
    document.querySelectorAll('[data-avail]').forEach(function (b) { b.addEventListener('click', openAvail); });
    av.querySelectorAll('[data-avail-close]').forEach(function (b) { b.addEventListener('click', closeAvail); });
    av.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { closeAvail(); return; }
      if (e.key === 'Tab') {
        var f = avFocusables(), a = f[0], z = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
        else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
      }
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var l = lang(), f = form.elements;
      var apt = (form.querySelector('input[name=apt]:checked') || {}).value || 'suite';
      var din = f['in'].value, dout = f['out'].value, ad = parseInt(f['adults'].value, 10) || 0, kids = parseInt(f['kids'].value, 10) || 0;
      var err = '';
      if (!din || !dout) err = l === 'en' ? 'Please choose check-in and check-out dates.' : 'נא לבחור תאריך הגעה ותאריך עזיבה.';
      else if (dout <= din) err = l === 'en' ? 'The check-out date must be after the check-in date.' : 'תאריך העזיבה צריך להיות אחרי תאריך ההגעה.';
      else if (ad < 1) err = l === 'en' ? 'Please enter at least one adult.' : 'נא לציין לפחות מבוגר אחד.';
      if (err) { errEl.textContent = err; errEl.hidden = false; return; }
      errEl.hidden = true;
      var msg = l === 'en'
        ? 'Hi Lilach, I found Casa Lily through the website and would love to check availability for ' + APT[apt].en + '.\nCheck-in: ' + fmt(din) + '\nCheck-out: ' + fmt(dout) + '\nAdults: ' + ad + '\nChildren: ' + kids
        : 'היי לילך, הגעתי דרך האתר של Casa Lily ואשמח לבדוק זמינות ל' + APT[apt].he + '.\nתאריך הגעה: ' + fmt(din) + '\nתאריך עזיבה: ' + fmt(dout) + '\nמבוגרים: ' + ad + '\nילדים: ' + kids;
      window.open('https://wa.me/972544332653?text=' + encodeURIComponent(msg), '_blank', 'noopener');
      closeAvail();
    });
  }

  /* ---------- Reviews carousel buttons ---------- */
  document.querySelectorAll('[data-carousel]').forEach(function (wrap) {
    var track = wrap.querySelector('.rev-track');
    wrap.querySelectorAll('[data-dir]').forEach(function (b) {
      b.addEventListener('click', function () {
        var dir = parseInt(b.getAttribute('data-dir'), 10) * (doc.dir === 'rtl' ? -1 : 1);
        track.scrollBy({ left: dir * track.clientWidth * 0.85, behavior: 'smooth' });
      });
    });
  });
})();
