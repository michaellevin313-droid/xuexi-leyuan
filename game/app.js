/* 学习乐园 第2版 · 四年级四科冒险
 * 冒险地图、小熊猫乐乐、多种小游戏、连对、奖章、错题间隔复习、每日 5 分钟复习。
 * 不收集任何信息，进度只保存在本机浏览器里。
 */
(function () {
  'use strict';

  var STORE_KEY = 'xxly_v1';
  var app = document.getElementById('app');
  var EX = window.EXTRAS || { tips: {}, games: {} };

  /* ================= 存储 ================= */
  var memStore = null;
  function blank() {
    return { levels: {}, wrong: {}, stats: {}, days: [], sound: true, badges: {}, games: {}, maxCombo: 0, reviewDays: [], mastered: 0, seenIntro: false };
  }
  function load() {
    var d;
    try { var raw = window.localStorage.getItem(STORE_KEY); d = raw ? JSON.parse(raw) : blank(); }
    catch (e) { d = memStore || blank(); }
    var b = blank(); for (var k in b) if (!(k in d)) d[k] = b[k];
    // 第1版错题升级：加上复习时间
    for (var id in d.wrong) { var w = d.wrong[id]; if (w.streak == null) w.streak = 0; if (w.due == null) w.due = dayNum(); }
    return d;
  }
  function save() { try { window.localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) { memStore = S; } }
  function storageOK() { try { localStorage.setItem('__t', '1'); localStorage.removeItem('__t'); return true; } catch (e) { return false; } }
  function dayNum(d) { d = d || new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }
  var S = load();

  /* ================= 工具 ================= */
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function subj(id) { for (var i = 0; i < SUBJECTS.length; i++) if (SUBJECTS[i].id === id) return SUBJECTS[i]; return null; }
  function qid(sid, li, qi) { return sid + '-' + li + '-' + qi; }
  function findQ(id) {
    var p = String(id).split('-'); var s = subj(p[0]); if (!s) return null;
    var lv = s.levels[+p[1]]; if (!lv) return null; var q = lv.qs[+p[2]]; if (!q) return null;
    return { s: s, li: +p[1], qi: +p[2], q: q, id: id };
  }
  function toHalf(s) { return String(s).replace(/[\uff01-\uff5e]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xfee0); }).replace(/\u3000/g, ' '); }
  function normAns(s) { return toHalf(s).trim().replace(/[\s,，]/g, '').replace(/。$/, '').toLowerCase(); }
  function correctText(q) { return q.t === 'in' ? q.a[0] : q.o[0]; }
  function toast(msg, ms) { var t = $('toast'); if (!t) return; t.textContent = msg; t.className = 'toast show'; clearTimeout(toast._t); toast._t = setTimeout(function () { t.className = 'toast'; }, ms || 1800); }
  function each(sel, fn) { Array.prototype.forEach.call(app.querySelectorAll(sel), fn); }
  function on(id, fn) { var el = $(id); if (el) el.onclick = fn; }

  function levelData(sid, li) { var L = S.levels[sid] || []; return L[li] || { best: 0, stars: 0, plays: 0 }; }
  function starsOf(n, total) { var r = n / (total || 8); return r >= 7 / 8 ? 3 : r >= 5 / 8 ? 2 : r >= 3 / 8 ? 1 : 0; }
  function subjStars(sid) { var s = subj(sid), t = 0; for (var i = 0; i < s.levels.length; i++) t += levelData(sid, i).stars; return t; }
  function gameStars() { var t = 0; for (var g in S.games) t += S.games[g].stars || 0; return t; }
  function totalStars() { var t = gameStars(); SUBJECTS.forEach(function (s) { t += subjStars(s.id); }); return t; }
  function unlocked(sid, li) { return li === 0 || levelData(sid, li - 1).stars > 0; }
  function stat(sid) { return (S.stats[sid] = S.stats[sid] || { answered: 0, correct: 0 }); }
  function starStr(n, max) { var s = ''; for (var i = 0; i < max; i++) s += i < n ? '⭐' : '☆'; return s; }
  function gamesOf(sid) { return (EX.games && EX.games[sid]) || []; }
  function tipOf(sid, li) { var t = EX.tips && EX.tips[sid]; return t && t[li] ? t[li] : ''; }
  function dueWrong() { var t = dayNum(); return Object.keys(S.wrong).filter(function (id) { return findQ(id) && S.wrong[id].due <= t; }); }

  /* ================= 声音 ================= */
  var actx = null;
  function tone(notes, type, gap) {
    if (!S.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      notes.forEach(function (f, i) {
        var o = actx.createOscillator(), g = actx.createGain(), t0 = actx.currentTime + i * (gap || 0.11);
        o.type = type || 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.18, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);
        o.connect(g); g.connect(actx.destination); o.start(t0); o.stop(t0 + 0.22);
      });
    } catch (e) {}
  }
  function sndRight() { tone([660, 880, 1100]); }
  function sndWrong() { tone([300, 220], 'sawtooth'); }
  function sndWin() { tone([523, 659, 784, 1047, 1319], 'triangle', 0.12); }
  function canSpeak() { return 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined'; }
  function speak(text) {
    if (!canSpeak()) { toast('这台电脑暂时不能朗读'); return; }
    try {
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = 0.8;
      var vs = speechSynthesis.getVoices() || [];
      for (var i = 0; i < vs.length; i++) if (/^en/i.test(vs[i].lang) && vs[i].localService) { u.voice = vs[i]; break; }
      speechSynthesis.speak(u);
    } catch (e) { toast('这台电脑暂时不能朗读'); }
  }

  /* ================= 乐乐 ================= */
  var LINES = {
    hello: ['今天也一起冒险吧！', '点一个小岛，出发！', '学一点点，进步一大点！', '我是乐乐，陪你闯关！', '先做今日复习，记得更牢哦！'],
    right: ['答对啦！', '太棒了！', '好厉害！', '完全正确！', '你真聪明！', '漂亮！'],
    wrong: ['没关系，记住这个小窍门！', '错了也是学习哦！', '再想想，下次一定行！', '乐乐陪你再记一遍！'],
    combo: ['连对停不下来！', '火力全开！', '你是闯关高手！'],
    win3: ['满星！乐乐要给你鼓掌！', '三颗星！太了不起了！'],
    win: ['过关啦！继续冲！', '真不错，再来一次能拿更多星！'],
    lose: ['差一点点，再试一次吧！', '多练一次就会了！']
  };
  function panda(line, mood) {
    return '<div class="panda ' + (mood || '') + '"><div class="pface">🐼</div><div class="bubble">' + esc(line) + '</div></div>';
  }

  /* ================= 奖章 ================= */
  var BADGES = [
    { id: 'first', icon: '🎉', name: '第一次过关', desc: '通过任意一关' },
    { id: 'perfect', icon: '💯', name: '全对王', desc: '一关题目全部答对' },
    { id: 'combo5', icon: '🔥', name: '连对 5 题', desc: '连续答对 5 题' },
    { id: 'combo10', icon: '🌋', name: '连对 10 题', desc: '连续答对 10 题' },
    { id: 'isle-math', icon: '🔢', name: '数学岛征服者', desc: '数学 5 关全部通过' },
    { id: 'isle-chinese', icon: '📖', name: '语文岛征服者', desc: '语文 5 关全部通过' },
    { id: 'isle-english', icon: '🔤', name: '英语岛征服者', desc: '英语 5 关全部通过' },
    { id: 'isle-science', icon: '🔬', name: '科学岛征服者', desc: '科学 5 关全部通过' },
    { id: 'speed20', icon: '⚡', name: '口算闪电', desc: '60 秒口算答对 20 题' },
    { id: 'games', icon: '🎮', name: '小游戏达人', desc: '每个小游戏都玩过' },
    { id: 'review1', icon: '📅', name: '复习小标兵', desc: '完成一次今日复习' },
    { id: 'review3', icon: '🗓️', name: '坚持 3 天', desc: '3 天都做了今日复习' },
    { id: 'master5', icon: '🧠', name: '错题克星', desc: '掌握 5 道错题' },
    { id: 'stars100', icon: '👑', name: '百星大王', desc: '收集 100 颗星' }
  ];
  function badgeById(id) { for (var i = 0; i < BADGES.length; i++) if (BADGES[i].id === id) return BADGES[i]; }
  function award(id) {
    if (S.badges[id]) return;
    S.badges[id] = dayNum(); save();
    var b = badgeById(id); if (!b) return;
    var pop = document.createElement('div'); pop.className = 'badgepop';
    pop.innerHTML = '<div class="pop"><div class="bicon">' + b.icon + '</div><b>获得新奖章！</b><div>' + esc(b.name) + '</div></div>';
    document.body.appendChild(pop); sndWin(); setTimeout(function () { pop.remove(); }, 2600);
  }
  function checkBadges() {
    var anyPass = false;
    SUBJECTS.forEach(function (s) {
      var all = true; for (var i = 0; i < s.levels.length; i++) { if (levelData(s.id, i).stars > 0) anyPass = true; else all = false; }
      if (all) award('isle-' + s.id);
    });
    if (anyPass) award('first');
    if (S.maxCombo >= 5) award('combo5');
    if (S.maxCombo >= 10) award('combo10');
    if (S.games['math-speed'] && S.games['math-speed'].best >= 20) award('speed20');
    var allG = true; SUBJECTS.forEach(function (s) { gamesOf(s.id).forEach(function (g) { if (!S.games[g.id]) allG = false; }); });
    if (allG) award('games');
    if (S.reviewDays.length >= 1) award('review1');
    if (S.reviewDays.length >= 3) award('review3');
    if (S.mastered >= 5) award('master5');
    if (totalStars() >= 100) award('stars100');
  }

  /* ================= 公共外壳 ================= */
  function shell(title, color, body, opts) {
    opts = opts || {};
    var h = '<div class="topbar">' +
      (opts.home ? '<div></div>' : '<button class="hbtn" id="go-home" title="回到地图">🏠</button>') +
      '<div class="ttl" style="' + (color ? 'color:' + color : '') + '">' + title + '</div>' +
      '<div class="row"><div class="starbox">⭐ ' + totalStars() + '</div>' +
      '<button class="hbtn" id="snd-q" title="声音">' + (S.sound ? '🔊' : '🔇') + '</button></div></div>' + body;
    app.innerHTML = h;
    on('go-home', function () { if (!opts.confirmLeave || confirm('确定回到地图吗？这一轮的成绩不会保存。')) viewHome(); });
    on('snd-q', function () { S.sound = !S.sound; save(); this.textContent = S.sound ? '🔊' : '🔇'; });
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  /* ================= 首页：冒险地图 ================= */
  function viewHome() {
    var t = dayNum(); if (S.days.indexOf(t) < 0) { S.days.push(t); if (S.days.length > 400) S.days.shift(); save(); }
    var due = dueWrong().length, doneToday = S.reviewDays.indexOf(t) >= 0;
    var line = !S.seenIntro ? '你好，我是小熊猫乐乐！点一个小岛开始冒险，答对就能收集星星！' :
      due ? '有 ' + due + ' 道错题到复习时间啦，先做今日复习吧！' : pick(LINES.hello);
    var h = panda(line) +
      '<button class="bigbtn review' + (doneToday ? ' done' : '') + '" id="go-review">📅 今日复习 · 5 分钟' + (doneToday ? '　✔ 今天已完成' : due ? '　（' + due + ' 道错题）' : '') + '</button>' +
      '<div class="sea">';
    var pos = ['isl-a', 'isl-b', 'isl-c', 'isl-d'];
    SUBJECTS.forEach(function (s, i) {
      var st = subjStars(s.id), max = s.levels.length * 3, done = 0;
      for (var k = 0; k < s.levels.length; k++) if (levelData(s.id, k).stars > 0) done++;
      h += '<button class="island ' + pos[i % 4] + '" data-s="' + s.id + '" style="--c:' + s.color + ';--l:' + s.light + '">' +
        '<div class="iico">' + s.icon + '</div><div class="inm">' + s.name + '岛</div>' +
        '<div class="imeta">' + done + '/' + s.levels.length + ' 关 · ⭐' + st + '</div>' +
        '<div class="bar"><i style="width:' + Math.round(st / max * 100) + '%;background:' + s.color + '"></i></div></button>';
    });
    h += '</div><div class="dock">' +
      '<button class="dbtn" id="go-wrong">📒<span>错题本' + (Object.keys(S.wrong).length ? '（' + Object.keys(S.wrong).length + '）' : '') + '</span></button>' +
      '<button class="dbtn" id="go-badges">🏆<span>奖章墙（' + Object.keys(S.badges).length + '/' + BADGES.length + '）</span></button>' +
      '<button class="dbtn" id="go-prog">📊<span>学习进度</span></button>' +
      '<button class="dbtn" id="go-set">⚙️<span>设置</span></button></div>';
    shell('🗺️ 学习乐园', '', h, { home: true });
    if (!S.seenIntro) { S.seenIntro = true; save(); }
    each('.island', function (b) { b.onclick = function () { viewIsland(b.getAttribute('data-s')); }; });
    on('go-review', startReview);
    on('go-wrong', viewWrong);
    on('go-badges', viewBadges);
    on('go-prog', viewProgress);
    on('go-set', viewSettings);
    if (!storageOK()) toast('这个浏览器不能保存进度，建议用 Edge 或 Chrome 打开', 4000);
  }

  /* ================= 小岛 ================= */
  function viewIsland(sid) {
    var s = subj(sid);
    var h = panda(pick(['选一站出发吧！', '闯关得星星，小游戏也有星星哦！', '每一关都有记忆口诀，记住它！']), 'small');
    h += '<div class="path" style="--c:' + s.color + ';--l:' + s.light + '">';
    s.levels.forEach(function (lv, i) {
      var d = levelData(sid, i), open = unlocked(sid, i);
      h += '<button class="stop' + (open ? '' : ' locked') + (i % 2 ? ' right' : '') + '" data-l="' + i + '"' + (open ? '' : ' disabled') + '>' +
        '<span class="sn">' + (open ? i + 1 : '🔒') + '</span><span class="st"><b>第' + (i + 1) + '站</b>　' + esc(lv.title) +
        '<br><span class="ss">' + starStr(d.stars, 3) + '</span></span></button>';
    });
    h += '</div><div class="games"><div class="gtitle">🎮 小游戏</div>';
    gamesOf(sid).forEach(function (g) {
      var gd = S.games[g.id];
      h += '<button class="game" data-g="' + g.id + '"><span class="gi">' + g.icon + '</span><b>' + esc(g.name) + '</b><span class="gd">' + esc(g.desc) +
        (gd ? '<br>' + (g.type === 'speed' ? '最好：' + gd.best + ' 题' : starStr(gd.stars || 0, 3)) : '') + '</span></button>';
    });
    h += '</div>';
    shell(s.icon + ' ' + s.name + '岛', s.color, h);
    each('.stop', function (b) { b.onclick = function () { if (!b.disabled) viewIntro(sid, +b.getAttribute('data-l')); }; });
    each('.game', function (b) { b.onclick = function () { startGame(sid, b.getAttribute('data-g')); }; });
  }

  function viewIntro(sid, li) {
    var s = subj(sid), lv = s.levels[li], tip = tipOf(sid, li);
    var h = '<div class="card center">' + panda('第' + (li + 1) + '站：' + lv.title + '。先读一读口诀再出发！', 'small') +
      (tip ? '<div class="tipcard">📌 记忆口诀<br><b>' + esc(tip) + '</b></div>' : '') +
      '<p class="muted">共 ' + lv.qs.length + ' 题 · 答对 3 题过关 · 答对 7 题以上三颗星</p>' +
      '<button class="bigbtn go" id="start">▶ 开始闯关</button></div>';
    shell(s.icon + ' ' + s.name + '岛', s.color, h);
    on('start', function () { startLevel(sid, li); });
    var b = $('start'); if (b && b.focus) b.focus();
  }

  /* ================= 答题（闯关 / 复习 / 错题） ================= */
  var R = null;
  var COMBO = 0; // 连对数，跨关卡累计，答错清零
  function startLevel(sid, li) {
    var s = subj(sid), lv = s.levels[li];
    R = { mode: 'level', sid: sid, li: li, title: s.icon + ' 第' + (li + 1) + '站 ' + lv.title, color: s.color,
      list: shuffle(lv.qs.map(function (q, qi) { return qid(sid, li, qi); })), i: 0, right: 0, marks: [] };
    viewQuestion();
  }
  function startWrong(sid) {
    var ids = Object.keys(S.wrong).filter(function (id) { return (!sid || id.indexOf(sid + '-') === 0) && findQ(id); });
    if (!ids.length) { toast('没有错题可练'); return; }
    var due = dueWrong();
    ids.sort(function (a, b) { return (due.indexOf(a) < 0) - (due.indexOf(b) < 0); });
    R = { mode: 'wrong', sid: sid, title: '📒 错题重练', color: '#f97316', list: ids.slice(0, 10), i: 0, right: 0, marks: [] };
    viewQuestion();
  }
  function startReview() {
    var due = shuffle(dueWrong()).slice(0, 6), pool = [];
    SUBJECTS.forEach(function (s) {
      s.levels.forEach(function (lv, li) {
        if (levelData(s.id, li).plays > 0 || li === 0) lv.qs.forEach(function (q, qi) { var id = qid(s.id, li, qi); if (due.indexOf(id) < 0) pool.push(id); });
      });
    });
    var list = due.concat(shuffle(pool).slice(0, 10 - due.length));
    R = { mode: 'review', title: '📅 今日复习', color: '#0ea5e9', list: shuffle(list), i: 0, right: 0, marks: [], ends: Date.now() + 5 * 60 * 1000 };
    viewQuestion();
  }

  function viewQuestion() {
    var f = findQ(R.list[R.i]), q = f.q;
    R.cur = f; R.done = false;
    var dots = '';
    for (var k = 0; k < R.list.length; k++) dots += '<i class="' + (k < R.i ? R.marks[k] : k === R.i ? 'cur' : '') + '"></i>';
    var h = '<div class="card qcard">' +
      '<div class="qhead"><span class="tag" style="background:' + f.s.color + '">' + f.s.icon + ' ' + f.s.name + '</span>' +
      '<span class="muted">第 ' + (R.i + 1) + ' / ' + R.list.length + ' 题</span>' +
      (R.ends ? '<span class="timer" id="timer"></span>' : '') +
      '<span class="combo' + (COMBO >= 2 ? ' hot' : '') + '" id="combo">' + (COMBO >= 2 ? '🔥 连对 ×' + COMBO : '') + '</span></div>' +
      '<div class="dots">' + dots + '</div>' +
      '<div class="qtitle">' + esc(q.q) + (q.say && canSpeak() ? ' <button class="speak" id="say">🔊 听</button>' : '') + '</div>';
    if (q.t === 'in') {
      h += '<div class="inrow"><input id="ans" autocomplete="off" inputmode="decimal" placeholder="写下答案"></div>' + keypad('sub', '提交 ✔');
    } else {
      var opts = q.fix ? q.o.slice() : shuffle(q.o); R.opts = opts;
      h += '<div class="opts">';
      opts.forEach(function (o, i) { h += '<button class="opt" data-i="' + i + '"><span class="k">' + (i + 1) + '</span>' + esc(o) + '</button>'; });
      h += '</div>';
    }
    h += '<div id="fb"></div></div>';
    shell(esc(R.title), R.color, h, { confirmLeave: true });
    on('say', function () { speak(q.say); });
    if (q.t === 'in') {
      var inp = $('ans');
      bindKeypad(inp, function () { if (!R.done) { if (!inp.value.trim()) { toast('先写下答案哦'); return; } answer(inp.value); } });
      inp.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); if (R.done) next(); else if (inp.value.trim()) answer(inp.value); } };
      if (inp.focus) inp.focus();
    } else {
      each('.opt', function (b) { b.onclick = function () { if (!R.done) answer(R.opts[+b.getAttribute('data-i')], b); }; });
    }
    tickTimer();
  }
  function tickTimer() {
    if (!R || !R.ends) return;
    var el = $('timer'); if (!el) return;
    var left = Math.max(0, Math.round((R.ends - Date.now()) / 1000));
    el.textContent = '⏰ ' + Math.floor(left / 60) + ':' + ('0' + left % 60).slice(-2);
    clearTimeout(tickTimer._t); if (left > 0) tickTimer._t = setTimeout(tickTimer, 1000);
  }

  function keypad(subId, subLabel) {
    var keys = ['7', '8', '9', '4', '5', '6', '1', '2', '3', '.', '0', '⌫'], h = '<div class="pad">';
    keys.forEach(function (k) { h += '<button class="pk" data-k="' + k + '">' + k + '</button>'; });
    return h + '<button class="pk sub" id="' + subId + '">' + subLabel + '</button></div>';
  }
  function bindKeypad(inp, submit) {
    each('.pk[data-k]', function (b) {
      b.onclick = function () {
        if (inp.readOnly) return;
        var k = b.getAttribute('data-k');
        inp.value = k === '⌫' ? inp.value.slice(0, -1) : inp.value + k;
      };
    });
    var sb = app.querySelector('.pk.sub'); if (sb) sb.onclick = submit;
  }

  function markRight(f) {
    var w = S.wrong[f.id];
    if (!w) return false;
    w.streak = (w.streak || 0) + 1;
    if (w.streak >= 2) { delete S.wrong[f.id]; S.mastered = (S.mastered || 0) + 1; return 'mastered'; }
    w.due = dayNum() + 2; return 'again';
  }
  function markWrong(f, given) {
    var w = S.wrong[f.id] || { times: 0 };
    w.times++; w.last = String(given).slice(0, 40); w.streak = 0; w.due = dayNum() + 1; w.when = dayNum();
    S.wrong[f.id] = w;
  }

  function answer(given, btn) {
    var f = R.cur, q = f.q, ok;
    ok = q.t === 'in' ? q.a.some(function (a) { return normAns(a) === normAns(given); }) : given === q.o[0];
    R.done = true; R.marks[R.i] = ok ? 'ok' : 'no';
    var st = stat(f.s.id); st.answered++; if (ok) st.correct++;
    var srs = null;
    if (ok) { R.right++; COMBO++; if (COMBO > S.maxCombo) S.maxCombo = COMBO; srs = markRight(f); }
    else { COMBO = 0; markWrong(f, given); }
    save();
    ok ? sndRight() : sndWrong();
    if (q.t !== 'in') {
      each('.opt', function (b) {
        b.disabled = true; var v = R.opts[+b.getAttribute('data-i')];
        if (v === q.o[0]) b.className = 'opt right'; else if (b === btn) b.className = 'opt wrong shake';
      });
    } else {
      var inp = $('ans'); inp.readOnly = true; inp.className = ok ? 'ok' : 'no';
      var pad = app.querySelector('.pad'); if (pad) pad.style.display = 'none';
    }
    var cb = $('combo'); if (cb) { cb.textContent = COMBO >= 2 ? '🔥 连对 ×' + COMBO : ''; cb.className = 'combo' + (COMBO >= 2 ? ' hot pop' : ''); }
    if (ok) flyStar(btn || $('ans'));
    var line = ok ? (COMBO >= 3 ? pick(LINES.combo) : pick(LINES.right)) : pick(LINES.wrong);
    var last = R.i === R.list.length - 1 || (R.ends && Date.now() >= R.ends);
    var tip = tipOf(f.s.id, f.li);
    var fb = '<div class="fb ' + (ok ? 'ok' : 'no') + '">' + panda(line, ok ? 'happy small' : 'small') +
      (ok ? '' : '<div class="ansline">正确答案：<b>' + esc(correctText(q)) + '</b></div>') +
      '<div class="why">💡 ' + esc(q.e) + '</div>' +
      (!ok && tip ? '<div class="tipmini">📌 ' + esc(tip) + '</div>' : '') +
      (srs === 'mastered' ? '<div class="srs">🧠 这道错题你已经连续答对两次，掌握啦！</div>' : srs === 'again' ? '<div class="srs">👍 错题答对一次，过两天再来巩固一下。</div>' :
        !ok ? '<div class="srs">📒 已放进错题本，明天会再出现，连续答对两次就掌握啦。</div>' : '') +
      '</div><button class="bigbtn next" id="next">' + (last ? '看成绩 →' : '下一题 →') + '</button>';
    $('fb').innerHTML = fb;
    on('next', next);
    var nb = $('next'); if (nb && nb.focus && q.t !== 'in') nb.focus();
    checkBadges();
  }
  function next() {
    if (R.i < R.list.length - 1 && !(R.ends && Date.now() >= R.ends)) { R.i++; viewQuestion(); }
    else { R.list = R.list.slice(0, R.i + 1); viewResult(); }
  }

  function flyStar(el) {
    try {
      var r = el.getBoundingClientRect(), s = document.createElement('div'); s.className = 'flystar'; s.textContent = '⭐';
      s.style.left = (r.left + r.width / 2 - 20) + 'px'; s.style.top = (r.top - 10) + 'px';
      document.body.appendChild(s); setTimeout(function () { s.remove(); }, 1000);
    } catch (e) {}
  }
  function confetti() {
    var colors = ['#f97316', '#22c55e', '#3b82f6', '#a855f7', '#ef4444', '#facc15'];
    for (var i = 0; i < 70; i++) {
      var c = document.createElement('div'); c.className = 'confetti';
      c.style.left = Math.random() * 100 + 'vw'; c.style.background = colors[i % colors.length];
      c.style.animationDuration = (1.5 + Math.random() * 1.5) + 's'; c.style.animationDelay = (Math.random() * 0.5) + 's';
      document.body.appendChild(c); (function (n) { setTimeout(function () { n.remove(); }, 3600); })(c);
    }
  }

  function viewResult() {
    clearTimeout(tickTimer._t);
    var h;
    if (R.mode === 'level') {
      var stars = starsOf(R.right, R.list.length);
      var L = (S.levels[R.sid] = S.levels[R.sid] || []);
      var d = L[R.li] || { best: 0, stars: 0, plays: 0 };
      var newBest = R.right > d.best && d.plays > 0;
      d.plays++; if (R.right > d.best) d.best = R.right; if (stars > d.stars) d.stars = stars;
      L[R.li] = d; save();
      if (R.right === R.list.length) award('perfect');
      var s = subj(R.sid), hasNext = R.li < s.levels.length - 1;
      var line = stars === 3 ? pick(LINES.win3) : stars > 0 ? pick(LINES.win) : pick(LINES.lose);
      var tip = tipOf(R.sid, R.li);
      h = '<div class="card center result">' + '<div class="big pop">' + starStr(stars, 3) + '</div>' + panda(line, 'happy') +
        '<p class="score">答对 <b>' + R.right + '</b> / ' + R.list.length + ' 题' + (newBest ? '　🎉 新纪录！' : '') + '</p>' +
        (tip ? '<div class="tipcard">📌 记住这句口诀<br><b>' + esc(tip) + '</b></div>' : '') +
        '<div class="row cen"><button class="bigbtn gray" id="r-back">回小岛</button><button class="bigbtn" id="r-again">再玩一次</button>' +
        (hasNext && unlocked(R.sid, R.li + 1) ? '<button class="bigbtn go" id="r-next">下一站 →</button>' : '') + '</div></div>';
      shell(s.icon + ' ' + s.name + '岛', s.color, h);
      on('r-back', function () { viewIsland(R.sid); });
      on('r-again', function () { startLevel(R.sid, R.li); });
      on('r-next', function () { viewIntro(R.sid, R.li + 1); });
      if (stars === 3) { confetti(); sndWin(); }
    } else {
      if (R.mode === 'review') { var t = dayNum(); if (S.reviewDays.indexOf(t) < 0) S.reviewDays.push(t); save(); }
      var left = Object.keys(S.wrong).length;
      h = '<div class="card center result"><div class="big pop">' + (R.mode === 'review' ? '📅' : '📒') + '</div>' +
        panda(R.mode === 'review' ? '今日复习完成！每天一点点，记得牢牢的！' : (left ? '继续加油，错题会越来越少！' : '错题本清空啦，你真棒！'), 'happy') +
        '<p class="score">答对 <b>' + R.right + '</b> / ' + R.list.length + ' 题</p>' +
        '<p class="muted">错题本里还有 ' + left + ' 道题' + (dueWrong().length ? '，其中 ' + dueWrong().length + ' 道今天该复习' : '') + '。</p>' +
        '<div class="row cen"><button class="bigbtn" id="r-home">回地图</button>' +
        (R.mode === 'wrong' && left ? '<button class="bigbtn go" id="r-more">继续练错题</button>' : '') + '</div></div>';
      shell(esc(R.title), R.color, h);
      on('r-home', viewHome);
      on('r-more', function () { startWrong(R.sid); });
      confetti(); sndWin();
    }
    checkBadges();
  }

  /* ================= 小游戏 ================= */
  function findGame(sid, gid) { var g = gamesOf(sid); for (var i = 0; i < g.length; i++) if (g[i].id === gid) return g[i]; }
  function startGame(sid, gid) {
    var g = findGame(sid, gid); if (!g) return;
    if (g.type === 'match') gameMatch(sid, g);
    else if (g.type === 'speed') gameSpeed(sid, g);
    else if (g.type === 'pic') gamePic(sid, g);
    else if (g.type === 'tf') gameTF(sid, g);
    else if (g.type === 'sort') gameSort(sid, g);
  }
  function gameDone(sid, g, stars, scoreText, extra) {
    var gd = S.games[g.id] || { plays: 0, stars: 0, best: 0 };
    gd.plays++; if (stars > (gd.stars || 0)) gd.stars = stars;
    if (extra && extra.best != null && extra.best > (gd.best || 0)) gd.best = extra.best;
    S.games[g.id] = gd; save();
    var s = subj(sid);
    var h = '<div class="card center result"><div class="big pop">' + (g.type === 'speed' ? '⚡' : starStr(stars, 3)) + '</div>' +
      panda(stars === 3 ? pick(LINES.win3) : stars > 0 ? pick(LINES.win) : pick(LINES.lose), 'happy') +
      '<p class="score">' + scoreText + '</p>' + (extra && extra.html ? extra.html : '') +
      '<div class="row cen"><button class="bigbtn gray" id="g-back">回小岛</button><button class="bigbtn go" id="g-again">再玩一次</button></div></div>';
    shell(g.icon + ' ' + esc(g.name), s.color, h);
    on('g-back', function () { viewIsland(sid); });
    on('g-again', function () { startGame(sid, g.id); });
    if (stars === 3) confetti();
    sndWin(); checkBadges();
  }

  /* --- 配对 --- */
  function gameMatch(sid, g) {
    var s = subj(sid), pairs = shuffle(g.pairs).slice(0, 5), left = shuffle(pairs), right = shuffle(pairs), sel = null, done = 0, miss = 0, t0 = Date.now();
    var h = panda('先点左边，再点右边和它配对的！', 'small') + '<div class="match">' + '<div class="mcol">';
    left.forEach(function (p) { h += '<button class="mt L" data-v="' + esc(p[0]) + '">' + esc(p[0]) + '</button>'; });
    h += '</div><div class="mcol">';
    right.forEach(function (p) { h += '<button class="mt R" data-v="' + esc(p[0]) + '">' + esc(p[1]) + '</button>'; });
    h += '</div></div><p class="muted center" id="mstat">配对 0 / 5</p>';
    shell(g.icon + ' ' + esc(g.name), s.color, h, { confirmLeave: true });
    each('.mt.L', function (b) {
      b.onclick = function () { if (b.disabled) return; each('.mt.L', function (x) { x.classList.remove('sel'); }); b.classList.add('sel'); sel = b; };
    });
    each('.mt.R', function (b) {
      b.onclick = function () {
        if (b.disabled) return;
        if (!sel) { toast('先点左边的一项'); return; }
        if (b.getAttribute('data-v') === sel.getAttribute('data-v')) {
          sel.disabled = b.disabled = true; sel.className = 'mt L good'; b.className = 'mt R good'; sel = null; done++; sndRight();
          $('mstat').textContent = '配对 ' + done + ' / 5';
          if (done === 5) {
            var secs = Math.round((Date.now() - t0) / 1000), stars = miss <= 1 ? 3 : miss <= 3 ? 2 : 1;
            setTimeout(function () {
              var list = '<div class="list">'; pairs.forEach(function (p) { list += '<div class="item">' + esc(p[0]) + ' —— <b>' + esc(p[1]) + '</b></div>'; });
              gameDone(sid, g, stars, '用时 ' + secs + ' 秒，配错 ' + miss + ' 次', { html: list + '</div>' });
            }, 500);
          }
        } else {
          miss++; sndWrong(); b.classList.add('shake'); setTimeout(function () { b.classList.remove('shake'); }, 400);
        }
      };
    });
  }

  /* --- 60 秒口算（题目由程序出，答案一定正确） --- */
  function makeCalc() {
    var t = rnd(1, 5), a, b;
    if (t === 1) { a = rnd(12, 49); b = rnd(2, 9); return { q: a + ' × ' + b, a: a * b }; }
    if (t === 2) { a = rnd(2, 9) * 10; b = rnd(2, 9) * 10; return { q: a + ' × ' + b, a: a * b }; }
    if (t === 3) { b = rnd(2, 9); a = b * rnd(2, 9); return { q: a + ' ÷ ' + b, a: a / b }; }
    if (t === 4) { b = rnd(2, 9); a = b * rnd(2, 9) * 10; return { q: a + ' ÷ ' + b, a: a / b }; }
    a = rnd(25, 99); b = rnd(11, 99); if (Math.random() < 0.5) return { q: a + ' + ' + b, a: a + b };
    if (a < b) { var x = a; a = b; b = x; } return { q: a + ' − ' + b, a: a - b };
  }
  function gameSpeed(sid, g) {
    var s = subj(sid), right = 0, wrong = 0, cur = makeCalc(), ends = Date.now() + 60000, over = false, missed = [];
    var h = panda('准备好了吗？60 秒，冲呀！', 'small') +
      '<div class="card center"><div class="speedtop"><span class="timer big2" id="sp-t">60</span><span class="combo hot" id="sp-r">✔ 0</span></div>' +
      '<div class="calc" id="sp-q"></div><div class="inrow"><input id="ans" autocomplete="off" inputmode="numeric" placeholder="="></div>' + keypad('sp-sub', '确定 ✔') + '</div>';
    shell(g.icon + ' ' + esc(g.name), s.color, h, { confirmLeave: true });
    var inp = $('ans');
    function show() { $('sp-q').textContent = cur.q + ' = ?'; inp.value = ''; inp.className = ''; }
    function submit() {
      if (over || !inp.value.trim()) return;
      if (+normAns(inp.value) === cur.a) { right++; sndRight(); flyStar(inp); }
      else { wrong++; sndWrong(); missed.push(cur.q + ' = ' + cur.a); toast(cur.q + ' = ' + cur.a, 1200); }
      $('sp-r').textContent = '✔ ' + right; cur = makeCalc(); show();
    }
    bindKeypad(inp, submit);
    inp.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); submit(); } };
    show(); if (inp.focus) inp.focus();
    (function tick() {
      var el = $('sp-t'); if (!el) { over = true; return; }
      var left = Math.max(0, Math.ceil((ends - Date.now()) / 1000)); el.textContent = left;
      if (left > 0) { setTimeout(tick, 250); return; }
      over = true;
      var stars = right >= 20 ? 3 : right >= 12 ? 2 : right >= 6 ? 1 : 0;
      gameDone(sid, g, stars, '60 秒答对 <b>' + right + '</b> 题，答错 ' + wrong + ' 题',
        { best: right, html: missed.length ? '<div class="list">' + missed.slice(0, 6).map(function (m) { return '<div class="item">再记一下：<b>' + esc(m) + '</b></div>'; }).join('') + '</div>' : '' });
    })();
  }

  /* --- 听音看图 --- */
  function gamePic(sid, g) {
    var s = subj(sid), rounds = shuffle(g.words).slice(0, 8), i = 0, right = 0, talk = canSpeak();
    function round() {
      var w = rounds[i], others = shuffle(g.words.filter(function (x) { return x[0] !== w[0]; })).slice(0, 3), opts = shuffle(others.concat([w]));
      var h = panda(talk ? '听一听，是哪一个？' : '看图片，选出对的英文单词！', 'small') +
        '<div class="card center"><div class="muted">第 ' + (i + 1) + ' / ' + rounds.length + ' 题　✔ ' + right + '</div>';
      if (talk) {
        h += '<button class="bigbtn" id="p-say">🔊 再听一次</button><div class="pics">';
        opts.forEach(function (o) { h += '<button class="pic" data-w="' + esc(o[0]) + '">' + o[1] + '</button>'; });
      } else {
        h += '<div class="bigpic">' + w[1] + '</div><div class="opts">';
        opts.forEach(function (o, k) { h += '<button class="opt" data-w="' + esc(o[0]) + '"><span class="k">' + (k + 1) + '</span>' + esc(o[0]) + '</button>'; });
      }
      h += '</div><div id="fb"></div></div>';
      shell(g.icon + ' ' + esc(g.name), s.color, h, { confirmLeave: true });
      if (talk) { on('p-say', function () { speak(w[0]); }); setTimeout(function () { speak(w[0]); }, 300); }
      each('[data-w]', function (b) {
        b.onclick = function () {
          if (b.disabled) return;
          var ok = b.getAttribute('data-w') === w[0]; if (ok) { right++; sndRight(); } else sndWrong();
          each('[data-w]', function (x) { x.disabled = true; if (x.getAttribute('data-w') === w[0]) x.classList.add('right'); else if (x === b) x.classList.add('wrong'); });
          $('fb').innerHTML = '<div class="fb ' + (ok ? 'ok' : 'no') + '"><div class="ansline">' + w[1] + '　<b>' + esc(w[0]) + '</b>' + (talk ? '' : '') + '</div></div>' +
            '<button class="bigbtn next" id="next">' + (i === rounds.length - 1 ? '看成绩 →' : '下一题 →') + '</button>';
          if (talk && !ok) speak(w[0]);
          on('next', function () { i++; if (i < rounds.length) round(); else gameDone(sid, g, starsOf(right, rounds.length), '答对 <b>' + right + '</b> / ' + rounds.length + ' 题'); });
        };
      });
    }
    round();
  }

  /* --- 判断对错 --- */
  function gameTF(sid, g) {
    var s = subj(sid), items = shuffle(g.items).slice(0, 8), i = 0, right = 0;
    function round() {
      var it = items[i];
      var h = panda('说得对吗？', 'small') + '<div class="card center"><div class="muted">第 ' + (i + 1) + ' / ' + items.length + ' 题　✔ ' + right + '</div>' +
        '<div class="qtitle">' + esc(it[0]) + '</div><div class="tf"><button class="tfb yes" data-v="1">✔ 对</button><button class="tfb no" data-v="0">✘ 错</button></div><div id="fb"></div></div>';
      shell(g.icon + ' ' + esc(g.name), s.color, h, { confirmLeave: true });
      each('.tfb', function (b) {
        b.onclick = function () {
          if (b.disabled) return;
          var ok = (b.getAttribute('data-v') === '1') === it[1]; if (ok) { right++; sndRight(); } else sndWrong();
          each('.tfb', function (x) { x.disabled = true; });
          b.classList.add(ok ? 'right' : 'wrong');
          $('fb').innerHTML = '<div class="fb ' + (ok ? 'ok' : 'no') + '">' + panda(ok ? pick(LINES.right) : pick(LINES.wrong), 'small') +
            '<div class="ansline">这句话是：<b>' + (it[1] ? '对的' : '错的') + '</b></div><div class="why">💡 ' + esc(it[2]) + '</div></div>' +
            '<button class="bigbtn next" id="next">' + (i === items.length - 1 ? '看成绩 →' : '下一题 →') + '</button>';
          on('next', function () { i++; if (i < items.length) round(); else gameDone(sid, g, starsOf(right, items.length), '答对 <b>' + right + '</b> / ' + items.length + ' 题'); });
        };
      });
    }
    round();
  }

  /* --- 分类 --- */
  function gameSort(sid, g) {
    var s = subj(sid), set = pick(g.sets), items = shuffle(set.items), i = 0, miss = 0;
    function round() {
      var it = items[i];
      var h = panda('把它送进正确的篮子！', 'small') + '<div class="card center"><div class="muted">' + (i + 1) + ' / ' + items.length + '　错 ' + miss + ' 次</div>' +
        '<div class="sortitem pop">' + esc(it[0]) + '</div><div class="bins">' +
        '<button class="bin" data-b="a">🧺 ' + esc(set.a) + '</button><button class="bin" data-b="b">🧺 ' + esc(set.b) + '</button></div><div id="fb"></div></div>';
      shell(g.icon + ' ' + esc(g.name), s.color, h, { confirmLeave: true });
      each('.bin', function (b) {
        b.onclick = function () {
          if (b.disabled) return;
          var ok = b.getAttribute('data-b') === it[1];
          if (ok) { sndRight(); flyStar(b); i++; if (i < items.length) setTimeout(round, 350); else setTimeout(function () { gameDone(sid, g, miss <= 1 ? 3 : miss <= 3 ? 2 : 1, '全部分好啦！错了 ' + miss + ' 次'); }, 400); each('.bin', function (x) { x.disabled = true; }); b.classList.add('right'); }
          else { miss++; sndWrong(); b.classList.add('shake'); setTimeout(function () { b.classList.remove('shake'); }, 400);
            $('fb').innerHTML = '<div class="fb no">「' + esc(it[0]) + '」属于：<b>' + esc(it[1] === 'a' ? set.a : set.b) + '</b>，再试一次！</div>'; }
        };
      });
    }
    round();
  }

  /* ================= 错题本 ================= */
  function viewWrong() {
    var ids = Object.keys(S.wrong).filter(findQ), today = dayNum(), due = dueWrong();
    var h;
    if (!ids.length) {
      h = '<div class="card center">' + panda('错题本是空的，继续保持！', 'happy') + '</div>';
      shell('📒 错题本', '', h); return;
    }
    h = panda('错题会在过几天再出现，连续答对两次就掌握啦！今天该复习 ' + due.length + ' 道。', 'small') +
      '<div class="row"><button class="bigbtn go" data-w="">▶ 练错题（' + Math.min(ids.length, 10) + ' 道）</button>';
    SUBJECTS.forEach(function (s) {
      var n = ids.filter(function (id) { return id.indexOf(s.id + '-') === 0; }).length;
      if (n) h += '<button class="bigbtn small" style="background:' + s.color + '" data-w="' + s.id + '">' + s.name + '（' + n + '）</button>';
    });
    h += '</div><div class="card list">';
    ids.sort(function (a, b) { return S.wrong[a].due - S.wrong[b].due; }).forEach(function (id) {
      var f = findQ(id), w = S.wrong[id], dd = w.due - today;
      h += '<div class="item"><span class="tag" style="background:' + f.s.color + '">' + f.s.name + '</span><b>' + esc(f.q.q) + '</b><br>' +
        '正确答案：<b style="color:#16a34a">' + esc(correctText(f.q)) + '</b>　<span class="muted">你答过：' + esc(w.last || '') + '</span><br>' +
        '<span class="muted">💡 ' + esc(f.q.e) + '</span><br><span class="chip">' + (dd <= 0 ? '⏰ 今天复习' : dd + ' 天后复习') + ' · 已连对 ' + (w.streak || 0) + '/2</span></div>';
    });
    h += '</div>';
    shell('📒 错题本', '', h);
    each('[data-w]', function (b) { b.onclick = function () { startWrong(b.getAttribute('data-w')); }; });
  }

  /* ================= 奖章墙 ================= */
  function viewBadges() {
    checkBadges();
    var n = Object.keys(S.badges).length;
    var h = panda(n ? '已经收集了 ' + n + ' 枚奖章，太棒了！' : '闯关、玩小游戏、做复习，都能拿奖章哦！', 'small') + '<div class="badges">';
    BADGES.forEach(function (b) {
      var got = !!S.badges[b.id];
      h += '<div class="badge' + (got ? ' got' : '') + '"><div class="bicon">' + (got ? b.icon : '🔒') + '</div><b>' + esc(b.name) + '</b><span>' + esc(b.desc) + '</span></div>';
    });
    shell('🏆 奖章墙', '', h + '</div>');
  }

  /* ================= 学习进度 ================= */
  function viewProgress() {
    var h = '<div class="card"><table class="stat"><tr><th>学科</th><th>关卡星</th><th>已过关</th><th>答题</th><th>正确率</th><th>错题</th></tr>';
    var allA = 0, allC = 0;
    SUBJECTS.forEach(function (s) {
      var st = stat(s.id), done = 0; for (var i = 0; i < s.levels.length; i++) if (levelData(s.id, i).stars > 0) done++;
      var wn = Object.keys(S.wrong).filter(function (id) { return id.indexOf(s.id + '-') === 0; }).length;
      allA += st.answered; allC += st.correct;
      h += '<tr><td>' + s.icon + ' ' + s.name + '</td><td>' + subjStars(s.id) + '/' + s.levels.length * 3 + '</td><td>' + done + '/' + s.levels.length +
        '</td><td>' + st.answered + '</td><td>' + (st.answered ? Math.round(st.correct / st.answered * 100) + '%' : '—') + '</td><td>' + wn + '</td></tr>';
    });
    h += '</table><p>一共答了 <b>' + allA + '</b> 题，答对 <b>' + allC + '</b> 题；学习了 <b>' + S.days.length + '</b> 天，做了 <b>' + S.reviewDays.length +
      '</b> 次今日复习；最高连对 <b>' + S.maxCombo + '</b> 题；掌握错题 <b>' + (S.mastered || 0) + '</b> 道。</p></div>';
    h += '<div class="card"><b>每一站的成绩</b><div class="list">';
    SUBJECTS.forEach(function (s) {
      var line = s.levels.map(function (lv, i) { var d = levelData(s.id, i); return '第' + (i + 1) + '站 ' + (d.plays ? starStr(d.stars, 3) + '（最好 ' + d.best + '/' + lv.qs.length + '）' : '未玩'); }).join('　');
      h += '<div class="item"><span class="tag" style="background:' + s.color + '">' + s.name + '</span>' + line + '</div>';
    });
    shell('📊 学习进度', '', h + '</div></div>');
  }

  /* ================= 设置 ================= */
  function updInfo() {
    var X = window.XXLY; if (!X) return '当前版本：第 2 版';
    var t = '当前版本：第 ' + X.running + ' 版' + (X.source === 'update' ? '（已在线更新）' : '');
    if (X.pending) t += '；已下载第 ' + X.pending.version + ' 版，关掉再打开就能用';
    if (X.lastCheck) { var d = new Date(X.lastCheck); t += '；上次检查：' + (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2); }
    return t;
  }
  function viewSettings() {
    var h = '<div class="card"><div class="row"><b>音效：</b><button class="bigbtn small ' + (S.sound ? 'go' : 'gray') + '" id="snd">' + (S.sound ? '开' : '关') + '</button></div>' +
      '<hr><b>在线更新</b><p class="muted" id="upd-info">' + updInfo() + '</p>' +
      '<button class="bigbtn small" id="upd">检查更新</button> <span id="upd-msg" class="muted"></span>' +
      '<hr><b>家长区</b><p class="muted">清空后，所有星星、关卡、错题、奖章都会归零。</p><button class="bigbtn small gray" id="reset">清空学习进度</button>' +
      '<hr><p class="muted">学习乐园不收集任何信息，进度只保存在这台电脑的浏览器里。联网时只会去 GitHub 下载新题和新版本，不上传任何内容；没网也能正常玩。</p></div>';
    shell('⚙️ 设置', '', h);
    on('snd', function () { S.sound = !S.sound; save(); viewSettings(); });
    on('upd', function () {
      var ub = $('upd');
      if (!window.XXLY || !XXLY.checkUpdate) { $('upd-msg').textContent = '这个版本不支持在线更新'; return; }
      ub.disabled = true;
      XXLY.checkUpdate(true).then(function () { ub.disabled = false; var el = $('upd-info'); if (el) el.textContent = updInfo(); });
    });
    on('reset', function () {
      if (confirm('确定要清空全部学习进度吗？这一步不能撤销。')) { var snd = S.sound; S = blank(); S.sound = snd; S.seenIntro = true; save(); toast('已清空'); viewHome(); }
    });
  }

  /* ================= 键盘快捷键 ================= */
  document.addEventListener('keydown', function (e) {
    if (e.target && e.target.tagName === 'INPUT') return;
    if (e.key === 'Enter' && e.target && e.target.tagName === 'BUTTON') return;
    if (/^[1-4]$/.test(e.key)) { var b = app.querySelectorAll('.opt:not([disabled])')[+e.key - 1]; if (b) b.click(); }
    else if (e.key === 'Enter') { var n = $('next'); if (n) { e.preventDefault(); n.click(); } }
  });

  if (window.XXLY) window.XXLY.onStatus = function (msg, kind) {
    var el = $('upd-msg'); if (el) el.textContent = msg;
    if (kind !== 'info' && (kind === 'new' || el)) toast(msg, kind === 'new' ? 7000 : 2500);
  };

  /* ================= 启动 ================= */
  window.__xxly = { state: function () { return S; }, badges: BADGES };
  viewHome();
})();
