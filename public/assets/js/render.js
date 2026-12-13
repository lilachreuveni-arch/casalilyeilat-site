/* Casa Lily — shared renderer for guide cards.
   Used by the browser (app.js) and by the static build (scripts/build.mjs),
   so the pre-rendered HTML and the live HTML are always identical. */
(function (root) {
  'use strict';

  var CATS = {
    food:      { he: 'מסעדות ואוכל טוב', en: 'Eat & Drink' },
    coffee:    { he: 'קפה ובוקר', en: 'Coffee & Breakfast' },
    beaches:   { he: 'חופים וים', en: 'Sea & Sun' },
    explore:   { he: 'טבע וחוויות', en: 'Explore' },
    nightlife: { he: 'חיי לילה', en: 'Night Out' },
    shopping:  { he: 'קניות', en: 'Shopping' }
  };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function has(o) { return o && ((o.he && o.he.trim()) || (o.en && o.en.trim())); }
  function bi(o, tag, cls) {
    tag = tag || 'span';
    var he = (o && o.he) || (o && o.en) || '';
    var en = (o && o.en) || (o && o.he) || '';
    if (he === en) return '<' + tag + (cls ? ' class="' + cls + '"' : '') + '>' + esc(he) + '</' + tag + '>';
    return '<' + tag + ' class="he' + (cls ? ' ' + cls : '') + '">' + esc(he) + '</' + tag + '>' +
           '<' + tag + ' class="en' + (cls ? ' ' + cls : '') + '" lang="en">' + esc(en) + '</' + tag + '>';
  }
  function safeUrl(u) {
    u = String(u || '').trim();
    return /^https:\/\//i.test(u) ? u : '';
  }
  function wazeUrl(q) { return 'https://waze.com/ul?q=' + encodeURIComponent(q) + '&navigate=yes'; }
  function gmapsUrl(q) { return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q); }

  var ICON = {
    heart: '<svg aria-hidden="true" viewBox="0 0 24 24" class="ic"><path d="M12 20.3s-7.5-4.6-9.2-9.3C1.6 7.6 3.8 4.5 7 4.5c2 0 3.6 1.1 5 2.9 1.4-1.8 3-2.9 5-2.9 3.2 0 5.4 3.1 4.2 6.5-1.7 4.7-9.2 9.3-9.2 9.3z"/></svg>',
    nav: '<svg aria-hidden="true" viewBox="0 0 24 24" class="ic"><path d="M3.5 11.2 20.5 3.5l-7.7 17-2-7.3z"/></svg>',
    pin: '<svg aria-hidden="true" viewBox="0 0 24 24" class="ic"><path d="M12 21s-6.5-6.2-6.5-11.2a6.5 6.5 0 0 1 13 0C18.5 14.8 12 21 12 21z"/><circle cx="12" cy="9.8" r="2.3"/></svg>',
    link: '<svg aria-hidden="true" viewBox="0 0 24 24" class="ic"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
    clock: '<svg aria-hidden="true" viewBox="0 0 24 24" class="ic"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>'
  };

  function card(p, ctx) {
    ctx = ctx || {};
    var rootPath = ctx.root || '';
    var tagsDef = ctx.tags || {};
    var cat = CATS[p.category] || { he: '', en: '' };
    var img = String(p.image || '').trim();
    var searchText = [p.name && p.name.he, p.name && p.name.en, p.type && p.type.he, p.type && p.type.en,
      p.description && p.description.he, p.description && p.description.en, cat.he, cat.en,
      (p.tags || []).map(function (t) { return tagsDef[t] ? tagsDef[t].he + ' ' + tagsDef[t].en : ''; }).join(' ')
    ].join(' ').toLowerCase();

    var media;
    if (img) {
      var src = /^https:\/\//i.test(img) ? img : rootPath + img.replace(/^\/+/, '');
      var alt = (p.imageAlt && (p.imageAlt.he || p.imageAlt.en)) || (p.name && p.name.he) || '';
      media = '<img src="' + esc(src) + '" alt="' + esc(alt) + '" loading="lazy" decoding="async" width="800" height="560">';
    } else {
      media = '<div class="ph ph-' + esc(p.category) + '" aria-hidden="true"><span class="ph-mark"></span><span class="ph-label">' + esc(cat.en) + '</span></div>';
    }

    var tags = (p.tags || []).filter(function (t) { return tagsDef[t]; }).map(function (t) {
      return '<li class="chip-static">' + bi(tagsDef[t]) + '</li>';
    }).join('');

    var q = p.navQuery || (p.name && (p.name.he || p.name.en)) || '';
    var site = safeUrl(p.website), book = safeUrl(p.bookingUrl);
    var nameHe = (p.name && p.name.he) || '', nameEn = (p.name && p.name.en) || nameHe;

    var h = '';
    h += '<article class="place reveal" id="place-' + esc(p.id) + '" data-id="' + esc(p.id) + '" data-cat="' + esc(p.category) + '" data-tags="' + esc((p.tags || []).join(' ')) + '" data-search="' + esc(searchText) + '">';
    h += '<div class="place-media">' + media + '</div>';
    h += '<div class="place-body">';
    h += '<p class="eyebrow">' + bi(has(p.type) ? p.type : cat) + '</p>';
    h += '<h3 class="place-name">' + bi(p.name) + '</h3>';
    if (has(p.description)) h += bi(p.description, 'p', 'place-desc');
    if (has(p.suitedFor)) h += '<p class="place-fit"><span class="he">למי מתאים: </span><span class="en" lang="en">Best for: </span>' + bi(p.suitedFor) + '</p>';
    if (has(p.address)) h += '<p class="place-meta">' + ICON.pin + bi(p.address) + '</p>';
    if (has(p.hours)) h += '<p class="place-meta">' + ICON.clock + bi(p.hours) + '</p>';
    if (tags) h += '<ul class="chips-static" aria-label="תגיות">' + tags + '</ul>';
    h += '<div class="place-actions">';
    h += '<a class="btn btn-sm" href="' + esc(wazeUrl(q)) + '" target="_blank" rel="noopener">' + ICON.nav + '<span>Waze</span><span class="sr-only he"> — ניווט אל ' + esc(nameHe) + ' (נפתח בחלון חדש)</span><span class="sr-only en" lang="en"> — navigate to ' + esc(nameEn) + ' (opens in a new window)</span></a>';
    h += '<a class="btn btn-sm btn-ghost" href="' + esc(gmapsUrl(q)) + '" target="_blank" rel="noopener">' + ICON.pin + '<span>Google Maps</span><span class="sr-only he"> — ' + esc(nameHe) + ' (נפתח בחלון חדש)</span><span class="sr-only en" lang="en"> — ' + esc(nameEn) + ' (opens in a new window)</span></a>';
    if (site) h += '<a class="btn btn-sm btn-ghost" href="' + esc(site) + '" target="_blank" rel="noopener">' + ICON.link + '<span class="he">לאתר</span><span class="en" lang="en">Website</span><span class="sr-only"> (' + esc(nameEn) + ')</span></a>';
    if (book) h += '<a class="btn btn-sm btn-ghost" href="' + esc(book) + '" target="_blank" rel="noopener">' + ICON.link + '<span class="he">להזמנה</span><span class="en" lang="en">Book</span><span class="sr-only"> (' + esc(nameEn) + ')</span></a>';
    h += '<button type="button" class="fav" data-fav="' + esc(p.id) + '" aria-pressed="false">' + ICON.heart +
         '<span class="sr-only he">שמירה במועדפים: ' + esc(nameHe) + '</span><span class="sr-only en" lang="en">Save to favourites: ' + esc(nameEn) + '</span></button>';
    h += '</div></div></article>';
    return h;
  }

  function list(data, filter, ctx) {
    var places = (data.places || []).filter(function (p) { return p && p.published !== false; });
    if (filter) places = places.filter(filter);
    ctx = ctx || {};
    ctx.tags = data.tags || {};
    return places.map(function (p) { return card(p, ctx); }).join('');
  }

  var api = { CATS: CATS, card: card, list: list, esc: esc, wazeUrl: wazeUrl, gmapsUrl: gmapsUrl, ICON: ICON };
  root.CL_RENDER = api;
})(typeof window !== 'undefined' ? window : globalThis);
