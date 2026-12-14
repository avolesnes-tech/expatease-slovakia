var DISTRICTS_BA = ['Staré Mesto','Ružinov','Nové Mesto','Karlova Ves','Petržalka','Dúbravka','Rača','Vrakuňa','Podunajské Biskupice','Lamač','Devín','Devínska Nová Ves','Záhorská Bystrica','Vajnory','Jarovce','Rusovce','Čunovo'];
/* ExpatBase — dynamic business listings from Supabase
   Reads window.EB_CATEGORY, loads approved businesses for that category,
   takes over the page's listings grid: removes any hardcoded/sample cards
   and shows real businesses, or a clean empty state.
   Also records privacy-first, anonymous engagement events (profile views,
   profile clicks, website click-throughs) to power monthly Pro stats.
   Self-contained: no external dependency, safe to fail. */
(function () {
  var SB = 'https://etxqrlrqbjcbjmitnspv.supabase.co';
  var KEY = 'sb_publishable_i38f7jyt2HYOjUTNuOsklg_aMofdDvE';
  var CATEGORY = window.EB_CATEGORY;
  var LATEST = window.EB_LATEST;          // homepage: show the N newest listings
  if (!CATEGORY && !LATEST) return;

  /* ── anonymous visitor id (no personal data) ── */
  /* store the anonymous id only after cookie consent (ePrivacy); without consent
     events are still counted, but nothing is written to the visitor's device */
  function canStore() {
    try { return localStorage.getItem('ee_cookie_consent') === 'granted'; } catch (e) { return false; }
  }
  function vid() {
    if (!canStore()) return null;
    try {
      var v = localStorage.getItem('eb_vid');
      if (!v) {
        v = (window.crypto && crypto.randomUUID)
          ? crypto.randomUUID()
          : ('v' + Date.now() + Math.random().toString(36).slice(2));
        localStorage.setItem('eb_vid', v);
      }
      return v;
    } catch (e) { return null; }
  }
  /* dedupe profile impressions to once per visitor per business per day */
  function seenToday(id) {
    if (!canStore()) return false;
    try {
      var day = new Date().toISOString().slice(0, 10);
      var o = JSON.parse(localStorage.getItem('eb_seen') || '{}');
      if (o.day !== day) o = { day: day, ids: {} };
      if (o.ids[id]) return true;
      o.ids[id] = 1;
      localStorage.setItem('eb_seen', JSON.stringify(o));
      return false;
    } catch (e) { return false; }
  }
  function track(type, bizId) {
    if (!bizId) return;
    try {
      fetch(SB + '/rest/v1/events', {
        method: 'POST',
        headers: {
          apikey: KEY, Authorization: 'Bearer ' + KEY,
          'Content-Type': 'application/json', Prefer: 'return=minimal'
        },
        body: JSON.stringify({ business_id: bizId, type: type, visitor_id: vid() }),
        keepalive: true
      }).catch(function () {});
    } catch (e) { /* never break the page */ }
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function initials(n) {
    return String(n || '?').trim().split(/\s+/).slice(0, 2)
      .map(function (w) { return w[0]; }).join('').toUpperCase();
  }
  function findGrid() {
    return document.querySelector('[data-eb-grid]')
      || document.querySelector('[id$="-grid"]')
      || (function () {
        var secs = document.querySelectorAll('.cards-section');
        for (var i = 0; i < secs.length; i++) if (secs[i].querySelector('.empty-state')) return secs[i];
        return secs[0] || null;
      })();
  }
  function injectCSS() {
    if (document.getElementById('ebl-css')) return;
    var st = document.createElement('style');
    st.id = 'ebl-css';
    st.textContent =
    ".ebl-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:20px}" +
    /* homepage carousel: native scroll-snap, so swipe, keyboard and screen readers all work */
    ".ebl-railwrap{position:relative}" +
    ".ebl-rail{display:flex;gap:20px;overflow-x:auto;scroll-snap-type:x mandatory;scroll-behavior:smooth;padding:6px 2px 14px;scrollbar-width:none;-ms-overflow-style:none}" +
    ".ebl-rail::-webkit-scrollbar{display:none}" +
    ".ebl-rail>.ebl-card{flex:0 0 318px;scroll-snap-align:start}" +
    ".ebl-nav{position:absolute;top:calc(50% - 10px);transform:translateY(-50%);width:46px;height:46px;border-radius:50%;border:1px solid #E4EBF3;background:#fff;box-shadow:0 3px 14px rgba(26,79,138,.14);cursor:pointer;display:flex;align-items:center;justify-content:center;color:#1A4F8A;font-size:19px;line-height:1;z-index:3;transition:opacity .15s,box-shadow .15s}" +
    ".ebl-nav:hover{box-shadow:0 4px 18px rgba(26,79,138,.22)}" +
    ".ebl-nav[disabled]{opacity:.3;cursor:default;box-shadow:none}" +
    ".ebl-nav.prev{left:-23px}.ebl-nav.next{right:-23px}" +
    "@media(max-width:1060px){.ebl-nav{display:none}.ebl-rail{padding-left:0;padding-right:0}}" +
    "@media(max-width:420px){.ebl-rail>.ebl-card{flex:0 0 86%}}" +
    ".ebl-card{background:#fff;border:1px solid #E4EBF3;border-radius:18px;padding:22px;box-shadow:0 2px 16px rgba(26,79,138,.08);display:flex;flex-direction:column;gap:12px;font-family:'DM Sans',system-ui,sans-serif;transition:transform .2s,box-shadow .2s}" +
    ".ebl-card:hover{transform:translateY(-4px);box-shadow:0 14px 40px rgba(26,79,138,.16)}" +
    ".ebl-head{display:flex;gap:14px;align-items:center;min-width:0}" +
    ".ebl-hd{min-width:0}" +
    ".ebl-av{width:52px;height:52px;border-radius:14px;flex:0 0 auto;display:flex;align-items:center;justify-content:center;color:#fff;font-family:'Urbanist',system-ui,sans-serif;font-weight:800;font-size:18px;background:linear-gradient(135deg,#1A4F8A,#2E9E6B);overflow:hidden}" +
    ".ebl-av.has-logo{background:#fff;border:1px solid #E4EBF3}" +
    ".ebl-av img{width:100%;height:100%;object-fit:contain;display:block;padding:5px}" +
    ".ebl-name{font-family:'Urbanist',system-ui,sans-serif;font-weight:700;font-size:1.1rem;color:#0F3360;line-height:1.2;overflow-wrap:anywhere;word-break:break-word}" +
    ".ebl-cat{font-size:.82rem;color:#6B7A90;line-height:1.4;margin-top:2px}" +
    ".ebl-badges{display:flex;gap:6px;flex-wrap:wrap}" +
    ".ebl-badge{font-family:'Urbanist',system-ui,sans-serif;font-weight:700;font-size:.7rem;letter-spacing:.04em;padding:3px 9px;border-radius:999px}" +
    ".ebl-en{background:#E6F7EF;color:#1D7A50}" +
    ".ebl-prem{background:linear-gradient(135deg,#0F3360,#2563EB);color:#fff}" +
    ".ebl-desc{font-size:.92rem;color:#3B4A5E;margin:0;line-height:1.5;overflow-wrap:anywhere;word-break:break-word}" +
    ".ebl-contact{display:flex;flex-direction:column;gap:7px}" +
    ".ebl-row{display:flex;gap:9px;align-items:flex-start;font-size:.9rem;color:#3B4A5E;text-decoration:none;min-width:0;overflow-wrap:anywhere;word-break:break-word}" +
    ".ebl-row span{color:#2E9E6B;flex:0 0 auto}" +
    "a.ebl-row:hover{color:#1A4F8A}" +
    ".ebl-links{display:flex;gap:8px;flex-wrap:wrap;font-size:.86rem;padding-top:10px;border-top:1px solid #EEF3F8}" +
    ".ebl-links a{color:#1A4F8A;font-weight:600;text-decoration:none}" +
    ".ebl-links a:hover{text-decoration:underline}" +
    ".ebl-profile{display:inline-block;margin-top:auto;padding-top:14px;color:#1A4F8A;font-family:'Urbanist',system-ui,sans-serif;font-weight:700;font-size:.9rem;text-decoration:none} .ebl-profile:hover{text-decoration:underline}" +
    ".ebl-subnote{font-family:'DM Sans',system-ui,sans-serif;font-size:.95rem;color:#3B4A5E;background:#F2F7FC;border:1px solid #E4EBF3;border-radius:12px;padding:12px 16px;margin:0 0 18px}" +
    ".ebl-subnote a{color:#1A4F8A;font-weight:600}" +
    ".ebl-empty{text-align:center;max-width:520px;margin:16px auto;padding:44px 26px;background:#fff;border:1px solid #E4EBF3;border-radius:20px;box-shadow:0 2px 16px rgba(26,79,138,.06);font-family:'DM Sans',system-ui,sans-serif}" +
    ".ebl-empty h3{font-family:'Urbanist',system-ui,sans-serif;font-weight:800;color:#0F3360;font-size:1.3rem;margin:0 0 10px}" +
    ".ebl-empty p{color:#6B7A90;margin:0 0 20px;line-height:1.55}" +
    ".ebl-empty a{display:inline-block;background:linear-gradient(135deg,#1D7A50,#2E9E6B);color:#fff;font-family:'Urbanist',system-ui,sans-serif;font-weight:700;text-decoration:none;padding:12px 22px;border-radius:999px}";
    document.head.appendChild(st);
  }
  /* under the name: the business's subcategories on category pages,
     the main category on the homepage (where categories are mixed) */
  function cardLabel(b) {
    var subs = (Array.isArray(b.subcategories) ? b.subcategories : []).filter(Boolean);
    if (!subs.length) return b.category || '';
    var named = subs.filter(function (x) { return x !== 'Other'; });
    return named.length ? named.join(' \u00b7 ') : (b.category || '');
  }
  function card(b) {
    /* founding partners get Pro-level display (website/socials) during launch */
    var prem = b.plan === 'premium' || b.plan === 'founding';
    var badges = [
      b.english_speaking ? '<span class="ebl-badge ebl-en">English-speaking</span>' : '',
      prem ? '<span class="ebl-badge ebl-prem">Founding Partner</span>' : ''
    ].join('');
    var contact = [
      b.phone ? '<a href="tel:' + esc(b.phone) + '" class="ebl-row"><span>☎</span>' + esc(b.phone) + '</a>' : '',
      b.email ? '<a href="mailto:' + esc(b.email) + '" class="ebl-row"><span>✉</span>' + esc(b.email) + '</a>' : '',
      b.address ? '<div class="ebl-row"><span>◎</span>' + esc(/bratislava/i.test(b.address) ? b.address : (DISTRICTS_BA.indexOf(b.district) !== -1 ? b.address + ', ' + b.district + ', Bratislava' : b.address)) + '</div>' : ''
    ].join('');
    var extra = '';
    if (prem) {
      var s = b.social_links || {};
      var links = [
        b.website ? '<a class="ebl-weblink" href="' + esc(b.website) + '" target="_blank" rel="noopener">Website</a>' : '',
        s.instagram ? '<a class="ebl-weblink" href="' + esc(s.instagram) + '" target="_blank" rel="noopener">Instagram</a>' : '',
        s.facebook ? '<a class="ebl-weblink" href="' + esc(s.facebook) + '" target="_blank" rel="noopener">Facebook</a>' : '',
        s.linkedin ? '<a class="ebl-weblink" href="' + esc(/^https?:\/\//i.test(s.linkedin) ? s.linkedin : 'https://' + s.linkedin) + '" target="_blank" rel="noopener">LinkedIn</a>' : ''
      ].filter(Boolean).join(' · ');
      var _slug = window.EB_SLUGS && window.EB_SLUGS[b.id];
      var prof = '<a class="ebl-profile" href="' + (_slug ? '/experts/' + esc(_slug) : 'expert.html?id=' + esc(b.id)) + '">View full profile \u2192</a>';
      extra = (links ? '<div class="ebl-links">' + links + '</div>' : '') + prof;
    }
    var _fSubs = (Array.isArray(b.subcategories) ? b.subcategories : []).filter(Boolean).map(function (x) { return norm(x); }).join('|');
    var _fLangs = (Array.isArray(b.languages) ? b.languages : []).filter(Boolean).map(function (x) { return norm(x); }).join('|');
    return '<div class="ebl-card" data-eb-id="' + esc(b.id) + '"' +
      ' data-eb-subs="' + esc(_fSubs) + '"' +
      ' data-eb-langs="' + esc(_fLangs) + '"' +
      ' data-eb-eng="' + (b.english_speaking ? '1' : '0') + '"' +
      ' data-eb-district="' + esc(norm(b.district)) + '">' +
      '<div class="ebl-head">' + avatar(b) +
      '<div class="ebl-hd"><div class="ebl-name">' + esc(b.name) + '</div>' +
      '<div class="ebl-cat">' + esc(cardLabel(b)) + '</div></div></div>' +
      (badges.replace(/\s/g, '') ? '<div class="ebl-badges">' + badges + '</div>' : '') +
      (b.description ? '<p class="ebl-desc">' + esc(b.description) + '</p>' : '') +
      '<div class="ebl-contact">' + contact + '</div>' + extra + '</div>';
  }
  function setupTracking(holder) {
    /* impressions: one 'view' per visitor per business per day */
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            io.unobserve(en.target);
            var id = en.target.getAttribute('data-eb-id');
            if (id && !seenToday(id)) track('view', id);
          }
        });
      }, { threshold: 0.5 });
      holder.querySelectorAll('.ebl-card').forEach(function (c) { io.observe(c); });
    }
    /* clicks: website click-throughs, contact clicks, and profile clicks */
    holder.addEventListener('click', function (e) {
      var cardEl = e.target.closest('.ebl-card');
      if (!cardEl) return;
      var id = cardEl.getAttribute('data-eb-id');
      if (!id) return;
      var link = e.target.closest('a');
      if (link) {
        var href = link.getAttribute('href') || '';
        if (link.classList.contains('ebl-weblink') || /^https?:/i.test(href)) { track('website_click', id); return; }
        if (/^tel:|^mailto:/i.test(href)) { track('contact_click', id); return; }
      }
      track('profile_click', id);
    });
  }
  // A logo earns far more trust than two letters, so use it whenever there is one.
  function avatar(b) {
    if (b.logo_url) {
      return '<div class="ebl-av has-logo" data-ini="' + esc(initials(b.name)) + '">' +
        '<img src="' + esc(b.logo_url) + '" alt="' + esc(b.name) + '" loading="lazy"></div>';
    }
    return '<div class="ebl-av">' + esc(initials(b.name)) + '</div>';
  }
  // If a logo fails to load we must not leave a broken image in the card.
  function wireLogoFallback(holder) {
    var imgs = holder.querySelectorAll('.ebl-av.has-logo img');
    for (var i = 0; i < imgs.length; i++) {
      (function (img) {
        img.addEventListener('error', function () {
          var box = img.parentNode;
          if (!box) return;
          box.className = 'ebl-av';
          box.textContent = box.getAttribute('data-ini') || '';
        });
      })(imgs[i]);
    }
  }
  function navBtn(dir, glyph, label) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'ebl-nav ' + dir;
    b.setAttribute('aria-label', label);
    b.textContent = glyph;
    return b;
  }
  function wireRail(wrap, rail) {
    var prev = wrap.querySelector('.ebl-nav.prev');
    var next = wrap.querySelector('.ebl-nav.next');
    function step() {
      var first = rail.querySelector('.ebl-card');
      return first ? first.getBoundingClientRect().width + 20 : 320;
    }
    function sync() {
      var max = rail.scrollWidth - rail.clientWidth - 2;
      prev.disabled = rail.scrollLeft <= 2;
      next.disabled = rail.scrollLeft >= max;
      // nothing to scroll: no point showing the arrows at all
      var none = rail.scrollWidth <= rail.clientWidth + 2;
      prev.style.display = next.style.display = none ? 'none' : '';
    }
    prev.addEventListener('click', function () { rail.scrollLeft -= step(); });
    next.addEventListener('click', function () { rail.scrollLeft += step(); });
    rail.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);
    setTimeout(sync, 60);
    sync();
  }
  /* ── optional ?sub=<subcategory> from the homepage search ── */
  var SUBNOTE = '';
  var INIT_SUB = '';
  function norm(t) {
    return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  }
  function applySub(rows) {
    var sub = '';
    try { sub = new URLSearchParams(location.search).get('sub') || ''; } catch (e) {}
    if (!sub || LATEST) return rows;
    var want = norm(sub);
    var hit = rows.filter(function (b) {
      return (Array.isArray(b.subcategories) ? b.subcategories : []).some(function (x) { return norm(x) === want; });
    });
    var all = '<a href="' + location.pathname.split('/').pop() + '">Show all in this category</a>';
    if (hit.length) {
      // keep every listing loaded; the filter is preselected instead,
      // so the visitor can widen the search without reloading
      INIT_SUB = want;
      SUBNOTE = 'Showing: <strong>' + esc(sub) + '</strong> \u00b7 ' + all;
      return rows;
    }
    SUBNOTE = rows.length
      ? 'No <strong>' + esc(sub) + '</strong> listed yet \u2014 here is everyone in this category.'
      : '';
    return rows;
  }
  function render(rows) {
    var grid = findGrid();
    if (!grid) return;
    injectCSS();
    // Take over the grid: remove any hardcoded/sample cards or empty state.
    grid.innerHTML = '';
    if (SUBNOTE) {
      var note = document.createElement('div');
      note.className = 'ebl-subnote';
      note.innerHTML = SUBNOTE;
      grid.appendChild(note);
    }
    if (rows && rows.length) {
      var holder = document.createElement('div');
      if (LATEST) {
        // One row the visitor can swipe through, instead of a tall block of cards.
        var wrap = document.createElement('div');
        wrap.className = 'ebl-railwrap';
        holder.className = 'ebl-rail';
        holder.innerHTML = rows.map(card).join('');
        wrap.appendChild(holder);
        wrap.appendChild(navBtn('prev', '\u2190', 'Previous listings'));
        wrap.appendChild(navBtn('next', '\u2192', 'Next listings'));
        grid.appendChild(wrap);
        wireRail(wrap, holder);
      } else {
        holder.className = 'ebl-grid';
        holder.innerHTML = rows.map(card).join('');
        grid.appendChild(holder);
      }
      setupTracking(holder);
      wireLogoFallback(holder);
      if (!LATEST) wireFilters(holder, rows);
    } else if (LATEST) {
      var sec = grid.closest ? grid.closest('section') : null;
      if (sec) sec.style.display = 'none';
    } else {
      grid.innerHTML =
        '<div class="ebl-empty"><h3>No listings yet</h3>' +
        '<p>Be among the first verified English-speaking professionals in this category to appear here.</p>' +
        '<a href="index.html#submit">List your business →</a></div>';
    }
  }
  /* ── client-side filtering of the rendered category cards ──
     Builds the filter controls from the real listings (so every option
     always has at least one match), keeps the desktop bar and the mobile
     drawer in sync, and shows/hides cards. */
  function updateResultsCount(n) {
    var el = document.querySelector('[data-eb-results]');
    if (!el) return;
    var noun = el.getAttribute('data-eb-noun') || 'listings';
    var scope = el.getAttribute('data-eb-scope') || 'in Bratislava';
    var bar = el.closest('.results-bar');
    el.innerHTML = n > 0
      ? 'Showing <strong>' + n + ' ' + noun + '</strong> ' + scope
      : 'No matching ' + noun + ' ' + scope;
    if (bar) bar.style.display = '';
  }
  var TYPE_LABEL = {
    'Doctors & Specialists': 'Specialty', 'Lawyers & Legal': 'Practice area',
    'Handymen': 'Trade', 'Sports & Leisure': 'Activity', 'Banks & Finance': 'Type',
    'Real Estate': 'Type', 'Schools & Learning': 'Type'
  };
  var LANGNAME = { german: 'German', ukrainian: 'Ukrainian', russian: 'Russian',
    hungarian: 'Hungarian', french: 'French', italian: 'Italian', spanish: 'Spanish',
    polish: 'Polish', czech: 'Czech', arabic: 'Arabic', chinese: 'Chinese' };
  function isWide(d) {
    d = norm(d);
    return d.indexOf('wide') !== -1 || d === 'citywide' || d === 'bratislava';
  }
  function wireFilters(holder, rows) {
    var desk = document.querySelector('.filter-desktop');
    var drawer = document.getElementById('filterDrawer');
    if (!desk && !drawer) return;

    /* options straight from the data, with counts */
    var subs = {}, dists = {}, langs = {};
    rows.forEach(function (b) {
      var seen = {};
      (Array.isArray(b.subcategories) ? b.subcategories : []).filter(Boolean).forEach(function (s) {
        var k = norm(s);
        if (seen[k]) return; seen[k] = 1;
        if (!subs[k]) subs[k] = { label: s, n: 0 };
        subs[k].n++;
      });
      if (b.district && !isWide(b.district)) {
        var dk = norm(b.district);
        if (!dists[dk]) dists[dk] = { label: b.district, n: 0 };
        dists[dk].n++;
      }
      var ls = {};
      (Array.isArray(b.languages) ? b.languages : []).forEach(function (l) {
        var lk = norm(l);
        if (LANGNAME[lk] && !ls[lk]) { ls[lk] = 1; langs[lk] = (langs[lk] || 0) + 1; }
      });
    });
    var typeKeys = Object.keys(subs).sort(function (a, b) {
      if (a === 'other') return 1; if (b === 'other') return -1;
      return subs[a].label.localeCompare(subs[b].label);
    });
    var distKeys = Object.keys(dists).sort(function (a, b) {
      if (a === 'online') return 1; if (b === 'online') return -1;
      return dists[a].label.localeCompare(dists[b].label);
    });
    var langKeys = Object.keys(langs).sort(function (a, b) { return langs[b] - langs[a]; });
    var showType = typeKeys.length > 1, showDist = distKeys.length > 1, showLang = langKeys.length > 0;
    var typeLabel = TYPE_LABEL[CATEGORY] || 'Service';

    function sel(kind, label, keys, src, all) {
      return '<select class="filter-select" data-ebf="' + kind + '" aria-label="Filter by ' + esc(label.toLowerCase()) + '"><option value="">' + all + '</option>' +
        keys.map(function (k) {
          return '<option value="' + esc(k) + '">' + esc(src[k].label) + (kind === 'type' ? ' (' + src[k].n + ')' : '') + '</option>';
        }).join('') + '</select>';
    }
    function pills() {
      return '<div class="lang-pills" role="group" aria-label="Also speaks">' +
        langKeys.map(function (k) {
          return '<button type="button" class="lang-pill" aria-pressed="false" data-ebf-lang="' + k + '">' + LANGNAME[k] + '</button>';
        }).join('') + '</div>';
    }
    var parts = [];
    if (showType) parts.push([typeLabel, sel('type', typeLabel, typeKeys, subs, 'All')]);
    if (showDist) parts.push(['District', sel('dist', 'District', distKeys, dists, 'All districts')]);
    if (showLang) parts.push(['Also speaks', pills()]);

    var fbar = document.getElementById('filterBar');
    if (!parts.length) { if (fbar) fbar.style.display = 'none'; return; }

    /* desktop bar */
    if (desk) {
      desk.innerHTML = parts.map(function (p) {
        return '<div class="filter-group"><span class="filter-label">' + esc(p[0]) + '</span>' + p[1] + '</div>';
      }).join('');
    }
    var oldReset = document.getElementById('filterReset');
    var reset = document.createElement('button');
    reset.type = 'button'; reset.className = 'filter-reset'; reset.id = 'filterReset';
    reset.textContent = 'Reset filters';
    if (oldReset && oldReset.parentNode) oldReset.parentNode.replaceChild(reset, oldReset);
    else if (desk && desk.parentNode) desk.parentNode.appendChild(reset);

    /* mobile drawer */
    var applyBtn = drawer ? drawer.querySelector('.drawer-apply') : null;
    if (drawer) {
      Array.prototype.forEach.call(drawer.querySelectorAll('.drawer-section, .ebf-drawer-reset'), function (s) {
        s.parentNode.removeChild(s);
      });
      var box = document.createElement('div');
      box.innerHTML = parts.map(function (p) {
        return '<div class="drawer-section"><div class="drawer-section-title">' + esc(p[0]) + '</div>' +
          p[1].replace('class="filter-select"', 'class="filter-select" style="width:100%"') + '</div>';
      }).join('') +
        '<button type="button" class="ebf-drawer-reset" style="display:block;margin:0 auto 14px;background:none;border:0;color:#1A4F8A;font:600 .9rem \'DM Sans\',system-ui,sans-serif;text-decoration:underline;cursor:pointer">Reset filters</button>';
      while (box.firstChild) drawer.insertBefore(box.firstChild, applyBtn || null);
      if (applyBtn) {
        applyBtn.addEventListener('click', function () {
          setTimeout(function () {
            var y = holder.getBoundingClientRect().top + window.pageYOffset - 140;
            window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
          }, 50);
        });
      }
    }

    /* no-match message */
    var nomatch = document.createElement('div');
    nomatch.className = 'ebl-empty';
    nomatch.style.display = 'none';
    nomatch.innerHTML = '<h3>No matches</h3><p>Nobody fits all of these filters yet. Try removing one.</p>' +
      '<a href="#" class="ebf-reset-link">Reset filters</a>';
    holder.parentNode.insertBefore(nomatch, holder.nextSibling);

    var state = { type: (INIT_SUB && subs[INIT_SUB]) ? INIT_SUB : '', dist: '', langs: {} };
    var mobBtn = document.getElementById('filterMobileBtn');

    function sync() {
      Array.prototype.forEach.call(document.querySelectorAll('select[data-ebf]'), function (s) {
        s.value = state[s.getAttribute('data-ebf')] || '';
      });
      Array.prototype.forEach.call(document.querySelectorAll('[data-ebf-lang]'), function (p) {
        var on = !!state.langs[p.getAttribute('data-ebf-lang')];
        p.classList.toggle('active', on);
        p.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    function apply() {
      var cards = holder.querySelectorAll('.ebl-card');
      var shown = 0;
      for (var i = 0; i < cards.length; i++) {
        var c = cards[i];
        var csubs = (c.getAttribute('data-eb-subs') || '').split('|');
        var clangs = (c.getAttribute('data-eb-langs') || '').split('|');
        var cd = c.getAttribute('data-eb-district') || '';
        var ok = true;
        if (state.type) ok = csubs.indexOf(state.type) !== -1;
        if (ok && state.dist) ok = cd === state.dist || (state.dist !== 'online' && isWide(cd));
        if (ok) for (var lk in state.langs) if (clangs.indexOf(lk) === -1) { ok = false; break; }
        c.style.display = ok ? '' : 'none';
        if (ok) shown++;
      }
      updateResultsCount(shown);
      nomatch.style.display = shown ? 'none' : '';
      holder.style.display = shown ? '' : 'none';
      var active = (state.type ? 1 : 0) + (state.dist ? 1 : 0) + Object.keys(state.langs).length;
      if (applyBtn) applyBtn.textContent = shown ? 'Show ' + shown + (shown === 1 ? ' result' : ' results') : 'No matches';
      if (mobBtn) {
        var badge = mobBtn.querySelector('.ebf-count');
        if (!badge) { badge = document.createElement('span'); badge.className = 'ebf-count'; mobBtn.appendChild(badge); }
        badge.textContent = active ? ' (' + active + ')' : '';
      }
    }
    function userChanged() {
      var note = document.querySelector('.ebl-subnote');
      if (note) note.parentNode.removeChild(note);
      sync(); apply();
    }
    function resetAll() { state.type = ''; state.dist = ''; state.langs = {}; userChanged(); }

    [desk, drawer].forEach(function (c) {
      if (!c) return;
      c.addEventListener('change', function (e) {
        var k = e.target.getAttribute && e.target.getAttribute('data-ebf');
        if (!k) return;
        state[k] = e.target.value;
        userChanged();
      });
      c.addEventListener('click', function (e) {
        var p = e.target.closest('[data-ebf-lang]');
        if (p) {
          e.preventDefault(); e.stopPropagation();
          var k = p.getAttribute('data-ebf-lang');
          if (state.langs[k]) delete state.langs[k]; else state.langs[k] = 1;
          userChanged();
          return;
        }
        if (e.target.closest('.ebf-drawer-reset')) { e.preventDefault(); resetAll(); }
      });
    });
    reset.addEventListener('click', resetAll);
    nomatch.addEventListener('click', function (e) {
      if (e.target.closest('.ebf-reset-link')) { e.preventDefault(); resetAll(); }
    });
    sync(); apply();
  }
  function load() {
    var url = LATEST
      ? SB + '/rest/v1/businesses?status=eq.approved&select=*&order=created_at.desc&limit=' +
        encodeURIComponent(LATEST)
      : (function(){
          var extraSubs = Array.isArray(window.EB_CATEGORY_SUBS) ? window.EB_CATEGORY_SUBS : [];
          if (extraSubs.length) {
            // OR: category matches, OR any of the extra subcategories match
            var subFilters = extraSubs.map(function(s){
              return 'subcategories.cs.{"' + s.replace(/"/g,'\\"') + '"}';
            });
            var orParts = ['category.eq.' + CATEGORY].concat(subFilters);
            return SB + '/rest/v1/businesses?status=eq.approved&or=(' +
              orParts.map(encodeURIComponent).join(',') +
              ')&select=*&order=plan.desc,created_at.desc';
          }
          return SB + '/rest/v1/businesses?status=eq.approved&category=eq.' +
            encodeURIComponent(CATEGORY) + '&select=*&order=plan.desc,created_at.desc';
        })();
    fetch(url, { headers: { apikey: KEY, Authorization: 'Bearer ' + KEY } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (rows) { if (rows) render(applySub(Array.isArray(rows) ? rows : [])); })
      .catch(function () { /* leave page untouched on failure */ });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', load);
  } else { load(); }
})();
