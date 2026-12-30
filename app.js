(() => {
  'use strict';

  const D = window.D;
  if (!D || !Array.isArray(D.units)) return;

  const KEY_V2 = 'bilisim-uygulama-v2';
  const KEY_V1 = 'bilisim-uygulama-v1';
  const THEME_KEY = 'bilisim-theme';
  const LV = { 'Kolay': 'easy', 'Orta': 'mid', 'İleri': 'hard' };

  const PATHS = [
    { id: 'baslangic', label: 'Sıfırdan Başlayan', units: [1, 2, 3, 4, 5, 6], note: 'Önce temel üniteleri oku. Sonra ofis araçlarına geç.' },
    { id: 'ofis', label: 'Ofis / Staj', units: [5, 6, 7, 8, 21], note: 'Excel ve Outlook günlük işin büyük kısmını oluşturur.' },
    { id: 'yazilim', label: 'Yazılımcı', units: [9, 10, 11, 12, 13, 18, 23, 25, 26, 27], note: "Algoritmayla başla, Python, REST API, veri yapıları ve modern web ile derinleş." },
    { id: 'veri', label: 'Veri Analisti', units: [6, 9, 10, 12, 14, 25], note: "Excel'i ve veritabanı dilini (SQL) sağlam öğren. Veriyi ileri Python ile işle." },
    { id: 'sistem', label: 'BT Destek / DevOps', units: [1, 2, 3, 4, 17, 20, 21, 22], note: 'Donanım ve sistem temelini sağlam tut. Docker, Kubernetes ve buluta ilerle.' },
    { id: 'ai', label: 'Yapay Zekâ', units: [9, 10, 14, 15, 16, 25, 26], note: 'Önce Python ve veri analizi. Sonra yapay zekâ, makine öğrenmesi ve algoritmalar.' },
    { id: 'siber', label: 'Siber Güvenlik', units: [1, 2, 3, 4, 9, 10, 13, 17, 24], note: 'Ağ, sistem ve kriptografi temelini iyi kur. Denemeleri yalnızca izinli ortamda yap.' }
  ];

  const UNITS = D.units;
  const app = document.getElementById('app');
  const readBar = document.querySelector('#readProgress > span');
  const fabTop = document.getElementById('fabTop');
  const toastEl = document.getElementById('toast');
  const searchModal = document.getElementById('searchModal');
  const globalSearchInput = document.getElementById('globalSearchInput');
  const globalSearchResults = document.getElementById('globalSearchResults');

  const defaultState = () => ({
    done: [],
    favs: [],
    notes: {},
    checks: {},
    quiz: null,
    quizHistory: [],
    wrongIds: [],
    lastUnit: null,
    streak: { count: 0, lastDate: null },
    goal: null
  });

  let ST = loadState();
  let QZ = null;
  let HOME_FILTER = { q: '', mode: 'all' };
  let GLOSS_STATE = { q: '', letter: 'Tümü', flash: false, fi: 0, flipped: false, order: [] };
  let toastTimer = null;
  let currentRoute = 'home';

  function loadState() {
    try {
      const raw = localStorage.getItem(KEY_V2);
      if (raw) return normalizeState(JSON.parse(raw));
      const old = localStorage.getItem(KEY_V1);
      if (old) {
        const parsed = JSON.parse(old);
        const migrated = normalizeState({ done: parsed.done || [], quiz: parsed.quiz || null });
        localStorage.setItem(KEY_V2, JSON.stringify(migrated));
        return migrated;
      }
    } catch (e) {}
    return defaultState();
  }

  function normalizeState(obj) {
    const base = defaultState();
    if (!obj || typeof obj !== 'object') return base;
    return {
      done: Array.isArray(obj.done) ? [...new Set(obj.done.filter(n => typeof n === 'number'))].sort((a, b) => a - b) : [],
      favs: Array.isArray(obj.favs) ? [...new Set(obj.favs.filter(n => typeof n === 'number'))].sort((a, b) => a - b) : [],
      notes: obj.notes && typeof obj.notes === 'object' ? obj.notes : {},
      checks: obj.checks && typeof obj.checks === 'object' ? obj.checks : {},
      quiz: obj.quiz && typeof obj.quiz.score === 'number' ? obj.quiz : null,
      quizHistory: Array.isArray(obj.quizHistory) ? obj.quizHistory.slice(0, 10) : [],
      wrongIds: Array.isArray(obj.wrongIds) ? [...new Set(obj.wrongIds.filter(n => typeof n === 'number'))] : [],
      lastUnit: typeof obj.lastUnit === 'number' ? obj.lastUnit : null,
      streak: obj.streak && typeof obj.streak.count === 'number' ? obj.streak : { count: 0, lastDate: null },
      goal: typeof obj.goal === 'string' ? obj.goal : null
    };
  }

  function save() {
    try {
      localStorage.setItem(KEY_V2, JSON.stringify(ST));
    } catch (e) {}
  }

  function localDateKey(d = new Date()) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function touchStreak() {
    const today = localDateKey();
    if (ST.streak.lastDate === today) return;
    const y = new Date();
    y.setDate(y.getDate() - 1);
    const yesterday = localDateKey(y);
    ST.streak = {
      count: ST.streak.lastDate === yesterday ? ST.streak.count + 1 : 1,
      lastDate: today
    };
  }

  const esc = s => String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  const trLower = s => String(s || '').toLocaleLowerCase('tr-TR');
  const fmt = s => esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');

  function highlightText(text, query) {
    const raw = String(text);
    const q = (query || '').trim();
    if (!q) return esc(raw);
    const lowerRaw = trLower(raw);
    const lowerQ = trLower(q);
    const idx = lowerRaw.indexOf(lowerQ);
    if (idx < 0) return esc(raw);
    return esc(raw.slice(0, idx)) + '<mark>' + esc(raw.slice(idx, idx + q.length)) + '</mark>' + esc(raw.slice(idx + q.length));
  }

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.hidden = true; }, 2200);
  }

  async function copyText(text, okMsg = 'Kopyalandı') {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      showToast(okMsg);
      return true;
    } catch (e) {
      showToast('Kopyalanamadı');
      return false;
    }
  }

  const isDone = n => ST.done.includes(n);
  const isFav = n => ST.favs.includes(n);

  function toggleDone(n) {
    const wasDone = isDone(n);
    ST.done = wasDone ? ST.done.filter(x => x !== n) : [...ST.done, n].sort((a, b) => a - b);
    if (!wasDone) touchStreak();
    save();
    return !wasDone;
  }

  function toggleFav(n) {
    const wasFav = isFav(n);
    ST.favs = wasFav ? ST.favs.filter(x => x !== n) : [...ST.favs, n].sort((a, b) => a - b);
    save();
    return !wasFav;
  }

  function setNav(k) {
    document.querySelectorAll('.tab').forEach(a => {
      if (a.dataset.k === k) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  }

  /* ---------- Tema ---------- */
  function getEffectiveTheme() {
    const attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'dark' || attr === 'light') return attr;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  function updateThemeUI() {
    const icon = document.getElementById('themeIcon');
    const btn = document.getElementById('themeBtn');
    const dark = getEffectiveTheme() === 'dark';
    if (icon) icon.textContent = dark ? '☀️' : '🌙';
    if (btn) btn.title = dark ? 'Açık temaya geç' : 'Koyu temaya geç';
  }
  document.getElementById('themeBtn').addEventListener('click', () => {
    const next = getEffectiveTheme() === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
    updateThemeUI();
    showToast(next === 'dark' ? 'Koyu tema açıldı' : 'Açık tema açıldı');
  });
  updateThemeUI();

  /* ---------- Scroll Progress & FAB ---------- */
  function updateScrollUI() {
    const y = window.scrollY || document.documentElement.scrollTop || 0;
    const h = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    if (readBar) {
      readBar.style.width = currentRoute.startsWith('unite-')
        ? `${Math.min(100, Math.max(0, (y / h) * 100))}%`
        : '0%';
    }
    if (fabTop) fabTop.hidden = y < 380;
  }
  window.addEventListener('scroll', updateScrollUI, { passive: true });
  fabTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  /* ---------- Yardımcılar ---------- */
  function slugify(s) {
    return trLower(s)
      .replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i')
      .replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  function detectCodeLang(code) {
    const c = code.trim();
    if (/^<!DOCTYPE html>/i.test(c)) return 'HTML / CSS / JS';
    if (/public class |System\.out\.println/.test(c)) return 'Java';
    if (/using System;|Console\.WriteLine/.test(c)) return 'C#';
    if (/from sklearn|import pandas|import hashlib|import sqlite3|import json|from pathlib|from collections|import requests|def\s+\w+\(|input\(/.test(c)) return 'Python';
    if (/CREATE TABLE|SELECT\s+|INSERT INTO/i.test(c)) return 'SQL';
    if (/^FROM python:/m.test(c) || /# hesap\.py/.test(c)) return 'Python & Docker';
    if (/^FROM\s+[\w.:-]+/m.test(c) || /docker-compose\.yml/i.test(c)) return 'Dockerfile / Compose';
    if (/curl\s+-/m.test(c)) return 'curl & Python';
    if (/\.izgara\s*\{/m.test(c)) return 'CSS';
    if (/^git\s+|mkdir\s+proje-ornek/m.test(c)) return 'Git / Terminal';
    if (/ipconfig|Get-MpComputerStatus/.test(c)) return 'Windows / Komut';
    if (/lscpu|free -h|lsblk|mkdir ornek|aws configure/.test(c)) return 'Terminal';
    if (/^Ctrl\+/m.test(c) || /^F5\s+/m.test(c)) return 'Kısayollar';
    if (/^Rol:/m.test(c)) return 'Prompt Şablonu';
    if (/^Gereksinim No:/m.test(c)) return 'Şablon';
    return 'Kod / Komut';
  }

  function renderLines(lines) {
    let out = '', list = [];
    const flush = () => {
      if (list.length) {
        out += `<ul>${list.map(i => `<li>${fmt(i)}</li>`).join('')}</ul>`;
        list = [];
      }
    };
    for (const l of lines) {
      if (l.startsWith('- ')) list.push(l.slice(2));
      else { flush(); out += `<p>${fmt(l)}</p>`; }
    }
    flush();
    return out;
  }

  function renderBlock(b, ctx = {}) {
    switch (b.t) {
      case 'p':
        return `<p>${fmt(b.x)}</p>`;
      case 'h2': {
        const id = ctx.makeId ? ctx.makeId(b.x) : '';
        return `<h2${id ? ` id="${id}"` : ''}>${fmt(b.x)}</h2>`;
      }
      case 'h3':
        return `<h3>${fmt(b.x)}</h3>`;
      case 'ul': {
        const hasChecks = b.items.some(i => i.startsWith('☐ '));
        if (hasChecks && ctx.scopeKey) {
          return `<ul class="checklist">${b.items.map((item, idx) => {
            const clean = item.replace(/^☐\s*/, '');
            const cid = `${ctx.scopeKey}-${ctx.blockIdx}-${idx}`;
            const checked = !!ST.checks[cid];
            return `<li class="chk-item${checked ? ' checked' : ''}" data-chk-wrap="${cid}">
              <input type="checkbox" id="${cid}" data-chk="${cid}" ${checked ? 'checked' : ''}>
              <label for="${cid}"><span>${fmt(clean)}</span></label>
            </li>`;
          }).join('')}</ul>`;
        }
        return `<ul>${b.items.map(i => `<li>${fmt(i)}</li>`).join('')}</ul>`;
      }
      case 'ol':
        return `<ol>${b.items.map(i => `<li>${fmt(i)}</li>`).join('')}</ol>`;
      case 'kod': {
        const lang = detectCodeLang(b.x);
        const enc = encodeURIComponent(b.x);
        return `<div class="code-wrap">
          <div class="code-bar"><span>${esc(lang)}</span><button type="button" class="copy-btn" data-copy="${enc}">Kopyala</button></div>
          <pre class="code"><code>${esc(b.x)}</code></pre>
        </div>`;
      }
      case 'tablo': {
        const [hd, ...rows] = b.rows;
        const syncA01 = ctx.scopeKey === 'a01' && hd[0] === 'Ünite';
        const head = (syncA01 ? [...hd, 'Durum'] : hd).map(c => `<th>${fmt(c)}</th>`).join('');
        const body = rows.map(r => {
          const cells = hd.map((_, j) => {
            const c = (r[j] || '').trim();
            return c ? `<td>${fmt(c)}</td>` : '<td class="empty"></td>';
          }).join('');
          if (syncA01) {
            const m = String(r[0] || '').match(/^(\d+)\./);
            const uNo = m ? +m[1] : null;
            const status = uNo && isDone(uNo)
              ? '<td><span class="done-badge">✓ Tamamlandı</span></td>'
              : `<td class="muted">${uNo ? `<a href="#unite-${uNo}">Aç</a>` : ''}</td>`;
            return `<tr>${cells}${status}</tr>`;
          }
          return `<tr>${cells}</tr>`;
        }).join('');
        return `<div class="tablewrap"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
      }
      case 'mektup': {
        const raw = b.lines.join('\n');
        const enc = encodeURIComponent(raw);
        return `<div class="mektup">
          <div class="mektup-head"><button type="button" class="btn sm" data-copy="${enc}">Şablonu kopyala</button></div>
          ${b.lines.map(l => l.trim() ? `<p>${fmt(l)}</p>` : '<p class="gap"></p>').join('')}
        </div>`;
      }
      case 'kutu':
        return `<div class="box cream"><div class="boxt">💡 ${fmt(b.title)}</div>${renderLines(b.lines)}</div>`;
      case 'soru':
        return b.a
          ? `<details class="qa"><summary>${fmt(b.q)}</summary><div class="ans">${fmt(b.a)}</div></details>`
          : `<p class="q">${fmt(b.q)}</p>`;
      default:
        return '';
    }
  }

  function bindDynamicBlocks(root) {
    root.querySelectorAll('[data-copy]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const txt = decodeURIComponent(btn.dataset.copy);
        const ok = await copyText(txt, 'Panoya kopyalandı');
        if (ok && btn.classList.contains('copy-btn')) {
          const prev = btn.textContent;
          btn.textContent = '✓ Kopyalandı';
          btn.classList.add('copied');
          setTimeout(() => { btn.textContent = prev; btn.classList.remove('copied'); }, 1500);
        }
      });
    });

    root.querySelectorAll('input[data-chk]').forEach(chk => {
      chk.addEventListener('change', () => {
        const id = chk.dataset.chk;
        ST.checks[id] = chk.checked;
        if (chk.checked) touchStreak();
        save();
        const wrap = chk.closest('.chk-item');
        if (wrap) wrap.classList.toggle('checked', chk.checked);
      });
    });
  }

  function getUnitPreview(u) {
    const firstP = u.blocks.find(b => b.t === 'p' && b.x && b.x.length > 30);
    const raw = firstP ? firstP.x : (u.kazanim[0] || '');
    return raw.replace(/\*\*(.+?)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1');
  }

  function getPathById(id) {
    return PATHS.find(p => p.id === id) || null;
  }

  /* ---------- Ana Sayfa ---------- */
  function viewHome() {
    setNav('home');
    const done = ST.done.length;
    const total = UNITS.length;
    const pct = Math.round(done / total * 100);
    const circ = 2 * Math.PI * 44;
    const offset = circ - (pct / 100) * circ;
    const activePath = getPathById(ST.goal);
    const lastU = ST.lastUnit ? UNITS.find(u => u.no === ST.lastUnit) : null;

    const filterBtns = [
      { id: 'all', label: 'Tümü' },
      { id: 'Kolay', label: 'Kolay' },
      { id: 'Orta', label: 'Orta' },
      { id: 'İleri', label: 'İleri' },
      { id: 'fav', label: `Favoriler (${ST.favs.length})` },
      { id: 'done', label: `Tamamlanan (${done})` }
    ];

    app.innerHTML = `
      <section class="card hero">
        <div>
          <span class="hero-kicker">Ücretsiz &amp; Etkileşimli Rehber</span>
          <h1>Bilişim Eğitimi</h1>
          <p class="hero-sub">Donanımdan Python'a, SQL'den Docker, API ve siber güvenliğe kadar ${total} detaylı üniteyi kendi hızında öğren. Canlı simülasyonlar, kopyalanabilir kodlar ve ${D.quiz.length} soruluk test bir arada.</p>
          <div class="hero-stats">
            <span class="stat-pill"><strong>${total}</strong> Ünite</span>
            <span class="stat-pill"><strong>${window.SIMS ? window.SIMS.list.length : 0}</strong> Simülasyon</span>
            <span class="stat-pill"><strong>${D.quiz.length}</strong> Test Sorusu</span>
            <span class="stat-pill"><strong>${D.glossary.length}</strong> Sözlük Terimi</span>
            <span class="stat-pill"><strong>${D.front.length + D.apps.length}</strong> Ek Kaynak</span>
          </div>
          <div class="actions">
            ${lastU ? `<a class="btn primary" href="#unite-${lastU.no}">Devam et: Ünite ${lastU.no} →</a>` : `<a class="btn primary" href="#unite-1">1. Üniteden başla →</a>`}
            <a class="btn accent" href="#simulasyon">🧪 Simülasyonları Dene</a>
            <a class="btn" href="#test">Teste başla</a>
          </div>
        </div>
        <div class="ring-box" aria-label="Genel ilerleme">
          <div class="ring-wrap">
            <svg class="ring-svg" viewBox="0 0 104 104" aria-hidden="true">
              <circle class="ring-track" cx="52" cy="52" r="44"></circle>
              <circle class="ring-fill" cx="52" cy="52" r="44" stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}"></circle>
            </svg>
            <div class="ring-label">%${pct}</div>
          </div>
          <div>
            <div class="ring-cap">${done} / ${total} ünite</div>
            ${ST.streak.count > 0 ? `<div class="ring-cap" style="color:var(--accent);margin-top:2px">🔥 ${ST.streak.count} günlük seri</div>` : `<div class="ring-cap" style="margin-top:2px">İlerleme kaydedilir</div>`}
          </div>
        </div>
      </section>

      <section class="paths-section" aria-label="Hedefine göre öğrenme yolu">
        <div class="paths-head">
          <p class="paths-title">🎯 Hedefine göre yol seç <span class="muted" style="font-weight:500">(önerilen üniteleri öne çıkarır)</span></p>
          ${activePath ? `<button type="button" class="btn sm" id="clearGoal">Seçimi temizle</button>` : `<a href="#ekler-f03" style="font-size:12.5px;font-weight:600;text-decoration:none">Tüm yollar →</a>`}
        </div>
        <div class="pill-row">
          ${PATHS.map(p => `<button type="button" class="pill${ST.goal === p.id ? ' active' : ''}" data-goal="${p.id}" aria-pressed="${ST.goal === p.id}">${esc(p.label)}</button>`).join('')}
        </div>
        ${activePath ? `<p class="path-note"><strong>${esc(activePath.label)}:</strong> ${esc(activePath.note)} (Önerilen: ${activePath.units.map(n => `Ünite ${n}`).join(', ')})</p>` : ''}
      </section>

      <div class="toolbar">
        <div class="pill-row">
          ${filterBtns.map(f => `<button type="button" class="pill${HOME_FILTER.mode === f.id ? ' active' : ''}" data-filter="${f.id}">${esc(f.label)}</button>`).join('')}
        </div>
        <div class="toolbar-search">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path></svg>
          <input id="homeSearch" type="search" placeholder="Ünite filtrele..." aria-label="Ünite filtrele" value="${esc(HOME_FILTER.q)}">
        </div>
      </div>

      <div id="unitGridWrap"></div>
    `;

    const drawGrid = () => {
      const wrap = document.getElementById('unitGridWrap');
      const q = trLower(HOME_FILTER.q.trim());
      const ap = getPathById(ST.goal);
      const filtered = UNITS.filter(u => {
        if (HOME_FILTER.mode === 'fav' && !isFav(u.no)) return false;
        if (HOME_FILTER.mode === 'done' && !isDone(u.no)) return false;
        if (['Kolay', 'Orta', 'İleri'].includes(HOME_FILTER.mode) && u.level !== HOME_FILTER.mode) return false;
        if (q) {
          const hay = trLower(`${u.no} ${u.title} ${u.cat} ${u.kazanim.join(' ')}`);
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      if (!filtered.length) {
        wrap.innerHTML = `<div class="empty-state" style="margin-top:16px">
          <p><strong>Eşleşen ünite bulunamadı.</strong></p>
          <button type="button" class="btn sm" id="resetHomeFilter">Filtreleri temizle</button>
        </div>`;
        const rf = document.getElementById('resetHomeFilter');
        if (rf) rf.onclick = () => { HOME_FILTER = { q: '', mode: 'all' }; viewHome(); };
        return;
      }

      const cats = [...new Set(filtered.map(u => u.cat))];
      let html = '';
      for (const cat of cats) {
        const list = filtered.filter(u => u.cat === cat);
        const catDone = list.filter(u => isDone(u.no)).length;
        html += `<div class="cat-head"><h2 class="cat">${esc(cat)}</h2><span class="cat-count">${catDone}/${list.length} tamamlandı</span></div><div class="grid">`;
        for (const u of list) {
          const doneCls = isDone(u.no) ? ' is-done' : '';
          const rec = ap && ap.units.includes(u.no);
          const recCls = rec ? ' is-recommended' : '';
          html += `<a class="ucard${doneCls}${recCls}" href="#unite-${u.no}">
            <div class="ucard-top">
              <span class="num">Ünite ${u.no}</span>
              <button type="button" class="star-btn" data-fav="${u.no}" aria-pressed="${isFav(u.no)}" aria-label="Ünite ${u.no} favori" title="${isFav(u.no) ? 'Favorilerden çıkar' : 'Favorilere ekle'}">${isFav(u.no) ? '★' : '☆'}</button>
            </div>
            <span class="ut">${highlightText(u.title, HOME_FILTER.q)}</span>
            <p class="udesc">${esc(getUnitPreview(u))}</p>
            <div class="ucard-foot">
              <span class="chip" data-lv="${LV[u.level] || ''}">${esc(u.level)}</span>
              <span class="muted">${esc(u.dur)}</span>
              ${rec ? '<span class="rec-badge">★ Önerilen</span>' : ''}
              ${isDone(u.no) ? '<span class="done-badge">✓ Tamam</span>' : ''}
            </div>
          </a>`;
        }
        html += '</div>';
      }
      wrap.innerHTML = html;

      wrap.querySelectorAll('[data-fav]').forEach(btn => {
        btn.addEventListener('click', e => {
          e.preventDefault();
          e.stopPropagation();
          const n = +btn.dataset.fav;
          const added = toggleFav(n);
          btn.setAttribute('aria-pressed', String(added));
          btn.textContent = added ? '★' : '☆';
          showToast(added ? `Ünite ${n} favorilere eklendi` : `Ünite ${n} favorilerden çıkarıldı`);
          if (HOME_FILTER.mode === 'fav') viewHome();
          else {
            const favTab = document.querySelector('[data-filter="fav"]');
            if (favTab) favTab.textContent = `Favoriler (${ST.favs.length})`;
          }
        });
      });
    };

    drawGrid();

    app.querySelectorAll('[data-goal]').forEach(btn => {
      btn.addEventListener('click', () => {
        const g = btn.dataset.goal;
        ST.goal = ST.goal === g ? null : g;
        save();
        viewHome();
      });
    });
    const cg = document.getElementById('clearGoal');
    if (cg) cg.onclick = () => { ST.goal = null; save(); viewHome(); };

    app.querySelectorAll('[data-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        HOME_FILTER.mode = btn.dataset.filter;
        viewHome();
      });
    });

    const hs = document.getElementById('homeSearch');
    if (hs) hs.addEventListener('input', e => { HOME_FILTER.q = e.target.value; drawGrid(); });
  }

  /* ---------- Ünite Görünümü ---------- */
  function viewUnit(n) {
    const idx = UNITS.findIndex(x => x.no === n);
    if (idx < 0) return viewHome();
    const u = UNITS[idx];
    setNav('home');

    if (ST.lastUnit !== u.no) {
      ST.lastUnit = u.no;
      save();
    }

    const prev = UNITS[idx - 1];
    const next = UNITS[idx + 1];
    const d = isDone(u.no);
    const f = isFav(u.no);

    // Trailing empty "Videolar" heading cleanup (units 1-4)
    const blocks = u.blocks.filter((b, i, arr) => {
      if (b.t === 'h2' && b.x === 'Videolar' && i === arr.length - 1) return false;
      return true;
    });

    const tocItems = [{ id: 'sec-kazanim', label: 'Kazanımlar' }];
    const idCount = {};
    const makeId = title => {
      let base = 'sec-' + (slugify(title) || 'bolum');
      idCount[base] = (idCount[base] || 0) + 1;
      const id = idCount[base] > 1 ? `${base}-${idCount[base]}` : base;
      tocItems.push({ id, label: title });
      return id;
    };

    // Group contiguous 'soru' blocks so we can place a "Tümünü aç/kapat" button
    const rendered = [];
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      if (b.t === 'h2' && trLower(b.x).includes('kendini değerlendir')) {
        const id = makeId(b.x);
        rendered.push(`<div class="qa-head"><h2 id="${id}">${fmt(b.x)}</h2><button type="button" class="btn sm" id="toggleAllQA">Tüm cevapları aç</button></div>`);
      } else {
        rendered.push(renderBlock(b, { makeId, scopeKey: `u${u.no}`, blockIdx: i }));
      }
    }
    tocItems.push({ id: 'sec-videolar', label: 'Videolar' });
    tocItems.push({ id: 'sec-notlar', label: 'Notlarım' });

    const noteVal = ST.notes[u.no] || '';
    const unitUrl = `${location.origin && location.origin !== 'null' ? location.origin + location.pathname : location.href.split('#')[0]}#unite-${u.no}`;
    const linkedSim = window.SIMS ? window.SIMS.findByUnit(u.no) : null;

    app.innerHTML = `
      <p style="margin-bottom:12px"><a class="back" href="#home">← Ünitelere dön</a></p>
      <div class="unit-shell">
        <article class="unit-article">
          <header class="uhead">
            <p class="kicker">${esc(u.cat)}</p>
            <h1>Ünite ${u.no}: ${esc(u.title)}</h1>
            <div class="meta">
              <span class="chip" data-lv="${LV[u.level] || ''}">${esc(u.level)}</span>
              <span class="muted">⏱ ${esc(u.dur)}</span>
              ${d ? '<span class="done-badge">✓ Tamamlandı</span>' : ''}
            </div>
            <div class="unit-actions">
              <button type="button" class="btn toggle-done${d ? '' : ' primary'}" id="doneBtn" aria-pressed="${d}">${d ? '✓ Tamamlandı' : 'Tamamladım olarak işaretle'}</button>
              <button type="button" class="btn" id="favBtn" aria-pressed="${f}">${f ? '★ Favorilerde' : '☆ Favorilere ekle'}</button>
              <button type="button" class="btn sm" id="shareUnitBtn" title="Ünite bağlantısını kopyala">🔗 Paylaş</button>
              <button type="button" class="btn sm" id="printUnitBtn" title="Yazdır / PDF kaydet">🖨 Yazdır</button>
            </div>
          </header>

          <nav class="toc-box" aria-label="Bu ünitede">
            <p class="toc-title">Bu ünitede</p>
            <div class="toc-links">
              ${tocItems.map(t => `<a href="#unite-${u.no}" data-scroll="${t.id}">${esc(t.label)}</a>`).join('')}
            </div>
          </nav>

          <section class="box blue" id="sec-kazanim">
            <div class="boxt">🎯 Bu ünitenin kazanımları</div>
            <ul class="check">${u.kazanim.map(k => `<li>${fmt(k)}</li>`).join('')}</ul>
          </section>

          ${linkedSim ? `<div class="sim-cta-box">
            <div><strong>${linkedSim.icon} Uygulamalı Laboratuvar: ${esc(linkedSim.title)}</strong><span>${esc(linkedSim.sub)}</span></div>
            <a class="btn primary sm" href="#simulasyon-${linkedSim.id}">Simülasyonu Aç →</a>
          </div>` : ''}

          <section class="box pink" id="sec-videolar">
            <div class="boxt">🎬 Videolar ve kaynaklar</div>
            <ul class="links">
              ${u.videos.map(v => `<li><a href="${esc(v.url)}" target="_blank" rel="noopener">${esc(v.title)}</a></li>`).join('')}
              <li><a href="${esc(D.btk)}" target="_blank" rel="noopener">BTK Akademi kategori kataloğu (e-Devlet girişiyle)</a></li>
            </ul>
            <p class="note">Bağlantılar YouTube Türkçe aramalarından seçildi; videolar zaman içinde yayından kalkmış olabilir.</p>
          </section>

          ${rendered.join('')}

          <section class="notes-card" id="sec-notlar">
            <div class="notes-head">
              <strong>📝 Kişisel notlarım (Ünite ${u.no})</strong>
              <span class="muted" id="noteStatus" style="font-size:12px">${noteVal ? 'Kaydedildi' : 'Yalnızca bu tarayıcıda saklanır'}</span>
            </div>
            <textarea class="notes-area" id="unitNote" placeholder="Bu üniteyle ilgili önemli komutları, sorularını veya kendi özetini buraya yazabilirsin...">${esc(noteVal)}</textarea>
          </section>

          <nav class="pager" aria-label="Ünite gezintisi">
            ${prev ? `<a class="btn" href="#unite-${prev.no}">← Ünite ${prev.no}: ${esc(prev.title)}</a>` : '<span></span>'}
            ${next ? `<a class="btn primary" href="#unite-${next.no}">Ünite ${next.no}: ${esc(next.title)} →</a>` : '<a class="btn primary" href="#test">Genel teste geç →</a>'}
          </nav>
        </article>
      </div>
    `;

    bindDynamicBlocks(app);

    app.querySelectorAll('[data-scroll]').forEach(a => {
      a.addEventListener('click', e => {
        e.preventDefault();
        const el = document.getElementById(a.dataset.scroll);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    document.getElementById('doneBtn').onclick = () => {
      const nowDone = toggleDone(u.no);
      showToast(nowDone ? `Tebrikler! Ünite ${u.no} tamamlandı.` : `Ünite ${u.no} işareti kaldırıldı`);
      viewUnit(u.no);
    };

    document.getElementById('favBtn').onclick = () => {
      const added = toggleFav(u.no);
      showToast(added ? 'Favorilere eklendi' : 'Favorilerden çıkarıldı');
      viewUnit(u.no);
    };

    document.getElementById('shareUnitBtn').onclick = () => copyText(unitUrl, 'Ünite bağlantısı kopyalandı');
    document.getElementById('printUnitBtn').onclick = () => window.print();

    const qaBtn = document.getElementById('toggleAllQA');
    if (qaBtn) {
      let opened = false;
      qaBtn.onclick = () => {
        opened = !opened;
        app.querySelectorAll('details.qa').forEach(el => { el.open = opened; });
        qaBtn.textContent = opened ? 'Tüm cevapları kapat' : 'Tüm cevapları aç';
      };
    }

    const noteEl = document.getElementById('unitNote');
    const noteStatus = document.getElementById('noteStatus');
    let noteTimer = null;
    noteEl.addEventListener('input', () => {
      noteStatus.textContent = 'Yazılıyor...';
      clearTimeout(noteTimer);
      noteTimer = setTimeout(() => {
        const val = noteEl.value.trim();
        if (val) ST.notes[u.no] = noteEl.value;
        else delete ST.notes[u.no];
        save();
        noteStatus.textContent = val ? '✓ Kaydedildi' : 'Temizlendi';
      }, 300);
    });
  }

  /* ---------- Test ---------- */
  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function startQuiz(mode) {
    let pool = [...D.quiz];
    let label = 'Tam Test';
    if (mode === 'mini') { pool = shuffle(pool).slice(0, 10); label = 'Mini Test (10)'; }
    else if (mode === 'mid') { pool = shuffle(pool).slice(0, 20); label = 'Hızlı Tekrar (20)'; }
    else if (mode === 'wrong') {
      pool = pool.filter(q => ST.wrongIds.includes(q.n));
      label = `Yanlışlarım (${pool.length})`;
      if (!pool.length) { showToast('Tekrar çözülecek yanlış soru yok'); return; }
    }
    QZ = { mode, label, list: pool, i: 0, picked: {}, correctCount: 0, streak: 0 };
    viewTest();
  }

  function viewTest() {
    setNav('test');
    if (!QZ) {
      const best = ST.quiz;
      const wc = ST.wrongIds.length;
      const hist = ST.quizHistory;
      app.innerHTML = `
        <h1>Ünite testi</h1>
        <div class="card">
          <p>Bilgini ölçmek için bir mod seç. Şıkkı işaretlediğinde doğru cevabı anında görürsün. Klavyeden <code>A</code>–<code>D</code> (veya <code>1</code>–<code>4</code>) ile cevaplayabilir, <code>Enter</code> ile geçebilirsin.</p>
          ${best ? `<p class="muted">🏆 Tam test en yüksek puanın: <strong>${best.score} / ${best.total}</strong> (${esc(best.date)})</p>` : ''}
          <div class="quiz-modes">
            <button type="button" class="mode-card" data-qmode="full">
              <span class="mc-title">🎯 Tam Test</span>
              <span class="mc-desc">${D.quiz.length} soruluk genel sınav. En yüksek puan rekoruna işlenir.</span>
            </button>
            <button type="button" class="mode-card" data-qmode="mid">
              <span class="mc-title">⚡ Hızlı Tekrar</span>
              <span class="mc-desc">Rastgele seçilmiş 20 soruyla konuları hızlıca tara.</span>
            </button>
            <button type="button" class="mode-card" data-qmode="mini">
              <span class="mc-title">🚀 Mini Test</span>
              <span class="mc-desc">5 dakikada çözülebilen 10 karışık soru.</span>
            </button>
            <button type="button" class="mode-card" data-qmode="wrong" ${wc ? '' : 'disabled'}>
              <span class="mc-title">🔁 Yanlışlarımı Çöz</span>
              <span class="mc-desc">${wc ? `Son testlerde yanlış yaptığın ${wc} soruyu tekrar çöz.` : 'Henüz yanlış yapılan soru yok.'}</span>
            </button>
          </div>
        </div>
        ${hist.length ? `<h2 style="margin-top:26px">Son denemelerim</h2>
          <div class="tablewrap"><table>
            <thead><tr><th>Mod</th><th>Puan</th><th>Başarı</th><th>Tarih</th></tr></thead>
            <tbody>${hist.map(h => `<tr><td>${esc(h.mode)}</td><td><strong>${h.score} / ${h.total}</strong></td><td>%${Math.round(h.score / h.total * 100)}</td><td>${esc(h.date)}</td></tr>`).join('')}</tbody>
          </table></div>` : ''}
      `;
      app.querySelectorAll('[data-qmode]').forEach(btn => btn.onclick = () => startQuiz(btn.dataset.qmode));
      return;
    }

    if (QZ.i >= QZ.list.length) return showResult();
    const q = QZ.list[QZ.i];
    const picked = QZ.picked[q.n];
    const pct = Math.round(QZ.i / QZ.list.length * 100);
    const opts = Object.keys(q.o).map(L => {
      let cls = '';
      if (picked) {
        if (L === q.a) cls = 'ok';
        else if (L === picked) cls = 'bad';
      }
      return `<button type="button" class="opt ${cls}" data-l="${L}" ${picked ? 'disabled' : ''}>
        <span class="k">${L}</span><span>${esc(q.o[L])}</span>
      </button>`;
    }).join('');

    const fb = picked
      ? `<p class="feedback ${picked === q.a ? 'ok-t' : 'bad-t'}">${picked === q.a ? '✓ Harika! Doğru cevap.' : `✗ Yanlış. Doğru cevap: ${q.a}) ${esc(q.o[q.a])}`}</p>
         <div class="actions"><button type="button" class="btn primary" id="nextQ">${QZ.i + 1 < QZ.list.length ? 'Sonraki soru →' : 'Sonucu gör'}</button></div>`
      : '';

    app.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px">
        <h1 style="margin:0">${esc(QZ.label)}</h1>
        <button type="button" class="btn sm" id="quitQuiz">Testten çık</button>
      </div>
      <div class="progress"><div class="bar"><span style="width:${pct}%"></span></div></div>
      <div class="quiz-hud">
        <span class="muted">Soru ${QZ.i + 1} / ${QZ.list.length}</span>
        <div class="hud-badges">
          <span class="badge-pill ok">✓ ${QZ.correctCount} doğru</span>
          ${QZ.streak >= 2 ? `<span class="badge-pill streak">🔥 ${QZ.streak} seri</span>` : ''}
        </div>
      </div>
      <div class="card qcard">
        <p class="qtext">${esc((QZ.i + 1) + '. ' + q.q)}</p>
        <div class="opts">${opts}</div>
        ${fb}
        <p class="quiz-hint">İpucu: Klavyeden A/B/C/D (veya 1–4) tuşlarını kullanabilir, sonraki soruya Enter ile geçebilirsin.</p>
      </div>
    `;

    document.getElementById('quitQuiz').onclick = () => { QZ = null; viewTest(); };
    app.querySelectorAll('.opt').forEach(b => b.onclick = () => answerQuiz(q, b.dataset.l));
    const nx = document.getElementById('nextQ');
    if (nx) nx.onclick = () => { QZ.i++; viewTest(); };
  }

  function answerQuiz(q, letter) {
    if (QZ.picked[q.n]) return;
    QZ.picked[q.n] = letter;
    if (letter === q.a) {
      QZ.correctCount++;
      QZ.streak++;
    } else {
      QZ.streak = 0;
    }
    viewTest();
  }

  function showResult() {
    const list = QZ.list;
    const wrong = list.filter(q => QZ.picked[q.n] !== q.a);
    const right = list.filter(q => QZ.picked[q.n] === q.a);
    const score = right.length;
    const total = list.length;
    const pct = Math.round(score / total * 100);
    const dateStr = new Date().toLocaleDateString('tr-TR');

    if (QZ.mode === 'full') {
      if (!ST.quiz || score > ST.quiz.score) {
        ST.quiz = { score, total, date: dateStr };
      }
      ST.wrongIds = wrong.map(q => q.n);
    } else {
      // Remove correctly answered questions from wrongIds, add newly wrong ones
      const rightSet = new Set(right.map(q => q.n));
      const nextWrong = new Set(ST.wrongIds.filter(id => !rightSet.has(id)));
      wrong.forEach(q => nextWrong.add(q.n));
      ST.wrongIds = [...nextWrong];
    }

    ST.quizHistory = [{ score, total, mode: QZ.label, date: dateStr }, ...ST.quizHistory].slice(0, 10);
    touchStreak();
    save();

    const msg = pct >= 80 ? 'Harika! Konulara çok iyi hâkimsin.'
      : pct >= 60 ? 'İyi gidiyorsun. Yanlışlarına göz atıp tekrar dene.'
      : 'Konuları biraz daha tekrar etmek işe yarayacaktır. Yanlış sorulara bak.';

    const wrongHtml = wrong.map(q => {
      const mine = QZ.picked[q.n];
      return `<div class="card qcard">
        <p class="qtext">${esc(q.n + '. ' + q.q)}</p>
        <p class="feedback bad-t">Senin cevabın: ${mine ? esc(mine + ') ' + q.o[mine]) : 'işaretlenmedi'}</p>
        <p class="feedback ok-t">Doğru cevap: ${q.a}) ${esc(q.o[q.a])}</p>
      </div>`;
    }).join('');

    const finishedMode = QZ.mode;
    app.innerHTML = `
      <h1>Test sonucu</h1>
      <div class="card">
        <p class="big">${score} / ${total} <span style="font-size:22px;color:var(--muted)">(%${pct})</span></p>
        <p>${msg}</p>
        <div class="actions">
          <button type="button" class="btn primary" id="again">Aynı modu tekrar çöz</button>
          ${wrong.length ? `<button type="button" class="btn accent" id="retryWrong">Yanlışlarımı tekrar çöz (${wrong.length})</button>` : ''}
          <button type="button" class="btn" id="pickMode">Başka mod seç</button>
          <a class="btn" href="#home">Ünitelere dön</a>
        </div>
      </div>
      ${wrong.length ? `<h2>Yanlış yaptığın sorular (${wrong.length})</h2>${wrongHtml}` : '<div class="box blue" style="margin-top:18px"><div class="boxt">🎉 Tebrikler!</div><p>Bu testteki bütün soruları doğru yanıtladın.</p></div>'}
    `;

    document.getElementById('again').onclick = () => startQuiz(finishedMode);
    document.getElementById('pickMode').onclick = () => { QZ = null; viewTest(); };
    const rw = document.getElementById('retryWrong');
    if (rw) rw.onclick = () => startQuiz('wrong');
  }

  /* ---------- Sözlük & Flashcard ---------- */
  function viewGlossary() {
    setNav('sozluk');
    const terms = [...D.glossary].sort((a, b) => a.term.localeCompare(b.term, 'tr'));
    const letters = ['Tümü', ...new Set(terms.map(t => t.term.charAt(0).toLocaleUpperCase('tr-TR')))];

    if (!GLOSS_STATE.order.length) GLOSS_STATE.order = terms.map((_, i) => i);

    app.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px">
        <div>
          <h1 style="margin-bottom:4px">Genel bilişim sözlüğü</h1>
          <p class="muted" style="margin:0">${terms.length} temel terim. İster ara, ister kartlarla tekrar et.</p>
        </div>
        <div class="pill-row">
          <button type="button" class="pill${!GLOSS_STATE.flash ? ' active' : ''}" id="modeList">Liste</button>
          <button type="button" class="pill${GLOSS_STATE.flash ? ' active' : ''}" id="modeFlash">🃏 Kartlarla çalış</button>
        </div>
      </div>
      <div id="glossBody"></div>
    `;

    document.getElementById('modeList').onclick = () => { GLOSS_STATE.flash = false; viewGlossary(); };
    document.getElementById('modeFlash').onclick = () => {
      GLOSS_STATE.flash = true;
      GLOSS_STATE.flipped = false;
      viewGlossary();
    };

    const body = document.getElementById('glossBody');

    if (GLOSS_STATE.flash) {
      const idx = GLOSS_STATE.order[GLOSS_STATE.fi % GLOSS_STATE.order.length];
      const item = terms[idx];
      body.innerHTML = `
        <div class="flash-wrap">
          <p class="muted">Kart ${GLOSS_STATE.fi + 1} / ${GLOSS_STATE.order.length} · Çevirmek için karta tıkla veya <code>Space</code> bas</p>
          <button type="button" class="flashcard${GLOSS_STATE.flipped ? ' flipped' : ''}" id="flashBtn" aria-live="polite">
            <span class="flash-tag">${GLOSS_STATE.flipped ? 'Tanım' : 'Terim'}</span>
            <span class="flash-main">${esc(GLOSS_STATE.flipped ? item.mean : item.term)}</span>
          </button>
          <div class="actions" style="justify-content:center;margin-top:16px">
            <button type="button" class="btn" id="fPrev">← Önceki</button>
            <button type="button" class="btn primary" id="fFlip">${GLOSS_STATE.flipped ? 'Terimi göster' : 'Cevabı göster'}</button>
            <button type="button" class="btn" id="fNext">Sonraki →</button>
            <button type="button" class="btn sm" id="fShuffle">🔀 Karıştır</button>
          </div>
        </div>
      `;
      const flip = () => { GLOSS_STATE.flipped = !GLOSS_STATE.flipped; viewGlossary(); };
      document.getElementById('flashBtn').onclick = flip;
      document.getElementById('fFlip').onclick = flip;
      document.getElementById('fPrev').onclick = () => {
        GLOSS_STATE.fi = (GLOSS_STATE.fi - 1 + GLOSS_STATE.order.length) % GLOSS_STATE.order.length;
        GLOSS_STATE.flipped = false;
        viewGlossary();
      };
      document.getElementById('fNext').onclick = () => {
        GLOSS_STATE.fi = (GLOSS_STATE.fi + 1) % GLOSS_STATE.order.length;
        GLOSS_STATE.flipped = false;
        viewGlossary();
      };
      document.getElementById('fShuffle').onclick = () => {
        GLOSS_STATE.order = shuffle(terms.map((_, i) => i));
        GLOSS_STATE.fi = 0;
        GLOSS_STATE.flipped = false;
        showToast('Kartlar karıştırıldı');
        viewGlossary();
      };
      return;
    }

    body.innerHTML = `
      <div class="gloss-controls">
        <input id="gq" class="search" type="search" placeholder="Terim veya açıklama ara..." aria-label="Terim ara" value="${esc(GLOSS_STATE.q)}" autocomplete="off">
      </div>
      <div class="alpha-bar" aria-label="Harf filtresi">
        ${letters.map(L => `<button type="button" class="alpha-btn${GLOSS_STATE.letter === L ? ' active' : ''}" data-letter="${esc(L)}">${esc(L)}</button>`).join('')}
      </div>
      <div id="glist" class="gloss"></div>
    `;

    const draw = () => {
      const k = trLower(GLOSS_STATE.q.trim());
      const rows = terms.filter(t => {
        if (GLOSS_STATE.letter !== 'Tümü' && t.term.charAt(0).toLocaleUpperCase('tr-TR') !== GLOSS_STATE.letter) return false;
        if (!k) return true;
        return trLower(t.term + ' ' + t.mean).includes(k);
      });
      const list = document.getElementById('glist');
      list.innerHTML = rows.length
        ? rows.map(t => `<div class="gitem"><div class="gt">${highlightText(t.term, GLOSS_STATE.q)}</div><div class="gm">${highlightText(t.mean, GLOSS_STATE.q)}</div></div>`).join('')
        : '<div class="empty-state" style="grid-column:1/-1"><p>Eşleşen terim bulunamadı.</p></div>';
    };
    draw();

    document.getElementById('gq').addEventListener('input', e => {
      GLOSS_STATE.q = e.target.value;
      draw();
    });
    body.querySelectorAll('[data-letter]').forEach(b => {
      b.onclick = () => { GLOSS_STATE.letter = b.dataset.letter; viewGlossary(); };
    });
  }

  /* ---------- Ekler ---------- */
  function viewApps() {
    setNav('ekler');
    const card = a => `<a class="ucard" href="#ekler-${a.key}">
      <span class="ut">${esc(a.title)}</span>
      ${a.sub ? `<span class="udesc">${esc(a.sub)}</span>` : ''}
    </a>`;
    app.innerHTML = `
      <h1>Ekler ve Başvuru Kartları</h1>
      <p class="muted">Başlangıç rehberleri, 30 günlük program, komut kartları, e-posta şablonları ve kariyer haritası.</p>
      <div class="cat-head"><h2 class="cat">Başlangıç</h2><span class="cat-count">${D.front.length} rehber</span></div>
      <div class="grid">${D.front.map(card).join('')}</div>
      <div class="cat-head"><h2 class="cat">Destek bölümleri</h2><span class="cat-count">${D.apps.length} bölüm</span></div>
      <div class="grid">${D.apps.map(card).join('')}</div>
    `;
  }

  function viewApp(key) {
    const all = [...D.front, ...D.apps];
    const i = all.findIndex(x => x.key === key);
    if (i < 0) return viewApps();
    setNav('ekler');
    const a = all[i], pv = all[i - 1], nx = all[i + 1];
    app.innerHTML = `
      <p style="margin-bottom:12px"><a class="back" href="#ekler">← Ekler</a></p>
      <article class="unit-article">
        <header class="uhead">
          <p class="kicker">Ek Kaynak</p>
          <h1>${esc(a.title)}</h1>
          ${a.sub ? `<p class="muted" style="margin:0 0 12px">${esc(a.sub)}</p>` : ''}
          <div class="unit-actions">
            <button type="button" class="btn sm" id="printAppBtn">🖨 Yazdır / PDF</button>
          </div>
        </header>
        ${a.blocks.map((b, bi) => renderBlock(b, { scopeKey: a.key, blockIdx: bi })).join('')}
        <nav class="pager">
          ${pv ? `<a class="btn" href="#ekler-${pv.key}">← ${esc(pv.title)}</a>` : '<span></span>'}
          ${nx ? `<a class="btn" href="#ekler-${nx.key}">${esc(nx.title)} →</a>` : '<span></span>'}
        </nav>
      </article>
    `;
    bindDynamicBlocks(app);
    document.getElementById('printAppBtn').onclick = () => window.print();
  }

  /* ---------- İlerleme ---------- */
  function viewProgress() {
    setNav('ilerleme');
    const done = ST.done.length;
    const total = UNITS.length;
    const pct = Math.round(done / total * 100);
    const notesCount = Object.keys(ST.notes).filter(k => String(ST.notes[k] || '').trim()).length;
    const checkedCount = Object.values(ST.checks).filter(Boolean).length;

    app.innerHTML = `
      <h1>İlerleme ve Yedekleme</h1>
      <div class="stats-grid">
        <div class="stat-card"><div class="stat-val">${done} / ${total}</div><div class="stat-lbl">Tamamlanan ünite (%${pct})</div></div>
        <div class="stat-card"><div class="stat-val">${ST.favs.length}</div><div class="stat-lbl">Favori ünite</div></div>
        <div class="stat-card"><div class="stat-val">${notesCount}</div><div class="stat-lbl">Kaydedilen not</div></div>
        <div class="stat-card"><div class="stat-val">${ST.quiz ? `${ST.quiz.score}/${ST.quiz.total}` : '—'}</div><div class="stat-lbl">En iyi tam test</div></div>
        <div class="stat-card"><div class="stat-val">${ST.streak.count > 0 ? `🔥 ${ST.streak.count}` : '0'}</div><div class="stat-lbl">Günlük çalışma serisi</div></div>
      </div>

      <div class="card">
        <div class="bar"><span style="width:${pct}%"></span></div>
        <p class="muted" style="margin-top:8px">${checkedCount} kontrol listesi maddesi tamamlandı. Tüm verilerin yalnızca bu tarayıcıda saklanır; cihaz değiştirmek için yedeğini indirebilirsin.</p>
        <div class="actions">
          <button type="button" class="btn primary sm" id="exportBtn">⬇ Yedek indir (JSON)</button>
          <button type="button" class="btn sm" id="importBtn">⬆ Yedek yükle</button>
          <input type="file" id="importFile" accept="application/json" hidden>
          <button type="button" class="btn danger sm" id="resetBtn">İlerlemeyi sıfırla</button>
        </div>
      </div>

      <h2 style="margin-top:26px">Ünite listesi</h2>
      <ul class="ilist">
        ${UNITS.map(u => `<li>
          <button type="button" class="btn sm toggle-done" data-n="${u.no}" aria-pressed="${isDone(u.no)}" aria-label="Ünite ${u.no} tamamlandı">${isDone(u.no) ? '✓' : '○'}</button>
          <a href="#unite-${u.no}">Ünite ${u.no}: ${esc(u.title)}</a>
          ${isFav(u.no) ? '<span title="Favori" style="color:#D97706">★</span>' : ''}
          ${ST.notes[u.no] ? '<span title="Not var">📝</span>' : ''}
        </li>`).join('')}
      </ul>

      ${ST.quizHistory.length ? `<h2 style="margin-top:26px">Test geçmişi</h2>
        <div class="tablewrap"><table>
          <thead><tr><th>Mod</th><th>Puan</th><th>Başarı</th><th>Tarih</th></tr></thead>
          <tbody>${ST.quizHistory.map(h => `<tr><td>${esc(h.mode)}</td><td><strong>${h.score} / ${h.total}</strong></td><td>%${Math.round(h.score / h.total * 100)}</td><td>${esc(h.date)}</td></tr>`).join('')}</tbody>
        </table></div>` : ''}
    `;

    app.querySelectorAll('button[data-n]').forEach(b => {
      b.onclick = () => {
        const nowDone = toggleDone(+b.dataset.n);
        showToast(nowDone ? `Ünite ${b.dataset.n} tamamlandı` : `İşaret kaldırıldı`);
        viewProgress();
      };
    });

    document.getElementById('exportBtn').onclick = () => {
      const blob = new Blob([JSON.stringify(ST, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `bilisim-egitimi-yedek-${localDateKey()}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
      showToast('Yedek dosyası indirildi');
    };

    const importFile = document.getElementById('importFile');
    document.getElementById('importBtn').onclick = () => importFile.click();
    importFile.addEventListener('change', async () => {
      const file = importFile.files && importFile.files[0];
      if (!file) return;
      try {
        const text = await file.text();
        ST = normalizeState(JSON.parse(text));
        save();
        showToast('Yedek başarıyla yüklendi');
        viewProgress();
      } catch (e) {
        showToast('Geçersiz yedek dosyası');
      }
    });

    let armed = false;
    const rb = document.getElementById('resetBtn');
    rb.onclick = () => {
      if (!armed) {
        armed = true;
        rb.textContent = 'Emin misin? Tekrar tıkla';
        return;
      }
      ST = defaultState();
      save();
      showToast('Tüm ilerleme sıfırlandı');
      viewProgress();
    };
  }

  /* ---------- Global Arama Modal ---------- */
  function openSearch() {
    searchModal.hidden = false;
    globalSearchInput.value = '';
    renderGlobalSearch('');
    setTimeout(() => globalSearchInput.focus(), 10);
  }
  function closeSearch() {
    searchModal.hidden = true;
  }
  function renderGlobalSearch(query) {
    const q = trLower((query || '').trim());
    if (!q) {
      globalSearchResults.innerHTML = `
        <div class="sr-group">Hızlı bağlantılar</div>
        <a class="sr-item" href="#unite-1"><strong>Ünite 1: Bilgisayar Donanımı</strong><span>Temeller · Kolay</span></a>
        <a class="sr-item" href="#unite-10"><strong>Ünite 10: Python Programlama</strong><span>Programlama ve veri · Kolay</span></a>
        <a class="sr-item" href="#unite-12"><strong>Ünite 12: Veritabanı ve SQL</strong><span>Programlama ve veri · Orta</span></a>
        <a class="sr-item" href="#ekler-a04"><strong>Komut ve Kısayol Kartları</strong><span>Linux, SQL, Git ve klavye kısayolları</span></a>
        <a class="sr-item" href="#test"><strong>40 Soruluk Genel Test</strong><span>Bilgini ölç ve yanlışlarını tekrar et</span></a>
      `;
      globalSearchResults.querySelectorAll('a').forEach(a => a.onclick = closeSearch);
      return;
    }

    const uHits = UNITS.filter(u =>
      trLower(`${u.no} ${u.title} ${u.cat} ${u.kazanim.join(' ')} ${u.blocks.map(b => b.x || '').join(' ')}`).includes(q)
    ).slice(0, 6);

    const gHits = D.glossary.filter(g => trLower(`${g.term} ${g.mean}`).includes(q)).slice(0, 6);
    const sHits = window.SIMS ? window.SIMS.list.filter(s => trLower(`${s.title} ${s.sub} ${s.tag}`).includes(q)) : [];
    const aHits = [...D.front, ...D.apps].filter(a => trLower(`${a.title} ${a.sub || ''}`).includes(q)).slice(0, 5);

    let html = '';
    if (sHits.length) {
      html += '<div class="sr-group">Simülasyonlar</div>' + sHits.map(s =>
        `<a class="sr-item" href="#simulasyon-${s.id}"><strong>${s.icon} ${highlightText(s.title, query)}</strong><span>${esc(s.sub)}</span></a>`
      ).join('');
    }
    if (uHits.length) {
      html += '<div class="sr-group">Üniteler</div>' + uHits.map(u =>
        `<a class="sr-item" href="#unite-${u.no}"><strong>Ünite ${u.no}: ${highlightText(u.title, query)}</strong><span>${esc(u.cat)} · ${esc(u.level)} · ${esc(u.dur)}</span></a>`
      ).join('');
    }
    if (gHits.length) {
      html += '<div class="sr-group">Sözlük</div>' + gHits.map(g =>
        `<a class="sr-item" href="#sozluk" data-gloss="${esc(g.term)}"><strong>${highlightText(g.term, query)}</strong><span>${highlightText(g.mean, query)}</span></a>`
      ).join('');
    }
    if (aHits.length) {
      html += '<div class="sr-group">Ekler</div>' + aHits.map(a =>
        `<a class="sr-item" href="#ekler-${a.key}"><strong>${highlightText(a.title, query)}</strong><span>${esc(a.sub || 'Ek kaynak')}</span></a>`
      ).join('');
    }
    if (!html) {
      html = '<div class="empty-state" style="border:0"><p>Sonuç bulunamadı. Farklı bir anahtar kelime deneyin.</p></div>';
    }
    globalSearchResults.innerHTML = html;
    globalSearchResults.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => {
        if (a.dataset.gloss) {
          GLOSS_STATE.flash = false;
          GLOSS_STATE.letter = 'Tümü';
          GLOSS_STATE.q = a.dataset.gloss;
        }
        closeSearch();
      });
    });
  }

  document.getElementById('searchTrigger').addEventListener('click', openSearch);
  document.getElementById('searchClose').addEventListener('click', closeSearch);
  searchModal.addEventListener('click', e => { if (e.target === searchModal) closeSearch(); });
  globalSearchInput.addEventListener('input', e => renderGlobalSearch(e.target.value));

  /* ---------- Klavye Kısayolları ---------- */
  document.addEventListener('keydown', e => {
    const tag = (e.target && e.target.tagName) || '';
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || (e.target && e.target.isContentEditable);

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (searchModal.hidden) openSearch(); else closeSearch();
      return;
    }
    if (e.key === 'Escape' && !searchModal.hidden) {
      closeSearch();
      return;
    }
    if (e.key === '/' && !typing && searchModal.hidden) {
      e.preventDefault();
      openSearch();
      return;
    }

    // Quiz keyboard shortcuts
    if (!typing && currentRoute === 'test' && QZ && QZ.i < QZ.list.length) {
      const q = QZ.list[QZ.i];
      const k = e.key.toUpperCase();
      const map = { '1': 'A', '2': 'B', '3': 'C', '4': 'D', 'A': 'A', 'B': 'B', 'C': 'C', 'D': 'D' };
      if (map[k] && !QZ.picked[q.n]) {
        answerQuiz(q, map[k]);
      } else if ((e.key === 'Enter' || e.key === 'ArrowRight') && QZ.picked[q.n]) {
        QZ.i++;
        viewTest();
      }
    }

    // Flashcard keyboard shortcuts
    if (!typing && currentRoute === 'sozluk' && GLOSS_STATE.flash) {
      if (e.code === 'Space') {
        e.preventDefault();
        GLOSS_STATE.flipped = !GLOSS_STATE.flipped;
        viewGlossary();
      } else if (e.key === 'ArrowRight') {
        GLOSS_STATE.fi = (GLOSS_STATE.fi + 1) % GLOSS_STATE.order.length;
        GLOSS_STATE.flipped = false;
        viewGlossary();
      } else if (e.key === 'ArrowLeft') {
        GLOSS_STATE.fi = (GLOSS_STATE.fi - 1 + GLOSS_STATE.order.length) % GLOSS_STATE.order.length;
        GLOSS_STATE.flipped = false;
        viewGlossary();
      }
    }
  });

  /* ---------- Yönlendirme ---------- */
  function viewSimulation(id) {
    setNav('simulasyon');
    if (window.SIMS) window.SIMS.render(app, id);
  }

  function route() {
    if (window.SIMS && typeof window.SIMS.cleanup === 'function') window.SIMS.cleanup();
    const h = decodeURIComponent(location.hash.replace(/^#/, '')) || 'home';
    currentRoute = h;
    let m;
    if (h === 'home') viewHome();
    else if (h === 'simulasyon') viewSimulation(null);
    else if ((m = h.match(/^simulasyon-([a-z]+)$/))) viewSimulation(m[1]);
    else if ((m = h.match(/^unite-(\d+)$/))) viewUnit(+m[1]);
    else if (h === 'test') viewTest();
    else if (h === 'sozluk') viewGlossary();
    else if (h === 'ekler') viewApps();
    else if ((m = h.match(/^ekler-([fa]\d\d)$/))) viewApp(m[1]);
    else if (h === 'ilerleme') viewProgress();
    else viewHome();
    window.scrollTo(0, 0);
    updateScrollUI();
  }

  window.addEventListener('hashchange', route);
  route();
})();
