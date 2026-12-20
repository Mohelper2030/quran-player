/* =========================================================
   مصحفي — مشغل تلاوات القرآن (أوف لاين)
   Part 1: data, utils, storage
   ========================================================= */
'use strict';

const NAMES = ["الفاتحة","البقرة","آل عمران","النساء","المائدة","الأنعام","الأعراف","الأنفال","التوبة","يونس","هود","يوسف","الرعد","إبراهيم","الحجر","النحل","الإسراء","الكهف","مريم","طه","الأنبياء","الحج","المؤمنون","النور","الفرقان","الشعراء","النمل","القصص","العنكبوت","الروم","لقمان","السجدة","الأحزاب","سبأ","فاطر","يس","الصافات","ص","الزمر","غافر","فصلت","الشورى","الزخرف","الدخان","الجاثية","الأحقاف","محمد","الفتح","الحجرات","ق","الذاريات","الطور","النجم","القمر","الرحمن","الواقعة","الحديد","المجادلة","الحشر","الممتحنة","الصف","الجمعة","المنافقون","التغابن","الطلاق","التحريم","الملك","القلم","الحاقة","المعارج","نوح","الجن","المزمل","المدثر","القيامة","الإنسان","المرسلات","النبأ","النازعات","عبس","التكوير","الانفطار","المطففين","الانشقاق","البروج","الطارق","الأعلى","الغاشية","الفجر","البلد","الشمس","الليل","الضحى","الشرح","التين","العلق","القدر","البينة","الزلزلة","العاديات","القارعة","التكاثر","العصر","الهمزة","الفيل","قريش","الماعون","الكوثر","الكافرون","النصر","المسد","الإخلاص","الفلق","الناس"];
const AYAHS = [7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6];
const SURAHS = NAMES.map((name, i) => ({ n: i + 1, name, ayah: AYAHS[i] }));
const TOTAL_AYAH = 6236;

const ALIASES = {
  1: ['فاتحة الكتاب', 'السبع المثاني'],
  9: ['براءة', 'التوبة'],
  17: ['بني إسرائيل', 'الإسراء'],
  35: ['الملائكة'],
  36: ['ياسين', 'يس'],
  40: ['المؤمن'],
  41: ['حم السجدة'],
  47: ['القتال'],
  76: ['الدهر'],
  94: ['الانشراح', 'الم نشرح', 'ألم نشرح'],
  96: ['اقرأ', 'إقرأ'],
  98: ['لم يكن'],
  111: ['تبت', 'اللهب'],
  112: ['التوحيد']
};

/* ---------- utils ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad2 = n => String(n).padStart(2, '0');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function fmtDur(s) {
  if (!isFinite(s) || s < 0) s = 0;
  s = Math.round(s);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
  return h ? h + ':' + pad2(m) + ':' + pad2(x) : m + ':' + pad2(x);
}
function fmtMin(sec) {
  const m = Math.round(sec / 60);
  if (m < 60) return m + ' دقيقة';
  const h = Math.floor(m / 60), r = m % 60;
  return r ? h + ' ساعة و' + r + ' دقيقة' : h + ' ساعة';
}
function fmtShort(sec) {
  if (sec > 0 && sec < 60) return Math.round(sec) + ' ث';
  const m = Math.round(sec / 60);
  if (m < 60) return m + ' د';
  const h = m / 60;
  return (h >= 10 ? Math.round(h) : Math.round(h * 10) / 10) + ' س';
}
function dayKey(d) {
  d = d || new Date();
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
}
function dayOffset(n) { // n days ago
  const d = new Date(); d.setDate(d.getDate() - n); return dayKey(d);
}
function normAr(s) {
  return String(s || '')
    .replace(/[\u064B-\u0652\u0670\u0640\u06D6-\u06ED\u0610-\u061A]/g, '')
    .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
    .replace(/\u0649/g, '\u064A')
    .replace(/\u0629/g, '\u0647')
    .replace(/\u0624/g, '\u0648')
    .replace(/\u0626/g, '\u064A')
    .replace(/[\u0621-\u064A0-9]+/g, m => ' ' + m + ' ')
    .replace(/[^\u0621-\u064A0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
const NORM_NAMES = SURAHS.map(s => {
  const cands = [normAr(s.name)].concat((ALIASES[s.n] || []).map(normAr));
  return { n: s.n, cands: cands.filter(Boolean) };
});

function matchPrefix(restNorm) {
  const rs = restNorm.split(' ').filter(Boolean);
  let best = null, bestLen = 0;
  for (const s of NORM_NAMES) {
    for (const c of s.cands) {
      const cs = c.split(' ');
      if (!cs.length || cs.length > rs.length) continue;
      let ok = true;
      for (let i = 0; i < cs.length; i++) if (cs[i] !== rs[i]) { ok = false; break; }
      if (ok && c.length > bestLen) { best = s.n; bestLen = c.length; }
    }
  }
  return best;
}
function matchExactSegment(seg) {
  const s0 = normAr(seg);
  if (!s0) return null;
  for (const s of NORM_NAMES) for (const c of s.cands) if (c === s0) return s.n;
  return null;
}
function matchAnywhere(text) {
  const t = ' ' + normAr(text) + ' ';
  let best = null, bestLen = 0;
  for (const s of NORM_NAMES) for (const c of s.cands) {
    if (!c || c.length <= 2) continue;
    if (t.indexOf(' ' + c + ' ') !== -1 && c.length > bestLen) { best = s.n; bestLen = c.length; }
  }
  return best;
}
function detectSurah(fname) {
  const raw = String(fname).replace(/\.[a-z0-9]+$/i, '');
  const words = normAr(raw).split(' ').filter(Boolean);
  // 1) whatever comes right after the word "سورة" is the strongest signal
  const k = words.indexOf('سوره');
  if (k !== -1) {
    const p = matchPrefix(words.slice(k + 1).join(' '));
    if (p) return p;
  }
  // 2) english "surah ..."
  const em = raw.match(/sura[ht]?\s+(.+)$/i);
  if (em) { const p = matchAnywhere(em[1]); if (p) return p; }
  // 3) a segment on its own that is exactly a surah name
  const segs = raw.split(/[-–—_|.]+|\s{2,}/).map(x => x.trim()).filter(Boolean);
  for (const sg of segs) { const m = matchExactSegment(sg); if (m) return m; }
  // 4) last resort: any surah name anywhere
  return matchAnywhere(raw);
}

function detectReciter(fname) {
  const sn = detectSurah(fname);
  const banned = sn ? [SURAHS[sn - 1].name].concat(ALIASES[sn] || []).map(normAr) : [];
  const isBanned = p => {
    const n = normAr(p);
    if (!n) return true;
    return banned.some(x => x && (n === x || n === x + ' كامله' || n === x + ' كامله '));
  };
  let s = String(fname).replace(/\.[^.]+$/, '').replace(/_+/g, ' ');
  s = s.replace(/^\s*\d+\s*[-.\u0640]?\s*/, '');
  const parts = s.split(/\s*[-\u2013\u2014|]\s*|\s{2,}/).filter(Boolean);
  const kept = [];
  for (const p of parts) {
    if (!/[\u0621-\u064A]/.test(p) && /\d/.test(p)) continue;
    const idx = p.search(/سوره|سورة|surah/i);
    if (idx > 0) {
      const head = p.slice(0, idx).trim();
      const badHead = /(سهره|حلقه|برنامج|القران|اذاعه|راديو|مقتطف|كامله|جزء|تسجيل|نادر)/.test(normAr(head));
      if (head && !isBanned(head) && !badHead) kept.push(head);
      continue;
    }
    if (idx === 0) continue;
    if (isBanned(p)) continue;
    if (/(سهره|حلقه|برنامج|القران|اذاعه|راديو|مقتطف|كامله|جزء|تسجيل|نادر)/.test(normAr(p))) continue;
    kept.push(p);
  }
  let r = kept.join(' ').replace(/\s+/g, ' ').trim();
  r = r.replace(/^(الشيخ|القارئ|القارىء|sheikh|shaykh|sh)\s+/i, '');
  r = r.replace(/\s+(mp3|m4a|wav|audio)$/i, '');
  return r.slice(0, 60).trim();
}

function detectKind(fname) {
  const n = normAr(String(fname).replace(/\.[a-z0-9]+$/i, ''));
  if (/(كامله|كامل|كملها|full|complete)/.test(n)) return 'full';
  if (/(مقتطف|مقتطفه|جزء|من سوره|سهره|حلقه|clip|excerpt|part)/.test(n)) return 'clip';
  return 'unknown';
}
const KIND_LABEL = { full: 'سورة كاملة', clip: 'مقتطف', unknown: 'مش متأكد' };

const surahName = n => (SURAHS[n - 1] ? SURAHS[n - 1].name : 'سورة غير محددة');
const surahAyah = n => (SURAHS[n - 1] ? SURAHS[n - 1].ayah : 0);

/* ---------- IndexedDB ---------- */
const DB_NAME = 'mushaf-player';
const DB_VER = 1;
let db = null;

function openDB() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB_NAME, DB_VER);
    r.onupgradeneeded = () => {
      const d = r.result;
      if (!d.objectStoreNames.contains('tracks')) d.createObjectStore('tracks', { keyPath: 'id' });
      if (!d.objectStoreNames.contains('blobs')) d.createObjectStore('blobs');
      if (!d.objectStoreNames.contains('surahs')) d.createObjectStore('surahs', { keyPath: 'n' });
      if (!d.objectStoreNames.contains('days')) d.createObjectStore('days', { keyPath: 'date' });
      if (!d.objectStoreNames.contains('settings')) d.createObjectStore('settings', { keyPath: 'id' });
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
function idb(store, mode) { return db.transaction(store, mode || 'readonly').objectStore(store); }
function pReq(r) { return new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
const idbAll = store => pReq(idb(store).getAll());
const idbGet = (store, key) => pReq(idb(store).get(key));
const idbPut = (store, val, key) => pReq(key === undefined ? idb(store, 'readwrite').put(val) : idb(store, 'readwrite').put(val, key));
const idbDel = (store, key) => pReq(idb(store, 'readwrite').delete(key));

/* ---------- app state ---------- */
const S = {
  tracks: [],
  surahs: {},       // n -> {completedAt}
  days: {},         // 'YYYY-MM-DD' -> seconds
  settings: { goalMin: 20, threshold: 0.9, speed: 1, repeat: 'off', shuffle: false, remind: false, lastId: null },
  queue: [],
  qi: -1,
  currentId: null,
  tab: 'home'
};

const isDone = n => !!(n && S.surahs[n]);
function doneCount() { return Object.keys(S.surahs).length; }
function doneAyahs() { return Object.keys(S.surahs).reduce((a, n) => a + surahAyah(+n), 0); }
function trackById(id) { return S.tracks.find(t => t.id === id) || null; }
function tracksOfSurah(n) { return S.tracks.filter(t => t.surah === n); }
function todaySec() { return S.days[dayKey()] || 0; }
function totalSec() { return Object.values(S.days).reduce((a, b) => a + b, 0); }

function streak() {
  let n = 0, i = 0;
  // today counts if > 60s, else start from yesterday
  if ((S.days[dayKey()] || 0) < 60) i = 1;
  for (; i < 3650; i++) {
    if ((S.days[dayOffset(i)] || 0) >= 60) n++; else break;
  }
  return n;
}

/* ---------- persistence ---------- */
let saveTimer = null;
function saveSettings() { idbPut('settings', { id: 'app', ...S.settings }); }
function saveTrack(t) {
  if (!t) return;
  idbPut('tracks', {
    id: t.id, name: t.name, surah: t.surah, reciter: t.reciter, size: t.size,
    mime: t.mime, duration: t.duration, addedAt: t.addedAt, position: t.position || 0,
    listened: t.listened || 0, heard: !!t.heard, completed: !!t.completed,
    kind: t.kind || 'unknown', plays: t.plays || 0
  });
}
function saveDays() {
  const k = dayKey();
  idbPut('days', { date: k, sec: Math.round(S.days[k] || 0) });
}
function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveDays();
    const t = trackById(S.currentId);
    if (t) saveTrack(t);
  }, 4000);
}

/* ---------- ui helpers ---------- */
let toastTimer = null;
function toast(msg, ms) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), ms || 2200);
}
function openModal(html) {
  $('#modalBox').innerHTML = html;
  $('#modal').classList.add('open');
}
function closeModal() { $('#modal').classList.remove('open'); }

/* =========================================================
   Part 2: rendering
   ========================================================= */
function renderAll() {
  renderHome();
  renderLibrary();
  renderSurahs();
  renderStats();
  renderMini();
  renderQueue();
}

function renderHome() {
  const done = doneCount();
  const p = done / 114;
  const C = 364.4;
  const arc = $('#ringArc');
  if (arc) arc.setAttribute('stroke-dashoffset', String(C * (1 - p)));
  $('#ringPct').textContent = Math.round(p * 100) + '%';
  $('#hSurahs').textContent = done + ' / 114';
  $('#hToday').textContent = fmtShort(todaySec());
  $('#hStreak').textContent = streak();
  const tot = totalSec();
  $('#hHours').textContent = tot >= 3600 ? (Math.round(tot / 360) / 10) : 0;

  const goal = (S.settings.goalMin || 20) * 60;
  const gp = clamp(todaySec() / goal, 0, 1);
  $('#goalBar').style.width = Math.round(gp * 100) + '%';
  $('#goalTxt').textContent = Math.round(todaySec() / 60) + ' / ' + S.settings.goalMin + ' دقيقة';

  // recommendation
  const r = recommend();
  const rc = $('#recoCard');
  if (r.type === 'done') {
    rc.innerHTML = '<div class="row"><div style="font-size:26px">🎉</div><div><b>ما شاء الله</b><div class="small muted" style="margin-top:3px">كل سور القرآن اتسمعت من مكتبتك.</div></div></div>';
  } else if (r.type === 'add') {
    rc.innerHTML =
      '<div class="between"><div><div style="font-weight:800;font-size:15px">' + esc(r.text) + '</div>' +
      '<div class="small muted" style="margin-top:4px">مفيش تلاوة للسورة دي في مكتبتك لسه.</div></div>' +
      '<button class="btn sm gold" data-act="add">+ ضيف</button></div>';
  } else {
    const t = r.track;
    rc.innerHTML =
      '<div class="between"><div style="min-width:0"><div style="font-weight:800;font-size:15px">' + esc(r.title) + '</div>' +
      '<div class="small muted" style="margin-top:4px">' + esc(r.sub) + '</div></div>' +
      '<button class="btn sm gold" data-act="play" data-id="' + t.id + '">▶ اسمع</button></div>';
  }

  // week bars
  const bars = [], lbl = [];
  const names = ['أحد', 'اثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت'];
  const vals = [];
  for (let i = 6; i >= 0; i--) {
    const k = dayOffset(i);
    vals.push(S.days[k] || 0);
    const d = new Date(); d.setDate(d.getDate() - i);
    lbl.push('<span>' + names[d.getDay()] + '</span>');
  }
  const mx = Math.max((S.settings.goalMin || 20) * 60, 60, ...vals);
  vals.forEach((v, i) => {
    const h = v ? Math.max(6, Math.round(v / mx * 100)) : 0;
    bars.push('<div class="b' + (i === 6 ? ' today' : '') + '" title="' + fmtMin(v) + '"><i style="height:' + h + '%"></i></div>');
  });
  $('#weekBars').innerHTML = bars.join('');
  $('#weekLbl').innerHTML = lbl.join('');

  // resume
  const res = S.tracks.filter(t => t.position > 5 && !t.heard).sort((a, b) => (b.playedAt || b.addedAt) - (a.playedAt || a.addedAt)).slice(0, 3);
  const box = $('#resumeList');
  if (!res.length) {
    box.innerHTML = S.tracks.length
      ? '<div class="card small muted" style="text-align:center">ابدأ أي تلاوة من المكتبة وهتلاقيها هنا.</div>'
      : '<div class="card empty"><div class="big">۞</div><div>لسه مفيش تلاوات. اضغط «إضافة تلاوات» واختار ملفات الصوت من تليفونك.</div><div style="margin-top:14px"><button class="btn gold" data-act="add">+ إضافة تلاوات</button></div></div>';
  } else {
    box.innerHTML = res.map(trackRow).join('');
  }
}

function recommend() {
  const byS = {};
  S.tracks.forEach(t => { if (t.surah) (byS[t.surah] = byS[t.surah] || []).push(t); });
  // 1) completed surah but another reciter's copy not heard
  const altKey = Object.keys(byS).find(n => isDone(+n) && byS[n].some(t => !t.heard));
  if (altKey) {
    const t = byS[altKey].find(x => !x.heard);
    return { type: 'track', track: t, title: 'جرّب «' + surahName(+altKey) + '» بصوت تاني', sub: (t.reciter || 'تلاوة') + ' — نفس السورة بقارئ مختلف' };
  }
  // 2) started but unfinished
  const partial = S.tracks.filter(t => !t.heard && (t.listened || 0) > 30)
    .sort((a, b) => (b.listened / (b.duration || 1)) - (a.listened / (a.duration || 1)))[0];
  if (partial) {
    const pct = Math.round((partial.listened / (partial.duration || 1)) * 100);
    return { type: 'track', track: partial, title: 'كمّل «' + surahName(partial.surah) + '»', sub: 'وصلت ' + pct + '% — ' + (partial.reciter || '') };
  }
  // 3) an unheard surah he already has
  const have = S.tracks.filter(t => t.surah && !isDone(t.surah)).sort((a, b) => a.surah - b.surah)[0];
  if (have) return { type: 'track', track: have, title: 'لسه مسمعتش «' + surahName(have.surah) + '»', sub: (have.reciter || 'تلاوة') + ' في مكتبتك' };
  // 4) surah with no file at all
  const missing = SURAHS.find(s => !byS[s.n]);
  if (missing) return { type: 'add', text: 'ضيف تلاوة لسورة «' + missing.name + '»' };
  return { type: 'done' };
}

function trackRow(t) {
  const done = isDone(t.surah);
  const heard = !!t.heard;
  const dur = t.duration ? fmtDur(t.duration) : '';
  const prog = t.duration ? clamp((t.position || 0) / t.duration, 0, 1) : 0;
  const playing = S.currentId === t.id;
  const kind = t.kind || 'unknown';
  const ic = done ? '✓' : (heard ? '🎧' : '۞');
  const icCls = done ? ' done' : (heard ? ' heard' : '');
  const tag = kind === 'full' ? '<span class="tag full">سورة كاملة</span>'
    : kind === 'clip' ? '<span class="tag clip">مقتطف</span>'
    : '<span class="tag">مش متأكد</span>';
  return '<div class="trk' + (playing ? ' playing' : '') + '" data-id="' + t.id + '">' +
    '<div class="ic' + icCls + '">' + ic + '</div>' +
    '<div class="info">' +
      '<div class="t1">' + (t.surah ? 'سورة ' + esc(surahName(t.surah)) : esc(t.name)) + '</div>' +
      '<div class="t2">' + esc(t.reciter || 'قارئ') + (dur ? ' · ' + dur : '') + '</div>' +
      '<div class="t3">' + tag + (heard ? '<span class="tag heard">اتسمع</span>' : '') + '</div>' +
      (prog > 0.01 && !heard ? '<div class="pbar"><i style="width:' + Math.round(prog * 100) + '%"></i></div>' : '') +
    '</div>' +
    '<button class="btn sm ghost" data-act="play" data-id="' + t.id + '" style="padding:8px 10px">' + (playing ? '❚❚' : '▶') + '</button>' +
    '<button data-act="edit" data-id="' + t.id + '" style="padding:6px 4px;color:var(--muted);font-size:18px">⋯</button>' +
  '</div>';
}

function renderLibrary() {
  const box = $('#libList');
  $('#libCount').textContent = S.tracks.length + ' تلاوة' + (S.tracks.length ? ' · ' + fmtShort(S.tracks.reduce((a, t) => a + (t.duration || 0), 0)) : '');
  if (!S.tracks.length) {
    box.innerHTML = '<div class="card empty"><div class="big">📂</div><div>المكتبة فاضية. اضغط «+ إضافة تلاوات» واختار ملفات الصوت من تليفونك — البرنامج هيعرف السورة والقارئ من اسم الملف.</div><div style="margin-top:14px"><button class="btn gold" data-act="add">+ إضافة تلاوات</button></div></div>';
    return;
  }
  const list = S.tracks.slice().sort((a, b) => (a.surah || 999) - (b.surah || 999) || String(a.reciter).localeCompare(String(b.reciter), 'ar'));
  box.innerHTML = list.map(trackRow).join('');
}

function renderSurahs() {
  const byS = {};
  S.tracks.forEach(t => { if (t.surah) (byS[t.surah] = byS[t.surah] || []).push(t); });
  $('#sDone').textContent = doneCount();
  $('#sAyah').textContent = '≈' + Math.round(doneAyahs() / TOTAL_AYAH * 100) + '%';
  $('#surahGrid').innerHTML = SURAHS.map(s => {
    const d = isDone(s.n), h = !!byS[s.n];
    return '<button class="sur' + (d ? ' done' : '') + (h ? ' has' : '') + '" data-surah="' + s.n + '">' +
      (d ? '<span class="chk">✓</span>' : '') + (h ? '<span class="dotm"></span>' : '') +
      s.name + '<small>' + s.n + ' · ' + s.ayah + ' آية</small></button>';
  }).join('');
}

function renderStats() {
  const week = []; let wsum = 0;
  for (let i = 0; i < 7; i++) { const v = S.days[dayOffset(i)] || 0; wsum += v; }
  $('#stToday').textContent = fmtShort(todaySec());
  $('#stWeek').textContent = fmtShort(wsum);
  $('#stTotal').textContent = fmtShort(totalSec());
  $('#stDays').textContent = Object.keys(S.days).filter(k => (S.days[k] || 0) >= 60).length;
  $('#goalVal').textContent = S.settings.goalMin;
  $('#thVal').textContent = Math.round((S.settings.threshold || 0.9) * 100) + '%';
  $('#swRemind').classList.toggle('on', !!S.settings.remind);

  const vals = [], lbl = [];
  for (let i = 13; i >= 0; i--) {
    vals.push(S.days[dayOffset(i)] || 0);
    const d = new Date(); d.setDate(d.getDate() - i);
    lbl.push('<span>' + d.getDate() + '</span>');
  }
  const mx2 = Math.max((S.settings.goalMin || 20) * 60, 60, ...vals);
  $('#twoWeekBars').innerHTML = vals.map((v, i) => '<div class="b' + (i === 13 ? ' today' : '') + '"><i style="height:' + (v ? Math.max(6, Math.round(v / mx2 * 100)) : 0) + '%"></i></div>').join('');
  $('#twoWeekLbl').innerHTML = lbl.join('');

  if (navigator.storage && navigator.storage.estimate) {
    navigator.storage.estimate().then(e => {
      const u = e.usage || 0, q = e.quota || 0;
      $('#storageTxt').textContent = (u / 1048576).toFixed(0) + ' م.ب' + (q ? ' من ' + (q / 1073741824).toFixed(1) + ' ج.ب' : '');
    }).catch(() => {});
  }
}

function renderMini() {
  const t = trackById(S.currentId);
  const mini = $('#mini');
  if (!t) { mini.classList.remove('show'); return; }
  mini.classList.add('show');
  $('#miniTitle').textContent = 'سورة ' + surahName(t.surah);
  const p0 = t.duration ? Math.min(t.position || 0, t.duration) : (t.position || 0);
  $('#miniSub').textContent = (t.reciter || '') + (t.duration ? ' · ' + fmtDur(p0) + ' / ' + fmtDur(t.duration) : '');
  $('#miniPlay').innerHTML = audio && !audio.paused
    ? '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>'
    : '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
  const p = t.duration ? clamp((audio.currentTime || 0) / t.duration, 0, 1) : 0;
  $('#minibar i').style.width = Math.round(p * 100) + '%';
}

function renderQueue() {
  const box = $('#queueList');
  const t = trackById(S.currentId);
  $('#shTitle').textContent = t ? 'سورة ' + surahName(t.surah) : 'اختر تلاوة';
  $('#shSub').textContent = t ? (t.reciter || 'قارئ') : '—';
  $('#btnSpeed').textContent = (S.settings.speed || 1) + '×';
  const rep = S.settings.repeat;
  $('#btnRepeat').textContent = rep === 'one' ? 'تكرار: سورة' : rep === 'all' ? 'تكرار: الكل' : 'تكرار: لا';
  $('#btnRepeat').classList.toggle('on', rep !== 'off');
  $('#btnShuffle2').classList.toggle('on', !!S.settings.shuffle);

  if (!S.queue.length) { box.innerHTML = '<div class="small muted" style="text-align:center;padding:14px">مفيش قائمة تشغيل. شغّل أي تلاوة من المكتبة.</div>'; return; }
  const upcoming = S.queue.slice(S.qi + 1, S.qi + 9);
  if (!upcoming.length) { box.innerHTML = '<div class="small muted" style="text-align:center;padding:14px">آخر تلاوة في القائمة.</div>'; return; }
  box.innerHTML = '<div class="small muted" style="margin:4px 4px 8px">التالي</div>' +
    upcoming.map((id, i) => {
      const x = trackById(id);
      if (!x) return '';
      return '<div class="trk" data-id="' + id + '"><div class="ic">' + (S.qi + 1 + i) + '</div><div class="info"><div class="t1">سورة ' + esc(surahName(x.surah)) + '</div><div class="t2">' + esc(x.reciter || '') + '</div></div><button class="btn sm ghost" data-act="jump" data-id="' + id + '">▶</button></div>';
    }).join('');
}

/* =========================================================
   Part 3: player, files, events, boot
   ========================================================= */
let audio = null;
let curUrl = null;
let lastT = 0;
let pendingSeek = null;

function setMediaSession(t) {
  if (!('mediaSession' in navigator)) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: 'سورة ' + surahName(t.surah),
      artist: t.reciter || 'تلاوة',
      album: 'مصحفي',
      artwork: [
        { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }
      ]
    });
    const set = (a, f) => { try { navigator.mediaSession.setActionHandler(a, f); } catch (e) {} };
    set('play', () => { audio.play(); });
    set('pause', () => { audio.pause(); });
    set('previoustrack', () => prevTrack());
    set('nexttrack', () => nextTrack(false));
    set('seekbackward', () => { audio.currentTime = Math.max(0, audio.currentTime - 10); });
    set('seekforward', () => { audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + 10); });
  } catch (e) {}
}

function buildQueue(startId) {
  let ids = S.tracks.slice().sort((a, b) => (a.surah || 999) - (b.surah || 999)).map(t => t.id);
  if (S.settings.shuffle) {
    for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[ids[i], ids[j]] = [ids[j], ids[i]]; }
    ids = ids.filter(id => id !== startId);
    ids.unshift(startId);
  }
  S.queue = ids;
  S.qi = startId ? ids.indexOf(startId) : -1;
}

async function playTrack(id, autoplay) {
  const t = trackById(id);
  if (!t) return;
  const blob = await idbGet('blobs', id);
  if (!blob) { toast('الملف مش موجود على الجهاز'); return; }
  if (S.currentId && S.currentId !== id) saveNow();
  if (curUrl) { URL.revokeObjectURL(curUrl); curUrl = null; }
  curUrl = URL.createObjectURL(blob);
  audio.src = curUrl;
  audio.playbackRate = S.settings.speed || 1;
  pendingSeek = (t.position > 3 && t.duration && t.position < t.duration - 8) ? t.position : 0;
  S.currentId = id;
  S.settings.lastId = id;
  t.playedAt = Date.now();
  t.plays = (t.plays || 0) + 1;
  if (!S.queue.length || S.queue.indexOf(id) === -1) buildQueue(id); else S.qi = S.queue.indexOf(id);
  setMediaSession(t);
  lastT = 0;
  saveTrack(t); saveSettings();
  if (autoplay !== false) {
    try { await audio.play(); } catch (e) { toast('دوس ▶ عشان يبدأ التشغيل'); }
  }
  renderAll();
}

function nextTrack(auto) {
  if (!S.queue.length) return;
  if (auto && S.settings.repeat === 'one') { audio.currentTime = 0; audio.play(); return; }
  let i = S.qi + 1;
  if (i >= S.queue.length) {
    if (S.settings.repeat === 'all') i = 0;
    else { audio.pause(); return; }
  }
  playTrack(S.queue[i]);
}
function prevTrack() {
  if (audio.currentTime > 4) { audio.currentTime = 0; return; }
  if (!S.queue.length) return;
  let i = S.qi - 1;
  if (i < 0) i = S.settings.repeat === 'all' ? S.queue.length - 1 : 0;
  playTrack(S.queue[i]);
}

function markSurahDone(n) {
  if (!n) return;
  if (!S.surahs[n]) {
    S.surahs[n] = { completedAt: Date.now() };
    idbPut('surahs', { n: n, completedAt: S.surahs[n].completedAt });
    toast('✓ خلّصت سورة ' + surahName(n));
    if (navigator.vibrate) { try { navigator.vibrate([25, 40, 25]); } catch (e) {} }
  }
}

function checkHeard(t, pos) {
  if (!t) return;
  const dur = t.duration || (audio && audio.duration) || 0;
  if (!dur) return;
  const nearEnd = dur > 30 && pos && pos >= dur - 5;
  const heardEnough = Math.max(t.listened || 0, pos || 0) / dur >= (S.settings.threshold || 0.9) || nearEnd;
  if (!heardEnough || t.heard) return;
  t.heard = true;
  saveTrack(t);
  // السورة ما تتعلّمش مكتملة إلا لو الملف معروف إنه سورة كاملة، أو هو علّمها بنفسه
  if (t.kind === 'full' && t.surah) {
    markSurahDone(t.surah);
  } else if (t.surah) {
    toast('خلصت الملف — «' + surahName(t.surah) + '» مااتعلمتش كاملة. لو ده الملف كامل علّمها من ⋯', 4200);
  }
}

function saveNow() {
  clearTimeout(saveTimer);
  saveDays();
  const t = trackById(S.currentId);
  if (t) saveTrack(t);
  saveSettings();
}

function updateLiveStats() {
  const t = todaySec();
  const el = $('#hToday'); if (el) el.textContent = fmtShort(t);
  const g = (S.settings.goalMin || 20) * 60;
  const gb = $('#goalBar'); if (gb) gb.style.width = Math.round(clamp(t / g, 0, 1) * 100) + '%';
  const gt = $('#goalTxt'); if (gt) gt.textContent = Math.round(t / 60) + ' / ' + S.settings.goalMin + ' دقيقة';
}

function updateTimeUI(t, pos) {
  const dur = t && t.duration ? t.duration : (audio.duration || 0);
  if (dur) pos = Math.min(pos, dur);
  $('#curTime').textContent = fmtDur(pos);
  $('#durTime').textContent = fmtDur(dur);
  const sb = $('#seekBar');
  if (sb && !sb.dataset.dragging) sb.value = dur ? Math.round(pos / dur * 1000) : 0;
  const mini = $('#miniSub');
  if (mini && t) mini.textContent = (t.reciter || '') + (dur ? ' · ' + fmtDur(pos) + ' / ' + fmtDur(dur) : '');
  const mb = $('#minibar i');
  if (mb) mb.style.width = (dur ? Math.round(pos / dur * 100) : 0) + '%';
}

/* ---------- adding files ---------- */
function getDuration(blob) {
  return new Promise(res => {
    const u = URL.createObjectURL(blob);
    const a = new Audio();
    let done = false;
    const fin = v => { if (done) return; done = true; URL.revokeObjectURL(u); res(v); };
    a.preload = 'metadata';
    a.onloadedmetadata = () => fin(isFinite(a.duration) ? a.duration : null);
    a.onerror = () => fin(null);
    setTimeout(() => fin(null), 9000);
    a.src = u;
  });
}

async function addFiles(files) {
  const list = [...files].filter(f => /^audio\//.test(f.type) || /\.(mp3|m4a|aac|opus|ogg|wav|flac)$/i.test(f.name));
  if (!list.length) { toast('مفيش ملفات صوت في اللي اخترته'); return; }
  if (navigator.storage && navigator.storage.persist) { try { await navigator.storage.persist(); } catch (e) {} }
  toast('جاري إضافة ' + list.length + ' تلاوة…', 6000);
  let added = 0;
  for (const f of list) {
    try {
      const id = 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      const surah = detectSurah(f.name);
      const reciter = detectReciter(f.name);
      const dur = await getDuration(f);
      const t = {
        id: id, name: f.name, surah: surah, reciter: reciter, size: f.size,
        mime: f.type || 'audio/mpeg', duration: dur, addedAt: Date.now(),
        position: 0, listened: 0, heard: false, completed: false, plays: 0,
        kind: detectKind(f.name)
      };
      await idbPut('blobs', f, id);
      await idbPut('tracks', t);
      S.tracks.push(t);
      added++;
    } catch (e) { console.error(e); }
  }
  renderAll();
  toast('تمت إضافة ' + added + ' تلاوة' + (added !== list.length ? ' (' + (list.length - added) + ' فشلت)' : ''));
}

/* ---------- edit modal ---------- */
function openEdit(id) {
  const t = trackById(id);
  if (!t) return;
  const kind = t.kind || 'unknown';
  const hints = {
    full: 'لو ده الملف كامل: أول ما تسمعه لآخره السورة هتتعلم ✓ تلقائي.',
    clip: 'مقتطف أو فيه أكتر من سورة: التشغيل هيتحسب «اتسمع» بس، والسورة مش هتتعلم ✓.',
    unknown: 'مش متأكد: مفيش تعليم تلقائي. تقدر تعلم السورة بنفسك من الزرار تحت.'
  };
  const opts = SURAHS.map(s => '<button data-pick="' + s.n + '" class="' + (t.surah === s.n ? 'on' : '') + '">' + s.n + ' — ' + s.name + '</button>').join('');
  openModal(
    '<h3>تعديل التلاوة</h3>' +
    '<div class="small muted" style="margin-bottom:10px;word-break:break-all">' + esc(t.name) + '</div>' +
    '<div class="lbl">الملف ده إيه؟</div>' +
    '<div class="seg" id="edKind">' +
      '<button data-kind="full" class="' + (kind === 'full' ? 'on' : '') + '">سورة كاملة</button>' +
      '<button data-kind="clip" class="' + (kind === 'clip' ? 'on' : '') + '">مقتطف / أكتر من سورة</button>' +
      '<button data-kind="unknown" class="' + (kind === 'unknown' ? 'on' : '') + '">مش متأكد</button>' +
    '</div>' +
    '<div class="hint" id="edKindHint">' + hints[kind] + '</div>' +
    '<div class="lbl">القارئ</div>' +
    '<input type="text" id="edReciter" placeholder="اسم القارئ" value="' + esc(t.reciter || '') + '">' +
    '<div class="lbl">السورة: <b id="edSurahName" style="color:var(--gold2)">' + (t.surah ? surahName(t.surah) : 'غير محددة') + '</b></div>' +
    '<input type="search" id="edSearch" placeholder="ابحث عن سورة…">' +
    '<div class="surlist" id="edList">' + opts + '</div>' +
    '<div class="row" style="gap:8px;margin-top:12px">' +
      '<button class="btn ghost" id="edDone" style="flex:1">تم</button>' +
      '<button class="btn ghost" id="edDoneSurah" style="flex:1.3;color:var(--ok);font-size:12px">علّم السورة كمكتملة</button>' +
      '<button class="btn ghost" id="edDel" style="color:var(--danger)">حذف</button>' +
    '</div>'
  );
  let picked = t.surah;
  let pickedKind = kind;
  $('#edKind').addEventListener('click', e => {
    const b = e.target.closest('[data-kind]');
    if (!b) return;
    pickedKind = b.dataset.kind;
    $$('#edKind [data-kind]').forEach(x => x.classList.toggle('on', x.dataset.kind === pickedKind));
    $('#edKindHint').textContent = hints[pickedKind];
  });
  $('#edList').addEventListener('click', e => {
    const b = e.target.closest('[data-pick]');
    if (!b) return;
    picked = +b.dataset.pick;
    $('#edSurahName').textContent = surahName(picked);
    $$('#edList [data-pick]').forEach(x => x.classList.toggle('on', +x.dataset.pick === picked));
  });
  $('#edSearch').addEventListener('input', e => {
    const q = normAr(e.target.value);
    $$('#edList [data-pick]').forEach(b => {
      const su = SURAHS[+b.dataset.pick - 1];
      b.style.display = (!q || normAr(su.name).indexOf(q) !== -1 || String(su.n) === e.target.value.trim()) ? '' : 'none';
    });
  });
  $('#edDone').onclick = () => {
    t.surah = picked;
    t.kind = pickedKind;
    t.reciter = $('#edReciter').value.trim();
    if (t.kind === 'full' && t.heard && t.surah) markSurahDone(t.surah);
    saveTrack(t); closeModal(); renderAll(); toast('اتعدلت');
  };
  $('#edDoneSurah').onclick = () => {
    t.surah = picked;
    t.kind = pickedKind;
    t.reciter = $('#edReciter').value.trim();
    saveTrack(t); markSurahDone(picked); closeModal(); renderAll();
  };
  $('#edDel').onclick = async () => {
    if (!confirm('تحذف التلاوة دي من المكتبة؟')) return;
    S.tracks = S.tracks.filter(x => x.id !== id);
    await idbDel('tracks', id); await idbDel('blobs', id);
    if (S.currentId === id) { audio.pause(); audio.removeAttribute('src'); S.currentId = null; }
    S.queue = S.queue.filter(x => x !== id);
    closeModal(); renderAll(); toast('اتحذفت');
  };
}

/* ---------- export / import ---------- */
function exportProgress() {
  const data = {
    app: 'mushaf-player', v: 1, exportedAt: new Date().toISOString(),
    surahs: S.surahs, days: S.days, settings: S.settings,
    tracks: S.tracks.map(t => ({ name: t.name, surah: t.surah, reciter: t.reciter, duration: t.duration, listened: t.listened, completed: t.completed, position: t.position }))
  };
  const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'mushaf-progress-' + dayKey() + '.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast('اتصدّر');
}
async function importProgress(file) {
  try {
    const data = JSON.parse(await file.text());
    if (!data || data.app !== 'mushaf-player') { toast('الملف مش ملف تقدم بتاع مصحفي'); return; }
    Object.assign(S.surahs, data.surahs || {});
    Object.keys(data.days || {}).forEach(k => { S.days[k] = Math.max(S.days[k] || 0, data.days[k] || 0); });
    if (data.settings) Object.assign(S.settings, data.settings);
    for (const n of Object.keys(S.surahs)) await idbPut('surahs', { n: +n, completedAt: S.surahs[n].completedAt || Date.now() });
    for (const k of Object.keys(S.days)) await idbPut('days', { date: k, sec: S.days[k] });
    saveSettings(); renderAll(); toast('تم استيراد التقدم');
  } catch (e) { toast('مش قادر أقرا الملف'); }
}

/* ---------- reminder ---------- */
function maybeRemind() {
  if (!S.settings.remind) return;
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const k = dayKey();
  if (S.settings.lastNotify === k) return;
  if (todaySec() >= (S.settings.goalMin || 20) * 60) return;
  const missing = SURAHS.filter(s => !isDone(s.n)).slice(0, 3).map(s => s.name).join('، ');
  try {
    new Notification('مصحفي', { body: 'لسه مسمعتش النهاردة. جرّب «' + surahName((SURAHS.find(s => !isDone(s.n)) || SURAHS[0]).n) + '» — فاضل ' + missing, icon: 'icon-192.png' });
    S.settings.lastNotify = k; saveSettings();
  } catch (e) {}
}

/* ---------- events ---------- */
function wire() {
  audio = new Audio();
  audio.id = 'aud';
  audio.preload = 'metadata';
  document.body.appendChild(audio);
  audio.addEventListener('loadedmetadata', () => {
    const t = trackById(S.currentId);
    if (t && !t.duration && isFinite(audio.duration)) { t.duration = audio.duration; saveTrack(t); renderAll(); }
    if (pendingSeek) { try { audio.currentTime = pendingSeek; } catch (e) {} pendingSeek = null; }
    lastT = audio.currentTime;
    updateTimeUI(t, audio.currentTime);
  });
  audio.addEventListener('timeupdate', () => {
    const t = trackById(S.currentId);
    if (!t) return;
    const cur = audio.currentTime || 0;
    const d = cur - lastT;
    lastT = cur;
    if (!audio.paused && d > 0 && d < 2.5) {
      t.listened = (t.listened || 0) + d;
      t.position = cur;
      const k = dayKey();
      S.days[k] = (S.days[k] || 0) + d;
      scheduleSave();
      checkHeard(t, cur);
      updateLiveStats(); renderMini();
    } else if (d >= 2.5) { t.position = cur; }
    updateTimeUI(t, cur);
  });
  audio.addEventListener('play', () => { lastT = audio.currentTime; setPlayIcon(true); renderMini(); });
  audio.addEventListener('pause', () => { setPlayIcon(false); saveNow(); renderMini(); });
  audio.addEventListener('ended', () => {
    const t = trackById(S.currentId);
    if (t) { t.heard = true; t.position = 0; saveTrack(t); if (t.kind === 'full' && t.surah) markSurahDone(t.surah); }
    nextTrack(true); saveNow();
  });
  audio.addEventListener('error', () => { toast('مش قادر يشغل الملف ده'); });

  // tabs
  $$('nav.tabs button').forEach(b => b.addEventListener('click', () => {
    S.tab = b.dataset.tab;
    $$('nav.tabs button').forEach(x => x.classList.toggle('on', x === b));
    $$('.tab').forEach(x => x.classList.toggle('active', x.id === 'tab-' + S.tab));
    $('main').scrollTop = 0;
    renderAll();
  }));

  // add files
  const fi = $('#fileInput');
  $('#btnAdd').onclick = () => fi.click();
  fi.addEventListener('change', () => { if (fi.files && fi.files.length) addFiles(fi.files); fi.value = ''; });

  // library actions
  $('#btnPlayAll').onclick = () => { if (!S.tracks.length) { toast('المكتبة فاضية'); return; } buildQueue(S.tracks.slice().sort((a, b) => (a.surah || 999) - (b.surah || 999))[0].id); playTrack(S.queue[0]); };
  $('#btnShuffle').onclick = () => { if (!S.tracks.length) { toast('المكتبة فاضية'); return; } S.settings.shuffle = true; saveSettings(); const r = S.tracks[Math.floor(Math.random() * S.tracks.length)]; buildQueue(r.id); playTrack(r.id); };

  // delegated clicks
  document.addEventListener('click', e => {
    const act = e.target.closest('[data-act]');
    if (act) {
      const id = act.dataset.id;
      if (act.dataset.act === 'add') { fi.click(); return; }
      if (act.dataset.act === 'play') { if (S.currentId === id) { audio.paused ? audio.play() : audio.pause(); } else playTrack(id); return; }
      if (act.dataset.act === 'edit') { openEdit(id); return; }
      if (act.dataset.act === 'jump') { playTrack(id); return; }
    }
    const row = e.target.closest('.trk[data-id]');
    if (row && !e.target.closest('button')) { const id = row.dataset.id; if (S.currentId === id) { audio.paused ? audio.play() : audio.pause(); } else playTrack(id); return; }
    const sur = e.target.closest('[data-surah]');
    if (sur) {
      const n = +sur.dataset.surah;
      const list = tracksOfSurah(n);
      if (!list.length) { toast('مفيش تلاوة لسورة ' + surahName(n) + ' في مكتبتك'); return; }
      buildQueue(list[0].id); playTrack(list[0].id);
      return;
    }
  });

  // mini + sheet
  $('#miniBox').addEventListener('click', e => { if (e.target.closest('#miniPlay')) { audio.paused ? audio.play() : audio.pause(); } else openSheet(); });
  $('#shClose').onclick = closeSheet;
  $('#shQueue').onclick = () => { renderQueue(); toast('قائمة التشغيل تحت'); };
  $('#btnPlay').onclick = () => { if (!audio.src) { toast('اختار تلاوة الأول'); return; } audio.paused ? audio.play() : audio.pause(); };
  $('#btnNext').onclick = () => nextTrack(false);
  $('#btnPrev').onclick = () => prevTrack();
  $('#btnBack10').onclick = () => { audio.currentTime = Math.max(0, audio.currentTime - 10); };
  $('#btnFwd10').onclick = () => { audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + 10); };
  $('#btnSpeed').onclick = () => {
    const sp = [0.75, 1, 1.25, 1.5, 2];
    const i = (sp.indexOf(S.settings.speed || 1) + 1) % sp.length;
    S.settings.speed = sp[i]; audio.playbackRate = sp[i]; saveSettings(); renderQueue(); toast('السرعة ' + sp[i] + '×');
  };
  $('#btnRepeat').onclick = () => {
    const m = ['off', 'one', 'all'];
    S.settings.repeat = m[(m.indexOf(S.settings.repeat) + 1) % 3];
    saveSettings(); renderQueue();
  };
  $('#btnShuffle2').onclick = () => { S.settings.shuffle = !S.settings.shuffle; saveSettings(); if (S.currentId) buildQueue(S.currentId); renderQueue(); };

  const sb = $('#seekBar');
  sb.addEventListener('input', () => { sb.dataset.dragging = '1'; const t = trackById(S.currentId); const dur = t && t.duration ? t.duration : audio.duration; $('#curTime').textContent = fmtDur((sb.value / 1000) * (dur || 0)); });
  sb.addEventListener('change', () => {
    const t = trackById(S.currentId); const dur = t && t.duration ? t.duration : audio.duration;
    if (dur) { audio.currentTime = (sb.value / 1000) * dur; lastT = audio.currentTime; }
    delete sb.dataset.dragging;
  });

  // settings
  $('#goalMinus').onclick = () => { S.settings.goalMin = Math.max(5, S.settings.goalMin - 5); saveSettings(); renderAll(); };
  $('#goalPlus').onclick = () => { S.settings.goalMin = Math.min(180, S.settings.goalMin + 5); saveSettings(); renderAll(); };
  $('#thMinus').onclick = () => { S.settings.threshold = Math.max(0.5, Math.round((S.settings.threshold - 0.05) * 100) / 100); saveSettings(); renderAll(); };
  $('#thPlus').onclick = () => { S.settings.threshold = Math.min(1, Math.round((S.settings.threshold + 0.05) * 100) / 100); saveSettings(); renderAll(); };
  $('#swRemind').onclick = async () => {
    S.settings.remind = !S.settings.remind;
    if (S.settings.remind && 'Notification' in window && Notification.permission === 'default') {
      try { await Notification.requestPermission(); } catch (e) {}
    }
    saveSettings(); renderStats();
    if (S.settings.remind) toast('التذكير اتفعّل — بيوصلك وإنت فاتح البرنامج');
  };
  $('#btnExport').onclick = exportProgress;
  $('#btnImport').onclick = () => $('#importInput').click();
  $('#importInput').addEventListener('change', e => { const f = e.target.files[0]; if (f) importProgress(f); e.target.value = ''; });
  $('#btnWipe').onclick = async () => {
    if (!confirm('هيمسح كل التلاوات والتقدم من الجهاز. متأكد؟')) return;
    for (const s of ['tracks', 'blobs', 'surahs', 'days', 'settings']) { try { await pReq(idb(s, 'readwrite').clear()); } catch (e) {} }
    location.reload();
  };

  // modal backdrop
  $('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });

  document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });
  window.addEventListener('pagehide', saveNow);
}

function setPlayIcon(playing) {
  $('#playIcon').innerHTML = playing
    ? '<path d="M6 5h4v14H6zM14 5h4v14h-4z"/>'
    : '<path d="M8 5v14l11-7z"/>';
}

function openSheet() {
  if (!S.currentId) { toast('اختار تلاوة الأول'); return; }
  renderQueue();
  $('#sheet').classList.add('open');
}
function closeSheet() { $('#sheet').classList.remove('open'); }

/* ---------- boot ---------- */
async function boot() {
  db = await openDB();
  const [tracks, surahs, days, settings] = await Promise.all([idbAll('tracks'), idbAll('surahs'), idbAll('days'), idbGet('settings', 'app')]);
  S.tracks = tracks.sort((a, b) => (a.addedAt || 0) - (b.addedAt || 0));
  S.tracks.forEach(t => {
    if (!t.kind) t.kind = 'unknown';
    if (t.completed && !t.heard) t.heard = true;
    if (t.heard && t.kind === 'full' && t.surah && !S.surahs[t.surah]) {
      // ملف اتأكد إنه سورة كاملة واتسمع قبل كده
      S.surahs[t.surah] = { completedAt: Date.now() };
      idbPut('surahs', { n: t.surah, completedAt: S.surahs[t.surah].completedAt });
    }
  });
  surahs.forEach(s => { S.surahs[s.n] = { completedAt: s.completedAt }; });
  days.forEach(d => { S.days[d.date] = d.sec; });
  if (settings) { delete settings.id; Object.assign(S.settings, settings); }
  wire();
  renderAll();
  if (S.settings.remind) setTimeout(maybeRemind, 2500);
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

boot().catch(e => {
  console.error(e);
  document.body.insertAdjacentHTML('beforeend', '<div style="position:fixed;inset:auto 0 0 0;background:#5b1f28;color:#fff;padding:10px;font-size:12px;z-index:99">خطأ في التشغيل: ' + esc(e && e.message) + '</div>');
});
