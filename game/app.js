/* 学习乐园 · 四年级四科闯关
 * 完全离线：不联网、不收集任何信息，进度只保存在本机浏览器里。
 */
(function () {
  'use strict';

  var STORE_KEY = 'xxly_v1';
  var app = document.getElementById('app');

  /* ---------- 本地存储 ---------- */
  var memStore = null;   // 浏览器不允许本地存储时的临时备用
  function blank() {
    return { levels: {}, wrong: {}, stats: {}, days: [], sound: true };
  }
  function load() {
    try {
      var raw = window.localStorage.getItem(STORE_KEY);
      if (!raw) return blank();
      var d = JSON.parse(raw);
      var b = blank();
      for (var k in b) if (!(k in d)) d[k] = b[k];
      return d;
    } catch (e) {
      return memStore || blank();
    }
  }
  var S = load();
  function save() {
    try { window.localStorage.setItem(STORE_KEY, JSON.stringify(S)); }
    catch (e) { memStore = S; }
  }
  function storageOK() {
    try { var t = '__t'; localStorage.setItem(t, '1'); localStorage.removeItem(t); return true; }
    catch (e) { return false; }
  }

  /* ---------- 工具 ---------- */
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function subj(id) { for (var i = 0; i < SUBJECTS.length; i++) if (SUBJECTS[i].id === id) return SUBJECTS[i]; return null; }
  function qid(sid, li, qi) { return sid + '-' + li + '-' + qi; }
  function findQ(id) {
    var p = id.split('-'); var s = subj(p[0]); if (!s) return null;
    var lv = s.levels[+p[1]]; if (!lv) return null;
    var q = lv.qs[+p[2]]; if (!q) return null;
    return { s: s, li: +p[1], qi: +p[2], q: q, id: id };
  }
  function toHalf(s) { // 全角数字/符号转半角
    return String(s).replace(/[\uff01-\uff5e]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xfee0); }).replace(/\u3000/g, ' ');
  }
  function normAns(s) { return toHalf(s).trim().replace(/[\s,，]/g, '').replace(/。$/, '').toLowerCase(); }
  function correctText(q) { return q.t === 'in' ? q.a[0] : q.o[0]; }
  function toast(msg, ms) { var t = document.getElementById('toast'); t.textContent = msg; t.className = 'toast show'; clearTimeout(toast._t); toast._t = setTimeout(function () { t.className = 'toast'; }, ms || 1800); }

  function levelData(sid, li) { var L = (S.levels[sid] = S.levels[sid] || []); return L[li] || { best: 0, stars: 0, plays: 0 }; }
  function starsOf(n, total) { var r = n / (total || 8); return r >= 7 / 8 ? 3 : r >= 5 / 8 ? 2 : r >= 3 / 8 ? 1 : 0; }
  function subjStars(sid) { var s = subj(sid), t = 0; for (var i = 0; i < s.levels.length; i++) t += levelData(sid, i).stars; return t; }
  function totalStars() { var t = 0; SUBJECTS.forEach(function (s) { t += subjStars(s.id); }); return t; }
  function unlocked(sid, li) { return li === 0 || levelData(sid, li - 1).stars > 0; }
  function stat(sid) { return (S.stats[sid] = S.stats[sid] || { answered: 0, correct: 0 }); }
  function starStr(n, max) { var s = ''; for (var i = 0; i < max; i++) s += i < n ? '⭐' : '☆'; return s; }

  /* ---------- 声音（本机生成，不联网） ---------- */
  var actx = null;
  function beep(ok) {
    if (!S.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      var notes = ok ? [660, 880, 1100] : [300, 220];
      notes.forEach(function (f, i) {
        var o = actx.createOscillator(), g = actx.createGain();
        o.type = ok ? 'triangle' : 'sawtooth'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, actx.currentTime + i * 0.12);
        g.gain.exponentialRampToValueAtTime(0.18, actx.currentTime + i * 0.12 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + i * 0.12 + 0.18);
        o.connect(g); g.connect(actx.destination);
        o.start(actx.currentTime + i * 0.12); o.stop(actx.currentTime + i * 0.12 + 0.2);
      });
    } catch (e) {}
  }
  function canSpeak() { return 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined'; }
  function speak(text) {
    if (!canSpeak()) { toast('这台电脑暂时不能朗读'); return; }
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = 0.85;
      var vs = window.speechSynthesis.getVoices() || [];
      for (var i = 0; i < vs.length; i++) { if (/^en/i.test(vs[i].lang) && vs[i].localService) { u.voice = vs[i]; break; } }
      window.speechSynthesis.speak(u);
    } catch (e) { toast('这台电脑暂时不能朗读'); }
  }

  /* ---------- 页面：首页 ---------- */
  function viewHome() {
    if (S.days.indexOf(today()) < 0) { S.days.push(today()); if (S.days.length > 400) S.days.shift(); save(); }
    var wrongN = Object.keys(S.wrong).length;
    var h = '<div class="topbar"><div class="brand">🎒 学习乐园<small>四年级闯关 · 答对得星星</small></div>' +
      '<div class="starbox">⭐ ' + totalStars() + ' / ' + (SUBJECTS.length * 5 * 3) + '</div></div>';
    h += '<div class="grid4">';
    SUBJECTS.forEach(function (s) {
      var st = subjStars(s.id), max = s.levels.length * 3, done = 0;
      for (var i = 0; i < s.levels.length; i++) if (levelData(s.id, i).stars > 0) done++;
      h += '<button class="subject" data-s="' + s.id + '" style="background:' + s.light + '">' +
        '<div class="ico">' + s.icon + '</div><div class="nm" style="color:' + s.color + '">' + s.name + '</div>' +
        '<div class="meta">已过 ' + done + ' / ' + s.levels.length + ' 关　⭐ ' + st + ' / ' + max + '</div>' +
        '<div class="bar"><i style="width:' + Math.round(st / max * 100) + '%;background:' + s.color + '"></i></div></button>';
    });
    h += '</div><div class="tools">' +
      '<button class="tool" id="t-wrong">📒 错题本<span>' + (wrongN ? '有 ' + wrongN + ' 道题等你再练' : '暂时没有错题，真棒') + '</span></button>' +
      '<button class="tool" id="t-prog">📊 学习进度<span>看看每科学得怎么样</span></button>' +
      '<button class="tool" id="t-set">⚙️ 设置<span>声音开关 · 家长清空进度</span></button>' +
      '</div>';
    app.innerHTML = h;
    Array.prototype.forEach.call(app.querySelectorAll('.subject'), function (b) { b.onclick = function () { viewLevels(b.getAttribute('data-s')); }; });
    document.getElementById('t-wrong').onclick = viewWrong;
    document.getElementById('t-prog').onclick = viewProgress;
    document.getElementById('t-set').onclick = viewSettings;
  }

  /* ---------- 页面：关卡 ---------- */
  function viewLevels(sid) {
    var s = subj(sid);
    var h = '<div class="topbar"><button class="btn gray small" id="back">← 返回</button>' +
      '<div class="brand" style="color:' + s.color + '">' + s.icon + ' ' + s.name + '</div>' +
      '<div class="starbox">⭐ ' + subjStars(sid) + ' / ' + (s.levels.length * 3) + '</div></div>';
    h += '<div class="card"><p class="muted" style="margin-top:0">每关 8 题左右。8 题里答对 3 题得 1 颗星就能打开下一关，答对 7 题以上得 3 颗星！</p><div class="levels">';
    s.levels.forEach(function (lv, i) {
      var d = levelData(sid, i), open = unlocked(sid, i);
      h += '<button class="level' + (open ? '' : ' locked') + '" data-l="' + i + '"' + (open ? '' : ' disabled') + '>' +
        '<div class="num" style="background:' + (open ? s.color : '#94a3b8') + '">' + (open ? (i + 1) : '🔒') + '</div>' +
        '<div class="lt">第' + (i + 1) + '关<br>' + esc(lv.title) + '</div>' +
        '<div class="ls">' + starStr(d.stars, 3) + '</div></button>';
    });
    h += '</div></div>';
    app.innerHTML = h;
    document.getElementById('back').onclick = viewHome;
    Array.prototype.forEach.call(app.querySelectorAll('.level'), function (b) {
      b.onclick = function () { if (!b.disabled) startLevel(sid, +b.getAttribute('data-l')); };
    });
  }

  /* ---------- 答题 ---------- */
  var R = null; // 当前这一轮

  function startLevel(sid, li) {
    var s = subj(sid), lv = s.levels[li];
    var ids = lv.qs.map(function (q, qi) { return qid(sid, li, qi); });
    R = { mode: 'level', sid: sid, li: li, title: s.name + ' · 第' + (li + 1) + '关 ' + lv.title, color: s.color,
          list: shuffle(ids), i: 0, right: 0, marks: [] };
    viewQuestion();
  }
  function startWrong(sid) {
    var ids = Object.keys(S.wrong).filter(function (id) { return (!sid || id.indexOf(sid + '-') === 0) && findQ(id); });
    if (!ids.length) { toast('没有错题可练'); return; }
    ids = shuffle(ids).slice(0, 10);
    R = { mode: 'wrong', sid: sid, title: '📒 错题重练', color: '#f97316', list: ids, i: 0, right: 0, marks: [] };
    viewQuestion();
  }

  function viewQuestion() {
    var f = findQ(R.list[R.i]), q = f.q;
    R.cur = f; R.done = false;
    var dots = '';
    for (var k = 0; k < R.list.length; k++) dots += '<i class="' + (k < R.i ? R.marks[k] : k === R.i ? 'cur' : '') + '"></i>';
    var h = '<div class="qhead"><button class="btn gray small" id="quit">← 退出</button>' +
      '<div style="font-weight:800;color:' + R.color + '">' + esc(R.title) + '</div>' +
      '<div class="starbox">⭐ ' + R.right + '</div></div>' +
      '<div class="card"><div class="qhead"><div class="muted">第 ' + (R.i + 1) + ' / ' + R.list.length + ' 题' +
      (R.mode === 'wrong' ? '　<span class="tag" style="background:' + f.s.color + '">' + f.s.name + '</span>' : '') +
      '</div><div class="dots">' + dots + '</div></div>' +
      '<div class="qtitle">' + esc(q.q) + (q.say && canSpeak() ? '<button class="speak" id="say" title="听一听">🔊 听</button>' : '') + '</div>';
    if (q.t === 'in') {
      h += '<div class="inrow"><input id="ans" autocomplete="off" placeholder="在这里写答案"><button class="btn" id="sub">提交</button></div>';
    } else {
      var opts = q.fix ? q.o.slice() : shuffle(q.o);
      R.opts = opts;
      h += '<div class="opts">';
      opts.forEach(function (o, i) { h += '<button class="opt" data-i="' + i + '"><span class="k">' + 'ABCD'.charAt(i) + '</span>' + esc(o) + '</button>'; });
      h += '</div>';
    }
    h += '<div id="fb"></div></div>';
    app.innerHTML = h;
    document.getElementById('quit').onclick = function () { if (confirm('确定退出吗？这一关的成绩不会保存。')) { R.mode === 'wrong' ? viewWrong() : viewLevels(R.sid); } };
    var sb = document.getElementById('say'); if (sb) sb.onclick = function () { speak(q.say); };
    if (q.t === 'in') {
      var inp = document.getElementById('ans');
      var go = function () { if (!R.done) { if (!inp.value.trim()) { toast('先写下你的答案哦'); return; } answer(inp.value); } };
      document.getElementById('sub').onclick = go;
      inp.onkeydown = function (e) { if (e.key === 'Enter') { if (R.done) next(); else go(); } };
      inp.focus();
    } else {
      Array.prototype.forEach.call(app.querySelectorAll('.opt'), function (b) {
        b.onclick = function () { if (!R.done) answer(R.opts[+b.getAttribute('data-i')], b); };
      });
    }
  }

  function answer(given, btn) {
    var f = R.cur, q = f.q, ok;
    if (q.t === 'in') ok = q.a.some(function (a) { return normAns(a) === normAns(given); });
    else ok = given === q.o[0];
    R.done = true;
    R.marks[R.i] = ok ? 'ok' : 'no';
    var st = stat(f.s.id); st.answered++; if (ok) st.correct++;
    if (ok) {
      R.right++;
      if (R.mode === 'wrong') delete S.wrong[f.id];
    } else {
      var w = S.wrong[f.id] || { times: 0 };
      w.times++; w.last = String(given).slice(0, 40); w.when = today();
      S.wrong[f.id] = w;
    }
    save();
    beep(ok);
    if (q.t !== 'in') {
      Array.prototype.forEach.call(app.querySelectorAll('.opt'), function (b) {
        b.disabled = true;
        var v = R.opts[+b.getAttribute('data-i')];
        if (v === q.o[0]) b.className = 'opt right';
        else if (b === btn) b.className = 'opt wrong';
      });
    } else {
      var inp = document.getElementById('ans'); inp.readOnly = true;
      inp.style.borderColor = ok ? '#22c55e' : '#ef4444';
      var sbtn = document.getElementById('sub'); if (sbtn) sbtn.style.display = 'none';
    }
    if (ok) flyStar(btn || document.getElementById('ans'));
    var last = R.i === R.list.length - 1;
    var fb = '<div class="fb ' + (ok ? 'ok' : 'no') + '"><b>' + (ok ? '✔ 答对了！+1 ⭐' : '✘ 再想想～') + '</b><br>' +
      (ok ? '' : '正确答案：<b>' + esc(correctText(q)) + '</b>' + (R.mode === 'wrong' ? '' : '（已放进错题本）') + '<br>') +
      '💡 ' + esc(q.e) +
      (R.mode === 'wrong' && ok ? '<br>这道题已从错题本里移走啦！' : '') +
      '</div><div class="row" style="margin-top:14px"><button class="btn blue" id="next">' + (last ? '看成绩 →' : '下一题 →') + '</button></div>';
    document.getElementById('fb').innerHTML = fb;
    var nb = document.getElementById('next'); nb.onclick = next;
    if (q.t !== 'in') nb.focus();
  }

  function next() {
    if (R.i < R.list.length - 1) { R.i++; viewQuestion(); } else viewResult();
  }

  function flyStar(el) {
    try {
      var r = el.getBoundingClientRect();
      var s = document.createElement('div'); s.className = 'flystar'; s.textContent = '⭐';
      s.style.left = (r.left + r.width / 2 - 20) + 'px'; s.style.top = (r.top - 10) + 'px';
      document.body.appendChild(s); setTimeout(function () { s.remove(); }, 1000);
    } catch (e) {}
  }
  function confetti() {
    var colors = ['#f97316', '#22c55e', '#3b82f6', '#a855f7', '#ef4444', '#facc15'];
    for (var i = 0; i < 60; i++) {
      var c = document.createElement('div'); c.className = 'confetti';
      c.style.left = Math.random() * 100 + 'vw'; c.style.background = colors[i % colors.length];
      c.style.animationDuration = (1.5 + Math.random() * 1.5) + 's'; c.style.animationDelay = (Math.random() * 0.5) + 's';
      document.body.appendChild(c);
      (function (n) { setTimeout(function () { n.remove(); }, 3600); })(c);
    }
  }

  function viewResult() {
    var h;
    if (R.mode === 'level') {
      var stars = starsOf(R.right, R.list.length);
      var L = (S.levels[R.sid] = S.levels[R.sid] || []);
      var d = L[R.li] || { best: 0, stars: 0, plays: 0 };
      var newBest = R.right > d.best;
      d.plays++; if (R.right > d.best) d.best = R.right; if (stars > d.stars) d.stars = stars;
      L[R.li] = d; save();
      var s = subj(R.sid), hasNext = R.li < s.levels.length - 1;
      var msg = stars === 3 ? '太厉害了！满分级表现！' : stars === 2 ? '很棒！再努力一点就能拿 3 颗星！' : stars === 1 ? '过关啦！下一关已经打开。' : '差一点点！答对 3 题就能过关，再来一次吧。';
      h = '<div class="card center result">' +
        '<div class="big pop">' + starStr(stars, 3) + '</div>' +
        '<h2>' + esc(R.title) + '</h2>' +
        '<p style="font-size:22px">答对 <b>' + R.right + '</b> / ' + R.list.length + ' 题' + (newBest && d.plays > 1 ? '　🎉 新纪录！' : '') + '</p>' +
        '<p>' + msg + '</p>' +
        '<div class="row" style="justify-content:center;margin-top:16px">' +
        '<button class="btn gray" id="r-back">返回关卡</button>' +
        '<button class="btn" id="r-again">再玩一次</button>' +
        (hasNext && unlocked(R.sid, R.li + 1) ? '<button class="btn green" id="r-next">下一关 →</button>' : '') +
        '</div></div>';
      app.innerHTML = h;
      document.getElementById('r-back').onclick = function () { viewLevels(R.sid); };
      document.getElementById('r-again').onclick = function () { startLevel(R.sid, R.li); };
      var rn = document.getElementById('r-next'); if (rn) rn.onclick = function () { startLevel(R.sid, R.li + 1); };
      if (stars === 3) confetti();
    } else {
      var left = Object.keys(S.wrong).length;
      h = '<div class="card center result"><div class="big pop">📒</div><h2>错题重练完成</h2>' +
        '<p style="font-size:22px">这次答对 <b>' + R.right + '</b> / ' + R.list.length + ' 题</p>' +
        '<p>' + (left ? '错题本里还有 ' + left + ' 道题。' : '错题本清空了，你真棒！') + '</p>' +
        '<div class="row" style="justify-content:center;margin-top:16px"><button class="btn gray" id="r-home">回首页</button>' +
        (left ? '<button class="btn" id="r-more">继续练</button>' : '') + '</div></div>';
      app.innerHTML = h;
      document.getElementById('r-home').onclick = viewHome;
      var rm = document.getElementById('r-more'); if (rm) rm.onclick = function () { startWrong(R.sid); };
      if (!left) confetti();
    }
  }

  /* ---------- 页面：错题本 ---------- */
  function viewWrong() {
    var ids = Object.keys(S.wrong).filter(findQ);
    var h = '<div class="topbar"><button class="btn gray small" id="back">← 返回</button><div class="brand">📒 错题本</div><div></div></div>';
    if (!ids.length) {
      h += '<div class="card center"><div class="big">🌟</div><p>错题本是空的，继续保持！</p></div>';
      app.innerHTML = h; document.getElementById('back').onclick = viewHome; return;
    }
    h += '<div class="card"><div class="row" style="margin-bottom:10px"><button class="btn" data-w="">全部重练</button>';
    SUBJECTS.forEach(function (s) {
      var n = ids.filter(function (id) { return id.indexOf(s.id + '-') === 0; }).length;
      if (n) h += '<button class="btn small" style="background:' + s.color + ';box-shadow:none" data-w="' + s.id + '">' + s.name + '（' + n + '）</button>';
    });
    h += '</div><p class="muted">重练时答对的题会自动从错题本移走。每次最多练 10 题。</p><div class="list">';
    SUBJECTS.forEach(function (s) {
      ids.filter(function (id) { return id.indexOf(s.id + '-') === 0; }).forEach(function (id) {
        var f = findQ(id), w = S.wrong[id];
        h += '<div class="item"><span class="tag" style="background:' + s.color + '">' + s.name + '</span>' +
          '<b>' + esc(f.q.q) + '</b><br><span class="muted">你的答案：' + esc(w.last || '') + '　错了 ' + w.times + ' 次</span><br>' +
          '正确答案：<b style="color:#16a34a">' + esc(correctText(f.q)) + '</b><br><span class="muted">💡 ' + esc(f.q.e) + '</span></div>';
      });
    });
    h += '</div></div>';
    app.innerHTML = h;
    document.getElementById('back').onclick = viewHome;
    Array.prototype.forEach.call(app.querySelectorAll('[data-w]'), function (b) {
      b.onclick = function () { startWrong(b.getAttribute('data-w')); };
    });
  }

  /* ---------- 页面：学习进度 ---------- */
  function viewProgress() {
    var h = '<div class="topbar"><button class="btn gray small" id="back">← 返回</button><div class="brand">📊 学习进度</div><div class="starbox">⭐ ' + totalStars() + '</div></div>';
    h += '<div class="card"><table class="stat"><tr><th>学科</th><th>星星</th><th>已过关</th><th>答题数</th><th>正确率</th><th>错题</th></tr>';
    var allA = 0, allC = 0;
    SUBJECTS.forEach(function (s) {
      var st = stat(s.id), done = 0;
      for (var i = 0; i < s.levels.length; i++) if (levelData(s.id, i).stars > 0) done++;
      var wn = Object.keys(S.wrong).filter(function (id) { return id.indexOf(s.id + '-') === 0; }).length;
      allA += st.answered; allC += st.correct;
      h += '<tr><td>' + s.icon + ' ' + s.name + '</td><td>' + subjStars(s.id) + ' / ' + s.levels.length * 3 + '</td><td>' + done + ' / ' + s.levels.length +
        '</td><td>' + st.answered + '</td><td>' + (st.answered ? Math.round(st.correct / st.answered * 100) + '%' : '—') + '</td><td>' + wn + '</td></tr>';
    });
    h += '</table><p style="margin-bottom:0">一共答了 <b>' + allA + '</b> 题，答对 <b>' + allC + '</b> 题；学习了 <b>' + S.days.length + '</b> 天。</p></div>';
    h += '<div class="card" style="margin-top:16px"><b>每一关的成绩</b><div class="list">';
    SUBJECTS.forEach(function (s) {
      var line = s.levels.map(function (lv, i) { var d = levelData(s.id, i); return '第' + (i + 1) + '关 ' + (d.plays ? starStr(d.stars, 3) + '（最好 ' + d.best + '/' + lv.qs.length + '）' : '未玩'); }).join('　');
      h += '<div class="item"><span class="tag" style="background:' + s.color + '">' + s.name + '</span>' + line + '</div>';
    });
    h += '</div></div>';
    app.innerHTML = h;
    document.getElementById('back').onclick = viewHome;
  }

  /* ---------- 页面：设置 ---------- */
  function viewSettings() {
    var h = '<div class="topbar"><button class="btn gray small" id="back">← 返回</button><div class="brand">⚙️ 设置</div><div></div></div>' +
      '<div class="card"><div class="row"><b>音效：</b><button class="btn small ' + (S.sound ? 'green' : 'gray') + '" id="snd">' + (S.sound ? '开' : '关') + '</button></div>' +
      '<hr style="border:none;border-top:1px solid #f1f5f9;margin:18px 0">' +
      '<b>家长区</b><p class="muted">清空后，所有星星、关卡、错题都会归零。</p>' +
      '<button class="btn gray" id="reset">清空学习进度</button>' +
      '<hr style="border:none;border-top:1px solid #f1f5f9;margin:18px 0">' +
      '<b>在线更新</b><p class="muted" id="upd-info">' + updInfo() + '</p>' +
      '<button class="btn blue" id="upd">检查更新</button> <span id="upd-msg" class="muted"></span>' +
      '<hr style="border:none;border-top:1px solid #f1f5f9;margin:18px 0">' +
      '<p class="muted">学习乐园不收集任何信息，进度只保存在这台电脑的浏览器里。联网时只会去 GitHub 下载新题和新版本，不上传任何内容；没网也能正常玩。</p></div>';
    app.innerHTML = h;
    document.getElementById('back').onclick = viewHome;
    document.getElementById('snd').onclick = function () { S.sound = !S.sound; save(); viewSettings(); };
    var ub = document.getElementById('upd');
    if (ub) ub.onclick = function () {
      if (!window.XXLY || !XXLY.checkUpdate) { document.getElementById('upd-msg').textContent = '这个版本不支持在线更新'; return; }
      ub.disabled = true;
      XXLY.checkUpdate(true).then(function () { ub.disabled = false; var el = document.getElementById('upd-info'); if (el) el.textContent = updInfo(); });
    };
    document.getElementById('reset').onclick = function () {
      if (confirm('确定要清空全部学习进度吗？这一步不能撤销。')) {
        var snd = S.sound;
        S = blank(); S.sound = snd; save();
        toast('已清空'); viewHome();
      }
    };
  }

  function updInfo() {
    var X = window.XXLY; if (!X) return '当前版本：第 1 版';
    var t = '当前版本：第 ' + X.running + ' 版' + (X.source === 'update' ? '（已在线更新）' : '');
    if (X.pending) t += '；已下载第 ' + X.pending.version + ' 版，关掉再打开就能用';
    if (X.lastCheck) { var d = new Date(X.lastCheck); t += '；上次检查：' + (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2); }
    return t;
  }
  if (window.XXLY) window.XXLY.onStatus = function (msg, kind) {
    var el = document.getElementById('upd-msg');
    if (el) el.textContent = msg;
    if (kind !== 'info' && (kind === 'new' || el)) toast(msg, kind === 'new' ? 7000 : 2500);
  };

  /* ---------- 启动 ---------- */
  window.__xxly = { state: function () { return S; } }; // 仅供自测使用
  viewHome();
  if (!storageOK()) toast('这个浏览器不能保存进度，建议用 Edge 或 Chrome 打开');
})();
