/* Simülasyonlar: mantık kapıları, TCP/IP el sıkışması, sıralama algoritmaları.
   app.js yönlendiricisi #simulasyon adresinde renderSimulations(app) çağırır. */
function renderSimulations(root) {
  root.innerHTML = `
    <header class="sim-head">
      <h1>Simülasyonlar</h1>
      <p class="muted">Üç kısa örnek. Düğmelere basarak ne olduğunu adım adım izleyebilirsin.</p>
    </header>
    <section class="card sim-card" aria-labelledby="sim-gate-h">
      <h2 id="sim-gate-h">Mantık kapıları</h2>
      <p class="muted">Girişleri değiştirerek çıkışın nasıl değiştiğini izle.</p>
      <div id="sim-gate"></div>
    </section>
    <section class="card sim-card" aria-labelledby="sim-tcp-h">
      <h2 id="sim-tcp-h">TCP/IP üç yollu el sıkışma</h2>
      <p class="muted">İstemci ile sunucu arasında bağlantının nasıl kurulduğunu izle.</p>
      <div id="sim-tcp"></div>
    </section>
    <section class="card sim-card" aria-labelledby="sim-sort-h">
      <h2 id="sim-sort-h">Sıralama algoritmaları</h2>
      <p class="muted">Aynı diziyi kabarcık veya seçmeli sıralamayla adım adım izle.</p>
      <div id="sim-sort"></div>
    </section>`;
  simGate(root.querySelector('#sim-gate'));
  simTcp(root.querySelector('#sim-tcp'));
  simSort(root.querySelector('#sim-sort'));
}

function simGate(el) {
  const defs = {
    AND: { n: 2, f: (a, b) => a & b, t: 'İki girişin de 1 olduğu durumda çıkış 1 olur.' },
    OR: { n: 2, f: (a, b) => a | b, t: 'Girişlerden en az biri 1 olduğunda çıkış 1 olur.' },
    XOR: { n: 2, f: (a, b) => a ^ b, t: 'Girişler birbirinden farklı olduğunda çıkış 1 olur.' },
    NOT: { n: 1, f: a => 1 - a, t: 'Girişin tersini verir. Giriş 1 ise çıkış 0, giriş 0 ise çıkış 1 olur.' },
  };
  const S = { g: 'AND', a: 0, b: 0 };
  const draw = () => {
    const d = defs[S.g];
    const out = d.f(S.a, S.b);
    const rows = d.n === 1 ? [[0], [1]] : [[0, 0], [0, 1], [1, 0], [1, 1]];
    el.innerHTML = `
      <div class="sim-seg" role="group" aria-label="Kapı türü">
        ${Object.keys(defs).map(k => `<button type="button" class="btn${k === S.g ? ' primary' : ''}" data-g="${k}" aria-pressed="${k === S.g}">${k}</button>`).join('')}
      </div>
      <div class="sim-row">
        <button type="button" class="btn" data-in="a" aria-pressed="${S.a === 1}">A: ${S.a}</button>
        ${d.n === 2 ? `<button type="button" class="btn" data-in="b" aria-pressed="${S.b === 1}">B: ${S.b}</button>` : ''}
        <span class="sim-out${out ? ' on' : ''}" aria-live="polite">Çıkış: ${out}</span>
      </div>
      <p class="sim-note">${d.t}</p>
      <div class="tablewrap"><table class="sim-table">
        <thead><tr>${d.n === 2 ? '<th>A</th><th>B</th>' : '<th>A</th>'}<th>Çıkış</th></tr></thead>
        <tbody>${rows.map(r => {
          const cur = r[0] === S.a && (d.n === 1 || r[1] === S.b);
          return `<tr class="${cur ? 'cur' : ''}">${r.map(v => `<td>${v}</td>`).join('')}<td>${d.f(...r)}</td></tr>`;
        }).join('')}</tbody>
      </table></div>`;
    el.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { S.g = b.dataset.g; draw(); });
    el.querySelectorAll('[data-in]').forEach(b => b.onclick = () => { S[b.dataset.in] ^= 1; draw(); });
  };
  draw();
}

function simTcp(el) {
  const steps = [
    { pk: 'SYN', dir: 'İstemci → Sunucu', t: 'İstemci bağlantı istediğini bildirir ve bir başlangıç sıra numarası (SEQ = x) gönderir.' },
    { pk: 'SYN-ACK', dir: 'Sunucu → İstemci', t: 'Sunucu isteği kabul eder. Kendi sıra numarasını (SEQ = y) ve istemcinin numarasının bir fazlasını (ACK = x + 1) gönderir.' },
    { pk: 'ACK', dir: 'İstemci → Sunucu', t: 'İstemci sunucunun numarasını onaylar (ACK = y + 1). Bağlantı kurulmuştur.' },
  ];
  const states = [
    { c: 'CLOSED', s: 'LISTEN' },
    { c: 'SYN-SENT', s: 'LISTEN' },
    { c: 'ESTABLISHED', s: 'SYN-RCVD' },
    { c: 'ESTABLISHED', s: 'ESTABLISHED' },
  ];
  const S = { i: 0 };
  const last = steps.length;
  const draw = () => {
    const st = states[S.i];
    el.innerHTML = `
      <div class="sim-states">
        <div class="sim-state"><span class="muted">İstemci</span><strong>${st.c}</strong></div>
        <div class="sim-state"><span class="muted">Sunucu</span><strong>${st.s}</strong></div>
      </div>
      <ol class="sim-steps">${steps.map((s, j) => `<li class="${j < S.i ? 'done' : j === S.i ? 'next' : ''}"><span class="sim-pk">${s.pk}</span> <span class="sim-dir">${s.dir}</span><p>${s.t}</p></li>`).join('')}</ol>
      <p class="sim-msg">${S.i === last ? 'Bağlantı kuruldu. Artık veri alışverişi yapılabilir.' : 'Sıradaki adım: ' + steps[S.i].pk}</p>
      <div class="sim-row">
        <button type="button" class="btn" id="tcp-back"${S.i === 0 ? ' disabled' : ''}>← Geri</button>
        <button type="button" class="btn primary" id="tcp-next"${S.i === last ? ' disabled' : ''}>İleri →</button>
        <button type="button" class="btn" id="tcp-reset">Başa dön</button>
        <span class="sim-count">Adım ${Math.min(S.i + 1, last)} / ${last}</span>
      </div>`;
    el.querySelector('#tcp-back').onclick = () => { S.i--; draw(); };
    el.querySelector('#tcp-next').onclick = () => { S.i++; draw(); };
    el.querySelector('#tcp-reset').onclick = () => { S.i = 0; draw(); };
  };
  draw();
}

function simSort(el) {
  const base = [5, 2, 9, 1, 7, 3];
  const S = { alg: 'bubble', steps: [], i: 0 };
  const build = () => {
    const a = base.slice();
    const n = a.length;
    const sorted = new Set();
    const steps = [];
    const snap = (hi, msg) => steps.push({ arr: a.slice(), hi, sorted: [...sorted], msg });
    if (S.alg === 'bubble') {
      snap([], 'Başlangıç dizisi. Yan yana iki değer karşılaştırılır. Soldaki büyükse ikisi yer değiştirir.');
      for (let p = 0; p < n - 1; p++) {
        for (let j = 0; j < n - 1 - p; j++) {
          const x = a[j], y = a[j + 1];
          snap([j, j + 1], `${x} ve ${y} karşılaştırılıyor.`);
          if (x > y) {
            a[j] = y; a[j + 1] = x;
            snap([j, j + 1], `${x} > ${y} olduğu için yer değiştirdi.`);
          }
        }
        sorted.add(n - 1 - p);
      }
    } else {
      snap([], 'Başlangıç dizisi. Her turda kalan değerler arasından en küçüğü bulup başa koyarız.');
      for (let p = 0; p < n - 1; p++) {
        let m = p;
        snap([p], `Konum ${p + 1} için en küçük değer aranıyor.`);
        for (let j = p + 1; j < n; j++) {
          snap([m, j], `${a[j]} ile şu anki en küçük ${a[m]} karşılaştırılıyor.`);
          if (a[j] < a[m]) m = j;
        }
        if (m !== p) {
          const t = a[p]; a[p] = a[m]; a[m] = t;
          snap([p, m], `${a[p]} başa taşındı.`);
        }
        sorted.add(p);
      }
    }
    for (let k = 0; k < n; k++) sorted.add(k);
    snap([], 'Dizi sıralandı.');
    S.steps = steps;
    S.i = 0;
  };
  const draw = () => {
    const st = S.steps[S.i];
    const last = S.steps.length - 1;
    el.innerHTML = `
      <div class="sim-seg" role="group" aria-label="Algoritma">
        <button type="button" class="btn${S.alg === 'bubble' ? ' primary' : ''}" data-alg="bubble" aria-pressed="${S.alg === 'bubble'}">Kabarcık</button>
        <button type="button" class="btn${S.alg === 'select' ? ' primary' : ''}" data-alg="select" aria-pressed="${S.alg === 'select'}">Seçmeli</button>
      </div>
      <div class="sim-bars" role="img" aria-label="Dizinin durumu: ${st.arr.join(', ')}">
        ${st.arr.map((v, k) => `<div class="sim-bar${st.sorted.includes(k) ? ' sorted' : ''}${st.hi.includes(k) ? ' hi' : ''}"><div class="sim-bar-v" style="height:${v * 16}px"></div><span class="sim-bar-n">${v}</span></div>`).join('')}
      </div>
      <p class="sim-msg">${st.msg}</p>
      <div class="sim-row">
        <button type="button" class="btn" id="s-back"${S.i === 0 ? ' disabled' : ''}>← Geri</button>
        <button type="button" class="btn primary" id="s-next"${S.i === last ? ' disabled' : ''}>İleri →</button>
        <button type="button" class="btn" id="s-reset">Başa dön</button>
        <span class="sim-count">Adım ${S.i + 1} / ${last + 1}</span>
      </div>
      <p class="sim-note">Yeşil sütunlar yerine oturmuş değerleri, turuncu sütunlar o anda karşılaştırılanları gösterir.</p>`;
    el.querySelectorAll('[data-alg]').forEach(b => b.onclick = () => { S.alg = b.dataset.alg; build(); draw(); });
    el.querySelector('#s-back').onclick = () => { S.i--; draw(); };
    el.querySelector('#s-next').onclick = () => { S.i++; draw(); };
    el.querySelector('#s-reset').onclick = () => { S.i = 0; draw(); };
  };
  build();
  draw();
}
