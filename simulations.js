(() => {
  'use strict';

  const SIM_LIST = [
    { id: 'donanim', icon: '💻', title: 'Donanım & Hız Simülatörü', sub: 'CPU, RAM ve SSD darboğazlarını canlı test et', units: [1], tag: 'Donanım' },
    { id: 'linux', icon: '🐧', title: 'Linux Terminal Laboratuvarı', sub: 'Gerçek sanal dosya sisteminde komut ve görevler', units: [2], tag: 'Sistem' },
    { id: 'ag', icon: '🌐', title: 'Ağ Paketi & DNS Simülatörü', sub: 'Arıza senaryolarında ping, ipconfig ve nslookup', units: [3, 21], tag: 'Ağ' },
    { id: 'guvenlik', icon: '🛡️', title: 'Siber Güvenlik Laboratuvarı', sub: 'Oltalama avı testi + parola gücü ve SHA-256 özeti', units: [4, 24], tag: 'Güvenlik' },
    { id: 'algoritma', icon: '📊', title: 'Algoritma & Arama Görselleştirici', sub: 'Bubble Sort, En Büyük Bul ve Binary Search adım adım', units: [9, 10, 26], tag: 'Algoritma' },
    { id: 'sql', icon: '🗄️', title: 'Canlı SQL Sorgu Laboratuvarı', sub: 'SELECT, WHERE, JOIN, GROUP BY sorgularını çalıştır', units: [12], tag: 'Veritabanı' },
    { id: 'web', icon: '🎨', title: 'Canlı HTML / CSS / JS Editörü', sub: 'Kodu yaz, anlık önizle ve hazır şablonları dene', units: [13, 27], tag: 'Web' }
  ];

  const esc = s => String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  /* Keep cleanup hook when switching away from animated sim */
  let activeCleanup = null;
  function clearActive() {
    if (typeof activeCleanup === 'function') {
      activeCleanup();
      activeCleanup = null;
    }
  }

  /* =========================================================
     1. DONANIM & HIZ SİMÜLATÖRÜ
     ========================================================= */
  function mountHardware(root) {
    const state = {
      cpu: 4,
      ram: 8,
      disk: 'sata',
      apps: new Set(['browser', 'office'])
    };
    const APPS = [
      { id: 'browser', name: 'Tarayıcı (15 sekme)', ram: 2.8, cpu: 18, io: 2 },
      { id: 'office', name: 'Word + Excel + Teams', ram: 2.1, cpu: 15, io: 2 },
      { id: 'vscode', name: 'VS Code + Python Terminal', ram: 1.9, cpu: 20, io: 3 },
      { id: 'docker', name: 'Docker + SQL Veritabanı', ram: 4.0, cpu: 26, io: 4 },
      { id: 'game', name: '3D Oyun / Grafik', ram: 6.2, cpu: 55, io: 5 },
      { id: 'video', name: '4K Video Düzenleme', ram: 9.5, cpu: 72, io: 6 }
    ];
    const DISKS = {
      hdd: { label: 'HDD (7200 RPM)', boot: 48, read: 130, score: 1 },
      sata: { label: 'SATA SSD', boot: 14, read: 540, score: 3 },
      nvme: { label: 'NVMe M.2 SSD', boot: 6, read: 3500, score: 5 }
    };

    const draw = () => {
      const osRam = 2.6;
      let appRam = 0, appCpu = 0, appIo = 0;
      APPS.forEach(a => {
        if (state.apps.has(a.id)) {
          appRam += a.ram;
          appCpu += a.cpu;
          appIo += a.io;
        }
      });
      const usedRam = +(osRam + appRam).toFixed(1);
      const ramPct = Math.min(100, Math.round((usedRam / state.ram) * 100));
      const swapGb = Math.max(0, +(usedRam - state.ram).toFixed(1));
      const cpuPct = Math.min(100, Math.round((appCpu * 4) / state.cpu));
      const disk = DISKS[state.disk];
      const diskPenalty = swapGb > 0 ? (state.disk === 'hdd' ? 38 : state.disk === 'sata' ? 14 : 6) : 0;
      const bootSec = disk.boot + (state.cpu <= 2 ? 9 : 0);
      const appLaunch = +(Math.max(0.4, (appIo / disk.score) * (1 + diskPenalty / 20))).toFixed(1);

      let status = 'Akıcı ve Rahat', statusCls = 'ok', advice = 'Sistemin seçili görevleri rahatça kaldırıyor.';
      if (swapGb > 0 && state.disk === 'hdd') {
        status = 'Aşırı Yavaş / Donma'; statusCls = 'bad';
        advice = `RAM ${swapGb} GB taştığı için Windows yavaş HDD'yi geçici bellek (swap) olarak kullanıyor. RAM yükseltmek veya SSD'ye geçmek dev fark yaratır!`;
      } else if (swapGb > 0) {
        status = 'Bellek Darboğazı'; statusCls = 'mid';
        advice = `RAM ${swapGb} GB doldu (${usedRam}/${state.ram} GB). SSD sayesinde sistem çökmese de geçişlerde takılma olur. RAM artırmayı veya sekme kapatmayı dene.`;
      } else if (cpuPct >= 90) {
        status = 'İşlemci (CPU) Darboğazı'; statusCls = 'mid';
        advice = 'RAM yeterli ama işlemci çekirdekleri neredeyse tam kapasite çalışıyor. Daha fazla çekirdekli bir CPU performansı rahatlatır.';
      } else if (state.disk === 'hdd') {
        status = 'Disk Yavaş'; statusCls = 'mid';
        advice = 'HDD açılış ve dosya yükleme süresini uzatıyor. Bir SSD ile açılış süresi 3–8 kat kısalır.';
      }

      root.innerHTML = `
        <div class="sim-grid-2">
          <div class="sim-panel">
            <h3>1. Donanımını seç</h3>
            <div class="sim-field">
              <label>İşlemci (CPU)</label>
              <div class="pill-row">
                ${[2, 4, 8, 16].map(c => `<button type="button" class="pill${state.cpu === c ? ' active' : ''}" data-cpu="${c}">${c} Çekirdek</button>`).join('')}
              </div>
            </div>
            <div class="sim-field">
              <label>Bellek (RAM)</label>
              <div class="pill-row">
                ${[4, 8, 16, 32].map(r => `<button type="button" class="pill${state.ram === r ? ' active' : ''}" data-ram="${r}">${r} GB</button>`).join('')}
              </div>
            </div>
            <div class="sim-field">
              <label>Depolama (Disk)</label>
              <div class="pill-row">
                ${Object.entries(DISKS).map(([k, v]) => `<button type="button" class="pill${state.disk === k ? ' active' : ''}" data-disk="${k}">${esc(v.label)}</button>`).join('')}
              </div>
            </div>
            <h3 style="margin-top:18px">2. Açık programları seç</h3>
            <div class="sim-checkgrid">
              ${APPS.map(a => `<label class="sim-app-chk${state.apps.has(a.id) ? ' active' : ''}">
                <input type="checkbox" data-app="${a.id}" ${state.apps.has(a.id) ? 'checked' : ''}>
                <span><strong>${esc(a.name)}</strong><small>${a.ram} GB RAM · %${a.cpu} CPU yükü</small></span>
              </label>`).join('')}
            </div>
          </div>

          <div class="sim-panel">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
              <h3 style="margin:0">Canlı Sistem Durumu</h3>
              <span class="sim-status ${statusCls}">${esc(status)}</span>
            </div>

            <div class="meter-block">
              <div class="meter-top"><span>RAM Kullanımı (OS: 2.6 GB + Uygulamalar)</span><strong>${usedRam} / ${state.ram} GB (%${ramPct})</strong></div>
              <div class="meter-bar"><span class="${swapGb > 0 ? 'bad' : ramPct >= 80 ? 'mid' : 'ok'}" style="width:${ramPct}%"></span></div>
            </div>
            <div class="meter-block">
              <div class="meter-top"><span>İşlemci (CPU) Yükü</span><strong>%${cpuPct}</strong></div>
              <div class="meter-bar"><span class="${cpuPct >= 90 ? 'bad' : cpuPct >= 70 ? 'mid' : 'ok'}" style="width:${cpuPct}%"></span></div>
            </div>
            <div class="meter-block">
              <div class="meter-top"><span>Disk Okuma Hızı</span><strong>${disk.read} MB/sn</strong></div>
              <div class="meter-bar"><span class="brand" style="width:${Math.min(100, Math.round(disk.read / 35))}%"></span></div>
            </div>

            <div class="sim-kpis">
              <div class="sim-kpi"><span class="muted">Açılış Süresi</span><strong>~${bootSec} sn</strong></div>
              <div class="sim-kpi"><span class="muted">Uygulama Tepki</span><strong>~${appLaunch} sn</strong></div>
              <div class="sim-kpi"><span class="muted">Swap (Taşma)</span><strong class="${swapGb > 0 ? 'bad-t' : 'ok-t'}">${swapGb} GB</strong></div>
            </div>

            <div class="box ${statusCls === 'ok' ? 'blue' : statusCls === 'mid' ? 'cream' : 'pink'}" style="margin:14px 0 0">
              <div class="boxt">💡 Yorum</div>
              <p style="margin:0">${esc(advice)}</p>
            </div>
          </div>
        </div>
      `;

      root.querySelectorAll('[data-cpu]').forEach(b => b.onclick = () => { state.cpu = +b.dataset.cpu; draw(); });
      root.querySelectorAll('[data-ram]').forEach(b => b.onclick = () => { state.ram = +b.dataset.ram; draw(); });
      root.querySelectorAll('[data-disk]').forEach(b => b.onclick = () => { state.disk = b.dataset.disk; draw(); });
      root.querySelectorAll('[data-app]').forEach(inp => inp.onchange = () => {
        if (inp.checked) state.apps.add(inp.dataset.app);
        else state.apps.delete(inp.dataset.app);
        draw();
      });
    };
    draw();
  }

  /* =========================================================
     2. İNTERAKTİF LİNUX TERMİNAL SİMÜLATÖRÜ
     ========================================================= */
  function mountLinux(root) {
    const fs = {
      '/': { type: 'dir', children: ['home', 'etc', 'var', 'bin'] },
      '/home': { type: 'dir', children: ['ogrenci'] },
      '/home/ogrenci': { type: 'dir', children: ['Belgeler', 'hosgeldin.txt', 'notlar.log'] },
      '/home/ogrenci/Belgeler': { type: 'dir', children: ['dersler.txt'] },
      '/home/ogrenci/hosgeldin.txt': { type: 'file', perm: '-rw-r--r--', content: 'Linux Terminal Simülatörüne hoş geldin!\nKomut listesi için "help" yazabilirsin.' },
      '/home/ogrenci/notlar.log': { type: 'file', perm: '-rw-r--r--', content: 'INFO Sistem basladi\nHATA Disk alani uyarisi\nINFO Yedekleme tamamlandi\nHATA DNS zaman asimi' },
      '/home/ogrenci/Belgeler/dersler.txt': { type: 'file', perm: '-rw-r--r--', content: '1. Donanim\n2. Linux\n3. Ag Temelleri\n4. Python' },
      '/etc': { type: 'dir', children: ['hostname', 'hosts'] },
      '/etc/hostname': { type: 'file', perm: '-rw-r--r--', content: 'bilisim-lab' },
      '/etc/hosts': { type: 'file', perm: '-rw-r--r--', content: '127.0.0.1 localhost\n192.168.1.10 bilisim-lab' },
      '/var': { type: 'dir', children: ['log'] },
      '/var/log': { type: 'dir', children: ['syslog'] },
      '/var/log/syslog': { type: 'file', perm: '-rw-r--r--', content: 'Dec 30 10:00:01 kernel: Linux boot ok\nDec 30 10:01:12 sshd: Ready on port 22' },
      '/bin': { type: 'dir', children: ['ls', 'cat', 'pwd', 'grep'] }
    };

    const MISSIONS = [
      { id: 'pwd', label: 'Bulunduğun dizini öğren (`pwd`)', done: false },
      { id: 'mkdir', label: '`proje` adlı bir klasör oluştur (`mkdir proje`)', done: false },
      { id: 'echo', label: '`merhaba.txt` dosyasına yazı yaz (`echo selam > merhaba.txt`)', done: false },
      { id: 'grep', label: '`notlar.log` içinde `HATA` kelimesini ara (`grep HATA notlar.log`)', done: false },
      { id: 'cat', label: '`hosgeldin.txt` dosyasını oku (`cat hosgeldin.txt`)', done: false }
    ];

    let cwd = '/home/ogrenci';
    const history = [];
    let histIdx = -1;
    const output = [
      { type: 'info', text: 'Bilişim Eğitimi Linux Kabuğu (Ubuntu 24.04 simülasyonu)' },
      { type: 'info', text: 'Yardım için "help" yaz veya yukarıdaki hızlı komutları tıkla.' }
    ];

    const resolvePath = (p) => {
      if (!p || p === '~') return '/home/ogrenci';
      if (p.startsWith('~/')) p = '/home/ogrenci/' + p.slice(2);
      const base = p.startsWith('/') ? p : (cwd === '/' ? '/' + p : cwd + '/' + p);
      const parts = base.split('/').filter(Boolean);
      const stack = [];
      for (const part of parts) {
        if (part === '.') continue;
        if (part === '..') stack.pop();
        else stack.push(part);
      }
      return '/' + stack.join('/');
    };

    const parentOf = p => {
      const idx = p.lastIndexOf('/');
      return idx <= 0 ? '/' : p.slice(0, idx);
    };
    const nameOf = p => p.split('/').filter(Boolean).pop() || '';

    const runCmd = (raw) => {
      const cmdLine = raw.trim();
      output.push({ type: 'cmd', prompt: `${cwd.replace('/home/ogrenci', '~')}`, text: cmdLine });
      if (!cmdLine) return;
      history.push(cmdLine);
      histIdx = history.length;

      // Redirection support: echo text > file or >> file
      const redir = cmdLine.match(/^echo\s+(.+?)\s*(>>?)\s*(\S+)$/);
      if (redir) {
        const txt = redir[1].replace(/^["']|["']$/g, '');
        const op = redir[2];
        const target = resolvePath(redir[3]);
        const par = parentOf(target);
        if (!fs[par] || fs[par].type !== 'dir') {
          output.push({ type: 'err', text: `bash: ${redir[3]}: Böyle bir dosya ya da dizin yok` });
          return;
        }
        if (fs[target] && fs[target].type === 'dir') {
          output.push({ type: 'err', text: `bash: ${redir[3]}: Bir dizindir` });
          return;
        }
        if (!fs[target]) {
          fs[target] = { type: 'file', perm: '-rw-r--r--', content: txt };
          fs[par].children.push(nameOf(target));
        } else {
          fs[target].content = op === '>>' ? (fs[target].content + '\n' + txt) : txt;
        }
        if (nameOf(target) === 'merhaba.txt') MISSIONS[2].done = true;
        return;
      }

      const parts = cmdLine.split(/\s+/);
      const cmd = parts[0];
      const args = parts.slice(1);

      switch (cmd) {
        case 'help':
          output.push({ type: 'out', text: 'Desteklenen komutlar: pwd, ls, ls -la, cd, mkdir, touch, echo ... > dosya, cat, grep, cp, mv, rm, chmod, df -h, whoami, uname -a, clear' });
          break;
        case 'clear':
          output.length = 0;
          break;
        case 'pwd':
          output.push({ type: 'out', text: cwd });
          MISSIONS[0].done = true;
          break;
        case 'whoami':
          output.push({ type: 'out', text: 'ogrenci' });
          break;
        case 'uname':
          output.push({ type: 'out', text: 'Linux bilisim-lab 6.8.0-generic x86_64 GNU/Linux' });
          break;
        case 'df':
          output.push({ type: 'out', text: 'Filesystem      Size  Used Avail Use% Mounted on\n/dev/nvme0n1p2  120G   34G   80G  30% /\ntmpfs           7.8G  120M  7.7G   2% /dev/shm' });
          break;
        case 'history':
          output.push({ type: 'out', text: history.map((h, i) => `${i + 1}  ${h}`).join('\n') });
          break;
        case 'echo':
          output.push({ type: 'out', text: args.join(' ').replace(/^["']|["']$/g, '') });
          break;
        case 'ls': {
          const longFmt = args.some(a => a.startsWith('-') && a.includes('l'));
          const showAll = args.some(a => a.startsWith('-') && a.includes('a'));
          const targetArg = args.find(a => !a.startsWith('-'));
          const p = targetArg ? resolvePath(targetArg) : cwd;
          const node = fs[p];
          if (!node) { output.push({ type: 'err', text: `ls: '${targetArg}' erişilemiyor: Böyle bir dosya ya da dizin yok` }); break; }
          if (node.type === 'file') { output.push({ type: 'out', text: nameOf(p) }); break; }
          const items = showAll ? ['.', '..', '.bashrc', ...node.children] : [...node.children];
          if (longFmt) {
            const lines = items.map(name => {
              if (name === '.' || name === '..') return `drwxr-xr-x ogrenci ogrenci   4096 Ara 30 ${name}`;
              if (name === '.bashrc') return `-rw-r--r-- ogrenci ogrenci    220 Ara 30 .bashrc`;
              const child = fs[p === '/' ? '/' + name : p + '/' + name];
              const isDir = child && child.type === 'dir';
              const perm = isDir ? 'drwxr-xr-x' : ((child && child.perm) || '-rw-r--r--');
              const size = isDir ? 4096 : (child ? child.content.length : 0);
              return `${perm} ogrenci ogrenci ${String(size).padStart(6)} Ara 30 ${name}${isDir ? '/' : ''}`;
            });
            output.push({ type: 'out', text: lines.join('\n') });
          } else {
            output.push({ type: 'out', text: items.map(n => {
              const child = fs[p === '/' ? '/' + n : p + '/' + n];
              return child && child.type === 'dir' ? n + '/' : n;
            }).join('  ') });
          }
          break;
        }
        case 'cd': {
          const dest = resolvePath(args[0] || '~');
          if (!fs[dest] || fs[dest].type !== 'dir') {
            output.push({ type: 'err', text: `bash: cd: ${args[0]}: Böyle bir dizin yok` });
          } else {
            cwd = dest;
          }
          break;
        }
        case 'mkdir': {
          if (!args[0]) { output.push({ type: 'err', text: 'mkdir: eksik klasör adı' }); break; }
          const target = resolvePath(args[0]);
          const par = parentOf(target);
          if (!fs[par] || fs[par].type !== 'dir') { output.push({ type: 'err', text: `mkdir: '${args[0]}' oluşturulamadı: üst dizin yok` }); break; }
          if (fs[target]) { output.push({ type: 'err', text: `mkdir: '${args[0]}' zaten var` }); break; }
          fs[target] = { type: 'dir', children: [] };
          fs[par].children.push(nameOf(target));
          if (nameOf(target) === 'proje') MISSIONS[1].done = true;
          break;
        }
        case 'touch': {
          if (!args[0]) { output.push({ type: 'err', text: 'touch: eksik dosya adı' }); break; }
          const target = resolvePath(args[0]);
          const par = parentOf(target);
          if (!fs[par] || fs[par].type !== 'dir') { output.push({ type: 'err', text: `touch: '${args[0]}' oluşturulamadı` }); break; }
          if (!fs[target]) {
            fs[target] = { type: 'file', perm: '-rw-r--r--', content: '' };
            fs[par].children.push(nameOf(target));
          }
          break;
        }
        case 'cat': {
          if (!args[0]) { output.push({ type: 'err', text: 'cat: eksik dosya adı' }); break; }
          const p = resolvePath(args[0]);
          if (!fs[p]) { output.push({ type: 'err', text: `cat: ${args[0]}: Böyle bir dosya yok` }); break; }
          if (fs[p].type === 'dir') { output.push({ type: 'err', text: `cat: ${args[0]}: Bir dizindir` }); break; }
          output.push({ type: 'out', text: fs[p].content || '(boş dosya)' });
          if (nameOf(p) === 'hosgeldin.txt') MISSIONS[4].done = true;
          break;
        }
        case 'grep': {
          if (args.length < 2) { output.push({ type: 'err', text: 'Kullanım: grep <kelime> <dosya>' }); break; }
          const word = args[0].replace(/^["']|["']$/g, '');
          const p = resolvePath(args[1]);
          if (!fs[p] || fs[p].type !== 'file') { output.push({ type: 'err', text: `grep: ${args[1]}: Böyle bir dosya yok` }); break; }
          const hits = fs[p].content.split('\n').filter(l => l.includes(word));
          output.push({ type: 'out', text: hits.length ? hits.join('\n') : '(eşleşme yok)' });
          if (word === 'HATA' && nameOf(p) === 'notlar.log') MISSIONS[3].done = true;
          break;
        }
        case 'chmod': {
          if (args.length < 2) { output.push({ type: 'err', text: 'Kullanım: chmod +x <dosya>' }); break; }
          const p = resolvePath(args[1]);
          if (!fs[p]) { output.push({ type: 'err', text: `chmod: '${args[1]}' bulunamadı` }); break; }
          if (args[0] === '+x') fs[p].perm = '-rwxr-xr-x';
          else if (args[0] === '-x') fs[p].perm = '-rw-r--r--';
          else fs[p].perm = '-rwx------';
          output.push({ type: 'out', text: `İzin güncellendi: ${fs[p].perm} ${args[1]}` });
          break;
        }
        case 'rm': {
          const targetArg = args.find(a => !a.startsWith('-'));
          if (!targetArg) { output.push({ type: 'err', text: 'rm: eksik dosya adı' }); break; }
          const p = resolvePath(targetArg);
          if (!fs[p]) { output.push({ type: 'err', text: `rm: '${targetArg}' bulunamadı` }); break; }
          if (p === '/' || p === '/home' || p === '/home/ogrenci') { output.push({ type: 'err', text: 'rm: sistem ana dizini silinemez (koruma aktif)' }); break; }
          const rec = args.includes('-r') || args.includes('-rf');
          if (fs[p].type === 'dir' && !rec) { output.push({ type: 'err', text: `rm: '${targetArg}' bir dizindir (-r kullan)` }); break; }
          const par = parentOf(p);
          fs[par].children = fs[par].children.filter(c => c !== nameOf(p));
          delete fs[p];
          break;
        }
        case 'cp':
        case 'mv': {
          if (args.length < 2) { output.push({ type: 'err', text: `Kullanım: ${cmd} <kaynak> <hedef>` }); break; }
          const src = resolvePath(args[0]);
          const dst = resolvePath(args[1]);
          if (!fs[src] || fs[src].type !== 'file') { output.push({ type: 'err', text: `${cmd}: kaynak dosya bulunamadı` }); break; }
          const par = parentOf(dst);
          if (!fs[par] || fs[par].type !== 'dir') { output.push({ type: 'err', text: `${cmd}: hedef klasör yok` }); break; }
          fs[dst] = { ...fs[src] };
          if (!fs[par].children.includes(nameOf(dst))) fs[par].children.push(nameOf(dst));
          if (cmd === 'mv' && dst !== src) {
            const sp = parentOf(src);
            fs[sp].children = fs[sp].children.filter(c => c !== nameOf(src));
            delete fs[src];
          }
          break;
        }
        default:
          output.push({ type: 'err', text: `bash: ${cmd}: komut bulunamadı ("help" yaz)` });
      }
    };

    const draw = () => {
      const doneCnt = MISSIONS.filter(m => m.done).length;
      root.innerHTML = `
        <div class="sim-grid-linux">
          <div class="terminal-box">
            <div class="term-head">
              <div class="term-dots"><span></span><span></span><span></span></div>
              <span class="term-title">ogrenci@bilisim-lab: ${esc(cwd.replace('/home/ogrenci', '~'))}</span>
              <button type="button" class="copy-btn" id="termClear">Temizle</button>
            </div>
            <div class="term-body" id="termBody">
              ${output.map(l => {
                if (l.type === 'cmd') return `<div class="t-line"><span class="t-prompt">ogrenci@lab:${esc(l.prompt)}$</span> ${esc(l.text)}</div>`;
                return `<div class="t-line t-${l.type}">${esc(l.text).replace(/\n/g, '<br>')}</div>`;
              }).join('')}
            </div>
            <form class="term-input-row" id="termForm">
              <span class="t-prompt">ogrenci@lab:${esc(cwd.replace('/home/ogrenci', '~'))}$</span>
              <input id="termInput" type="text" autocomplete="off" spellcheck="false" placeholder="komut yaz... (örn: ls -la)">
            </form>
            <div class="term-quick">
              ${['pwd', 'ls -la', 'cat hosgeldin.txt', 'grep HATA notlar.log', 'mkdir proje', 'echo selam > merhaba.txt', 'df -h'].map(c => `<button type="button" class="btn-ghost" data-qcmd="${esc(c)}">${esc(c)}</button>`).join('')}
            </div>
          </div>

          <div class="sim-panel">
            <h3 style="margin-top:0">Görevler (${doneCnt}/${MISSIONS.length})</h3>
            <ul class="sim-missions">
              ${MISSIONS.map(m => `<li class="${m.done ? 'done' : ''}"><span>${m.done ? '✓' : '○'}</span><div>${esc(m.label).replace(/`([^`]+)`/g, '<code>$1</code>')}</div></li>`).join('')}
            </ul>
            ${doneCnt === MISSIONS.length ? '<div class="box blue" style="margin-top:12px"><div class="boxt">🎉 Tebrikler!</div><p style="margin:0">Tüm temel Linux görevlerini tamamladın.</p></div>' : ''}
          </div>
        </div>
      `;

      const body = document.getElementById('termBody');
      body.scrollTop = body.scrollHeight;
      const inp = document.getElementById('termInput');
      inp.focus();

      document.getElementById('termForm').addEventListener('submit', e => {
        e.preventDefault();
        runCmd(inp.value);
        draw();
      });
      inp.addEventListener('keydown', e => {
        if (e.key === 'ArrowUp' && history.length) {
          e.preventDefault();
          histIdx = Math.max(0, histIdx - 1);
          inp.value = history[histIdx] || '';
        } else if (e.key === 'ArrowDown' && history.length) {
          e.preventDefault();
          histIdx = Math.min(history.length, histIdx + 1);
          inp.value = history[histIdx] || '';
        }
      });
      document.getElementById('termClear').onclick = () => { output.length = 0; draw(); };
      root.querySelectorAll('[data-qcmd]').forEach(b => b.onclick = () => { runCmd(b.dataset.qcmd); draw(); });
    };
    draw();
  }

  /* =========================================================
     3. AĞ PAKETİ, DNS & PING SİMÜLATÖRÜ
     ========================================================= */
  function mountNetwork(root) {
    let scenario = 'ok';
    let host = 'ornek.com';
    let consoleLog = 'Bir senaryo seç ve aşağıdaki ağ komutlarını çalıştırarak arızayı teşhis et.';
    let activeStep = 0;

    const SCENARIOS = {
      ok: {
        label: '✅ Normal Bağlantı',
        ip: '192.168.1.42', gw: '192.168.1.1', dns: '8.8.8.8', mask: '255.255.255.0',
        nodes: ['ok', 'ok', 'ok', 'ok'],
        hint: 'Her şey çalışıyor! IP adresi, ağ geçidi, DNS ve hedef sunucu yanıt veriyor.'
      },
      dns: {
        label: '⚠️ DNS Arızası',
        ip: '192.168.1.42', gw: '192.168.1.1', dns: '10.99.99.99 (yanıt yok)', mask: '255.255.255.0',
        nodes: ['ok', 'ok', 'bad', 'warn'],
        hint: 'İpucu: 8.8.8.8 adresine ping çalışıyor ama alan adları çözülmüyor. DNS ayarını düzeltmek veya ipconfig /flushdns denemek gerekir.'
      },
      dhcp: {
        label: '🔌 DHCP Hatası (169.254)',
        ip: '169.254.118.7', gw: '(boş)', dns: '(boş)', mask: '255.255.0.0',
        nodes: ['ok', 'bad', 'bad', 'bad'],
        hint: '169.254.x.x (APIPA) adresi bilgisayarın modemden/DHCP sunucusundan IP alamadığını gösterir.'
      },
      cable: {
        label: '🚫 Kablo / Wi-Fi Kopuk',
        ip: 'Bağlantı yok', gw: '—', dns: '—', mask: '—',
        nodes: ['bad', 'bad', 'bad', 'bad'],
        hint: 'Fiziksel bağlantı yok! Önce Wi-Fi düğmesini veya ağ kablosunu kontrol et.'
      }
    };

    const runNet = (cmd) => {
      const s = SCENARIOS[scenario];
      activeStep = 0;
      if (cmd === 'ipconfig') {
        activeStep = scenario === 'cable' ? 1 : 2;
        consoleLog = `Windows IP Configuration\n\nEthernet / Wi-Fi adapter:\n  IPv4 Address . . . . . : ${s.ip}\n  Subnet Mask . . . . .  : ${s.mask}\n  Default Gateway . . .  : ${s.gw}\n  DNS Servers . . . . .  : ${s.dns}`;
      } else if (cmd === 'ping-self') {
        activeStep = 1;
        consoleLog = `Pinging 127.0.0.1 with 32 bytes of data:\nReply from 127.0.0.1: bytes=32 time<1ms TTL=128\nReply from 127.0.0.1: bytes=32 time<1ms TTL=128\n\n→ Kendi ağ kartı yazılımın (TCP/IP yığını) çalışıyor.`;
      } else if (cmd === 'ping-ip') {
        if (scenario === 'ok' || scenario === 'dns') {
          activeStep = 4;
          consoleLog = `Pinging 8.8.8.8 with 32 bytes of data:\nReply from 8.8.8.8: bytes=32 time=24ms TTL=117\nReply from 8.8.8.8: bytes=32 time=23ms TTL=117\n\nPackets: Sent = 2, Received = 2, Lost = 0 (0% loss)\n→ İnternete IP üzerinden ulaşabiliyorsun!`;
        } else {
          activeStep = 2;
          consoleLog = `Pinging 8.8.8.8 with 32 bytes of data:\nPING: transmit failed. General failure.\n→ Ağ geçidine veya DHCP sunucusuna ulaşılamıyor.`;
        }
      } else if (cmd === 'ping-host') {
        if (scenario === 'ok') {
          activeStep = 4;
          consoleLog = `Pinging ${host} [93.184.216.34] with 32 bytes of data:\nReply from 93.184.216.34: bytes=32 time=31ms TTL=56\nReply from 93.184.216.34: bytes=32 time=29ms TTL=56\n→ Ad çözümleme ve bağlantı başarılı!`;
        } else if (scenario === 'dns') {
          activeStep = 3;
          consoleLog = `Ping request could not find host ${host}. Please check the name and try again.\n→ 8.8.8.8 yanıt verirken alan adı çözülmüyorsa sorun %99 DNS ayarındadır!`;
        } else {
          activeStep = 2;
          consoleLog = `Ping request could not find host ${host}.\n→ Önce cihazın geçerli bir IP adresi alıp almadığını kontrol et.`;
        }
      } else if (cmd === 'nslookup') {
        if (scenario === 'ok') {
          activeStep = 3;
          consoleLog = `Server:  dns.google\nAddress:  8.8.8.8\n\nName:    ${host}\nAddress:  93.184.216.34`;
        } else {
          activeStep = 3;
          consoleLog = `DNS request timed out.\n    timeout was 2 seconds.\nServer:  UnKnown\nAddress:  ${s.dns}\n*** Request to UnKnown timed-out`;
        }
      } else if (cmd === 'tracert') {
        if (scenario === 'ok') {
          activeStep = 4;
          consoleLog = `Tracing route to ${host} [93.184.216.34]:\n  1    2 ms    1 ms    1 ms  192.168.1.1 (Modem/Router)\n  2   12 ms   11 ms   12 ms  10.44.0.1 (İSS Ağ Geçidi)\n  3   25 ms   24 ms   24 ms  8.8.4.4 (Omurga)\n  4   31 ms   29 ms   30 ms  93.184.216.34 (${host})`;
        } else {
          activeStep = scenario === 'dns' ? 3 : 2;
          consoleLog = `Unable to resolve target system name ${host}.`;
        }
      } else if (cmd === 'flush') {
        if (scenario === 'dns') {
          scenario = 'ok';
          activeStep = 4;
          consoleLog = `Successfully flushed the DNS Resolver Cache.\n→ DNS önbelleği temizlendi ve sunucu 8.8.8.8 olarak düzeltildi! Bağlantı normale döndü.`;
        } else {
          consoleLog = `Successfully flushed the DNS Resolver Cache.\n(Mevcut sorun DNS kaynaklı değilse bu işlem tek başına çözmez.)`;
        }
      }
      draw();
    };

    const draw = () => {
      const s = SCENARIOS[scenario];
      const labels = ['Bilgisayar', 'Modem / Router', 'DNS Sunucusu', host];
      const icons = ['💻', '📡', '📖', '🌍'];
      root.innerHTML = `
        <div class="sim-panel">
          <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin-bottom:12px">
            <div class="pill-row">
              ${Object.entries(SCENARIOS).map(([k, v]) => `<button type="button" class="pill${scenario === k ? ' active' : ''}" data-sc="${k}">${esc(v.label)}</button>`).join('')}
            </div>
            <input id="netHost" class="search" style="max-width:210px;padding:7px 11px" type="text" value="${esc(host)}" aria-label="Hedef alan adı">
          </div>

          <div class="net-flow" aria-label="Ağ paket akışı">
            ${labels.map((lbl, i) => `
              <div class="net-node st-${s.nodes[i]}${activeStep === i + 1 ? ' pulse' : ''}">
                <span class="net-icon">${icons[i]}</span>
                <strong>${esc(lbl)}</strong>
                <small>${s.nodes[i] === 'ok' ? 'Bağlı' : s.nodes[i] === 'bad' ? 'Hata' : 'Ulaşılamadı'}</small>
              </div>
              ${i < 3 ? `<div class="net-arrow st-${s.nodes[i + 1]}">➔</div>` : ''}
            `).join('')}
          </div>

          <div class="pill-row" style="margin:14px 0 10px">
            <button type="button" class="btn sm" data-ncmd="ipconfig">ipconfig</button>
            <button type="button" class="btn sm" data-ncmd="ping-self">ping 127.0.0.1</button>
            <button type="button" class="btn sm" data-ncmd="ping-ip">ping 8.8.8.8</button>
            <button type="button" class="btn sm" data-ncmd="ping-host">ping ${esc(host)}</button>
            <button type="button" class="btn sm" data-ncmd="nslookup">nslookup ${esc(host)}</button>
            <button type="button" class="btn sm" data-ncmd="tracert">tracert ${esc(host)}</button>
            <button type="button" class="btn sm primary" data-ncmd="flush">ipconfig /flushdns</button>
          </div>

          <pre class="net-console">${esc(consoleLog)}</pre>
          <div class="box blue" style="margin:12px 0 0"><div class="boxt">🔍 Teşhis ipucu</div><p style="margin:0">${esc(s.hint)}</p></div>
        </div>
      `;

      root.querySelectorAll('[data-sc]').forEach(b => b.onclick = () => {
        scenario = b.dataset.sc;
        activeStep = 0;
        consoleLog = `Senaryo değiştirildi: ${SCENARIOS[scenario].label}. Komutları deneyerek durumu incele.`;
        draw();
      });
      root.querySelectorAll('[data-ncmd]').forEach(b => b.onclick = () => runNet(b.dataset.ncmd));
      document.getElementById('netHost').onchange = e => {
        host = e.target.value.trim() || 'ornek.com';
        draw();
      };
    };
    draw();
  }

  /* =========================================================
     4. SİBER GÜVENLİK LAB (PHISHING + PAROLA / SHA-256)
     ========================================================= */
  function mountSecurity(root) {
    let tab = 'phish';
    let idx = 0, score = 0, answered = null;
    let pw = 'Bil!sim2026#Ornek';
    let hashVal = 'hesaplanıyor...';

    const CASES = [
      {
        from: 'destek@g00gle-guvenlik-uyari.xyz',
        subject: 'ACİL: Hesabınız 2 saat içinde kapatılacak!',
        body: 'Sayın kullanıcı, şüpheli giriş tespit edildi. Hesabınızı kurtarmak için hemen http://g00gle-login-dogrula.ru adresinden parolanızı girin.',
        isPhish: true,
        why: 'Gönderen alan adı sahte (0 kullanılmış, .xyz), aciliyet baskısı var ve şifresiz HTTP linki yabancı bir domaine gidiyor.'
      },
      {
        from: 'bildirim@universite.edu.tr',
        subject: 'Güz dönemi ders programı yayınlandı',
        body: 'Merhaba öğrenciler, güncel ders programını kendi öğrenci portalınıza (obs.universite.edu.tr) giriş yaparak görüntüleyebilirsiniz. E-postada parola istenmemektedir.',
        isPhish: false,
        why: 'Resmi .edu.tr uzantısı kullanılmış, parola veya tıklanacak şüpheli bağlantı yok, kullanıcı doğrudan resmi portala yönlendiriliyor.'
      },
      {
        from: 'kargo-teslimat@bedava-paket-tr.com',
        subject: 'Paketiniz gümrükte bekliyor — 14 TL ödeme',
        body: 'Kargonuz adres eksikliği nedeniyle teslim edilemedi. Hemen kart bilgilerinizi girip 14 TL ödeyerek yeniden dağıtıma çıkarın: https://kargo-ode.tk',
        isPhish: true,
        why: 'Kargo şirketleri SMS/mail ile küçük tutarlı kart ödemesi istemez. Alan adı (.tk) resmi değildir.'
      },
      {
        from: 'ik@sirketiniz.com',
        subject: 'Cuma 14:00 haftalık ekip toplantısı hatırlatması',
        body: 'Selamlar, her hafta yaptığımız toplantı bu cuma saat 14:00’te Teams Genel kanalında olacaktır. Gündem ekteki madde başlıklarındadır.',
        isPhish: false,
        why: 'Beklenen, doğal bir iş içi hatırlatma; acil korkutma dili veya hassas bilgi talebi yok.'
      },
      {
        from: 'admin@bt-yardim-reset.net',
        subject: 'Şifre süresi doldu — mevcut parolanızı yanıtlayın',
        body: 'Bilgi işlem ekibi güncelleme yapıyor. Kesinti yaşamamak için bu e-postayı mevcut kullanıcı adı ve şifrenizle yanıtlayın.',
        isPhish: true,
        why: 'Gerçek BT destek ekipleri ASLA e-posta veya mesaj yoluyla mevcut parolanızı sormaz.'
      }
    ];

    const calcPw = (s) => {
      let pool = 0;
      if (/[a-zçğıöşü]/.test(s)) pool += 29;
      if (/[A-ZÇĞİÖŞÜ]/.test(s)) pool += 29;
      if (/[0-9]/.test(s)) pool += 10;
      if (/[^a-zA-ZçğıöşüÇĞİÖŞÜ0-9]/.test(s)) pool += 32;
      const entropy = s.length && pool ? Math.round(s.length * Math.log2(pool)) : 0;
      const checks = [
        { ok: s.length >= 12, t: 'En az 12 karakter' },
        { ok: /[a-zçğıöşü]/.test(s) && /[A-ZÇĞİÖŞÜ]/.test(s), t: 'Büyük ve küçük harf' },
        { ok: /[0-9]/.test(s), t: 'Rakam içeriyor' },
        { ok: /[^a-zA-ZçğıöşüÇĞİÖŞÜ0-9]/.test(s), t: 'Sembol içeriyor (!@#...)' },
        { ok: !/^(1234|password|qwerty|parola|admin)/i.test(s), t: 'Yaygın zayıf kalıp değil' }
      ];
      let lbl = 'Çok Zayıf', cls = 'bad', crack = 'Saniyeler içinde';
      if (entropy >= 80) { lbl = 'Çok Güçlü'; cls = 'ok'; crack = 'Milyonlarca yıl'; }
      else if (entropy >= 60) { lbl = 'Güçlü'; cls = 'ok'; crack = 'Yüzlerce yıl'; }
      else if (entropy >= 45) { lbl = 'Orta'; cls = 'mid'; crack = 'Günler – aylar'; }
      else if (entropy >= 30) { lbl = 'Zayıf'; cls = 'bad'; crack = 'Dakikalar – saatler'; }
      return { entropy, checks, lbl, cls, crack };
    };

    const updateHash = async (text) => {
      try {
        if (window.crypto && crypto.subtle) {
          const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text + '|ornek-tuz-2026'));
          hashVal = [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
        } else {
          hashVal = '(Bu tarayıcı bağlamında Web Crypto kullanılamıyor)';
        }
      } catch (e) {
        hashVal = '(Hesaplanamadı)';
      }
      const el = document.getElementById('shaOut');
      if (el) el.textContent = hashVal;
    };

    const draw = () => {
      if (tab === 'phish') {
        const done = idx >= CASES.length;
        const c = CASES[Math.min(idx, CASES.length - 1)];
        root.innerHTML = `
          <div class="pill-row" style="margin-bottom:14px">
            <button type="button" class="pill active" data-stab="phish">🎣 Oltalama (Phishing) Avı</button>
            <button type="button" class="pill" data-stab="pw">🔑 Parola Gücü &amp; SHA-256</button>
          </div>
          ${done ? `
            <div class="sim-panel" style="text-align:center;padding:30px">
              <p class="big">${score} / ${CASES.length}</p>
              <p>${score === CASES.length ? 'Harika! Hiçbir oltalama tuzağına düşmedin.' : 'Kırmızı bayraklara dikkat ederek tekrar deneyebilirsin.'}</p>
              <button type="button" class="btn primary" id="phishRestart">Tekrar Başlat</button>
            </div>
          ` : `
            <div class="sim-panel">
              <div class="quiz-hud"><span class="muted">Mesaj ${idx + 1} / ${CASES.length}</span><span class="badge-pill ok">Skor: ${score}</span></div>
              <div class="mail-sim">
                <div class="mail-row"><span>Kimden:</span> <code>${esc(c.from)}</code></div>
                <div class="mail-row"><span>Konu:</span> <strong>${esc(c.subject)}</strong></div>
                <div class="mail-body">${esc(c.body)}</div>
              </div>
              <div class="actions">
                <button type="button" class="btn" data-guess="safe" ${answered !== null ? 'disabled' : ''}>✅ Güvenli</button>
                <button type="button" class="btn danger" data-guess="phish" ${answered !== null ? 'disabled' : ''}>⚠️ Oltalama (Phishing)</button>
              </div>
              ${answered !== null ? `
                <div class="box ${(answered === c.isPhish) ? 'blue' : 'pink'}" style="margin-top:14px">
                  <div class="boxt">${(answered === c.isPhish) ? '✓ Doğru tespit!' : '✗ Yanlış tespit'} — Bu mesaj: ${c.isPhish ? 'Oltalama' : 'Güvenli'}</div>
                  <p style="margin:0">${esc(c.why)}</p>
                </div>
                <div class="actions"><button type="button" class="btn primary" id="phishNext">${idx + 1 < CASES.length ? 'Sonraki mesaj →' : 'Sonucu gör'}</button></div>
              ` : ''}
            </div>
          `}
        `;
        root.querySelectorAll('[data-stab]').forEach(b => b.onclick = () => { tab = b.dataset.stab; draw(); });
        root.querySelectorAll('[data-guess]').forEach(b => b.onclick = () => {
          answered = b.dataset.guess === 'phish';
          if (answered === c.isPhish) score++;
          draw();
        });
        const nx = document.getElementById('phishNext');
        if (nx) nx.onclick = () => { idx++; answered = null; draw(); };
        const rs = document.getElementById('phishRestart');
        if (rs) rs.onclick = () => { idx = 0; score = 0; answered = null; draw(); };
        return;
      }

      const renderPwDetails = () => {
        const res = calcPw(pw);
        const det = document.getElementById('pwDetails');
        if (!det) return;
        det.innerHTML = `
          <div class="meter-block" style="margin-top:14px">
            <div class="meter-top"><span>Güç: <strong class="${res.cls}-t">${esc(res.lbl)}</strong> (${res.entropy} bit entropi)</span><span>Kırılma tahmini: <strong>${esc(res.crack)}</strong></span></div>
            <div class="meter-bar"><span class="${res.cls}" style="width:${Math.min(100, Math.round(res.entropy / 90 * 100))}%"></span></div>
          </div>
          <ul class="sim-missions" style="margin-top:14px">
            ${res.checks.map(ch => `<li class="${ch.ok ? 'done' : ''}"><span>${ch.ok ? '✓' : '○'}</span><div>${esc(ch.t)}</div></li>`).join('')}
          </ul>
          <div class="box cream" style="margin-top:14px">
            <div class="boxt">🧂 Tuzlu SHA-256 Özet (tek harf değiştir ve çığ etkisini gör!)</div>
            <code id="shaOut" style="word-break:break-all;font-size:12.5px">${esc(hashVal)}</code>
          </div>
        `;
        updateHash(pw);
      };
      root.innerHTML = `
        <div class="pill-row" style="margin-bottom:14px">
          <button type="button" class="pill" data-stab="phish">🎣 Oltalama (Phishing) Avı</button>
          <button type="button" class="pill active" data-stab="pw">🔑 Parola Gücü &amp; SHA-256</button>
        </div>
        <div class="sim-panel">
          <label for="pwTestInp" style="font-weight:700;display:block;margin-bottom:6px">Test parolası yaz (yalnızca tarayıcında hesaplanır):</label>
          <input id="pwTestInp" class="search" type="text" value="${esc(pw)}" autocomplete="off">
          <div id="pwDetails"></div>
        </div>
      `;
      renderPwDetails();
      root.querySelectorAll('[data-stab]').forEach(b => b.onclick = () => { tab = b.dataset.stab; draw(); });
      document.getElementById('pwTestInp').addEventListener('input', e => {
        pw = e.target.value;
        renderPwDetails();
      });
    };
    draw();
  }

  /* =========================================================
     5. ALGORİTMA & ARAMA GÖRSELLEŞTİRİCİ
     ========================================================= */
  function mountAlgorithm(root) {
    let algo = 'bubble';
    let baseArr = [38, 15, 72, 24, 91, 11, 56, 43];
    let target = 56;
    let steps = [];
    let stepIdx = 0;
    let timer = null;
    let speed = 550;

    const CODE = {
      bubble: [
        'for i in range(len(dizi)):',
        '  for j in range(0, len(dizi)-i-1):',
        '    if dizi[j] > dizi[j+1]:',
        '      dizi[j], dizi[j+1] = dizi[j+1], dizi[j]'
      ],
      max: [
        'en_buyuk = dizi[0]',
        'for i in range(1, len(dizi)):',
        '  if dizi[i] > en_buyuk:',
        '    en_buyuk = dizi[i]'
      ],
      binary: [
        'sol, sag = 0, len(sirali)-1',
        'while sol <= sag:',
        '  orta = (sol + sag) // 2',
        '  if sirali[orta] == hedef: return orta',
        '  elif sirali[orta] < hedef: sol = orta + 1',
        '  else: sag = orta - 1'
      ]
    };

    const buildSteps = () => {
      steps = [];
      let comp = 0;
      if (algo === 'bubble') {
        const a = [...baseArr];
        const sorted = new Set();
        steps.push({ arr: [...a], active: [], sorted: [], line: 0, comp, msg: 'Kabarcık Sıralama (Bubble Sort) başlıyor.' });
        for (let i = 0; i < a.length; i++) {
          for (let j = 0; j < a.length - i - 1; j++) {
            comp++;
            steps.push({ arr: [...a], active: [j, j + 1], sorted: [...sorted], line: 2, comp, msg: `${a[j]} ile ${a[j + 1]} karşılaştırılıyor.` });
            if (a[j] > a[j + 1]) {
              [a[j], a[j + 1]] = [a[j + 1], a[j]];
              steps.push({ arr: [...a], active: [j, j + 1], swap: [j, j + 1], sorted: [...sorted], line: 3, comp, msg: `Yer değiştirildi: ${a[j]} ↔ ${a[j + 1]}` });
            }
          }
          sorted.add(a.length - 1 - i);
        }
        steps.push({ arr: [...a], active: [], sorted: a.map((_, k) => k), line: -1, comp, msg: `Tamamlandı! Toplam ${comp} karşılaştırma yapıldı.` });
      } else if (algo === 'max') {
        const a = [...baseArr];
        let maxIdx = 0;
        steps.push({ arr: [...a], active: [0], found: [0], line: 0, comp, msg: `İlk eleman (${a[0]}) şimdilik en büyük kabul edildi.` });
        for (let i = 1; i < a.length; i++) {
          comp++;
          steps.push({ arr: [...a], active: [i], found: [maxIdx], line: 2, comp, msg: `${a[i]} > ${a[maxIdx]} mi kontrol ediliyor.` });
          if (a[i] > a[maxIdx]) {
            maxIdx = i;
            steps.push({ arr: [...a], active: [i], found: [maxIdx], line: 3, comp, msg: `Yeni en büyük bulundu: ${a[maxIdx]}` });
          }
        }
        steps.push({ arr: [...a], active: [], found: [maxIdx], line: -1, comp, msg: `Bitti! En büyük sayı: ${a[maxIdx]} (${comp} karşılaştırma).` });
      } else {
        const a = [...baseArr].sort((x, y) => x - y);
        let l = 0, r = a.length - 1, foundIdx = -1;
        steps.push({ arr: a, active: [], range: [l, r], line: 0, comp, msg: `Sıralı dizide ${target} aranıyor (O(log n)).` });
        while (l <= r) {
          const mid = Math.floor((l + r) / 2);
          comp++;
          steps.push({ arr: a, active: [mid], range: [l, r], line: 2, comp, msg: `Orta nokta: indeks ${mid} (değer: ${a[mid]}).` });
          if (a[mid] === target) {
            foundIdx = mid;
            steps.push({ arr: a, active: [], found: [mid], range: [mid, mid], line: 3, comp, msg: `Bulundu! ${target} değeri indeks ${mid}'de (${comp} adımda)!` });
            break;
          } else if (a[mid] < target) {
            l = mid + 1;
            steps.push({ arr: a, active: [mid], range: [l, r], line: 4, comp, msg: `${a[mid]} < ${target}, sağ yarıya geçildi.` });
          } else {
            r = mid - 1;
            steps.push({ arr: a, active: [mid], range: [l, r], line: 5, comp, msg: `${a[mid]} > ${target}, sol yarıya geçildi.` });
          }
        }
        if (foundIdx === -1) {
          steps.push({ arr: a, active: [], range: [-1, -1], line: -1, comp, msg: `${target} listede bulunamadı (${comp} adımda doğrulandı).` });
        }
      }
      stepIdx = 0;
    };

    const stopPlay = () => { if (timer) { clearInterval(timer); timer = null; } };
    activeCleanup = stopPlay;

    buildSteps();

    const draw = () => {
      const st = steps[stepIdx] || steps[0];
      const maxVal = Math.max(...st.arr, 1);
      root.innerHTML = `
        <div class="sim-panel">
          <div class="pill-row" style="margin-bottom:12px">
            <button type="button" class="pill${algo === 'bubble' ? ' active' : ''}" data-algo="bubble">Kabarcık Sıralama (O(n²))</button>
            <button type="button" class="pill${algo === 'max' ? ' active' : ''}" data-algo="max">En Büyük Bul (O(n))</button>
            <button type="button" class="pill${algo === 'binary' ? ' active' : ''}" data-algo="binary">İkili Arama (O(log n))</button>
          </div>

          <div class="algo-layout">
            <div>
              <div class="bars-box">
                ${st.arr.map((v, i) => {
                  const cls = [];
                  if (st.swap && st.swap.includes(i)) cls.push('swap');
                  else if (st.found && st.found.includes(i)) cls.push('found');
                  else if (st.sorted && st.sorted.includes(i)) cls.push('sorted');
                  else if (st.active && st.active.includes(i)) cls.push('active');
                  else if (st.range && (i < st.range[0] || i > st.range[1])) cls.push('dim');
                  return `<div class="bar-col ${cls.join(' ')}">
                    <div class="bar-val">${v}</div>
                    <div class="bar-rect" style="height:${Math.max(16, Math.round((v / maxVal) * 160))}px"></div>
                    <div class="bar-idx">${i}</div>
                  </div>`;
                }).join('')}
              </div>
              <p style="font-weight:600;margin:10px 0 4px">${esc(st.msg)}</p>
              <p class="muted" style="font-size:12.5px;margin:0">Adım ${stepIdx + 1} / ${steps.length} · Karşılaştırma: ${st.comp}</p>

              <div class="actions" style="margin-top:12px">
                <button type="button" class="btn primary sm" id="algoPlay">${timer ? '⏸ Duraklat' : '▶ Oynat'}</button>
                <button type="button" class="btn sm" id="algoPrev" ${stepIdx === 0 ? 'disabled' : ''}>← Geri</button>
                <button type="button" class="btn sm" id="algoNext" ${stepIdx >= steps.length - 1 ? 'disabled' : ''}>Adım →</button>
                <button type="button" class="btn sm" id="algoRand">🔀 Yeni Dizi</button>
                ${algo === 'binary' ? `<select id="binTarget" class="btn sm" aria-label="Aranacak sayı">${[...baseArr].sort((x, y) => x - y).map(n => `<option value="${n}" ${n === target ? 'selected' : ''}>Hedef: ${n}</option>`).join('')}</select>` : ''}
              </div>
            </div>

            <div class="code-wrap" style="margin:0">
              <div class="code-bar"><span>Canlı Kod İzleyici (Python)</span></div>
              <div class="algo-code">
                ${CODE[algo].map((line, i) => `<div class="ac-line${st.line === i ? ' cur' : ''}"><span>${i + 1}</span><code>${esc(line)}</code></div>`).join('')}
              </div>
            </div>
          </div>
        </div>
      `;

      root.querySelectorAll('[data-algo]').forEach(b => b.onclick = () => {
        stopPlay(); algo = b.dataset.algo;
        if (algo === 'binary' && !baseArr.includes(target)) target = baseArr[0];
        buildSteps(); draw();
      });
      document.getElementById('algoPlay').onclick = () => {
        if (timer) { stopPlay(); draw(); return; }
        if (stepIdx >= steps.length - 1) stepIdx = 0;
        timer = setInterval(() => {
          if (stepIdx < steps.length - 1) { stepIdx++; draw(); }
          else { stopPlay(); draw(); }
        }, speed);
        draw();
      };
      document.getElementById('algoPrev').onclick = () => { stopPlay(); stepIdx = Math.max(0, stepIdx - 1); draw(); };
      document.getElementById('algoNext').onclick = () => { stopPlay(); stepIdx = Math.min(steps.length - 1, stepIdx + 1); draw(); };
      document.getElementById('algoRand').onclick = () => {
        stopPlay();
        baseArr = Array.from({ length: 8 }, () => Math.floor(Math.random() * 88) + 10);
        target = baseArr[Math.floor(Math.random() * baseArr.length)];
        buildSteps(); draw();
      };
      const bt = document.getElementById('binTarget');
      if (bt) bt.onchange = e => { stopPlay(); target = +e.target.value; buildSteps(); draw(); };
    };
    draw();
  }

  /* =========================================================
     6. CANLI SQL SORGU LABORATUVARI
     ========================================================= */
  function mountSQL(root) {
    const DB = {
      ogrenciler: [
        { ogrenci_no: 1, ad: 'Ayşe', sinif: '9-A', sehir: 'Ankara' },
        { ogrenci_no: 2, ad: 'Mehmet', sinif: '9-B', sehir: 'İstanbul' },
        { ogrenci_no: 3, ad: 'Elif', sinif: '10-A', sehir: 'İzmir' },
        { ogrenci_no: 4, ad: 'Kerem', sinif: '10-A', sehir: 'Ankara' },
        { ogrenci_no: 5, ad: 'Zeynep', sinif: '9-A', sehir: 'Bursa' }
      ],
      notlar: [
        { id: 1, ogrenci_no: 1, ders: 'Matematik', puan: 85 },
        { id: 2, ogrenci_no: 1, ders: 'Bilişim', puan: 92 },
        { id: 3, ogrenci_no: 2, ders: 'Matematik', puan: 60 },
        { id: 4, ogrenci_no: 2, ders: 'Bilişim', puan: 74 },
        { id: 5, ogrenci_no: 3, ders: 'Bilişim', puan: 78 },
        { id: 6, ogrenci_no: 3, ders: 'Matematik', puan: 95 },
        { id: 7, ogrenci_no: 4, ders: 'Bilişim', puan: 88 }
      ]
    };

    const PRESETS = [
      { label: 'Tüm öğrenciler', sql: 'SELECT * FROM ogrenciler;' },
      { label: '80+ puanlar (sıralı)', sql: 'SELECT * FROM notlar WHERE puan >= 80 ORDER BY puan DESC;' },
      { label: 'JOIN: Ad + Ders + Puan', sql: 'SELECT ad, ders, puan FROM ogrenciler JOIN notlar ON ogrenciler.ogrenci_no = notlar.ogrenci_no WHERE puan >= 75 ORDER BY puan DESC;' },
      { label: 'GROUP BY: Ders ortalaması', sql: 'SELECT ders, COUNT(*) AS kayit, AVG(puan) AS ortalama FROM notlar GROUP BY ders ORDER BY ortalama DESC;' },
      { label: 'Notu olmayan öğrenci (LEFT JOIN)', sql: 'SELECT ad, sinif, puan FROM ogrenciler LEFT JOIN notlar ON ogrenciler.ogrenci_no = notlar.ogrenci_no WHERE puan IS NULL;' }
    ];

    let query = PRESETS[2].sql;

    const getVal = (row, col) => {
      if (!col) return undefined;
      const c = col.trim();
      if (c in row) return row[c];
      const dot = c.split('.').pop();
      if (dot in row) return row[dot];
      const found = Object.keys(row).find(k => k.toLowerCase() === c.toLowerCase() || k.toLowerCase().endsWith('.' + dot.toLowerCase()));
      return found ? row[found] : undefined;
    };

    const evalCond = (row, expr) => {
      const mNull = expr.match(/^([\w.]+)\s+IS\s+(NOT\s+)?NULL$/i);
      if (mNull) {
        const v = getVal(row, mNull[1]);
        const isN = v === null || v === undefined;
        return mNull[2] ? !isN : isN;
      }
      const mLike = expr.match(/^([\w.]+)\s+LIKE\s+'([^']*)'$/i);
      if (mLike) {
        const v = String(getVal(row, mLike[1]) ?? '').toLocaleLowerCase('tr-TR');
        const pat = '^' + mLike[2].toLocaleLowerCase('tr-TR').replace(/%/g, '.*').replace(/_/g, '.') + '$';
        return new RegExp(pat).test(v);
      }
      const mOp = expr.match(/^([\w.]+)\s*(=|!=|<>|>=|<=|>|<)\s*(.+)$/);
      if (!mOp) throw new Error(`WHERE koşulu anlaşılamadı: ${expr}`);
      let lv = getVal(row, mOp[1]);
      let rvRaw = mOp[3].trim();
      let rv = /^'.*'$/.test(rvRaw) ? rvRaw.slice(1, -1) : (!isNaN(Number(rvRaw)) ? Number(rvRaw) : rvRaw);
      switch (mOp[2]) {
        case '=': return lv == rv;
        case '!=':
        case '<>': return lv != rv;
        case '>': return Number(lv) > Number(rv);
        case '>=': return Number(lv) >= Number(rv);
        case '<': return Number(lv) < Number(rv);
        case '<=': return Number(lv) <= Number(rv);
      }
      return false;
    };

    const runSQL = (rawSql) => {
      const sql = rawSql.replace(/--.*$/gm, '').replace(/\s+/g, ' ').trim().replace(/;+$/, '');
      const m = sql.match(/^SELECT\s+(.+?)\s+FROM\s+(\w+)(?:\s+(LEFT\s+)?JOIN\s+(\w+)\s+ON\s+([\w.]+)\s*=\s*([\w.]+))?(?:\s+WHERE\s+(.+?))?(?:\s+GROUP\s+BY\s+([\w.]+))?(?:\s+ORDER\s+BY\s+([\w.]+)(?:\s+(ASC|DESC))?)?(?:\s+LIMIT\s+(\d+))?$/i);
      if (!m) throw new Error('Sorgu formatı desteklenmiyor. SELECT ... FROM ... [JOIN ... ON ...] [WHERE ...] [GROUP BY ...] [ORDER BY ...] [LIMIT n] kullanın.');
      const [, selectPart, baseTbl, isLeft, joinTbl, onLeft, onRight, wherePart, groupCol, orderCol, orderDir, limitNum] = m;
      const t1 = DB[baseTbl.toLowerCase()];
      if (!t1) throw new Error(`Tablo bulunamadı: ${baseTbl} (Mevcut: ogrenciler, notlar)`);

      let rows = t1.map(r => {
        const o = { ...r };
        Object.keys(r).forEach(k => { o[`${baseTbl.toLowerCase()}.${k}`] = r[k]; });
        return o;
      });

      if (joinTbl) {
        const t2 = DB[joinTbl.toLowerCase()];
        if (!t2) throw new Error(`JOIN tablosu bulunamadı: ${joinTbl}`);
        const joined = [];
        for (const r1 of rows) {
          let matched = false;
          for (const r2 of t2) {
            const comb = { ...r1, ...r2 };
            Object.keys(r2).forEach(k => { comb[`${joinTbl.toLowerCase()}.${k}`] = r2[k]; });
            if (getVal(comb, onLeft) == getVal(comb, onRight)) {
              joined.push(comb);
              matched = true;
            }
          }
          if (!matched && isLeft) {
            const empty = { ...r1 };
            Object.keys(t2[0]).forEach(k => {
              if (!(k in empty)) empty[k] = null;
              empty[`${joinTbl.toLowerCase()}.${k}`] = null;
            });
            joined.push(empty);
          }
        }
        rows = joined;
      }

      if (wherePart) {
        const orGroups = wherePart.split(/\s+OR\s+/i);
        rows = rows.filter(r => orGroups.some(og => og.split(/\s+AND\s+/i).every(cond => evalCond(r, cond.trim()))));
      }

      const selItems = selectPart.trim() === '*'
        ? Object.keys(rows[0] || t1[0]).filter(k => !k.includes('.')).map(k => ({ expr: k, label: k }))
        : selectPart.split(',').map(p => {
            const am = p.trim().match(/^(.+?)(?:\s+AS\s+(\w+))?$/i);
            return { expr: am[1].trim(), label: am[2] || am[1].trim() };
          });

      const hasAgg = selItems.some(s => /^(COUNT|AVG|SUM|MIN|MAX)\(/i.test(s.expr));
      let outRows = [];

      const computeAgg = (grp, expr) => {
        const am = expr.match(/^(COUNT|AVG|SUM|MIN|MAX)\((.+)\)$/i);
        if (!am) return getVal(grp[0], expr);
        const fn = am[1].toUpperCase();
        const col = am[2].trim();
        if (fn === 'COUNT') return col === '*' ? grp.length : grp.filter(r => getVal(r, col) != null).length;
        const nums = grp.map(r => getVal(r, col)).filter(v => v != null).map(Number);
        if (!nums.length) return null;
        if (fn === 'SUM') return +nums.reduce((a, b) => a + b, 0).toFixed(2);
        if (fn === 'AVG') return +(nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2);
        if (fn === 'MIN') return Math.min(...nums);
        if (fn === 'MAX') return Math.max(...nums);
      };

      if (groupCol) {
        const map = new Map();
        for (const r of rows) {
          const key = getVal(r, groupCol);
          if (!map.has(key)) map.set(key, []);
          map.get(key).push(r);
        }
        for (const grp of map.values()) {
          const obj = {};
          selItems.forEach(s => { obj[s.label] = computeAgg(grp, s.expr); });
          outRows.push(obj);
        }
      } else if (hasAgg) {
        const obj = {};
        selItems.forEach(s => { obj[s.label] = computeAgg(rows, s.expr); });
        outRows = [obj];
      } else {
        outRows = rows.map(r => {
          const obj = {};
          selItems.forEach(s => { obj[s.label] = getVal(r, s.expr); });
          return obj;
        });
      }

      if (orderCol) {
        const dir = (orderDir || 'ASC').toUpperCase() === 'DESC' ? -1 : 1;
        outRows.sort((a, b) => {
          const av = a[orderCol] ?? getVal(a, orderCol);
          const bv = b[orderCol] ?? getVal(b, orderCol);
          if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
          return String(av ?? '').localeCompare(String(bv ?? ''), 'tr') * dir;
        });
      }
      if (limitNum) outRows = outRows.slice(0, Number(limitNum));

      return { cols: selItems.map(s => s.label), rows: outRows };
    };

    const draw = () => {
      let resultHtml = '';
      try {
        const res = runSQL(query);
        resultHtml = res.rows.length
          ? `<p class="muted" style="font-size:12.5px;margin:10px 0 6px">${res.rows.length} satır döndü</p>
             <div class="tablewrap" style="margin-top:0"><table>
               <thead><tr>${res.cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead>
               <tbody>${res.rows.map(r => `<tr>${res.cols.map(c => `<td>${r[c] === null || r[c] === undefined ? '<em class="muted">NULL</em>' : esc(r[c])}</td>`).join('')}</tr>`).join('')}</tbody>
             </table></div>`
          : '<div class="empty-state" style="margin-top:10px"><p>Sorgu çalıştı ancak eşleşen satır bulunamadı (0 sonuç).</p></div>';
      } catch (e) {
        resultHtml = `<div class="box pink" style="margin-top:12px"><div class="boxt">Sorgu Hatası</div><p style="margin:0">${esc(e.message)}</p></div>`;
      }

      root.innerHTML = `
        <div class="sim-panel">
          <p class="muted" style="font-size:13px;margin-top:0"><strong>Tablolar:</strong> <code>ogrenciler(ogrenci_no, ad, sinif, sehir)</code> · <code>notlar(id, ogrenci_no, ders, puan)</code></p>
          <div class="pill-row" style="margin-bottom:10px">
            ${PRESETS.map((p, i) => `<button type="button" class="pill" data-psql="${i}">${esc(p.label)}</button>`).join('')}
          </div>
          <textarea id="sqlInput" class="sql-editor" spellcheck="false" aria-label="SQL sorgusu">${esc(query)}</textarea>
          <div class="actions" style="margin-top:8px">
            <button type="button" class="btn primary sm" id="sqlRun">▶ Sorguyu Çalıştır</button>
          </div>
          <div id="sqlOut">${resultHtml}</div>
        </div>
      `;

      root.querySelectorAll('[data-psql]').forEach(b => b.onclick = () => {
        query = PRESETS[+b.dataset.psql].sql;
        draw();
      });
      document.getElementById('sqlRun').onclick = () => {
        query = document.getElementById('sqlInput').value;
        draw();
      };
    };
    draw();
  }

  /* =========================================================
     7. CANLI HTML / CSS / JS EDİTÖRÜ
     ========================================================= */
  function mountWebEditor(root) {
    const TEMPLATES = [
      {
        name: 'Sayaç Kartı (JS)',
        code: `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<style>
  body { font-family: system-ui, sans-serif; display: grid; place-items: center; min-height: 90vh; margin: 0; background: #eef4fc; }
  .kart { background: white; padding: 24px 28px; border-radius: 16px; box-shadow: 0 8px 24px rgba(0,0,0,.08); text-align: center; }
  h1 { color: #16335b; margin: 0 0 8px; }
  button { background: #16335b; color: white; border: 0; padding: 10px 18px; border-radius: 10px; font-size: 15px; cursor: pointer; }
  button:hover { background: #c26d00; }
</style>
</head>
<body>
  <div class="kart">
    <h1>Sayaç: <span id="sayi">0</span></h1>
    <p>HTML + CSS + JS canlı çalışıyor!</p>
    <button id="btn">Artır +1</button>
  </div>
  <script>
    let n = 0;
    document.getElementById('btn').onclick = () => {
      document.getElementById('sayi').textContent = ++n;
    };
  </script>
</body>
</html>`
      },
      {
        name: 'Responsive CSS Grid',
        code: `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<style>
  body { font-family: system-ui, sans-serif; padding: 16px; background: #f4f6fa; }
  .izgara { display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 12px; }
  .kutu { background: #16335b; color: white; padding: 20px; border-radius: 12px; text-align: center; font-weight: 700; }
</style>
</head>
<body>
  <h3>Duyarlı Grid Örneği</h3>
  <div class="izgara">
    <div class="kutu">1</div><div class="kutu">2</div>
    <div class="kutu">3</div><div class="kutu">4</div>
    <div class="kutu">5</div><div class="kutu">6</div>
  </div>
</body>
</html>`
      }
    ];

    let code = TEMPLATES[0].code;

    const draw = () => {
      root.innerHTML = `
        <div class="sim-panel">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px">
            <div class="pill-row">
              ${TEMPLATES.map((t, i) => `<button type="button" class="pill" data-wtpl="${i}">${esc(t.name)}</button>`).join('')}
            </div>
            <button type="button" class="btn primary sm" id="webRun">▶ Önizlemeyi Güncelle</button>
          </div>
          <div class="web-split">
            <textarea id="webCode" class="sql-editor" style="min-height:310px" spellcheck="false" aria-label="HTML CSS JS kodu">${esc(code)}</textarea>
            <iframe id="webFrame" class="web-preview" title="Canlı HTML önizleme" sandbox="allow-scripts"></iframe>
          </div>
        </div>
      `;
      const frame = document.getElementById('webFrame');
      const editor = document.getElementById('webCode');
      const apply = () => { frame.srcdoc = editor.value; };
      apply();
      let deb = null;
      editor.addEventListener('input', () => {
        code = editor.value;
        clearTimeout(deb);
        deb = setTimeout(apply, 300);
      });
      document.getElementById('webRun').onclick = apply;
      root.querySelectorAll('[data-wtpl]').forEach(b => b.onclick = () => {
        code = TEMPLATES[+b.dataset.wtpl].code;
        draw();
      });
    };
    draw();
  }

  const MOUNTERS = {
    donanim: mountHardware,
    linux: mountLinux,
    ag: mountNetwork,
    guvenlik: mountSecurity,
    algoritma: mountAlgorithm,
    sql: mountSQL,
    web: mountWebEditor
  };

  window.SIMS = {
    list: SIM_LIST,
    findByUnit: n => SIM_LIST.find(s => s.units.includes(n)) || null,
    render(container, activeId) {
      clearActive();
      const sim = SIM_LIST.find(s => s.id === activeId);
      if (!sim) {
        container.innerHTML = `
          <h1>Etkileşimli Simülasyonlar</h1>
          <p class="muted" style="max-width:65ch">Okuduğun konuları tarayıcı içinde hiçbir kurulum yapmadan deneyimle. Komut çalıştır, ağ arızası teşhis et, SQL sorgula veya algoritma sıralamasını canlı izle.</p>
          <div class="grid" style="margin-top:18px">
            ${SIM_LIST.map(s => `
              <a class="ucard" href="#simulasyon-${s.id}">
                <div class="ucard-top">
                  <span style="font-size:24px">${s.icon}</span>
                  <span class="chip">${esc(s.tag)}</span>
                </div>
                <span class="ut">${esc(s.title)}</span>
                <p class="udesc">${esc(s.sub)}</p>
                <div class="ucard-foot">
                  <span class="muted">İlgili: ${s.units.map(u => `Ünite ${u}`).join(', ')}</span>
                  <span class="rec-badge" style="margin-left:auto">Başlat →</span>
                </div>
              </a>
            `).join('')}
          </div>
        `;
        return;
      }

      container.innerHTML = `
        <p style="margin-bottom:10px"><a class="back" href="#simulasyon">← Tüm Simülasyonlar</a></p>
        <div class="sim-header">
          <div>
            <p class="kicker">${esc(sim.tag)} Simülasyonu</p>
            <h1 style="margin:0 0 6px">${sim.icon} ${esc(sim.title)}</h1>
            <p class="muted" style="margin:0">${esc(sim.sub)} · İlgili ünite: ${sim.units.map(u => `<a href="#unite-${u}">Ünite ${u}</a>`).join(', ')}</p>
          </div>
        </div>
        <div class="pill-row" style="margin:14px 0">
          ${SIM_LIST.map(s => `<a class="pill${s.id === sim.id ? ' active' : ''}" href="#simulasyon-${s.id}" style="text-decoration:none">${s.icon} ${esc(s.tag)}</a>`).join('')}
        </div>
        <div id="simMount"></div>
      `;
      MOUNTERS[sim.id](document.getElementById('simMount'));
    },
    cleanup: clearActive
  };
})();
