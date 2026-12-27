/* 学习乐园 启动与在线更新
 * 1. 如果本机已经下载过更新的版本，就用新版本；新版本出错时自动退回内置版本。
 * 2. 打开后在后台去 GitHub 看有没有新题、新版本。有就下载、校验，下次打开生效。
 * 3. 没网、下载出错、校验不过，都不影响现在的游戏，照常用本机已有的内容。
 * 只会读取下面列出的地址，不上传任何信息。
 */
(function () {
  'use strict';
  var BOOT = 2;                       // 启动器版本；改了启动方式才需要重新安装
  var REPO_SOURCES = [                // 依次尝试，哪个能连上用哪个
    'https://michaellevin313-droid.github.io/xuexi-leyuan/',
    'https://cdn.jsdelivr.net/gh/michaellevin313-droid/xuexi-leyuan@main/',
    'https://raw.githubusercontent.com/michaellevin313-droid/xuexi-leyuan/main/'
  ];
  var SOURCES = (window.XXLY_TEST_SOURCES || REPO_SOURCES);
  var FILES = ['style.css', 'data.js', 'app.js'];
  var PKG_KEY = 'xxly_pkg', BAD_KEY = 'xxly_pkg_bad', LAST_KEY = 'xxly_last_check';
  var builtin = (window.XXLY_BUILTIN && window.XXLY_BUILTIN.version) || 1;

  var X = window.XXLY = { boot: BOOT, builtin: builtin, running: builtin, source: 'builtin', pending: null, lastCheck: null, checking: false, checkUpdate: check, onStatus: null };

  function store() { try { var s = window.localStorage; s.getItem('x'); return s; } catch (e) { return null; } }
  function getJSON(k) { var s = store(); if (!s) return null; try { return JSON.parse(s.getItem(k) || 'null'); } catch (e) { return null; } }
  function setJSON(k, v) { var s = store(); if (!s) return false; try { s.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function del(k) { var s = store(); if (s) try { s.removeItem(k); } catch (e) {} }
  function status(msg, kind) { try { if (typeof X.onStatus === 'function') X.onStatus(msg, kind); } catch (e) {} }

  /* ---------- 检查题库结构，防止坏文件 ---------- */
  function validData(subjects) {
    if (!subjects || !subjects.length) return false;
    for (var i = 0; i < subjects.length; i++) {
      var s = subjects[i];
      if (!s || !s.id || !s.name || !s.levels || !s.levels.length) return false;
      for (var j = 0; j < s.levels.length; j++) {
        var lv = s.levels[j];
        if (!lv || !lv.title || !lv.qs || !lv.qs.length) return false;
        for (var k = 0; k < lv.qs.length; k++) {
          var q = lv.qs[k];
          if (!q || !q.q) return false;
          if (q.t === 'in') { if (!q.a || !q.a.length) return false; }
          else if (!q.o || q.o.length < 2) return false;
        }
      }
    }
    return true;
  }
  function checkFiles(files) {
    var fake = {};
    new Function('window', files['data.js'])(fake);        // 只在假的 window 上运行题库
    if (!validData(fake.SUBJECTS)) throw new Error('题库格式不对');
    new Function(files['app.js']);                          // 只检查语法，不运行
    if (files['style.css'].length < 100) throw new Error('样式文件太短');
    return true;
  }

  /* ---------- 启动 ---------- */
  function loadScript(src, done) {
    var s = document.createElement('script'); s.src = src + '?v=' + builtin; s.onload = done;
    s.onerror = function () { document.getElementById('app').innerHTML = '<p style="padding:40px;font-size:20px">游戏文件不完整，请重新运行「安装.bat」。</p>'; };
    document.body.appendChild(s);
  }
  function startBuiltin() {
    X.running = builtin; X.source = 'builtin';
    var css = document.getElementById('builtin-css'); if (css) css.disabled = false;
    loadScript('data.js', function () { loadScript('app.js', afterStart); });
  }
  function startCached(p) {
    var st = document.createElement('style'); st.id = 'update-css'; st.textContent = p.files['style.css'];
    try {
      var css = document.getElementById('builtin-css'); if (css) css.disabled = true;
      document.head.appendChild(st);
      window.SUBJECTS = undefined;
      new Function(p.files['data.js'])();
      if (!validData(window.SUBJECTS)) throw new Error('题库格式不对');
      X.running = p.version; X.source = 'update';
      new Function(p.files['app.js'])();
      afterStart();
      return true;
    } catch (e) {
      // 新版本出问题：记下来、删掉，退回内置版本
      setJSON(BAD_KEY, p.version); del(PKG_KEY);
      if (st.parentNode) st.parentNode.removeChild(st);
      document.getElementById('app').innerHTML = '';
      window.SUBJECTS = undefined;
      return false;
    }
  }
  function afterStart() { setTimeout(function () { check(false); }, 1500); }

  /* ---------- 在线检查更新 ---------- */
  function fetchText(url, ms) {
    var ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var t = setTimeout(function () { if (ctl) ctl.abort(); }, ms);
    return fetch(url, { cache: 'no-store', signal: ctl ? ctl.signal : undefined, credentials: 'omit', referrerPolicy: 'no-referrer' })
      .then(function (r) { clearTimeout(t); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); },
            function (e) { clearTimeout(t); throw e; });
  }
  function utf8Len(s) { var n = 0; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); if (c < 0x80) n += 1; else if (c < 0x800) n += 2; else if (c >= 0xd800 && c <= 0xdbff) { n += 4; i++; } else n += 3; } return n; }
  function sha256(s) {
    if (!(window.crypto && crypto.subtle && window.TextEncoder)) return Promise.resolve(null);
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)).then(function (buf) {
      var a = new Uint8Array(buf), h = ''; for (var i = 0; i < a.length; i++) h += ('0' + a[i].toString(16)).slice(-2); return h;
    }, function () { return null; });
  }
  function validManifest(m) {
    if (!m || m.app !== 'xuexi-leyuan' || typeof m.version !== 'number' || !m.files) return false;
    for (var i = 0; i < FILES.length; i++) { var f = m.files[FILES[i]]; if (!f || typeof f.sha256 !== 'string' || typeof f.size !== 'number') return false; }
    return true;
  }
  function trySource(i, manual, result) {
    if (i >= SOURCES.length) return Promise.resolve(result);
    var base = SOURCES[i];
    return fetchText(base + 'manifest.json?t=' + Date.now(), 6000).then(function (txt) {
      var m = JSON.parse(txt);
      if (!validManifest(m)) throw new Error('bad manifest');
      result.reached = true;
      var have = Math.max(X.running, X.pending ? X.pending.version : 0);
      if (m.version <= have) { result.latest = true; return result; }
      if (getJSON(BAD_KEY) === m.version) { result.failed = true; return result; }
      if ((m.minBoot || 1) > BOOT) { result.needReinstall = m; return result; }
      var files = {};
      var chain = Promise.resolve();
      FILES.forEach(function (name) {
        chain = chain.then(function () {
          return fetchText(base + 'game/' + name + '?v=' + m.version, 15000).then(function (body) {
            if (utf8Len(body) !== m.files[name].size) throw new Error(name + ' 大小不对');
            return sha256(body).then(function (h) {
              if (!h || h !== m.files[name].sha256) throw new Error(name + ' 校验不对');
              files[name] = body;
            });
          });
        });
      });
      return chain.then(function () {
        checkFiles(files);
        var pkg = { version: m.version, notes: String(m.notes || '').slice(0, 200), files: files, when: new Date().toISOString() };
        if (!setJSON(PKG_KEY, pkg)) throw new Error('保存失败');
        X.pending = pkg; result.updated = pkg; return result;
      });
    }).catch(function (e) { if (result.reached) result.failed = true; X.lastError = base + ' ' + (e && e.message || e); return trySource(i + 1, manual, result); });
  }
  function check(manual) {
    if (X.checking) return Promise.resolve(null);
    if (typeof fetch !== 'function' || !store()) { if (manual) status('这个浏览器不支持在线更新', 'warn'); return Promise.resolve(null); }
    X.checking = true;
    if (manual) status('正在检查更新……', 'info');
    return trySource(0, manual, { reached: false }).then(function (r) {
      X.checking = false;
      X.lastCheck = new Date().toISOString(); setJSON(LAST_KEY, { when: X.lastCheck, reached: r.reached });
      if (r.updated) status('发现新内容' + (r.updated.notes ? '：' + r.updated.notes : '') + '。关掉游戏再打开就能用啦！', 'new');
      else if (r.needReinstall) status('有新的大版本，需要重新下载安装包', 'warn');
      else if (manual && r.failed) status('更新未通过校验或下载未完成，已保留当前版本。', 'warn');
      else if (manual && X.pending) status('更新已就绪，重新打开游戏即可使用。','ok');
      else if (manual) status(r.reached ? '已经是最新版本' : '现在连不上更新服务器，等有网时会自动再试', r.reached ? 'ok' : 'warn');
      return r;
    }, function () { X.checking = false; return null; });
  }

  /* ---------- 开始 ---------- */
  var last = getJSON(LAST_KEY); if (last) X.lastCheck = last.when;
  var p = getJSON(PKG_KEY);
  if (p && p.version > builtin && p.files && FILES.every(function (f) { return typeof p.files[f] === 'string'; }) && startCached(p)) return;
  if (p && !(p.version > builtin)) del(PKG_KEY);   // 内置版本已经更新了，旧缓存不再需要
  startBuiltin();
})();
