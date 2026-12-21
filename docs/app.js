/* 一块钱的两万种人生 —— 互动叙事 demo v2
 * 纯静态脚本，无依赖、无网络请求，断网也能完整演完。
 *
 * 结构：
 *   cover → identity（身份定制）→ setup（第一笔钱+习惯）→ fork（三路）
 *   → machine（双模式：近期七年账本 / 长期三十年三线）→ reveal（星图）
 *   → ending（三线对照）→ report（纪念海报 + AI 回顾视频预留）
 */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var SCREENS = ['cover', 'identity', 'archive', 'setup', 'machine', 'replay', 'reveal', 'ending', 'report'];
  var INFLATION = 0.03;
  var NEAR_YEARS = 7;        // 近期：七年
  var NEAR_MONTHS = 84;      // 七年 × 12
  var FAR_YEARS = 30;        // 长期：三十年
  var DAYS_FAR = 10950;      // 30 年天数（星图用）
  var POCKETS = ['money', 'skill', 'memory', 'relation', 'freedom'];

  var state = {
    grade: null,
    school: null,
    major: null,
    budget: 1800,
    amount: 15,
    habit: 5,
    birthday: null,           // 生日月份 1-12
    gender: 'none',           // 性别：male / female / none（只影响舍友，不加数值）
    partnerGender: 'any',     // 恋爱对象：male / female / any（遇到谁按谁）/ none（一律 TA）
    romanceIntent: 'open',    // 恋爱意向：open 看缘分 | none 大学里不谈恋爱（在身份页选，写入 flags.noRomance）
    profile: null,            // 生活建档：早餐/午餐/晚餐/交通/社交
    pace: 'monthly',          // 'monthly' 逐月 | 'yearly' 学年方案
    autoPaused: false,        // 自动推进是否暂停
    timelineMode: 'near',     // 'near' | 'far'
    slider: 0,                // 近期按月(0-84)，长期按年(0-30)
    rate: 0.08,
    inflation: false,
    near: {                   // 近期账本（五口袋累计）
      money: 0, skill: 0, memory: 0, relation: 0, freedom: 0,
      cash: 0,               // 手上现金（生活费结余）
      done84: false,         // 是否已推进满 84 个月（结算完整标记）
      events: [],            // 已发生事件（含意外）摘要
      decisions: {},         // 月份索引 -> { plan, specialChoice, auto }
      plans: {},             // 学年索引 -> 方案 split
      eventCache: {},        // 月份索引 -> 生成的事件（确定性）
      relations: {},         // 朋友名字 -> 关系值
      flags: {},             // 意外留下的状态标记
      stats: { study: 3, social: 3, exp: 3, body: 5 },   // 学业/社交/经历/身体
      statsAtMonth: [],      // 进入每月之前的状态快照
      memories: [],          // 值得回看的记忆
      romance: null,         // 恋爱状态 { name, stage, love, since, month, year }
      romanceLog: [],        // 情感年表（含"差点"）
      gearSet: {},           // 月份索引 -> 该月是否降档
      baseline: null,        // 第一个月存下的钱（换挡基准）
      monthLog: []           // 逐月流水，用于回看
    },
    fast: null,               // v105 快速体验版（null=未启用）
    far: {                    // 长期三线
      actual: 0, ideal: 0, zero: 0,
      years: 0,
      series: { actual: [], ideal: [], zero: [] } // 按年序列，画曲线
    }
  };

  /* ---------- 身份 ---------- */

  var SCHOOLS = {
    seu: { label: '东南大学', city: '南京', type: '双一流' },
    nj: { label: '南京其他高校', city: '南京', type: '高校' },
    other: { label: '其他城市', city: '外地', type: '高校' }
  };

  var GRADES = {
    freshman: { label: '大一', yearsLeft: 7, msg: '七年账本，从头算起。' },
    sophomore: { label: '大二', yearsLeft: 6, msg: '你还有六年可以走。' },
    junior: { label: '大三', yearsLeft: 5, msg: '还剩五年，窗口期开始收窄。' },
    senior: { label: '大四', yearsLeft: 4, msg: '最后一年在校，接下来是人生切换。' },
    grad: { label: '研究生', yearsLeft: 3, msg: '研究生三年，收入结构会变。' }
  };

  /* ---------- 数字 ---------- */

  // 账本从九月开学起算：第 0 个月 = 第一年 9 月
  var START_MONTH = 9;

  /** 把月份索引换算成真实学年：第几年、几月。 */
  function monthParts(monthIndex) {
    // v102：学年口径（第 1 年 9 月 → 第 7 年 8 月）。旧实现按自然年 +8 取整，1 月起跳成下一年，导致最终月显示“第 8 年 · 8 月”。
    return {
      year: Math.floor(monthIndex / 12) + 1,
      month: ((monthIndex + START_MONTH - 1) % 12) + 1
    };
  }

  function fvSingle(p, r, n) {
    return p * Math.pow(1 + r, n);
  }

  function fvYearly(p, r, n) {
    if (n <= 0) return 0;
    if (r === 0) return p * n;
    return p * (Math.pow(1 + r, n) - 1) / r;
  }

  function fmtMoney(v) {
    if (!isFinite(v)) return '—';
    if (v >= 1e8) return (v / 1e8).toFixed(2) + ' 亿';
    if (v >= 1e4) return (v / 1e4).toFixed(1) + ' 万';
    return Math.round(v).toLocaleString('zh-CN') + ' 元';
  }

  function readoutParts(v) {
    if (v >= 1e8) return { num: (v / 1e8).toFixed(2), unit: '亿' };
    if (v >= 1e4) return { num: (v / 1e4).toFixed(1), unit: '万' };
    return { num: Math.round(v).toLocaleString('zh-CN'), unit: '元' };
  }

  function realValue(v, n) {
    return v / Math.pow(1 + INFLATION, n);
  }

  function rateLabel() {
    return Math.round(state.rate * 100) + '%';
  }

  /* ---------- 近期账本（按月） ---------- */

  // 生活费流入（随年级/身份变化）
  /** 毕业后的过日子方案：收入、房租、通勤、社保。 */
  function afterGradPlan() {
    var ag = state.near && state.near.afterGrad;
    var plans = {
      work: { label: '工作', income: 6200, rent: 1800, transit: 200, social: 500 },
      grad: { label: '读研', income: 2000, rent: 0, dorm: 200 },
      exam: { label: '备考', income: 1500, rent: 0 }
    };
    return plans[ag] || null;
  }
  function monthlyAllowance(monthIndex) {
    var m = typeof monthIndex === 'number' ? monthIndex : state.slider;
    var plan = yearIndex(m) >= 4 ? afterGradPlan() : null;
    if (plan) return plan.income;
    if (state.grade === 'grad') return state.budget + 800;
    return state.budget;
  }

  // 每月固定支出：按生活档案算；降档月用最省的一档；并允许真实波动（±8%）
  /** 生活标准随生活费自然上移：不是随便加钱，而是外卖/聚餐/打车/会员这些真实开销。 */
  function lifestyleExtraFor(budget) {
    if (budget >= 3500) return 1350;   // 外卖常点 + 聚餐 + 打车 + 健身/视频会员
    if (budget >= 2500) return 420;   // 每周外卖、偶尔打车、奶茶
    if (budget >= 1800) return 120;   // 每月两三次外卖
    return 0;                          // 1200 档基本不出门吃饭
  }
  function monthlyBase(monthIndex) {
    var downgraded = typeof monthIndex === 'number' && state.near.gearSet && state.near.gearSet[monthIndex];
    var base = state.profile
      ? (downgraded ? profileFixedDowngraded() : profileFixed())
      : Math.round(state.budget * 0.55);
    if (typeof monthIndex !== 'number' || !state.profile) return base;
  base += 150;   // 打印、快递、水电、日用品补充
  base += lifestyleExtraFor(state.budget);   // 生活标准（外卖/聚餐/打车/会员）
  var __plan = yearIndex(monthIndex) >= 4 ? afterGradPlan() : null;
  if (state.near.flags && state.near.flags.cutMonth === monthIndex) base = Math.round(base * 0.85);   // 危机后砍开支
  if (__plan) {
    if (__plan.rent) base += __plan.rent;
    if (__plan.transit) base += __plan.transit;
    if (__plan.dorm) base += __plan.dorm;
    if (__plan.social) base += __plan.social;
    if (__plan.label === '备考') base = Math.min(base, 1050);   // 住家里，吃家里
  }
  var __cap = monthlyAllowance(monthIndex) - ((state.budget <= 1200 && !__plan) ? 30 : 80);   // 1200 档几乎月光
  if (base > __cap) base = __cap;   // 固定支出不超过生活费，避免一开局就负现金
    base = base - stockpileDiscount(monthIndex);
    if (base < 300) base = 300;
    var rnd = monthRng(monthIndex);
    var wave = 1 + (rnd() - 0.5) * 0.16;   // 0.92 ~ 1.08
    var out = Math.round(base * wave / 10) * 10;
    if (out > __cap) out = __cap;   // 波动后也不超过生活费
    return out;
  }

  /* ---------- 状态层：钱之外的四个维度 ---------- */

  var STAT_KEYS = ['study', 'social', 'exp', 'body'];
  var STAT_NAMES = { study: '学业', social: '社交', exp: '经历', body: '身体' };
  var STAT_MARKS = { study: '学', social: '社', exp: '历', body: '身' };

  function clampStat(v) { return Math.max(0, Math.min(10, Math.round(v * 10) / 10)); }

  function blankStats() { return { study: 3, social: 3, exp: 3, body: 5 }; }

  /** 进入某个月之前的状态快照（保证事件生成与回放确定）。 */
  /* ---------- 恋爱状态机 ---------- */

  /** 构建某月事件时看到的恋爱状态（当月之前的快照，保证不受本月决策影响）。 */
  function curRomance() {
    var n = state.near;
    if (n.buildingMonth != null && n.romanceSnap && n.romanceSnap[n.buildingMonth] !== undefined) {
      return n.romanceSnap[n.buildingMonth];
    }
    return n.romance;
  }

  function loveLog(monthIndex, text, kind) {
    var n = state.near;
    var parts = monthParts(monthIndex);
    (n.romanceLog || (n.romanceLog = [])).push({
      y: parts.year, m: parts.month, text: text, kind: kind || 'note', at: monthIndex
    });
  }

  /* ---------- 恋爱角色池（五个性别中性角色） ---------- */
  function romanceRoster() { return window.ROMANCE_CHARS || []; }
  function romanceCharById(id) {
    var all = romanceRoster();
    for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
    return null;
  }
  /** 按玩家轨迹挑一个还没遇到过的人；全遇过则返回 null。 */
  function pickRomanceChar(stats, rnd) {
    var all = romanceRoster();
    var n = state.near;
    var met = n.romanceMet || (n.romanceMet = {});
    var rest = all.filter(function (c) { return !met[c.id]; });
    if (!rest.length) return null;
    var s = stats || {};
    var top = 'study';
    if ((s.social || 0) > (s[top] || 0)) top = 'social';
    if ((s.exp || 0) > (s[top] || 0)) top = 'exp';
    var __fm = { library: ['study', 'library'], club: ['social', 'club'], parttime: ['parttime', 'budget'], travel: ['travel', 'exp'] };
    var want = (state.near.focus && __fm[state.near.focus]) ? __fm[state.near.focus].slice() : (top === 'study' ? ['study', 'library', 'exam'] : (top === 'social' ? ['social', 'club'] : ['travel', 'exp']));
    if (state.budget && state.budget <= 1500) want = want.concat(['parttime', 'budget']);
    var hit = rest.filter(function (c) { return (c.tags || []).some(function (t) { return want.indexOf(t) >= 0; }); })[0];
    if (hit) return hit;
    return rest[Math.floor((rnd ? rnd() : 0.5) * rest.length)];
  }
  /** 一次遇见给出 2 张候选卡：focus/属性决定优先序，随机只决定组合，不决定唯一对象。 */
  function pickRomanceCandidates(stats, rnd, count) {
    var all = romanceRoster();
    var n = state.near;
    var met = n.romanceMet || (n.romanceMet = {});
    var rest = all.filter(function (c) { return !met[c.id]; });
    if (!rest.length) return [];
    var s = stats || {};
    var top = 'study';
    if ((s.social || 0) > (s[top] || 0)) top = 'social';
    if ((s.exp || 0) > (s[top] || 0)) top = 'exp';
    var __fm = { library: ['study', 'library'], club: ['social', 'club'], parttime: ['parttime', 'budget'], travel: ['travel', 'exp'] };
    var want = (n.focus && __fm[n.focus]) ? __fm[n.focus].slice() : (top === 'study' ? ['study', 'library', 'exam'] : (top === 'social' ? ['social', 'club'] : ['travel', 'exp']));
    if (state.budget && state.budget <= 1500) want = want.concat(['parttime', 'budget']);
    var scored = rest.map(function (c, idx) {
      var sc = 0;
      (c.tags || []).forEach(function (t) { if (want.indexOf(t) >= 0) sc += 2; });
      if (n.focus === 'alone') sc -= 1;
      return { c: c, sc: sc, i: idx };
    });
    scored.sort(function (a, b) { return (b.sc - a.sc) || (a.i - b.i); });
    return scored.slice(0, count || 2).map(function (x) { return x.c; });
  }
  function moneyViewWord(v) {
    v = Number(v) || 0;
    return v <= 3 ? '偏省' : (v >= 7 ? '偏能花' : '均衡');
  }
  /** 对象性别：独立于玩家性别。male/female 指定；any 按角色稳定分配；none 一律 TA。 */
  function romancePartnerGender(charId) {
    var pref = state.partnerGender || 'any';
    if (pref === 'male' || pref === 'female' || pref === 'none') return pref;
    // 都可以：按角色池位置稳定分配，保证回放和分享链接里始终是同一个 TA
    var all = romanceRoster();
    for (var i = 0; i < all.length; i++) {
      if (all[i].id === charId) return i % 2 ? 'male' : 'female';
    }
    return 'none';
  }

  function applyLoveEffect(monthIndex, opt) {
    var n = state.near;
    var eff = opt.love || {};
    var parts = monthParts(monthIndex);
    var prev = n.romance || {};
    var base = {
      name: eff.name || prev.name || 'TA',
      charId: eff.charId || prev.charId || null,
      gender: prev.gender || romancePartnerGender(eff.charId || prev.charId),
      flags: prev.flags || {},
      gapBonus: prev.gapBonus || 0
    };
    var __newRel = eff.op === 'crush' && ((eff.charId && prev.charId && eff.charId !== prev.charId) || prev.stage === 'ended');
    if (__newRel) { base.gender = romancePartnerGender(eff.charId || prev.charId); base.flags = {}; base.gapBonus = 0; }
    if (eff.op === 'crush') {
      if (!n.romanceMet) n.romanceMet = {};
      if (eff.charId) n.romanceMet[eff.charId] = true;
      n.romance = Object.assign({}, base, {
        stage: 'crush', love: 3,
        since: monthIndex, metAt: monthIndex, month: parts.month, year: parts.year
      });
      loveLog(monthIndex, '遇见了' + n.romance.name + '，你们聊了很久', 'meet');
      n.memories.push({ text: '遇见了' + n.romance.name, y: parts.year, m: parts.month, heart: true });
    } else if (eff.op === 'start') {
      n.romance = Object.assign({}, base, {
        stage: 'dating', love: eff.love || 6,
        since: monthIndex, metAt: prev.since != null ? prev.since : monthIndex,
        month: parts.month, year: parts.year
      });
      loveLog(monthIndex, '你和' + n.romance.name + '在一起了', 'start');
      n.memories.push({ text: '和' + n.romance.name + '在一起', y: parts.year, m: parts.month, heart: true });
    } else if (eff.op === 'end') {
      if (n.romance) {
        loveLog(monthIndex, eff.reason || ('你和' + n.romance.name + '分开了'), 'end');
        stopLoveRecurring();
        if (state.near.joint > 0) { var __mine = Math.floor(state.near.joint / 2); state.near.money = (state.near.money || 0) + Math.floor(__mine / 2); state.near.cash += __mine - Math.floor(__mine / 2); state.near.joint = 0; }   // 共同账户：拿回你的一半
        n.lastEx = { name: n.romance.name, charId: n.romance.charId || null, gender: n.romance.gender || 'none', endedAt: monthIndex };
        n.romance = Object.assign({}, n.romance, {
          stage: 'ended', love: 0,
          endedAt: monthIndex, endedMonth: parts.month, endedYear: parts.year
        });
        n.memories.push({ text: '和' + n.romance.name + '分开', y: parts.year, m: parts.month });
      }
    } else if (eff.op === 'none') {
      loveLog(monthIndex, eff.text || '有些话最后没说出口', 'near');
      if (n.romance && n.romance.stage === 'crush') {
        n.slowId = n.romance.charId || n.slowId || null;
        n.romance = null;
      }
    } else if (eff.op === 'love') {
      if (n.romance && n.romance.stage === 'dating') {
        n.romance.love = Math.max(0, Math.min(10, n.romance.love + (eff.n || 0)));
      }
    }
  }

    /* ---------- 成就系统：计数 / 存档 / 判定 / 弹窗 ---------- */

  var PROGRESS_KEY = 'oyl.progress.v1';

  var progress = (function () {
    var empty = { achievements: {}, endings: {}, games: 0, flags: {} };
    try {
      var raw = window.localStorage && localStorage.getItem(PROGRESS_KEY);
      if (!raw) return empty;
      var p = JSON.parse(raw);
      if (!p || typeof p !== 'object') return empty;
      p.achievements = p.achievements || {};
      p.endings = p.endings || {};
      p.flags = p.flags || {};
      p.games = p.games || 0;
      return p;
    } catch (e) { return empty; }
  })();

  function saveProgress() {
    try { if (window.localStorage) localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress)); } catch (e) { }
  }

  /** 每推进一个月就更新一次计数器（回放时重建，结果确定）。 */
  function updateCounters(monthIndex, d) {
    var n = state.near;
    var c = n.counters;
    if (!c) return;
    var before = (n.statsAtMonth && n.statsAtMonth[monthIndex]) || n.stats;
    var after = n.stats;

    c.months = monthIndex + 1;
    if (d && d.auto) c.auto++; else if (d) c.manual++;

    if (after.study > before.study + 0.001) {
      c.studyUp++;
      if (c.studyUp > c.studyUpMax) c.studyUpMax = c.studyUp;
    } else { c.studyUp = 0; }

    if (after.body < before.body - 0.001) {
      c.bodyDown++;
      if (c.bodyDown > c.bodyDownMax) c.bodyDownMax = c.bodyDown;
    } else { c.bodyDown = 0; }
    if (after.body < c.bodyMin) c.bodyMin = after.body;

    var spend = eventCostFor(monthIndex, d) + accidentCostFor(monthIndex);
    if (spend > c.maxMonthSpend) c.maxMonthSpend = spend;
    if (spend <= 0) {
      c.noBuy++;
      if (c.noBuy > c.noBuyMax) c.noBuyMax = c.noBuy;
    } else { c.noBuy = 0; }

    if (n.cash < 100) {
      c.broke++;
      if (c.broke > c.brokeMax) c.brokeMax = c.broke;
    } else { c.broke = 0; }

    if (d && d.gearChoice === 'downgrade') {
      if (c.prevGear) c.gearBackToBack++;
      c.prevGear = true;
      if (after.body >= before.body - 0.001 && after.social >= before.social - 0.001) c.gearCalm++;
    } else { c.prevGear = false; }

    var ev = eventFor(monthIndex);
    var hadPaid = ev && (ev.options || []).some(function (o) { return (o.cost || 0) > 0; });
    if (hadPaid && spend <= 0) {
      c.frugal++;
      if (c.frugal > c.frugalMax) c.frugalMax = c.frugal;
    } else { c.frugal = 0; }

    if (n.romance && n.romance.stage === 'dating') {
      if (c.loveBaseStudy == null) c.loveBaseStudy = after.study;
      var dropLove = c.loveBaseStudy - after.study;
      if (dropLove > c.loveStudyDrop) c.loveStudyDrop = dropLove;
    } else { c.loveBaseStudy = null; }
  }

  /** 组装成就判定上下文。 */
  var __shareCount = 0;   // 本次会话内点分享的次数（不参与回放）

  function achContext() {
    var n = state.near;
    var keys = {};
    Object.keys(n.decisions || {}).forEach(function (k) {
      var ev = eventFor(Number(k));
      if (ev) keys[k] = ev.key;
    });
    function chosen(evKey, choiceKey) {
      return Object.keys(n.decisions || {}).some(function (k) {
        return keys[k] === evKey && n.decisions[k].eventChoice === choiceKey;
      });
    }
    function chosenAt(evKey, choiceKey) {
      var hit = -1;
      Object.keys(n.decisions || {}).forEach(function (k) {
        if (keys[k] === evKey && n.decisions[k].eventChoice === choiceKey) hit = Number(k);
      });
      return hit;
    }
    function chosenCount(evKey, choiceKey) {
      return Object.keys(n.decisions || {}).filter(function (k) {
        return keys[k] === evKey && n.decisions[k].eventChoice === choiceKey;
      }).length;
    }
    function accidentCount(optKey) {
      return Object.keys(n.decisions || {}).filter(function (k) {
        return n.decisions[k].accidentChoice === optKey;
      }).length;
    }

    var evList = n.events || [];
    var trips = evList.filter(function (e) { return /^去了/.test(String(e.t || '')); });
    var places = {};
    trips.forEach(function (e) { places[String(e.t).slice(2)] = 1; });
    var concerts = evList.filter(function (e) { return /^看了/.test(String(e.t || '')); });
    var accidents = evList.filter(function (e) { return e.accident; });
    var byYear = {};
    accidents.forEach(function (e) { byYear[e.y] = (byYear[e.y] || 0) + 1; });
    var accidentsInYear = Object.keys(byYear).reduce(function (m, k) { return Math.max(m, byYear[k]); }, 0);
    var tripsByYear = {};
    trips.forEach(function (e) { tripsByYear[e.y] = (tripsByYear[e.y] || 0) + 1; });
    var tripsMaxInYear = Object.keys(tripsByYear).reduce(function (m, k) { return Math.max(m, tripsByYear[k]); }, 0);
    var entKeys = {
      summer: 1, concert: 1, qingming: 1, labour: 1, autumn: 1, hiking: 1, museum: 1,
      double11: 1, newyear: 1, meet: 1, dating: 1, 'love-friction': 1, 'love-distance': 1, 'love-graduation': 1
    };
    var entTotal = evList.filter(function (e) { return entKeys[e.special]; })
      .reduce(function (s, e) { return s + Math.abs(e.amt || 0); }, 0);
    var stockFirst = chosenAt('double11', 'stockpile');

    return {
      n: n,
      stats: n.stats || blankStats(),
      pockets: { money: n.money, skill: n.skill, memory: n.memory, relation: n.relation, freedom: n.freedom },
      total: nearPocketTotal(),
      cash: n.cash,
      relations: n.relations || {},
      relTotal: relTotalOf(n.relations),
      relMax: relMaxOf(n.relations),
      romance: n.romance,
      romanceLog: n.romanceLog || [],
      flags: n.flags || {},
      decisions: n.decisions || {},
      events: evList,
      counters: n.counters || {},
      endingId: n.currentEndingId || null,
      unlockedEndings: progress.endings,
      games: progress.games,
      budget: state.budget,
      gearCount: gearDowngradeCount(),
      chosen: chosen,
      chosenAt: chosenAt,
      chosenCount: chosenCount,
      accidentCount: accidentCount,
      nearCount: function () {
        return (n.romanceLog || []).filter(function (x) { return x.kind === 'near'; }).length;
      },
      trips: trips.length,
      tripsMaxInYear: tripsMaxInYear,
      places: Object.keys(places).length,
      concerts: concerts.length,
      accidents: accidents.length,
      accidentsInYear: accidentsInYear,
    friends: n.friends || {},
    favors: n.favors || [],
    missed: n.missed || [],
    loveSpent: n.loveSpent || 0,
    challenge: state.challenge || null,
    challengeScore: state.challenge ? challengeScore().total : 0,
    installments: n.installments || [],
    debt: n.debt || { family: 0, friend: 0, online: 0 },
    slider: state.slider,
    shareCount: __shareCount,
      entTotal: entTotal,
      stockpile: chosenCount('double11', 'stockpile'),
      stockLate: stockFirst >= 36 ? 1 : 0,
      fails: evList.filter(function (e) { return e.accident && e.t === '挂科重修'; }).length,
      illness: evList.filter(function (e) { return e.accident && e.t === '生病住院'; }).length,
      phone: evList.filter(function (e) { return e.accident && e.t === '手机被偷'; }).length,
      fakeTicket: evList.filter(function (e) { return /假票/.test(String(e.t || '')); }).length,
      innerTier: evList.filter(function (e) { return /内场/.test(String(e.note || '')); }).length,
      ledGroups: chosenCount('assignment', 'lead'),
      endure: accidentCount('endure')
    };
  }

  var toastQueue = [];
  var toastBusy = false;
  var RARITY_LABEL = { 1: '★', 2: '★★', 3: '★★★' };

  function playAchSound(rarity) {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      var ctxA = playAchSound._ctx || (playAchSound._ctx = new AC());
      var now = ctxA.currentTime;
      var freq = rarity >= 3 ? 880 : (rarity === 2 ? 660 : 520);
      for (var i = 0; i < 2; i++) {
        if (rarity === 1 && i === 1) break;
        var off = i * 0.09;
        var o = ctxA.createOscillator();
        var g = ctxA.createGain();
        o.type = 'sine';
        o.frequency.value = freq * (i === 1 ? 1.5 : 1);
        g.gain.setValueAtTime(0.0001, now + off);
        g.gain.exponentialRampToValueAtTime(0.09, now + off + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + off + 0.22);
        o.connect(g); g.connect(ctxA.destination);
        o.start(now + off); o.stop(now + off + 0.26);
      }
      if (navigator.vibrate) navigator.vibrate(rarity >= 3 ? [18, 40, 18] : (rarity === 2 ? 18 : 0));
    } catch (e) { }
  }

  function showNextToast() {
    if (state.fast && state.fast.on) { toastQueue.length = 0; return; }
    if (toastBusy) return;
    var a = toastQueue.shift();
    if (!a) return;
    var host = $('#achHost');
    if (!host) return;
    toastBusy = true;
    var el = document.createElement('div');
    el.className = 'ach-toast r' + a.rarity;
    el.innerHTML = '<span class="ach-stars">' + (RARITY_LABEL[a.rarity] || '★') + '</span>' +
      '<div class="ach-body"><p class="ach-kicker">成就达成</p>' +
      '<p class="ach-name">' + a.name + '</p>' +
      '<p class="ach-desc">' + a.desc + '</p></div>';
    host.appendChild(el);
    requestAnimationFrame(function () { el.classList.add('is-in'); });
    playAchSound(a.rarity);
    setTimeout(function () {
      el.classList.remove('is-in');
      el.classList.add('is-out');
      setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
        toastBusy = false;
        showNextToast();
      }, 320);
    }, 2400);
  }

  function unlockAchievement(a) {
    if (progress.achievements[a.id]) return false;
    progress.achievements[a.id] = Date.now();
    saveProgress();
    toastQueue.push(a);
    showNextToast();
    return true;
  }

  /** 检查并解锁新成就。 */
  var __achSig = null;

  function checkAchievements() {
    var list = window.ACHIEVEMENTS || [];
    if (!list.length) return 0;
    var n0 = state.near;
    var sig = [state.slider,
      n0.decisions ? Object.keys(n0.decisions).length : 0,
      nearPocketTotal(), n0.cash,
      n0.stats.study, n0.stats.social, n0.stats.exp, n0.stats.body,
      n0.romance ? n0.romance.stage + ':' + n0.romance.love : '-',
      n0.currentEndingId || '-',
      Object.keys(progress.achievements).length].join('|');
    if (sig === __achSig) return 0;
    __achSig = sig;
    var c = null;
    var got = 0;
    for (var i = 0; i < list.length; i++) {
      var a = list[i];
      if (progress.achievements[a.id]) continue;
      if (!c) c = achContext();
      var ok = false;
      try { ok = !!a.check(c); } catch (e) { ok = false; }
      if (ok && unlockAchievement(a)) got++;
    }
    return got;
  }

  function unlockEnding(id) {
    if (!id) return false;
    if (progress.endings[id]) return false;
    progress.endings[id] = Date.now();
    saveProgress();
    return true;
  }

  /* ---------- 人生档案（成就墙 + 结局图鉴） ---------- */

  var codexTab = 'ach';

  function renderCodex() {
    var body = $('#codexBody');
    if (!body) return;
    var list = window.ACHIEVEMENTS || [];
    var got = Object.keys(progress.achievements || {}).length;
    var endList = window.ENDINGS_CATALOG || [];
    var gotEnd = Object.keys(progress.endings || {}).length;

    var ac = $('#achCount'); if (ac) ac.textContent = got + '/' + list.length;
    var ec = $('#endCount'); if (ec) ec.textContent = gotEnd + '/' + endList.length;

    if (codexTab === 'ach') {
      var cats = {};
      list.forEach(function (a) {
        (cats[a.cat] = cats[a.cat] || []).push(a);
      });
      var html = '<p class="codex-lead">已解锁 <b>' + got + '</b> / ' + list.length +
        '　（★ 铜 ' + list.filter(function (x) { return x.rarity === 1; }).length +
        ' · ★★ 银 ' + list.filter(function (x) { return x.rarity === 2; }).length +
        ' · ★★★ 金 ' + list.filter(function (x) { return x.rarity === 3; }).length + '）</p>';
      Object.keys(cats).forEach(function (cat) {
        html += '<p class="codex-cat">' + cat + '</p><div class="codex-grid">';
        cats[cat].forEach(function (a) {
          var on = !!progress.achievements[a.id];
          var hideName = a.hidden && !on;
          html += '<div class="ach-cell r' + a.rarity + (on ? ' is-on' : '') + '">' +
            '<span class="ach-cell-stars">' + (RARITY_LABEL[a.rarity] || '★') + '</span>' +
            '<p class="ach-cell-name">' + (hideName ? '???' : a.name) + '</p>' +
            '<p class="ach-cell-desc">' + (hideName ? '隐藏成就' : a.desc) + '</p>' +
            '</div>';
        });
        html += '</div>';
      });
      body.innerHTML = html;
    } else {
      var eh = '<p class="codex-lead">已解锁 <b>' + gotEnd + '</b> / ' + endList.length + '</p><div class="codex-grid codex-grid-end">';
      endList.forEach(function (e) {
        var on = !!progress.endings[e.id];
        eh += '<div class="end-cell' + (on ? ' is-on' : '') + '">' +
          '<p class="end-cell-name">' + (on ? e.name : '未解锁') + '</p>' +
          '<p class="end-cell-desc">' + (on ? '已见过这一年的人生' : e.hint) + '</p>' +
          '</div>';
      });
      eh += '</div>';
      body.innerHTML = eh;
    }
  }

  function openCodex(tab) {
    codexTab = tab || 'ach';
    var el = $('#codex');
    if (!el) return;
    el.hidden = false;
    document.body.classList.add('codex-open');
    $$('.codex-tab').forEach(function (b) {
      b.classList.toggle('is-on', b.getAttribute('data-tab') === codexTab);
    });
    renderCodex();
    var closeBtn = $('#codexClose');
    if (closeBtn) closeBtn.focus();
  }

  function closeCodex() {
    var el = $('#codex');
    if (!el) return;
    el.hidden = true;
    document.body.classList.remove('codex-open');
  }

  function bindCodex() {
    var cb = $('#codexBtn');
    if (cb) cb.addEventListener('click', function (e) { e.preventDefault(); openCodex('ach'); });
    var eb = $('#endingCodexBtn');
    if (eb) eb.addEventListener('click', function (e) { e.preventDefault(); openCodex('end'); });
    $$('.codex-tab').forEach(function (b) {
      b.addEventListener('click', function () {
        codexTab = b.getAttribute('data-tab');
        $$('.codex-tab').forEach(function (x) { x.classList.toggle('is-on', x === b); });
        renderCodex();
      });
    });
    var closeBtn = $('#codexClose');
    if (closeBtn) closeBtn.addEventListener('click', closeCodex);
    var overlay = $('#codex');
    if (overlay) overlay.addEventListener('click', function (e) { if (e.target === overlay) closeCodex(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeCodex(); });
    var reset = $('#codexReset');
    if (reset) reset.addEventListener('click', function () {
      if (!window.confirm('清空所有成就与图鉴记录？这不会影响正在进行的这一局。')) return;
      progress = { achievements: {}, endings: {}, games: 0, flags: {} };
      saveProgress();
      renderCodex();
    });
  }



  /* ---------- 支出由谁出：预览 / 常驻口袋条 / 应急金确认 ---------- */

  function payPartsText(plan) {
    var segs = [];
    if (plan.cash > 0) segs.push('现金 ' + fmtMoney(plan.cash));
    Object.keys(plan.pockets).forEach(function (k) {
      segs.push((POCKET_LABEL[k] || k) + ' ' + fmtMoney(plan.pockets[k]));
    });
    if (plan.freedom > 0) segs.push('应急备用金 ' + fmtMoney(plan.freedom));
    return segs.join(' + ');
  }

  /** 选项下方的小字：现金不够时说明会从哪些口袋出。 */
  function payHintFor(o) {
    var cost = (o && o.cost) || 0;
    if (!cost) return '';
    var plan = planSpend(cost, o.pocket);
    if (plan.cash >= cost) return '';
    var txt = '现金不够：' + payPartsText(plan);
    if (plan.short > 0) txt += ' · 还差 ' + fmtMoney(plan.short) + '（超支）';
    return '<small class="pay-hint">' + txt + '</small>';
  }

  var pocketsPrev = null;

  /** 常驻显示：现金 + 五个口袋，金额变化时闪一下。 */
  var POCKETS_META = [
    { k: 'cash', label: '现金', cls: 'cash' },
    { k: 'money', label: '钱袋', cls: 'money' },
    { k: 'skill', label: '能力', cls: 'skill' },
    { k: 'memory', label: '经历', cls: 'memory' },
    { k: 'relation', label: '关系', cls: 'relation' },
    { k: 'freedom', label: '应急', cls: 'freedom' }
  ];

  /** 常驻显示：现金 + 五个口袋，金额滚动 + 变化闪烁。 */
  function renderFriendCard() {
    var host = $('#friendCard');
    if (!host) return;
    var ids = ['xl', 'az', 'xw'];
    var html = '<p class="fc-title">宿舍 · 三个人</p>';
    var any = false;
    ids.forEach(function (id) {
      var info = CHARS[id];
      var c = state.near.chars && state.near.chars[id];
      if (!info) return;
      any = true;
      var last = c && c.log && c.log.length ? c.log[c.log.length - 1].text : '';
      html += '<div class="fc-item">' +
        '<p class="fc-name">' + charName(id) + ' <span class="fc-role">' + info.traits + '</span></p>' +
        '<p class="fc-row">亲近 <b>' + (c ? Math.round(c.closeness * 10) / 10 : 2) + '</b> · 信任 <b>' + (c ? Math.round(c.trust * 10) / 10 : 1) + '</b> · ' + (c ? charTier(c) : '点头之交') + '</p>' +
        (last ? '<p class="fc-last">最近：' + last + '</p>' : '') +
        '</div>';
    });
    host.hidden = !any;
    host.innerHTML = html;
  }

  function renderPocketsLive() {
    var host = $('#pocketsLive');
    if (!host) return;
    var n = state.near;
    var values = {
      cash: Math.round(n.cash), money: Math.round(n.money), skill: Math.round(n.skill),
      memory: Math.round(n.memory), relation: Math.round(n.relation), freedom: Math.round(n.freedom)
    };

    // 首次构建
    if (!host.__built) {
      host.innerHTML = POCKETS_META.map(function (m) {
        return '<span class="pk ' + m.cls + '"><em>' + m.label + '</em><b data-pk="' + m.k + '">—</b></span>';
      }).join('');
      host.__built = true;
    }

    var prev = host.__prev || {};
    POCKETS_META.forEach(function (m) {
      var cell = host.querySelector('[data-pk="' + m.k + '"]');
      if (!cell) return;
      var to = values[m.k];
      var old = prev[m.k];
      animateNumber(cell, to);
      if (old != null && old !== to) {
        var pk = cell.parentNode;
        pk.classList.remove('is-up', 'is-down');
        void pk.offsetWidth;                    // 强制重启动画
        pk.classList.add(to > old ? 'is-up' : 'is-down');
      }
    });
    host.__prev = values;
  }

  /** 通用确认：复用应急金那块面板。 */
  /** 借钱来源选择：家里 / 朋友 / 网贷 / 算了。 */
  function askBorrow(plan, onPick) {
    var olds = document.querySelectorAll('.pay-confirm:not(#payConfirm)');
    for (var oi = 0; oi < olds.length; oi++) { if (olds[oi].parentNode) olds[oi].parentNode.removeChild(olds[oi]); }
    var host = document.createElement('div');
    host.className = 'pay-confirm';
    host.setAttribute('role', 'dialog');
    host.setAttribute('aria-modal', 'true');
    host.setAttribute('aria-label', '钱不够了，选择借钱来源');
    var d = state.near.debt || { family: 0, friend: 0, online: 0 };
    function room(k) { return k === 'friend' ? Math.max(0, Math.min(debtLimitFor('friend'), maxFriendTrust() * 500) - (d[k] || 0)) : Math.max(0, debtLimitFor(k) - (d[k] || 0)); }
    var rF = room('family'), rFr = room('friend'), rO = room('online');
    var canBorrow = (rF + rFr + rO) > 0;
    var html;
    if (!canBorrow) {
      var ruleText = (state.challenge === 'survive') ? '这是「1200 生存」挑战：本局不能借钱。' : '能借的地方都借满了，这次买不起。';
      html = '<div class="pay-confirm-panel">' +
        '<p class="pay-confirm-kicker">钱不够了</p>' +
        '<p class="pay-confirm-text">还差 <b>' + fmtMoney(plan.short) + '</b>。</p>' +
        '<p class="pay-confirm-note">' + ruleText + '</p>' +
        '<div class="pay-confirm-actions"><button class="btn" data-b="cancel">买不起，这次就算了</button></div></div>';
    } else {
      html = '<div class="pay-confirm-panel">' +
        '<p class="pay-confirm-kicker">钱不够了</p>' +
        '<p class="pay-confirm-text">还差 <b>' + fmtMoney(plan.short) + '</b>，只能借。</p>' +
        '<p class="pay-confirm-note">网贷每月 2% 利息；若当月现金 &lt; 200，再加收 5% 逾期（合计约 7%/月）。借家里的不用利息，但会被记住。</p>' +
        '<div class="pay-confirm-actions" style="flex-wrap:wrap">' +
        '<button class="btn" data-b="family">找家里（可借 ' + fmtMoney(rF) + '）</button>' +
        '<button class="btn" data-b="friend">找朋友（可借 ' + fmtMoney(rFr) + '）</button>' +
        '<button class="btn btn-ghost" data-b="online">网贷（可借 ' + fmtMoney(rO) + '）</button>' +
        '<button class="btn btn-ghost" data-b="cancel">算了，不买了</button>' +
        '</div></div>';
    }
    host.innerHTML = html;
    document.body.appendChild(host);
    function done(v) { document.removeEventListener('keydown', onKey); if (host.parentNode) host.parentNode.removeChild(host); onPick(v); }
    function onKey(e) { if (e.key === 'Escape') { e.preventDefault(); done('cancel'); } }
    host.addEventListener('click', function (e) {
      var b = e.target.closest('[data-b]');
      if (b) done(b.getAttribute('data-b'));
    });
    document.addEventListener('keydown', onKey);
    var fb = host.querySelector('[data-b="cancel"]') || host.querySelector('button');
    if (fb) fb.focus();
  }


  function askConfirmText(html, onYes) {
    var el = $('#payConfirm');
    if (!el) { onYes(); return; }
    var txt = $('#payConfirmText');
    if (txt) txt.innerHTML = html;
    el.hidden = false;
    var yes = $('#payConfirmYes');
    var no = $('#payConfirmNo');
    function cleanup() {
      el.hidden = true;
      yes.removeEventListener("click", onYesFn);
      no.removeEventListener("click", onNoFn);
    }
    function onYesFn() { cleanup(); onYes(); }
    function onNoFn() { cleanup(); }
    yes.addEventListener("click", onYesFn);
    no.addEventListener("click", onNoFn);
    if (no) no.focus();
  }

  /** 动用应急备用金前的确认。 */
  function askPayConfirm(plan, onYes) {
    var el = $('#payConfirm');
    if (!el) { onYes(); return; }
    var txt = $('#payConfirmText');
    if (txt) {
      txt.innerHTML = '这笔支出需要动用应急备用金 <b>' + fmtMoney(plan.freedom) + '</b>。' +
        '<br><span class="pc-detail">' + payPartsText(plan) + '</span>';
    }
    el.hidden = false;
    var yes = $('#payConfirmYes');
    var no = $('#payConfirmNo');
    function cleanup() {
      el.hidden = true;
      yes.removeEventListener('click', onYesFn);
      no.removeEventListener('click', onNoFn);
    }
    function onYesFn() { cleanup(); onYes(); }
    function onNoFn() { cleanup(); }
    yes.addEventListener('click', onYesFn);
    no.addEventListener('click', onNoFn);
    if (no) no.focus();
  }

  function relMaxOf(relations) {
    var vals = Object.keys(relations || {}).map(function (k) { return relations[k]; });
    return vals.length ? Math.max.apply(null, vals) : 0;
  }

  function relTotalOf(relations) {
    var vals = Object.keys(relations || {}).map(function (k) { return relations[k]; });
    return vals.reduce(function (a, b) { return a + b; }, 0);
  }

  function statsBefore(monthIndex) {
    var n = state.near;
    if (n.statsAtMonth && n.statsAtMonth[monthIndex]) return n.statsAtMonth[monthIndex];
    return n.stats || blankStats();
  }

  function addStats(delta) {
    if (!delta) return;
    var n = state.near;
    STAT_KEYS.forEach(function (k) {
      if (typeof delta[k] === 'number') n.stats[k] = clampStat(n.stats[k] + delta[k]);
    });
  }

  /** 去年"囤货"带来的固定支出减免（连续 4 个月）。 */
  function stockpileDiscount(monthIndex) {
    var total = 0;
    for (var k = 1; k <= 4; k++) {
      var d = state.near.decisions[monthIndex - k];
      if (d && d.eventChoice === 'stockpile') total += 60;
    }
    return Math.min(total, 240);
  }

  /* ---------- 事件池 ---------- */

  /** 选项分三类：省钱 / 投资 / 关系。用于标签展示。 */
  var OPT_TAGS = { save: '省钱', invest: '投资', relate: '关系' };

  // 学年方案：定一次，之后每月自动按它分配闲钱
  var PLANS = [
    { key: 'frugal', name: '省吃俭用', icon: '存', desc: '一半存起来，剩下的紧着花', split: { money: 0.5, skill: 0.2, memory: 0.1, relation: 0.1, freedom: 0.1 } },
    { key: 'balanced', name: '平衡', icon: '衡', desc: '存一些，也留一点给生活', split: { money: 0.3, skill: 0.2, memory: 0.25, relation: 0.15, freedom: 0.1 } },
    { key: 'experience', name: '活在当下', icon: '历', desc: '多去一些地方，少存一点', split: { money: 0.1, skill: 0.1, memory: 0.45, relation: 0.25, freedom: 0.1 } },
    { key: 'growth', name: '自我投资', icon: '学', desc: '把钱花在能力和证书上', split: { money: 0.2, skill: 0.45, memory: 0.15, relation: 0.1, freedom: 0.1 } }
  ];

  // 每月决策选项：玩家把一个月的闲钱分配到这里
  var DECISIONS = [
    { key: 'money', label: '存起来', icon: '存', note: '放进钱袋，等复利', pocket: 'money' },
    { key: 'skill', label: '买书 / 报课', icon: '学', note: '考级、考研资料、技能课', pocket: 'skill' },
    { key: 'memory', label: '攒旅行基金', icon: '历', note: '为一次出发攒钱', pocket: 'memory' },
    { key: 'relation', label: '请客 / 顾家', icon: '人', note: '室友聚会、给家里买点', pocket: 'relation' },
    { key: 'freedom', label: '留作应急', icon: '备', note: '应付突然的一天', pocket: 'freedom' }
  ];

  /* ---------- 事件数据 ---------- */

  // 演唱会歌手池：热度决定抢票成功率，票价分档
  var ARTISTS = [
    { name: '周杰伦', hot: 0.86, tiers: [{ zone: '内场', price: 2000 }, { zone: '看台', price: 1000 }, { zone: '山顶', price: 600 }] },
    { name: '陈奕迅', hot: 0.82, tiers: [{ zone: '内场', price: 1580 }, { zone: '看台', price: 780 }, { zone: '山顶', price: 480 }] },
    { name: '五月天', hot: 0.72, tiers: [{ zone: '内场', price: 1280 }, { zone: '看台', price: 680 }, { zone: '山顶', price: 380 }] },
    { name: '薛之谦', hot: 0.66, tiers: [{ zone: '内场', price: 1180 }, { zone: '看台', price: 580 }, { zone: '山顶', price: 320 }] },
    { name: '南京本地乐队', hot: 0.22, tiers: [{ zone: 'Livehouse', price: 150 }] },
    { name: '校园十佳歌手', hot: 0.05, tiers: [{ zone: '学校礼堂', price: 0 }] }
  ];

  // 朋友：有名字、生日、关系值
  var FRIENDS = [
    { name: '小林', role: '室友', birthday: 3, base: 2, charId: 'xl' },
    { name: '阿哲', role: '室友', birthday: 10, base: 2, charId: 'az' },
    { name: '小张', role: '社团', birthday: 12, base: 1 },
    { name: '小郑', role: '高中同学', birthday: 5, base: 1 }
  ];

  /** 舍友跟着玩家性别走（宿舍本来就是同性）；其它朋友有固定性别。 */
  function friendGender(f) {
    if (!f) return 'none';
    if (f.role === '室友') return state.gender === 'female' ? 'female' : (state.gender === 'male' ? 'male' : 'none');
    return f.gender || 'none';
  }

  function friendPronoun(f) {
    var g = friendGender(f);
    return g === 'female' ? '她' : (g === 'male' ? '他' : 'TA');
  }

  /** 宿管怎么称呼：男寝是"大爷"，女寝是"阿姨"。 */
  function dormKeeper() {
    return state.gender === 'female' ? '宿管阿姨' : (state.gender === 'male' ? '宿管大爷' : '宿管');
  }

  /** 把事件文本里的"他"换成对应人称。 */

  /* ---------- 舍友名字（跟随玩家性别） ---------- */
  var CHAR_NAMES = {
    xl: { m: '小陈', f: '小陶' },   // 学霸（原“小王”会与 xw 的占位符冲突）
    az: { m: '小宋', f: '小徐' },   // 本地人
    xw: { m: '小郭', f: '小杨' }    // 内敛
  };

  /** 按性别选词：男生用 m，女生用 f。 */
  function genderWord(m, f) {
    return state.gender === 'female' ? f : m;
  }

  function charName(id) {
    var pair = CHAR_NAMES[id];
    if (!pair) return '室友';
    return state.gender === 'female' ? pair.f : pair.m;
  }

  /** 把旧占位名（小林/阿哲/小王）替换成按性别选定的名字。 */
  function localizeNames(s) {
    if (!s) return s;
    return String(s)
      .split('小林').join(charName('xl'))
      .split('阿哲').join(charName('az'))
      .split('小王').join(charName('xw'));
  }

  function localizeFriendText(ev) {
    if (!ev) return ev;
    var f = ev.friend || ((ev.charId || /^xw-/.test(ev.key || '')) ? { role: '室友' } : null);
    var p = f ? friendPronoun(f) : '他';
    function fix(s) {
      if (!s) return s;
      return localizeNames(p === '他' ? String(s) : String(s).replace(/他/g, p));
    }
    ev.title = fix(ev.title);
    ev.tag = fix(ev.tag);
    ev.text = fix(ev.text);
    (ev.options || []).forEach(function (o) {
      if (o.sub) o.sub = fix(o.sub);
      if (o.memory) o.memory = fix(o.memory);
      if (o.label) o.label = fix(o.label);
    });
    return ev;
  }

  // 旅行目的地池（南京出发，真实价格）
  var TRAVEL_POOL = [
    // 周边（大一就能去）
    { key: 'nanjing-out', name: '紫金山与玄武湖', cost: 120, theme: 'near', minYear: 1,
      desc: '地铁 10 + 紫金山免费 + 山顶面 30 + 玄武湖 40', memo: '在紫金山上看了日落' },
    { key: 'yangzhou', name: '扬州', cost: 400, theme: 'near', minYear: 1,
      desc: '高铁 70×2 + 青旅 60 + 瘦西湖学生票 50 + 吃 120', memo: '在扬州吃了三顿早茶' },
    { key: 'suzhou', name: '苏州', cost: 350, theme: 'near', minYear: 1,
      desc: '高铁 60×2 + 青旅 80 + 园林学生票 60 + 吃 150', memo: '在苏州的园林里坐了一下午' },
    { key: 'huangshan', name: '黄山', cost: 800, theme: 'nature', minYear: 1,
      desc: '高铁 260×2 + 青旅 2 晚 120 + 学生票 95 + 吃 200', memo: '在黄山冻到半夜起来看星星' },

    // 近邻（大二起）
    { key: 'qingdao', name: '青岛', cost: 1200, theme: 'sea', minYear: 2,
      desc: '高铁 600×2 + 青旅 3 晚 200 + 吃 250 + 市内', memo: '在青岛的海边坐到天黑' },
    { key: 'xiamen', name: '厦门', cost: 1500, theme: 'sea', minYear: 2,
      desc: '高铁 700×2 + 青旅 3 晚 240 + 鼓浪屿 100 + 吃 260', memo: '在鼓浪屿的小巷里迷了路' },
    { key: 'chongqing', name: '重庆', cost: 1300, theme: 'city', minYear: 2,
      desc: '高铁 640×2 + 青旅 3 晚 180 + 吃 260 + 索道 40', memo: '在重庆爬了三天坡' },
    { key: 'xian', name: '西安', cost: 1600, theme: 'city', minYear: 2,
      desc: '高铁 550×2 + 青旅 3 晚 180 + 兵马俑学生票 60 + 吃 240', memo: '在西安城墙上看了一整圈日落' },

    // 远行（大三起）
    { key: 'chengdu', name: '成都', cost: 1900, theme: 'city', minYear: 3,
      desc: '高铁 679×2 + 青旅 3 晚 180 + 熊猫基地学生票 27 + 吃 280', memo: '在成都吃了三天火锅' },
    { key: 'qinghai', name: '青海湖', cost: 2200, theme: 'nature', minYear: 3,
      desc: '机票 900×2 + 拼车 300 + 住 260 + 吃 200', memo: '在青海湖边看了一整片星空' },
    { key: 'sanya', name: '三亚', cost: 2400, theme: 'sea', minYear: 3,
      desc: '机票往返 1,500 + 青旅 4 晚 280 + 玩海 150 + 吃 400', memo: '在三亚的海里泡了一个下午' },
    { key: 'dunhuang', name: '敦煌', cost: 2600, theme: 'nature', minYear: 3,
      desc: '机票 1,100×2 + 住 300 + 莫高窟学生票 100 + 拼车 200', memo: '在敦煌的沙漠里看了一次日落' },

    { key: 'home', name: '哪也不去', cost: 0, theme: 'home', minYear: 1, desc: '钱留着，暑假在家', memo: '暑假留在家里' }
  ];

  // 主题决定这趟旅行回来你会变成什么样
  var TRAVEL_THEME = {
    near: { label: '周边', st: { exp: 1, body: 0.3 } },
    nature: { label: '山川', st: { exp: 1.5, body: 0.8 } },
    sea: { label: '海边', st: { exp: 1.5, body: 0.6, social: 0.3 } },
    city: { label: '城市', st: { exp: 1.5, social: 0.6 } },
    home: { label: '留在家里', st: {} }
  };

  // 同行者：影响花费与相遇概率
  var COMPANIONS = [
    { key: 'solo', name: '一个人', factor: 1.0, desc: '自由，也孤单', romance: 0.16 },
    { key: 'roommate', name: '和室友', factor: 0.85, desc: '住宿 AA，可能吵架', romance: 0.05 },
    { key: 'club', name: '和社团朋友', factor: 0.92, desc: '热闹，行程更满', romance: 0.08 }
  ];

  // 特殊日子：真实校历 + 真实价格（2026-11 校准）
  // kind: 'ask' = 花/不花；'gain' = 自动进账；'info' = 只提示
  var SPECIAL_DAYS = [
    { month: 1, key: 'winter-home', kind: 'ask', tag: '寒假', date: '1 月中下旬', title: '回家过年', text: '南京南到家里的高铁。学生票一年只有 4 次，且限家—校区间。', cost: 400, pocket: 'relation' },
    { month: 2, key: 'lucky-money', kind: 'gain', tag: '春节', date: '2 月中旬', title: '压岁钱', text: '长辈给的压岁钱。这笔钱是你一年里最大的一笔“横财”。', amount: 2000 },
    { month: 3, key: 'newterm', kind: 'ask', tag: '春季开学', date: '3 月初', title: '开学采购', text: '教材、打印、日用品。一学期 300 元起步。', cost: 300, pocket: 'skill' },
    { month: 4, key: 'qingming', kind: 'ask', tag: '清明', date: '4 月 4–6 日', title: '踏青', text: '南京的春天只有几周。去一趟栖霞山或玄武湖，100 元。', cost: 100, pocket: 'memory' },
    { month: 5, key: 'labour', kind: 'ask', tag: '五一', date: '5 月 1–5 日', title: '五一假期', text: '去扬州：高铁往返 140 + 青旅 60 + 瘦西湖学生票 50 + 吃 120 ≈ 370 元。', cost: 370, pocket: 'memory' },
    { month: 6, key: 'final', kind: 'info', tag: '期末', date: '6 月下旬', title: '期末周', text: '打印店排队，通宵，外卖涨到 25 一顿。这个月存不下什么。' },
    { month: 6, key: 'cet', kind: 'ask', tag: '四六级', date: '6 月中旬', title: '四六级报名', text: '江苏笔试 30 元/人。考不过，下次再来。', cost: 30, pocket: 'skill' },
    { month: 6, key: 'graduation', kind: 'ask', tag: '毕业季', major: true, date: '6 月下旬', title: '毕业旅行 / 送别饭', text: '大四的六月，很多人会花掉一大笔。1,200 元。', cost: 3500, pocket: 'memory' },
    { month: 8, key: 'intern', kind: 'gain', tag: '实习', date: '8 月', title: '实习工资', text: '这个暑假你实习了，拿到一笔钱。', amount: 3000 },
    { month: 9, key: 'newterm2', kind: 'ask', tag: '秋季开学', date: '9 月初', title: '开学采购', text: '教材、被套、新的耳机。300 元。', cost: 300, pocket: 'skill' },
    { month: 10, key: 'autumn', kind: 'ask', tag: '国庆·秋游', date: '10 月 1–7 日', title: '栖霞山看红叶', text: '旺季门票 50 元，学生半价 25。南京的秋天只有几周。', cost: 25, pocket: 'memory' },
    { month: 11, key: 'double11', kind: 'ask', tag: '双十一', date: '11 月 11 日', title: '双十一', text: '购物车里躺了很久的东西，今晚打折。500 元。', cost: 500, pocket: 'relation' },
    { month: 12, key: 'kaoyan', kind: 'ask', tag: '考研', date: '12 月下旬', title: '考研报名 / 冲刺班', text: '江苏报名费 120 元。冲刺班另算，看你要不要赌这一把。', cost: 120, pocket: 'skill' },
    { month: 12, key: 'newyear', kind: 'ask', tag: '跨年', date: '12 月 31 日', title: '跨年', text: '朋友约你跨年，人均 300 元。', cost: 300, pocket: 'memory' }
  ];


  /* ---------- 每个日子的插画（内联 SVG，离线可用） ---------- */
  /**
   * 插画系统：不再是一张张卡通小图，而是细线几何母题。
   * 每个事件按主题映射到一个母题，深色底 + 单色细线，克制、像杂志插页。
   */
  var MOTIFS = {
    // 时间 / 圆环刻度
    time: '<svg viewBox="0 0 200 130" fill="none"><circle cx="100" cy="65" r="42" stroke="#c9a227" stroke-width="1.1" opacity=".55"/><circle cx="100" cy="65" r="28" stroke="#ece3d4" stroke-width=".7" opacity=".22"/><path d="M100 23v10M100 97v10M58 65h10M132 65h10" stroke="#c9a227" stroke-width="1.1" opacity=".5"/><path d="M100 65V43" stroke="#ece3d4" stroke-width="1.2" opacity=".75"/><path d="M100 65l16 10" stroke="#ece3d4" stroke-width="1.2" opacity=".45"/><circle cx="100" cy="65" r="2.2" fill="#c9a227"/></svg>',

    // 学业 / 横线网格
    study: '<svg viewBox="0 0 200 130" fill="none"><path d="M40 28h120M40 46h120M40 64h120M40 82h120M40 100h120" stroke="#ece3d4" stroke-width=".7" opacity=".22"/><path d="M58 20v92M100 20v92M142 20v92" stroke="#ece3d4" stroke-width=".7" opacity=".12"/><rect x="58" y="46" width="42" height="18" fill="#c9a227" opacity=".16"/><path d="M58 46h42" stroke="#c9a227" stroke-width="1.4"/><circle cx="142" cy="82" r="4" stroke="#c9a227" stroke-width="1.2"/></svg>',

    // 演出 / 声波
    gig: '<svg viewBox="0 0 200 130" fill="none"><path d="M30 96V64M46 108V44M62 100V56M78 112V34M94 104V48M110 114V26M126 102V52M142 110V40M158 100V58M174 106V68" stroke="#c9a227" stroke-width="1.6" stroke-linecap="round" opacity=".72"/><path d="M24 118h152" stroke="#ece3d4" stroke-width=".8" opacity=".18"/></svg>',

    // 旅行 / 山脊与水平线
    travel: '<svg viewBox="0 0 200 130" fill="none"><path d="M14 96l38-46 26 28 22-34 30 40 26-20 30 32" stroke="#ece3d4" stroke-width="1.1" opacity=".5"/><path d="M14 96l38-46 26 28 22-34 30 40 26-20 30 32" stroke="#c9a227" stroke-width=".7" opacity=".35" transform="translate(0 10)"/><path d="M14 112h172" stroke="#ece3d4" stroke-width=".7" opacity=".15"/><circle cx="152" cy="34" r="9" stroke="#c9a227" stroke-width="1.1" opacity=".6"/></svg>',

    // 钱 / 折线
    money: '<svg viewBox="0 0 200 130" fill="none"><path d="M20 104l30-14 26 8 28-30 24 10 30-40" stroke="#c9a227" stroke-width="1.5" stroke-linecap="round" opacity=".8"/><circle cx="20" cy="104" r="2.4" fill="#c9a227"/><circle cx="158" cy="38" r="2.4" fill="#c9a227"/><path d="M20 118h160" stroke="#ece3d4" stroke-width=".7" opacity=".15"/><path d="M20 118V22" stroke="#ece3d4" stroke-width=".7" opacity=".15"/></svg>',

    // 关系 / 两条交汇的线
    people: '<svg viewBox="0 0 200 130" fill="none"><circle cx="72" cy="52" r="13" stroke="#ece3d4" stroke-width="1.1" opacity=".55"/><circle cx="128" cy="52" r="13" stroke="#ece3d4" stroke-width="1.1" opacity=".35"/><path d="M48 102c0-15 11-26 24-26s24 11 24 26" stroke="#ece3d4" stroke-width="1.1" opacity=".45"/><path d="M104 102c0-15 11-26 24-26s24 11 24 26" stroke="#ece3d4" stroke-width="1.1" opacity=".28"/><path d="M86 52h28" stroke="#c9a227" stroke-width="1.2" stroke-dasharray="3 4" opacity=".7"/></svg>',

    // 健康 / 心电图
    health: '<svg viewBox="0 0 200 130" fill="none"><path d="M18 70h34l10-22 12 44 12-34 10 12h86" stroke="#c9a227" stroke-width="1.4" stroke-linejoin="round" opacity=".75"/><path d="M18 70h34l10-22 12 44 12-34 10 12h86" stroke="#c9a227" stroke-width=".8" opacity=".2" transform="translate(0 18)"/></svg>'
  };

  // 事件主题 → 母题
  var SCENE_MOTIF = {
    'winter-home': 'travel', 'lucky-money': 'money', 'newterm': 'study', 'newterm2': 'study',
    'final': 'study', 'scholar': 'study', 'kaoyan': 'study', 'cet': 'study',
    'qingming': 'travel', 'labour': 'travel', 'autumn': 'travel', 'graduation': 'travel',
    'summer': 'travel', 'intern': 'money', 'double11': 'money', 'club': 'people',
    'newyear': 'time', 'birthday': 'people', 'concert': 'gig', 'dorm': 'people',
    'dating': 'people', 'callback-home': 'time',
    'fu-phone': 'people', 'fu-weak': 'health', 'fu-delay': 'study'
  };

  function sceneSVG(key) {
    return MOTIFS[SCENE_MOTIF[key] || 'time'] || MOTIFS.time;
  }
  /* ---------- 事件照片：真实场景 ---------- */

  /** 事件 → 照片。旅行按选中的目的地切换。 */
  // 同一场景可以有 2–3 张图，按事件+月份哈希轮换（回放一致）
  var PHOTO_FAMILY = {
    birthday: ['birthday', 'birthday-b', 'birthday-c'],
    campus: ['campus'],   // 东南大学四牌楼校区南门（身份图，不轮换）
    dorm: ['dorm', 'dorm-b'],
    library: ['library', 'library-b', 'library-c'],
    qixia: ['qixia', 'qixia-b'],
    couple: ['couple', 'couple-b'],
    station: ['station', 'station-b', 'station-c'],
    office: ['office', 'office-b', 'office-c'],
    concert: ['concert', 'concert-b', 'concert-c'],
    parcels: ['parcels', 'parcels-b'],
    graduation: ['graduation', 'graduation-b']
  };

  var EVENT_PHOTO = {
    'focus': 'library',
    'winter-home': 'station', 'callback-home': 'station',
    'lucky-money': 'redpacket',
    'newterm': 'campus', 'newterm2': 'campus', 'club': 'campus',
    'final': 'library', 'scholar': 'library', 'kaoyan': 'library', 'cet': 'library', 'fu-delay': 'library',
    'qingming': 'qixia', 'autumn': 'qixia',
    'labour': 'yangzhou',
    'summer': 'huangshan',
    'intern': 'office',
    'double11': 'parcels',
    'graduation': 'graduation',
    'newyear': 'fireworks',
    'birthday': 'birthday',
    'concert': 'concert',
    'dorm': 'dorm',
    'dating': 'couple',
    'fu-phone': 'phone',
    // 扩容事件的配图
    'assignment': 'library',
    'scholar-apply': 'library',
    'intern-apply': 'office',
    'contest': 'library',
    'roommate-borrow': 'dorm',
    'class-dinner': 'dorm',
    'friend-ask': 'dorm',
    'hiking': 'qixia',
    'museum': 'campus',
    'dating-anniv': 'couple',
    'sports-meet': 'campus',
    'gym-card': 'campus',
    'callback-path': 'graduation',
    'callback-warn': 'library',
    // 门槛事件
    'th-study-high': 'library',
    'th-study-low': 'library',
    'th-social-high': 'birthday',
    'th-social-low': 'dorm',
    'th-exp-high': 'campus',
    'th-exp-low': 'yangzhou',
    'th-body-high': 'campus',
    'th-body-low': 'office',
    // 恋爱线
    'meet': 'couple',
    'crush-confess': 'couple',
    'love-friction': 'couple',
    'love-distance': 'station',
    'love-graduation': 'graduation',
    'love-after': 'dorm'
  };

  /** 暑假：用了哪个目的地就用哪个地方的照片。 */
  var TRAVEL_PHOTO = {
    'go-yangzhou': 'yangzhou', 'go-huangshan': 'huangshan', 'go-qingdao': 'qingdao',
    'go-xian': 'xian', 'go-chengdu': 'chengdu', 'go-sanya': 'sanya'
    ,'go-suzhou': 'station', 'go-xiamen': 'station', 'go-chongqing': 'station',
    'go-qinghai': 'station', 'go-dunhuang': 'station', 'go-nanjing-out': 'qixia'
  };

  var PHOTO_CREDIT = {
    'campus-c': { a: 'Fons Heijnsbroek', l: 'CC0' },
    'library-c': { a: 'University of Illinois Library', l: 'CC BY 2.0' },
    'qixia-b': { a: 'Famartin', l: 'CC BY-SA 4.0' },
    'couple-b': { a: 'Wolfgang Staudt', l: 'CC BY 2.0' },
    'birthday-b': { a: 'Ed g2s', l: 'CC BY-SA 3.0' },
    'birthday-c': { a: 'Tony Alter', l: 'CC BY 2.0' },
    'campus-b': { a: 'Douglas P. Perkins', l: 'CC BY-SA 3.0' },
    'dorm-b': { a: 'benuski', l: 'CC BY-SA 2.0' },
    'library-b': { a: 'Bbfd', l: 'CC BY-SA 4.0' },
    qixia: { a: 'Haha169', l: 'CC BY-SA 4.0' },
    yangzhou: { a: 'Amarespeco', l: 'CC BY-SA 4.0' },
    chengdu: { a: 'CEphoto, Uwe Aranas', l: 'CC BY-SA 3.0' },
    xian: { a: 'Ideophagous', l: 'CC BY-SA 4.0' },
    sanya: { a: 'Dale Preston', l: 'Public domain' },
    qingdao: { a: 'User: (WT-shared) Shoestring at wts wikivo', l: 'Public domain' },
    huangshan: { a: 'Miaulian', l: 'CC BY-SA 3.0' },
    campus: { a: '_初音没有来_', l: 'CC BY-SA 3.0' },
    library: { a: '猫猫的日记本', l: 'CC BY-SA 3.0' },
    concert: { a: 'Kritzolina', l: 'CC BY-SA 4.0' },
    station: { a: '长安街上的灯', l: 'CC BY-SA 4.0' },
    birthday: { a: 'Billjones94', l: 'CC BY-SA 4.0' },
    parcels: { a: 'Lordcolus', l: 'CC BY 2.0' },
    graduation: { a: 'Unknown', l: 'see source' },
    office: { a: 'Unknown', l: 'see source' },
    redpacket: { a: 'AH-LOD', l: 'CC BY-SA 4.0' },
    fireworks: { a: 'Chris Phutully from Australia', l: 'CC BY 2.0' },
    dorm: { a: 'Gary Todd from Xinzheng, China', l: 'CC0' },
    couple: { a: 'Krzysztof Popławski', l: 'CC BY-SA 4.0' },
    phone: { a: 'MerveillePédia', l: 'CC BY-SA 3.0' },
    'station-b': { a: 'Edwin Flores', l: 'Pexels License' },
    'station-c': { a: 'Fabio Akamine', l: 'Pexels License' },
    'office-b': { a: 'AEN Studio', l: 'Pexels License' },
    'office-c': { a: 'Tatianaa Co', l: 'Pexels License' },
    'concert-b': { a: 'Caleb Oquendo', l: 'Pexels License' },
    'concert-c': { a: 'Fausto Ferreira', l: 'Pexels License' },
    'parcels-b': { a: 'SHVETS production', l: 'Pexels License' },
    'graduation-b': { a: 'Skylight Views', l: 'Pexels License' }
  };

  /** 取这个事件该显示的照片（含署名信息）；没有就返回 null，回落到线稿母题。 */
  /** 稳定哈希：同一事件同一个月永远选到同一张图。 */
  function photoHash(str) {
    var h = 0;
    for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
    return Math.abs(h);
  }

  /** 从场景族里挑一张：数组就按哈希轮换，字符串原样返回。 */
  function pickPhotoVariant(family, seed) {
    var raw = EVENT_PHOTO[family];
    if (!raw) return null;
    var pool = PHOTO_FAMILY[raw] || (Object.prototype.toString.call(raw) === '[object Array]' ? raw : [raw]);
    if (!pool.length) return null;
    // 按状态选图：身体差 → 偏 -c（夜/沉）；社交高 → 偏 -b（热闹）
    var st = (state.near && state.near.stats) || {};
    var prefer = null;
    if ((st.body || 5) <= 3) prefer = '-c';
    else if ((st.social || 0) >= 7) prefer = '-b';
    if (prefer) {
      var want = null;
      for (var i = 0; i < pool.length; i++) { if (pool[i].slice(-2) === prefer) { want = pool[i]; break; } }
      if (want) return want;
    }
    var h = photoHash((seed || family) + ':' + state.slider);
    return pool[h % pool.length];
  }

  function photoFor(ev, decision) {
    if (!ev) return null;
    var imgKey = null;
    if (ev.key === 'summer') {
      if (decision && decision.eventChoice && TRAVEL_PHOTO[decision.eventChoice]) {
        imgKey = TRAVEL_PHOTO[decision.eventChoice];
      } else if (ev.options) {
        var firstPaid = ev.options.filter(function (o) { return o.cost > 0; })[0];
        imgKey = firstPaid ? TRAVEL_PHOTO[firstPaid.key] : null;
      }
    } else if (ev.key.indexOf('friend-') === 0) {
      imgKey = pickPhotoVariant('birthday', ev.key);
    } else {
      imgKey = pickPhotoVariant(ev.key, ev.key);
    }
    if (!imgKey) return null;
    var cr = PHOTO_CREDIT[imgKey] || { a: '', l: '' };
    return {
      src: 'img/' + imgKey + '.jpg?v=25',
      credit: cr.a ? (cr.a + (cr.l ? ' · ' + cr.l : '')) : ''
    };
  }

  function sceneHTML(ev, decision) {
    var pic = photoFor(ev, decision);
    if (!pic) return sceneSVG(ev ? ev.key : '');
    return '<figure class="scene-photo">' +
      '<img src="' + pic.src + '" alt="" loading="eager" decoding="async" fetchpriority="high" ' +
      'onerror="this.parentNode.classList.add(\'is-missing\')">' +
      (pic.credit ? '<figcaption>' + pic.credit + '</figcaption>' : '') +
      '</figure>';
  }



  /**
   * 意外事件：不再"每年掷一次抽哪个"，而是挂在具体场景上，
   * 每到该发生的时间点，按真实概率各自判定一次。
   *
   * 单次概率由年化概率反推：p = 1 - (1 - 年化)^(1/机会点)
   *   挂科重修 6.9%/年 · 2 次期末   → 3.5%/次
   *   电信诈骗 5.8%/年 · 4 次开学季 → 1.5%/次
   *   手机被偷 5.0%/年 · 5 次出门   → 1.0%/次
   *   生病住院 2.0%/年 · 3 次换季   → 0.7%/次
   */
  var ACCIDENT_RATE = { fail: 0.035, fraud: 0.015, phone: 0.010, illness: 0.007 };

  var ACCIDENTS = {
    phone: {
      key: 'phone', name: '手机被偷', 
      text: '散场的人潮把你往外推。你再摸口袋，空了。',
      options: [
        { key: 'new', label: '买台新的', sub: '2,500 元 · 应急金见底', cost: 2500, pocket: 'freedom', memory: '手机被偷，换了新的' },
        { key: 'used', label: '买台二手的', sub: '1,200 元 · 能用就行', cost: 1200, pocket: 'freedom', memory: '手机被偷，买了二手的' },
        { key: 'borrow', label: '借室友旧手机顶着', sub: '0 元 · 交情 −1.5', cost: 0, rel: -1.5, memory: '手机被偷，借手机撑了半年' }
      ]
    },
    fraud: {
      key: 'fraud', name: '电信诈骗', 
      text: '“同学，刷单返利，一天三百。”你垫了 300，对方说再补 1,200 就能连本带利提现。',
      options: [
        { key: 'report', label: '立刻报警、冻结账户', sub: '损失 200 元（追回 100）· 止住', cost: 300, gain: 100, pocket: 'freedom', memory: '被刷单诈骗，报警追回 100' },
        { key: 'chase', label: '再投 1,200 想回本', sub: '三成能回本，七成血本无归', cost: 1200, pocket: 'freedom', gamble: 0.3, memory: '被刷单诈骗，越陷越深' },
        { key: 'stop', label: '认栽，当交学费', sub: '损失 300 元 · 不再纠缠', cost: 300, pocket: 'freedom', memory: '被刷单诈骗 300，及时止损' }
      ]
    },
    fail: {
      key: 'fail', name: '挂科重修', 
      text: '成绩出来了。那门课挂了，补考也没过。教务系统里多了一行“重修”。',
      options: [
        { key: 'retake', label: '交钱重修', sub: '400 元 · 下学期重来', cost: 400, pocket: 'skill', memory: '挂了一门课，交钱重修' },
        { key: 'self', label: '找同学补课，自己啃', sub: '200 元 · 交情 −0.5', cost: 200, pocket: 'skill', rel: -0.5, memory: '挂科，靠同学补课' },
        { key: 'delay', label: '硬扛，明年再说', sub: '0 元 · 毕业延期风险', cost: 0, flag: 'delay', memory: '挂科没修，一直拖着' }
      ]
    },
    illness: {
      key: 'illness', name: '生病住院', 
      text: '换季那阵子，你的扁桃体先投降了。校医院说最好住院观察两天。',
      options: [
        { key: 'hospital', label: '住院两天', sub: '1,200 元 · 医保报销后自付', cost: 1200, pocket: 'freedom', memory: '住院两天' },
        { key: 'clinic', label: '门诊拿药硬顶', sub: '300 元 · 好得慢一点', cost: 300, pocket: 'freedom', memory: '生病，门诊拿药' },
        { key: 'endure', label: '硬扛，多喝热水', sub: '0 元 · 落下病根', cost: 0, flag: 'weak', memory: '生病硬扛，身体差了' }
      ]
    }
  };

  // 习惯衰减：设定"坚持 N 年"，超过后每月投入减半（人性税）
  function habitActive(monthIndex) {
    var habitYears = state.habit === 'forever' ? 999 : Number(state.habit);
    var month = monthIndex + 1;
    var year = Math.ceil(month / 12);
    return year <= habitYears;
  }

  // 近期推进一个月（rnd 为固定种子随机数，保证回看时意外稳定）
  /** 持续承诺：每月固定扣款/共同储蓄。 */
  function addInstallment(def) {
    var n = state.near;
    if (!n.installments) n.installments = [];
    if (n.installments.some(function (x) { return x.key === def.key; })) return;
    n.installments.push(def);
    n.flags = n.flags || {};
    n.flags.instEver = true;
  }
  function installmentMonthly() {
    return (state.near.installments || []).reduce(function (s, x) { return s + (x.left > 0 ? x.monthly : 0); }, 0);
  }
  
  function addRecurring(def) {
    var n = state.near;
    if (!n.recurring) n.recurring = [];
  n.overspend = 0;
    for (var i = 0; i < n.recurring.length; i++) if (n.recurring[i].key === def.key) return;
    n.recurring.push(def);
  }
  function recurringTotal() {
    var n = state.near;
    return (n.recurring || []).reduce(function (s, x) { return s + (x.amount || 0); }, 0);
  }
  function stopLoveRecurring() {
    var n = state.near;
    n.recurring = (n.recurring || []).filter(function (x) { return x.key.indexOf('love-') !== 0; });
  }
  
  function advanceNearMonth(monthIndex, rnd) {
    var n = state.near;
    n.lastAutoSave = 0;
    n.lastChallengeSave = 0;
    // 生活费流入
    var allowance = monthlyAllowance(monthIndex);
    n.cash += allowance;
    // 基础支出
    spendCash(monthlyBase(monthIndex));   // 固定支出也走统一扣款：不够就借钱，不出现负现金
    // 挑战规则：逆袭模式每月强制存 100
    if (state.challenge === 'poor' && state.near.cash >= 100) {
      state.near.cash -= 100;
      state.near.money = (state.near.money || 0) + 100;
      var __p0 = monthParts(monthIndex);
      state.near.events.push({ t: '挑战规则 · 强制存 100', y: __p0.year, m: __p0.month, amt: -100, note: '自动进钱袋', special: 'challenge-save' });
      state.near.lastChallengeSave = 100;
    }
    // 持续承诺：每月固定扣款 / 共同储蓄
    (function () {
      var n2 = state.near;
      (n2.recurring || []).slice().forEach(function (rc) {
      if (rc.key === 'love-distance') n2.loveSpent = (n2.loveSpent || 0) + rc.amount;
        if (rc.kind === 'joint') {
          if (n2.cash >= rc.amount) { n2.cash -= rc.amount; } else { spendCash(rc.amount); }
          n2.joint = (n2.joint || 0) + rc.amount * 2;   // 共同账户：你 500 + TA 500
        } else {
          spendCash(rc.amount);
        }
        var pp = monthParts(monthIndex);
        n2.events.push({ t: rc.label, y: pp.year, m: pp.month, amt: rc.kind === 'joint' ? -rc.amount : -rc.amount, note: rc.kind === 'joint' ? '共同储蓄' : '固定承诺', special: rc.key });
      });
    })();

        // 分期付款：每月扣款，直到还完
        (function () {
          var n4 = state.near;
          (n4.installments || []).slice().forEach(function (it) {
            if (it.left <= 0) return;
            spendCash(it.monthly);
            it.left -= 1;
            var p4 = monthParts(monthIndex);
            n4.events.push({ t: it.label + '（分期）', y: p4.year, m: p4.month, amt: -it.monthly, note: it.left > 0 ? '还剩 ' + it.left + ' 期' : '最后一期', special: 'installment' });
          });
          n4.installments = (n4.installments || []).filter(function (it) { return it.left > 0; });
        })();
    // 期末周这种月份额外花销
    var ev = eventFor(monthIndex);

    // 习惯投入：默认每天省一笔（amount），投入"钱袋"（存钱）
    var daily = state.amount;
    var invest = daily * 30; // 每月约省 amount×30
    if (!habitActive(monthIndex)) invest = Math.round(invest * 0.5); // 人性税
    invest = Math.min(invest, Math.max(0, n.cash));   // 现金不足时封顶：自动储蓄不再透支
    n.lastAutoSave = invest;
    if (invest > 0) {
      n.money += invest;
      n.cash -= invest;
    }

    // 收入类始终按静态校历发放（不被同月的其他事件遮蔽）
    var gainSrc = SPECIAL_DAYS.filter(function (x) { return x.month === monthParts(monthIndex).month && x.kind === 'gain'; })[0];
    if (gainSrc) {
      var gParts = monthParts(monthIndex);
      n.cash += gainSrc.amount;
      var __gTitle = gainSrc.title, __gText = gainSrc.text;
      if (gainSrc.key === 'intern' && yearIndex(monthIndex) + 1 >= 5) {
        var __ag = state.near.afterGrad;
        if (__ag === 'work') { __gTitle = '项目奖金'; __gText = '年底项目结项，发了一笔奖金。'; }
        else if (__ag === 'grad') { __gTitle = '助研补贴'; __gText = '导师课题的补贴到账。'; }
        else { __gTitle = '兼职收入'; __gText = '备考间隙做的兼职结了账。'; }
      }
      n.events.push({ t: __gTitle, y: gParts.year, m: gParts.month, amt: gainSrc.amount, note: __gText, special: gainSrc.key });
    }

  // 借出去的钱：到期自动还回来（记入当月“别人还钱”，账单闭合）
  var __recs = n.receivables || [];
  if (__recs.length) {
    var __rp = monthParts(monthIndex);
    var __rsum = 0;
    var __keep = [];
    __recs.forEach(function (r) {
      if (r.due <= monthIndex) {
        n.cash += r.amount; __rsum += r.amount;
        n.events.push({ t: r.name + ' 还了钱', y: __rp.year, m: __rp.month, amt: r.amount, note: r.text || '借出去的钱回来了', special: 'repay', chosen: true });
      } else __keep.push(r);
    });
    n.receivables = __keep;
    if (__rsum > 0) n.repaidByMonth[monthIndex] = __rsum;
  }

    // 意外不再在推进时自动结算：改为按场景触发、由玩家在事件第二幕里回应
  }

  /** 取某个月的静态校历事件（不含动态生成的演唱会/旅行/生日）。 */
  function specialFor(monthIndex) {
    var parts = monthParts(monthIndex);
    var list = SPECIAL_DAYS.filter(function (s) { return s.month === parts.month; });
    return list.length ? list[0] : null;
  }

  /** 已经降档过几次。 */
  function gearDowngradeCount() {
    var c = 0;
    for (var m = 0; m < NEAR_MONTHS; m++) {
      var d = state.near.decisions[m];
      if (d && d.gearChoice === 'downgrade') c++;
    }
    return c;
  }

  /**
   * 换挡规则：某个月选了「降档」，只影响紧接着的下一个月；
   * 累计降档超过 3 次后，从第 4 次起不再回调（一直保持降档）。
   * @returns 月份索引 -> 是否降档
   */
  function computeGearSet() {
    var set = {};
    var count = 0;
    for (var m = 0; m < NEAR_MONTHS; m++) {
      var d = state.near.decisions[m];
      if (!d || d.gearChoice !== 'downgrade') continue;
      count++;
      if (count > 3) {
        for (var k = m + 1; k < NEAR_MONTHS; k++) set[k] = true;
        break;
      }
      if (m + 1 < NEAR_MONTHS) set[m + 1] = true;
    }
    return set;
  }

  /**
   * 重放到第 monthIndex 个月：玩家在 state.near.decisions 里的选择会被应用，
   * 没有记录决策的月份按"默认分配"（全部存起来）处理。
   */
  /** 本月账本结余：收入 − 固定 − 承诺 − 分期 − 事件 − 意外（挑战强制储蓄再扣）。 */
  function monthBalance(m) {
    var n = state.near;
    var inc = monthlyAllowance(m) + monthGain(m) + ((n.repaidByMonth && n.repaidByMonth[m]) || 0);
    var out = monthlyBase(m) + recurringTotal() + installmentMonthly() + eventCostFor(m, n.decisions[m] || {}) + accidentCostFor(m)
      + (n.lastAutoSave || 0) + (n.lastChallengeSave || 0);
    return inc - out;
  }


  function runNearTo(monthIndex) {
    var n = state.near;
    n.cash = 0; n.money = 0; n.skill = 0; n.memory = 0; n.relation = 0; n.freedom = 0;
    n.events = [];
    n.monthLog = [];
    n.memories = [];
    n.relations = {};
    n.romance = null;
    n.romanceLog = [];
    n.romanceMet = {};
  n.focus = null;
  n.focusSlots = {};
  n.slowId = null;
  n.afterGrad = null;
  n.friends = {
    zh: { name: '小张', role: '学姐 · 实习内推', closeness: 2, trust: 2, lastAt: 0, flags: {}, log: [] },
    zhg: { name: '小郑', role: '同乡 · 高两届', closeness: 1, trust: 1, lastAt: 0, flags: {}, log: [] }
  };
  n.favors = [];
  n.friendLog = [];
  n.missed = [];
  n.loveSpent = 0;
  n.overspend = 0;
  n.lastAutoSave = 0;
  n.lastChallengeSave = 0;
  n.receivables = [];
  n.repaidByMonth = {};
  n.recurring = [];
  n.joint = 0;
  n.installments = [];
  n.lastEx = null;
    n.moneyView = null;   // 隐藏钱观：0 省 — 10 花
    n.romanceSnap = [];
    n.relSnap = [];
    n.certs = {};
    n.debt = { family: 0, friend: 0, online: 0 };
    n.chars = {};
    n.currentEndingId = null;
    n.counters = {
      months: 0, manual: 0, auto: 0,
      studyUp: 0, studyUpMax: 0, bodyDown: 0, bodyDownMax: 0, bodyMin: 10,
      noBuy: 0, noBuyMax: 0, broke: 0, brokeMax: 0, maxMonthSpend: 0,
      gearBackToBack: 0, gearCalm: 0, prevGear: false,
      frugal: 0, frugalMax: 0, loveStudyDrop: 0, loveBaseStudy: null
    };
    if (n.eventCache) n.eventCache = {};   // 状态变了，事件必须重算
    n.flags = {};
    if (state.romanceIntent === 'none') n.flags.noRomance = true;   // 身份页选择「大学里不谈恋爱」
    n.stats = blankStats();
    n.statsAtMonth = [];
    n.gearSet = computeGearSet();
    // 每年意外结果需要稳定：用固定种子重放，保证回看不乱跳
    var rnd = mulberry32(20260901 + (state.birthday || 6));
    n.flagsAtMonth = [];
    for (var m = 0; m <= monthIndex; m++) {
      // 记录"进入这个月之前"的状态标记（意外触发率要用它，且不能被本月结果污染）
      n.flagsAtMonth[m] = {};
      for (var fk in n.flags) { if (n.flags[fk]) n.flagsAtMonth[m][fk] = true; }
      n.romanceSnap[m] = n.romance ? JSON.parse(JSON.stringify(n.romance)) : null;
      n.relSnap = n.relSnap || [];
      var __rels = {};
      Object.keys(n.relations || {}).forEach(function (k) { __rels[k] = n.relations[k]; });
      n.relSnap[m] = __rels;
      n.statsAtMonth[m] = {
        study: n.stats.study, social: n.stats.social, exp: n.stats.exp, body: n.stats.body,
        relMax: relMaxOf(n.relations), relTotal: relTotalOf(n.relations), relCount: Object.keys(n.relations || {}).length
      };
      advanceNearMonth(m, rnd);
      var d = n.decisions[m];
      // 顺序很重要：先经历事件（花掉的钱从现金扣），再分配剩下的闲钱
      if (d && d.eventChoice) {
        var ev = eventFor(m);
        if (ev) applyEventChoice(m, ev, d.eventChoice, { companion: d.companion, basePrice: d.basePrice });
      }
      // 第二幕：意外
      if (d && d.accidentChoice) {
        var acc = accidentFor(m);
        if (acc) applyAccidentChoice(m, acc, d.accidentChoice);
      }
      if (d && d.plan) applyPlan(m, d.plan);
      // 超支连续月份统计
      state.near.overspend = monthBalance(m) < 0 ? (state.near.overspend || 0) + 1 : 0;
      updateCounters(m, d);
    settleDebt();
    // 朋友关系衰减：2 个月没联系掉亲近，4 个月掉信任（各掉一次）
    (function () {
      var n6 = state.near;
      var fr = n6.friends || {};
      Object.keys(fr).forEach(function (id) {
        var f = fr[id];
        if (!f.lastAt) return;
        var gap = m - f.lastAt;
        if (gap === 2) f.closeness = Math.max(1, (f.closeness || 1) - 1);
        if (gap === 4) f.trust = Math.max(0, (f.trust || 0) - 1);
      });
    })();
    
    // 负债提醒 / 逾期
    (function () {
      var n3 = state.near;
      var dt = debtTotal();
      if (dt <= 0) return;
      var p3 = monthParts(monthIndex);
      var dd = n3.debt || {};
      if (dd.online > 0 && n3.cash < 200) {
        dd.online = Math.round(dd.online * 1.05);   // 逾期加收 5%
        n3.flags.debtOverdue = true;
        n3.events.push({ t: '网贷逾期', y: p3.year, m: p3.month, amt: 0, note: '加收 5%，共欠 ' + fmtMoney(debtTotal()), special: 'debt-overdue' });
      } else {
        n3.events.push({ t: '待还负债', y: p3.year, m: p3.month, amt: 0, note: '家里 ' + fmtMoney(dd.family || 0) + ' · 朋友 ' + fmtMoney(dd.friend || 0) + ' · 网贷 ' + fmtMoney(dd.online || 0), special: 'debt-due' });
      }
    })();
    }
    n.done84 = monthIndex >= NEAR_MONTHS - 1;
  }

  /** 把本月闲钱按计划分配到各口袋。 */
  function applyPlan(monthIndex, plan) {
    var n = state.near;
    var free = monthFreeMoney(monthIndex);
    // v106：双重上限——不超过闲钱，也不超过手头真实现金；存钱/转存后再分配也不会透支
    var cashCap = Math.max(0, n.cash);
    var cap = Math.min(free, cashCap);
    var total = 0;
    Object.keys(plan).forEach(function (k) { total += plan[k] || 0; });
    if (total <= 0 || cap <= 0) return;
    // 按比例缩放，保证不超过闲钱与现金
    var scale = Math.min(1, cap / total);
    POCKETS.forEach(function (k) {
      var v = Math.floor((plan[k] || 0) * scale);
      if (v > 0) { n[k] += v; n.cash -= v; }
    });
    // 计划里没分完的部分留在现金
    if (total > 0) sfx('coin');
  }

  /** 本月静态收入（压岁钱 / 实习工资）。 */
  function monthGain(monthIndex) {
    var mo = monthParts(monthIndex).month;
    var g = SPECIAL_DAYS.filter(function (x) { return x.month === mo && x.kind === 'gain'; })[0];
    return g ? g.amount : 0;
  }

  /** 已选事件实际花掉的钱（用于从本月闲钱里扣除）。 */
  function eventCostFor(monthIndex, decision) {
    if (!decision || !decision.eventChoice) return 0;
    var ev = eventFor(monthIndex);
    if (!ev) return 0;
    var key = decision.eventChoice;

    if (ev.key === 'concert') {
      if (key === 'scalper') {
        return (decision.basePrice || 680) + ((ev.scalper && ev.scalper.extra) || 300);
      }
      var tier = (ev.options || []).filter(function (o) { return o.key === key; })[0];
      if (!tier || tier.win === false) return 0;
      return tier.cost || 0;
    }

    if (ev.key === 'summer') {
      var place = (ev.options || []).filter(function (o) { return o.key === key; })[0];
      if (!place || !place.cost) return 0;
      var comp = null;
      (ev.companions || []).forEach(function (c) { if (c.key === decision.companion) comp = c; });
      if (!comp) comp = (ev.companions || [])[0];
      var factor = comp ? comp.factor : 1;
      return Math.round(place.cost * factor / 10) * 10;
    }

    var opt = (ev.options || []).filter(function (o) { return o.key === key; })[0];
    return opt ? (opt.cost || 0) : 0;
  }

  /** 这个月的事件是否已经处理完（抢票失败还要再选黄牛/放弃）。 */
  function eventResolved(ev, decision) {
    if (!isAskingEvent(ev)) return true;
    if (!decision || !decision.eventChoice) return false;
    if (ev.key === 'concert') {
      var opt = (ev.options || []).filter(function (o) { return o.key === decision.eventChoice; })[0];
      if (opt && opt.win === false) return false;   // 还没选黄牛或放弃
    }
    return true;
  }

  /** 已选意外实际花掉的钱（含赌输了追加的 1,200）。 */
  function accidentCostFor(monthIndex) {
    var d = state.near.decisions[monthIndex];
    if (!d || !d.accidentChoice) return 0;
    var acc = accidentFor(monthIndex);
    if (!acc) return 0;
    var opt = (acc.options || []).filter(function (o) { return o.key === d.accidentChoice; })[0];
    if (!opt) return 0;
    var cost = opt.cost || 0;
    if (typeof opt.gamble === 'number' && accidentRng(monthIndex + 500)() > opt.gamble) cost += 1200;
    return cost;
  }

  /** 本月可自由分配的闲钱（先扣掉事件和意外的花费）。 */
  function monthFreeMoney(monthIndex) {
    var allowance = monthlyAllowance(monthIndex);
    var base = monthlyBase(monthIndex);
    var extra = monthGain(monthIndex);
    var habitCut = state.amount * 30;
    var __decFree = state.near.decisions[monthIndex];
    var spent = eventCostFor(monthIndex, __decFree) + accidentCostFor(monthIndex);
    // v106：压岁钱「全进钱袋」/实习工资「全部存起来」已把现金转进钱袋，不能再算进可分配闲钱
    var __moved = 0;
    if (__decFree && __decFree.eventChoice) {
      var __evFree = eventFor(monthIndex);
      var __optFree = __evFree && (__evFree.options || []).filter(function (o) { return o.key === __decFree.eventChoice; })[0];
      if (__optFree && __optFree.moveToMoney) __moved = __optFree.moveToMoney;
    }
    var __rc = recurringTotal() + installmentMonthly();
    return Math.max(0, allowance + extra - base - habitCut - spent - __moved - __rc - (state.challenge === 'poor' ? 100 : 0));
  }

  function nearPocketTotal() {
    return state.near.money + state.near.skill + state.near.memory + state.near.relation + state.near.freedom;
  }

  /* ---------- 长期三线（按年） ---------- */

  function farLineActual() {
    // 实际：把近期七年攒的钱按 8% 复利 30 年（简化：一次性投入）
    var seed = state.near.money; // 七年攒下的"钱袋"
    return fvSingle(seed, state.rate, FAR_YEARS);
  }

  function farLineIdeal() {
    // 理想：假设七年全程每天省 + 之后每月继续存（简化：一次性 + 持续）
    var seed = state.near.money;
    var ideal = fvSingle(seed, state.rate, FAR_YEARS);
    // 之后每年继续投 amount*365 的一半（习惯保持）
    ideal += fvYearly(state.amount * 365 * 0.5, state.rate, FAR_YEARS - NEAR_YEARS);
    return ideal;
  }

  function farLineZero() {
    return 0;
  }

  function buildFarSeries() {
    var series = { actual: [], ideal: [], zero: [] };
    for (var y = 0; y <= FAR_YEARS; y++) {
      var seed = state.near.money;
      var actual = fvSingle(seed, state.rate, y);
      var ideal = fvSingle(seed, state.rate, y) + (y > NEAR_YEARS ? fvYearly(state.amount * 365 * 0.5, state.rate, y - NEAR_YEARS) : 0);
      series.actual.push(actual);
      series.ideal.push(ideal);
      series.zero.push(0);
    }
    return series;
  }

  function drawCurve() {
  var canvas = $('#curveCanvas');
  if (!canvas) return;
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var W = canvas.clientWidth || 420;
  var H = canvas.clientHeight || 190;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  var ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);

  var series = buildFarSeries();
  var max = Math.max.apply(null, series.ideal) * 1.12;
  if (max <= 0) max = 1;
  var padL = 38, padR = 18, padT = 36, padB = 28;
  var px = function (y) { return padL + (W - padL - padR) * (y / FAR_YEARS); };
  var py = function (v) { return H - padB - (H - padT - padB) * (v / max); };
  var SANS = '"PingFang SC","Microsoft YaHei",sans-serif';

  // 横向网格
  ctx.strokeStyle = 'rgba(36,31,27,.10)'; ctx.lineWidth = 1;
  [0, 0.5, 1].forEach(function (f) {
    var yy = py(max * f);
    ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(W - padR, yy); ctx.stroke();
  });
  // 基线
  ctx.strokeStyle = 'rgba(36,31,27,.42)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(padL, py(0)); ctx.lineTo(W - padR, py(0)); ctx.stroke();

  // 图例
  var leg = [['实际', '#bf5a2c'], ['理想', '#2f5d50'], ['从未省过', '#b9a48a']];
  var lx = padL;
  ctx.font = '500 10px ' + SANS; ctx.textBaseline = 'middle';
  leg.forEach(function (it) {
    ctx.fillStyle = it[1]; ctx.beginPath(); ctx.arc(lx + 4, 15, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6b5f54'; ctx.fillText(it[0], lx + 12, 16);
    lx += 14 + ctx.measureText(it[0]).width + 16;
  });
  ctx.textBaseline = 'alphabetic';

  // 三条线
  var lines = [
    { key: 'actual', color: '#bf5a2c', width: 2.4 },
    { key: 'ideal', color: '#2f5d50', width: 2 },
    { key: 'zero', color: '#b9a48a', width: 1.6 }
  ];
  lines.forEach(function (line) {
    var arr = series[line.key];
    ctx.beginPath();
    ctx.strokeStyle = line.color;
    ctx.lineWidth = line.width;
    ctx.lineJoin = 'round';
    arr.forEach(function (v, i) {
      if (i === 0) ctx.moveTo(px(i), py(v));
      else ctx.lineTo(px(i), py(v));
    });
    ctx.stroke();
  });

  // 当前年份标记
  var curY = Math.max(0, Math.min(FAR_YEARS, Math.round(state.slider)));
  var mx = px(curY);
  ctx.save();
  ctx.setLineDash([3, 4]); ctx.strokeStyle = 'rgba(36,31,27,.34)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(mx, padT); ctx.lineTo(mx, H - padB); ctx.stroke();
  ctx.restore();
  var mv = Math.max(0, series.actual[curY] || 0);
  ctx.fillStyle = '#bf5a2c'; ctx.beginPath(); ctx.arc(mx, py(mv), 4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#f6efe2'; ctx.lineWidth = 1.6; ctx.stroke();

  // 轴与当前年
  ctx.fillStyle = '#8b7c68'; ctx.font = '400 10px ' + SANS;
  ctx.fillText('第 0 年', padL, H - 8);
  var t30 = '第 30 年'; ctx.fillText(t30, W - padR - ctx.measureText(t30).width, H - 8);
  var lab = '第 ' + curY + ' 年';
  ctx.font = '600 10px ' + SANS; ctx.fillStyle = '#241f1b';
  ctx.fillText(lab, W - padR - ctx.measureText(lab).width, 20);
}

/* ---------- 界面 ---------- */

  function go(name) {
    document.body.classList.toggle('dark-screen', name === 'cover' || name === 'reveal');   // v104：封面/幕间保留夜色
    $$('.screen').forEach(function (screen) {
      screen.classList.toggle('is-active', screen.getAttribute('data-screen') === name);
    });
    var index = SCREENS.indexOf(name);
    $('#barFill').style.width = (index / (SCREENS.length - 1) * 100) + '%';
    window.scrollTo(0, 0);
    if (name === 'archive') { renderArchive(); }
    if (name === 'archive') { renderArchive(); }
    if (name === 'machine') { prepareMachine(); }
    if (name === 'replay') { playRecap(); }
    if (name === 'reveal') {
      var __rt = $('#revealTitle');
      if (__rt) {
        if (state.fast && state.fast.on) {
          __rt.innerHTML = state.fast.direct
            ? '刚才这几分钟，<br>84 个月已经自动走完。'
            : '刚才这几分钟，<br>你做了 ' + (state.fast.nodesSeen || state.fast.nodeNo || 0) + ' 次关键选择。';
        } else {
          __rt.innerHTML = '刚才这几分钟，<br>你走完了这 84 个月。';
        }
      }
      drawStars();
    }
    if (name === 'ending' || name === 'report') { ensureLedger(); }
    if (name === 'ending') { renderEnding(); }
    if (name === 'report') { renderReport(); }
  }

  // 结算前确保近期账本已跑满（深链直达 ending/report 时也能拿到真实数字）
  function ensureLedger() {
    if (!state.near.done84) {
      runNearTo(NEAR_MONTHS - 1);
      state.slider = NEAR_MONTHS - 1;
    }
    settleDanglingCrush();
  }

  /** 兜底：结局前不允许还停在 crush；差一点就记成“差一点”，不再说“还在暧昧里”。 */
  function settleDanglingCrush() {
    var n = state.near;
    var r = n.romance;
    if (r && r.stage === 'crush') {
      n.slowId = r.charId || n.slowId || null;
      loveLog(NEAR_MONTHS - 1, '和' + r.name + '差一点，最后没说出口', 'near');
      n.romance = null;
      n.flags = n.flags || {};
      n.flags.crushUnresolved = true;
    }
  }

  /* 身份 */
  function bindIdentity() {
    var required = ['grade', 'school', 'major', 'birthday'];
    function update() {
      var done = required.every(function (k) { return state[k] !== null; });
      $('#identityNext').disabled = !done;
      if (state.grade) {
        $('#setupKicker').textContent = GRADES[state.grade].label + ' · 七年账本';
        $('#setupTitle').innerHTML = '你站在奶茶店门口，<br>手里攥着 <span class="hl">' + state.amount + '</span> 元。' +
          '<br><small class="step-sub">' + GRADES[state.grade].msg + '</small>';
      }
    }
    $('#gradeChips').addEventListener('click', function (e) {
      var chip = e.target.closest('.chip');
      if (!chip) return;
      state.grade = chip.getAttribute('data-grade');
      $$('.chip', this).forEach(function (c) { c.classList.toggle('is-on', c === chip); });
      update();
    });
    $('#schoolChips').addEventListener('click', function (e) {
      var chip = e.target.closest('.chip');
      if (!chip) return;
      state.school = chip.getAttribute('data-school');
      $$('.chip', this).forEach(function (c) { c.classList.toggle('is-on', c === chip); });
      update();
    });
    $('#majorChips').addEventListener('click', function (e) {
      var chip = e.target.closest('.chip');
      if (!chip) return;
      state.major = chip.getAttribute('data-major');
      $$('.chip', this).forEach(function (c) { c.classList.toggle('is-on', c === chip); });
      update();
    });
    $('#birthdayChips').addEventListener('click', function (e) {
      var chip = e.target.closest('.chip');
      if (!chip) return;
      state.birthday = Number(chip.getAttribute('data-birthday'));
      $$('.chip', this).forEach(function (c) { c.classList.toggle('is-on', c === chip); });
      update();
    });
    $('#budgetChips').addEventListener('click', function (e) {
      var chip = e.target.closest('.chip');
      if (!chip) return;
      state.budget = Number(chip.getAttribute('data-budget'));
      $$('.chip', this).forEach(function (c) { c.classList.toggle('is-on', c === chip); });
      update();
    });
    $('#identityNext').addEventListener('click', function () { if (state.challenge && CHALLENGES[state.challenge]) state.budget = CHALLENGES[state.challenge].budget; go('archive'); });
    $$('[data-challenge]').forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-challenge');
        if (!CHALLENGES[k]) return;
        state.challenge = k;
        go('identity');
        setTimeout(function () {
          var chip = document.querySelector('#budgetChips .chip[data-budget="' + CHALLENGES[k].budget + '"]');
          if (chip) chip.click();
          var d = $('#challengeDesc');
          if (d) d.textContent = '挑战 · ' + CHALLENGES[k].name + '：' + CHALLENGES[k].desc;
        }, 60);
      });
    });
  }

  /* ---------- 生活建档：界面 ---------- */

  function renderArchive() {
    var list = $('#archiveList');
    if (!list) return;
    if (!state.profile) state.profile = {};
    var p = state.profile;
    list.innerHTML = '';

    ARCHIVE_QUESTIONS.forEach(function (q, i) {
      var answered = typeof p[q.key] === 'number';
      var locked = i > 0 && typeof p[ARCHIVE_QUESTIONS[i - 1].key] !== 'number';
      var block = document.createElement('div');
      block.className = 'arch-q' + (locked ? ' is-locked' : '');
      block.setAttribute('data-q', q.key);
      var opts = q.options.map(function (o) {
        var on = answered && p[q.key] === o.v;
        return '<button class="arch-opt' + (on ? ' is-on' : '') + '" data-aq="' + q.key + '" data-av="' + o.v + '">' +
          '<b>' + o.label + '</b><small>' + o.sub + '</small></button>';
      }).join('');
      block.innerHTML = '<p class="arch-scene">' + q.scene + '</p>' +
        '<p class="arch-text">' + q.text + '</p>' +
        '<div class="arch-opts">' + opts + '</div>';
      list.appendChild(block);
    });

    renderArchiveSummary();
    $('#archiveNext').disabled = !profileAnswered();
  }

  function renderArchiveSummary() {
    var box = $('#archiveSummary');
    var body = $('#summaryBody');
    if (!box || !body) return;
    if (!profileAnswered()) { box.hidden = true; return; }
    box.hidden = false;

    var p = state.profile;
    var meal = profileMeal();
    var fixed = profileFixed();
    var left = state.budget - fixed;
    var frugal = profileFixedFrugal();
    var fourYears = Math.max(0, left) * 48;

    var lines = [
      ['餐费（早 ' + p.breakfast + ' / 午 ' + p.lunch + ' / 晚 ' + p.dinner + ' 元）', fmtMoney(meal)],
      ['交通', fmtMoney(p.transport)],
      ['日用 + 通讯', fmtMoney(DAILY_COST + TELECOM_COST)],
      ['社交', fmtMoney(p.social)]
    ];
    var html = lines.map(function (l) {
      return '<div class="sum-line"><span>' + l[0] + '</span><b>' + l[1] + '</b></div>';
    }).join('');
    html += '<div class="sum-line total"><span>每月固定支出</span><b>' + fmtMoney(fixed) + '</b></div>';
    html += '<div class="sum-line"><span>生活费 ' + fmtMoney(state.budget) + ' 扣完还剩</span><b>' + (left >= 0 ? '+' : '−') + fmtMoney(Math.abs(left)) + '</b></div>';

    var note = left >= 0
      ? '按这个过法，四年能攒下约 ' + fmtMoney(fourYears) + '。'
      : '按这个过法，每个月要缺 ' + fmtMoney(-left) + '，得靠兼职或家里补。';
    if (frugal < fixed) {
      note += '<br>如果换成最省的过法（食堂 + 单车），每月能多攒 ' + fmtMoney(fixed - frugal) + '。';
    }
    html += '<p class="sum-note">' + note + '</p>';
    body.innerHTML = html;
  }

  function answerArchive(key, value) {
    if (!state.profile) state.profile = {};
    state.profile[key] = value;
    renderArchive();
    // 自动滚到下一条
    var idx = ARCHIVE_QUESTIONS.findIndex(function (q) { return q.key === key; });
    var next = ARCHIVE_QUESTIONS[idx + 1];
    if (next) {
      var el = document.querySelector('[data-q="' + next.key + '"]');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  function bindArchive() {
    $('#archiveList').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-aq]');
      if (!btn) return;
      answerArchive(btn.getAttribute('data-aq'), Number(btn.getAttribute('data-av')));
    });
    $('#archiveNext').addEventListener('click', function () {
      if (!profileAnswered()) return;
      go('setup');
    });
  }

  /* 输入 */
  function readInputs(commit) {
    var amount = parseInt($('#amount').value, 10);
    if (isFinite(amount)) {
      state.amount = Math.min(500, Math.max(1, amount));
      if (commit) $('#amount').value = state.amount;
    } else if (commit) {
      state.amount = 15;
      $('#amount').value = 15;
    }
    $('#amountEcho').textContent = state.amount;
    var perYear = (state.amount * 365).toLocaleString('zh-CN');
    $('#setupHint').textContent = state.amount === 15
      ? '每天一杯，一年就是 ' + perYear + ' 元。'
      : '每天 ' + state.amount + ' 元，一年就是 ' + perYear + ' 元。';
  }

  /* 习惯 chips */
  function bindHabit() {
    $('#habitChips').addEventListener('click', function (e) {
      var chip = e.target.closest('.chip');
      if (!chip) return;
      state.habit = chip.getAttribute('data-habit') === 'forever' ? 'forever' : Number(chip.getAttribute('data-habit'));
      $$('.chip', this).forEach(function (c) { c.classList.toggle('is-on', c === chip); });
    });
  }

  /* ---------- 时间机器（双模式） ---------- */

  var pendingSlider = null;

  function prepareMachine() {
    if (pendingSlider !== null) { state.slider = pendingSlider; pendingSlider = null; }
    var slider = $('#timeSlider');

    if (state.timelineMode === 'near') {
      slider.min = 0; slider.max = NEAR_MONTHS - 1; slider.step = 1;
      if (state.slider > NEAR_MONTHS - 1) state.slider = 0;
      $('#tlMid').textContent = '3 年半';
      $('#tlEnd').textContent = '7 年';
      $('#nearStage').hidden = false;
      $('#farStage').hidden = true;
      $('#rollBtn').hidden = true;
      $('#paceSeg').hidden = false;
      $('#readoutBox').hidden = true;        // 近期：主卡已表达清楚，读数收进抽屉
      $('#timelineWrap').hidden = false;
      $('#ledgerDrawer').hidden = true;
      $('#ledgerToggle').classList.remove('is-on');
      $('#nextMonthBtn').textContent = state.slider >= NEAR_MONTHS - 1 ? '看结局 →' : '下一个月 →';
      if (document.querySelector('#seasonLayer').childElementCount === 0) buildSeasonParticles();
    } else {
      slider.min = 0; slider.max = FAR_YEARS; slider.step = 1;
      // 长期模式依赖近期账本做种子：切过来时若账本未跑满，先补跑七年
      if (!state.near.done84) {
        runNearTo(NEAR_MONTHS - 1);
      }
      // 把 slider 钳到 0..30（年）。若之前停留在近期月份（0..83），跳到 0。
      if (state.slider > FAR_YEARS) state.slider = 0;
      $('#tlMid').textContent = '15 年';
      $('#tlEnd').textContent = '30 年';
      $('#nearStage').hidden = true;
      $('#farStage').hidden = false;
      $('#rollBtn').hidden = false;
      $('#paceSeg').hidden = true;
      $('#readoutBox').hidden = false;
      $('#timelineWrap').hidden = false;
      $('#nextMonthBtn').textContent = '继续 →';
    }
    slider.value = state.slider;

    $('#rateSeg').hidden = false;
    $('#inflationRow').hidden = false;
    sync();
    if (state.fast && state.fast.on) fastUpdateBar();
  }

  function sync() {
    var info = {};

    if (state.timelineMode === 'near') {
      renderNear();

    } else {
      // 长期
      var y = state.slider;
      state.far.years = y;
      var series = buildFarSeries();
      var actual = series.actual[y];
      var ideal = series.ideal[y];
      var zero = series.zero[y];

      var valueNum2 = $('#valueNum');
      var valueUnit2 = $('#valueUnit');
      var readout2 = $('.readout-value');
      readout2.classList.remove('is-text');
      var parts2 = readoutParts(actual);
      valueNum2.textContent = parts2.num;
      valueUnit2.textContent = parts2.unit;
      $('#readoutLabel').textContent = y === 0 ? '现在' : '第 ' + y + ' 年';
      $('#ghostLine').textContent = '理想：' + fmtMoney(ideal) + ' · 实际：' + fmtMoney(actual);

      $('#narration').textContent = narrationFar(y, actual, ideal);

      drawCurve();

      var slider2 = $('#timeSlider');
      slider2.style.setProperty('--p', (y / FAR_YEARS * 100) + '%');
    }

    $('#disclaimer').textContent = disclaimerText();
  }

  var CHALLENGES = {
    survive: { name: '1200 生存', budget: 1200, desc: '规则：不能借钱（额度 0）；生活费 1200，几乎月光。目标：撑到毕业。' },
    balance: { name: '2500 平衡', budget: 2500, desc: '规则：借款额度减半；生活费 2500。目标：存下一笔，学业别掉。' },
    poor: { name: '1500 逆袭', budget: 1500, desc: '规则：每月强制存 100 进钱袋；生活费 1500。目标：用几年把差距追回来。' }
  };

  var POCKET_NAMES = { money: '钱', skill: '能力', memory: '经历', relation: '人情', freedom: '选择权' };
  var POCKET_COLORS = { money: '#c9a86a', skill: '#7fa8a0', memory: '#d98a6a', relation: '#b58cb0', freedom: '#8fa3c9' };

  /* ---------- 近期：每月决策界面 ---------- */

  /** 本月的决策是否已完成（分配过，或该月无闲钱）。 */
  function monthDecided(monthIndex) {
    var d = state.near.decisions[monthIndex];
    if (d && d.plan) return true;
    return monthFreeMoney(monthIndex) <= 0;
  }

  /** 找到下一个还没决策的月份，没有则返回 NEAR_MONTHS。 */
  function nextUndecided(from) {
    for (var m = Math.max(0, from); m < NEAR_MONTHS; m++) {
      if (!monthDecided(m)) return m;
    }
    return NEAR_MONTHS;
  }

  /** 本月账单：收入 / 固定 / 承诺 / 分期 / 事件 / 结余 / 负债。 */
  function renderBill() {
    var box = $('#monthBill');
    if (!box) return;
    var m = state.slider;
    var n = state.near;
    var inc = monthlyAllowance(m) + monthGain(m) + ((n.repaidByMonth && n.repaidByMonth[m]) || 0);
    var fixed = monthlyBase(m);
    var rc = recurringTotal();
    var ins = installmentMonthly();
    var one = eventCostFor(m, n.decisions[m]) + accidentCostFor(m);
    var autoSave = n.lastAutoSave || 0;
    var cSave = n.lastChallengeSave || 0;
    var bal = inc - fixed - rc - ins - one - autoSave - cSave;
    var debt = debtTotal();
    var rows = [
      ['收入', fmtMoney(inc)],
      ['固定支出', '−' + fmtMoney(fixed)],
      ['持续承诺', '−' + fmtMoney(rc)],
      ['分期', '−' + fmtMoney(ins)],
      ['本月事件', '−' + fmtMoney(one)]
    ];
    var repayIn = (n.repaidByMonth && n.repaidByMonth[m]) || 0;
  if (repayIn > 0) rows.push(['别人还钱', '+' + fmtMoney(repayIn)]);
  if (autoSave > 0) rows.push(['每天省下（自动）', '−' + fmtMoney(autoSave)]);
    if (cSave > 0) rows.push(['强制储蓄（挑战）', '−' + fmtMoney(cSave)]);
    rows.push(['本月结余', (bal >= 0 ? '+' : '') + fmtMoney(bal)]);
    rows.push(['负债', fmtMoney(debt)]);
    box.innerHTML = '<span class="bill-title">本月账单</span>' + rows.map(function (r) {
      return '<span class="bill-item">' + r[0] + ' <b>' + r[1] + '</b></span>';
    }).join('');
  }


  function renderNear() {
    var month = Math.max(0, Math.min(NEAR_MONTHS - 1, state.slider));
    state.slider = month;
    runNearTo(month);
    // v104：每翻到新的一月，账本默认收起，让事件与选项先被看见
    var __mc = $('#monthCard'); if (__mc) __mc.classList.remove('is-open');
    var __det0 = $('#incomeDetail'); if (__det0) __det0.hidden = true;
    var __is0 = $('#incomeSummary'); if (__is0) { __is0.classList.remove('is-open'); __is0.setAttribute('aria-expanded', 'false'); }
    syncHeader(month);
    applySeason(month);

    var parts = monthParts(month);
    var label = '第 ' + parts.year + ' 年 · ' + parts.month + ' 月';
    $('#monthBadge').textContent = label;
    $('#monthLeft').textContent = '还剩 ' + (NEAR_MONTHS - month - 1) + ' 个月';
    $('#readoutLabel').textContent = label;
    renderYearStrip();
    renderFlavor(month);

    var free = monthFreeMoney(month);
    var ev = eventFor(month);
    var decided = state.near.decisions[month];

    // 收入摘要（一行），明细点开才看
    var summaryEl = $('#incomeSummaryText');
    if (summaryEl) {
      var __bal = monthBalance(month);
      summaryEl.textContent = '这个月的账　闲钱 ' + fmtMoney(free) + ' · 结余 ' + (__bal >= 0 ? '+' : '') + fmtMoney(__bal);
    }

    // 收入卡片
    $('#incAllow').textContent = fmtMoney(monthlyAllowance());
    if (monthGain(month) > 0) {
      $('#incExtraRow').hidden = false;
      $('#incExtraLabel').textContent = '额外收入';
      $('#incExtra').textContent = '+' + fmtMoney(monthGain(month));
    } else {
      $('#incExtraRow').hidden = true;
    }
    $('#incBase').textContent = '−' + fmtMoney(monthlyBase(month));
    $('#incHabit').textContent = '−' + fmtMoney(state.amount * 30);
    $('#incFree').textContent = fmtMoney(free);

    // 事件卡片
    var evBody = $('#specialBody');
    if (ev) {
      $('#specialCard').hidden = false;
      $('#specialTag').textContent = ev.tag + (ev.date ? ' · ' + ev.date : '');
      var __sno = $('#specialNo'); if (__sno) __sno.textContent = '事件 ' + ((month + 1) < 10 ? '0' : '') + (month + 1);
      var __stl = $('#specialTitle'); if (__stl) __stl.textContent = ev.title;
      $('#specialText').textContent = ev.text;
      // 每个日子配一张内联 SVG 插画（离线可用）
      var sceneEl = $('#specialScene');
      sceneEl.innerHTML = sceneHTML(ev, decided);
      evBody.innerHTML = '';

      var chosenOpt = (ev.options || []).filter(function (o) { return o.key === (decided && decided.eventChoice); })[0];

      if (decided && decided.eventChoice) {
        if (ev.key === 'concert' && chosenOpt && chosenOpt.win === false) {
          evBody.innerHTML = '<p class="special-done">3 秒售罄。你守着页面刷了十分钟。</p>' +
            '<button class="mini-btn yes" data-ev="scalper" data-base="' + (chosenOpt.cost || 680) + '">找黄牛（行情 +' + fmtMoney(ev.scalper.extra) + '）</button>' +
            '<button class="mini-btn no" data-ev="giveup">算了</button>';
        } else if (decided.eventChoice === 'scalper') {
          evBody.innerHTML = '<p class="special-done">' +
            (ev.scalper && ev.scalper.fake ? '票是假的。钱退不回来。' : '你从黄牛手里买到了票，贵了 300。') + '</p>';
        } else if (decided.eventChoice === 'giveup') {
          evBody.innerHTML = '<p class="special-done">你放弃了这场演出。</p>';
        } else if (chosenOpt) {
          var costText = chosenOpt.cost ? '（−' + fmtMoney(chosenOpt.cost) + '）' : '';
          evBody.innerHTML = '<p class="special-done">你选择了：' + chosenOpt.label + costText + ((chosenOpt.win === false) ? '（' + (chosenOpt.failText || '没接上') + '）' : '') + '</p>';
        }
        // 事件花掉的钱直接从本月闲钱里出，把"还剩多少"摆出来
        if (eventResolved(ev, decided)) {
          var spend = eventCostFor(month, decided);
          if (spend > 0) {
            evBody.innerHTML += '<p class="comp-hint">这件事花掉 ' + fmtMoney(spend) +
              '，这个月还剩 ' + fmtMoney(free) + ' 可以分配。</p>';
          }
        }
      } else if (ev.options && ev.options.length) {
        var html = '';
        if (ev.companions) {
          html += '<div class="comp-row">' + ev.companions.map(function (c) {
            return '<button class="chip comp-chip' + (c.key === travelCompanion ? ' is-on' : '') + '" data-comp="' + c.key + '">' + c.name + '</button>';
          }).join('') + '</div>' +
            '<p class="comp-hint">跟谁去，会影响花销；下面价格按同行者系数即时换算。</p>';
        }
        html += ev.options.map(function (o) {
      var __subTxt = o.sub || '';
      if (ev.companions && o.cost && travelCompanion && travelCompanion !== 'solo') {
        var __cc = ev.companions.filter(function (c) { return c.key === travelCompanion; })[0];
        if (__cc) __subTxt = __subTxt.replace(fmtMoney(o.cost), fmtMoney(Math.round(o.cost * __cc.factor / 10) * 10));
      }
          var badge = o.kind ? '<span class="opt-kind ' + o.kind + '">' + (OPT_TAGS[o.kind] || '') + '</span>' : '';
          return '<button class="mini-btn' + (o.key === 'skip' ? ' no' : '') + '" data-ev="' + o.key + '">' +
            '<b>' + badge + o.label + '</b>' + (o.sub ? '<small>' + __subTxt + '</small>' : '') + payHintFor(o) + '</button>';
        }).join('');
        html += '<p class="comp-hint">生活费先出，不够再动对应的口袋；应急备用金会单独问你。</p>';
        evBody.innerHTML = html;
      }
    } else {
      $('#specialCard').hidden = true;
    }

    // —— 第二幕：意外卡 ——
    var accCard = $('#accidentCard');
    var acc = accidentFor(month);
    if (acc) {
      accCard.hidden = false;
      $('#accidentEmoji').textContent = acc.emoji;
      $('#accidentTitle').textContent = acc.name;
      $('#accidentText').textContent = acc.text;
      $('#accidentProb').textContent = '这个场景下的触发概率 ' +
        (ACCIDENT_RATE[acc.key] * 100).toFixed(1) + '%（按真实年化概率换算到这个场景）';
      var accBody = $('#accidentBody');
      if (decided && decided.accidentChoice) {
        var aopt = (acc.options || []).filter(function (o) { return o.key === decided.accidentChoice; })[0];
        accBody.innerHTML = '<p class="special-done">你的选择：' + (aopt ? aopt.label : '') + '</p>';
      } else {
        accBody.innerHTML = acc.options.map(function (o) {
          return '<button class="mini-btn' + (o.cost ? '' : ' no') + '" data-acc="' + o.key + '">' +
            '<b>' + o.label + '</b><small>' + o.sub + '</small></button>';
        }).join('');
      }
    } else {
      accCard.hidden = true;
    }

    // —— 换挡提示：这个月比第一个月存得少，就问要不要下个月降档 ——
    var gearCard = $('#gearCard');
    var gearStatus = $('#gearStatus');
    var baseSaved = state.near.baseline;
    var downgradedNow = !!(state.near.gearSet && state.near.gearSet[month]);

    gearCard.hidden = true;
    if (downgradedNow) {
      gearStatus.hidden = false;
      gearStatus.textContent = '这个月降档中：食堂 + 单车 + 少出去，固定支出降到 ' +
        fmtMoney(profileFixedDowngraded()) + '。' +
        (gearDowngradeCount() > 3 ? '（已超过 3 次，不再调回）' : '下个月自动调回原档。');
    } else {
      gearStatus.hidden = true;
    }

    if (state.pace === 'monthly' && month >= 1 && typeof baseSaved === 'number' && canDowngrade() &&
      gearDowngradeCount() <= 3 && eventResolved(ev, decided) && !(decided && decided.gearChoice)) {
      var freeNow = monthFreeMoney(month);
      var drop = baseSaved - freeNow;
      // 第一个月通常没什么非必要开销，后面自然花得多；只有比第一个月少存 150 元以上才提示
      if (drop >= 150) {
        gearCard.hidden = false;
        $('#gearText').textContent = '第一个月你能存下 ' + fmtMoney(baseSaved) +
          '，这个月只剩 ' + fmtMoney(freeNow) + '（少了 ' + fmtMoney(drop) + '，超过 ' + fmtMoney(150) + ' 才提示）。';
        $('#gearRule').textContent = '规则：降档只影响下一个月，再下个月自动调回原档；' +
          '累计降档超过 3 次后不再调回。你目前降档 ' + gearDowngradeCount() + ' 次。';
      }
    }

    // —— 节奏相关界面：学年方案 / 学年结算 / 逐月决策 ——
    var grid = $('#decideGrid');
    var planCard = $('#planCard');
    var settleCard = $('#yearSettle');
    var y = yearIndex(month);
    var yearPlan = state.near.plans[y];
    var isYearEnd = (month % 12) === 11;
    var spPending = !eventResolved(ev, decided);

    planCard.hidden = true;
    settleCard.hidden = true;

    if (state.pace === 'yearly' && !yearPlan) {
      // 学年开始（或刚切到学年模式）：先定方案
      planCard.hidden = false;
      setIncomeVisible(false);
      $('#planTitle').textContent = '第 ' + (y + 1) + ' 年，你的钱怎么分？';
      var plist = $('#planList');
      plist.innerHTML = '';
      PLANS.forEach(function (p) {
        var btn = document.createElement('button');
        btn.className = 'plan-item';
        btn.setAttribute('data-plan', p.key);
        btn.innerHTML = '<span class="plan-icon">' + p.icon + '</span>' +
          '<span class="plan-body"><b>' + p.name + '</b><small>' + p.desc + '</small></span>';
        plist.appendChild(btn);
      });
      $('#decideTitle').textContent = '';
      grid.innerHTML = '';
      $('#monthLogWrap').hidden = true;
    } else if (state.pace === 'yearly' && isYearEnd && yearPlan && !spPending) {
      // 学年结束：结算卡
      settleCard.hidden = false;
      setIncomeVisible(false);
      grid.innerHTML = '';
      $('#decideTitle').textContent = '';
      $('#monthLogWrap').hidden = true;
      renderYearSettle(y);
    } else if (state.pace === 'yearly') {
      // 学年模式普通月份：按方案自动安排
      setIncomeVisible(true);
      $('#decideTitle').textContent = spPending ? '这件事得你自己决定。' : '这个月按你的方案自动安排。';
      grid.innerHTML = '';
      if (decided && decided.plan) {
        POCKETS.forEach(function (k) {
          var v = decided.plan[k] || 0;
          if (v <= 0) return;
          var div = document.createElement('div');
          div.className = 'decide-item is-done';
          div.innerHTML = '<span class="d-icon">' + POCKET_ICONS[k] + '</span>' +
            '<span class="d-body"><b>' + POCKET_NAMES[k] + '</b><small>' + fmtMoney(v) + '</small></span>';
          grid.appendChild(div);
        });
      }
    } else if (!eventResolved(ev, decided) || !accidentResolved(month)) {
      // 先经历事件（和它的第二幕），再看这个月能剩多少、怎么存（v104：未处理完时不再堆说明，让事件与选项独自占场）
      setIncomeVisible(true);
      $('#decideTitle').textContent = '';
      grid.innerHTML = '';
    } else if (free <= 0) {
      setIncomeVisible(true);
      $('#decideTitle').textContent = '这个月没有闲钱可以分。';
      grid.innerHTML = '<p class="decide-empty">生活费刚好够用。很多人是这样过的。</p>';
    } else if (decided && decided.plan) {
      setIncomeVisible(true);
      $('#decideTitle').textContent = '你已经安排了这个月。';
      grid.innerHTML = '';
      POCKETS.forEach(function (k) {
        var v = decided.plan[k] || 0;
        if (v <= 0) return;
        var div = document.createElement('div');
        div.className = 'decide-item is-done';
        div.innerHTML = '<span class="d-icon">' + POCKET_ICONS[k] + '</span>' +
          '<span class="d-body"><b>' + POCKET_NAMES[k] + '</b><small>' + fmtMoney(v) + '</small></span>';
        grid.appendChild(div);
      });
    } else {
      setIncomeVisible(true);
      $('#decideTitle').textContent = '这 ' + fmtMoney(free) + ' 闲钱，你想怎么放？';
      grid.innerHTML = '';
      DECISIONS.forEach(function (d) {
        var btn = document.createElement('button');
        btn.className = 'decide-item';
        btn.setAttribute('data-decide', d.key);
        btn.innerHTML = '<span class="d-icon">' + d.icon + '</span>' +
          '<span class="d-body"><b>' + d.label + '</b><small>' + d.note + '</small></span>';
        grid.appendChild(btn);
      });
        // 分配器：5 个口袋滑块 + 合计 + 确认
        var alloc = document.createElement('div');
        alloc.className = 'alloc-panel';
        alloc.id = 'allocPanel';
        alloc.innerHTML = '<div class="alloc-rows">' + POCKETS.map(function (k) {
          return '<label class="alloc-row"><span class="alloc-name">' + POCKET_ICONS[k] + ' ' + POCKET_NAMES[k] + '</span>' +
            '<input type="range" min="0" max="' + Math.floor(free / 10) * 10 + '" step="10" value="0" data-pk="' + k + '" aria-label="分给' + POCKET_NAMES[k] + '多少">' +
            '<span class="alloc-val" data-pv="' + k + '">0 元</span></label>';
        }).join('') + '</div>' +
          '<div class="alloc-foot"><span data-alloc-total>已分 0 元 / 共 ' + fmtMoney(free) + '</span>' +
          '<span><button type="button" class="btn" id="allocOk" disabled>按这个分</button> ' +
          '<button type="button" class="btn btn-ghost" id="allocClear">清零</button></span></div>';
        grid.appendChild(alloc);
        var __ok = alloc.querySelector('#allocOk');
        var __totEl = alloc.querySelector('[data-alloc-total]');
        function __syncAlloc() {
          var total = 0;
          POCKETS.forEach(function (k) { var el = alloc.querySelector('[data-pk="' + k + '"]'); var v = Number(el && el.value) || 0; total += v; var pv = alloc.querySelector('[data-pv="' + k + '"]'); if (pv) pv.textContent = fmtMoney(v); });
          __totEl.textContent = '已分 ' + fmtMoney(total) + ' / 共 ' + fmtMoney(free);
          __ok.disabled = total <= 0 || total > free;
        }
        alloc.addEventListener('input', function (e) { if (e.target && e.target.getAttribute && e.target.getAttribute('data-pk')) __syncAlloc(); });
        alloc.querySelector('#allocClear').addEventListener('click', function () { POCKETS.forEach(function (k) { var el = alloc.querySelector('[data-pk="' + k + '"]'); if (el) el.value = 0; }); __syncAlloc(); });
        __ok.addEventListener('click', function () { var plan = {}; POCKETS.forEach(function (k) { var el = alloc.querySelector('[data-pk="' + k + '"]'); plan[k] = Number(el && el.value) || 0; }); decidePlan(plan); });
        __syncAlloc();
    }

    // 本月账本
    renderMonthLog(month);

    // 身上现金与五口袋
    var total = nearPocketTotal();
    var readout = $('.readout-value');
    readout.classList.remove('is-text');
    var parts = readoutParts(total);
    $('#valueNum').textContent = parts.num;
    $('#valueUnit').textContent = parts.unit;
    var __dt = debtTotal();
    $('#ghostLine').textContent = '五口袋 ' + fmtMoney(total) + ' · 手上现金 ' + fmtMoney(state.near.cash) + (__dt > 0 ? ' · 负债 ' + fmtMoney(__dt) : '');
    renderBill();

    renderPockets();
    renderRelations();
    renderProfile();
    renderStats();
    renderPrices();
    $('#narration').textContent = narrationNear(month, ev);
    $('#timeSlider').style.setProperty('--p', (month / (NEAR_MONTHS - 1) * 100) + '%');

    // 节奏标签
    $$('.pace-item').forEach(function (b) {
      b.classList.toggle('is-on', b.getAttribute('data-pace') === state.pace);
    });

    // 按钮文案
    var nextBtn = $('#nextMonthBtn');
    if (state.pace === 'yearly') {
      if (!yearPlan) nextBtn.textContent = '先定一个方案';
      else if (spPending) nextBtn.textContent = '先决定这件事';
      else if (isYearEnd) nextBtn.textContent = month >= NEAR_MONTHS - 1 ? '看结局 →' : '下一年 →';
      else nextBtn.textContent = '继续这一年 →';
    } else {
      nextBtn.textContent = month >= NEAR_MONTHS - 1 ? '看结局 →' : '下一个月 →';
    }
    $('#resetMonthBtn').hidden = !(decided && (decided.plan || decided.eventChoice));
    $('#playBtn').textContent = '▶ 快进（自动按「存起来」走完）';

    // 自动推进状态与翻页动画
    var pauseBtn = $('#pauseBtn');
    if (pauseBtn) {
      pauseBtn.hidden = false;
      pauseBtn.classList.toggle('is-on', state.autoPaused);
      pauseBtn.textContent = state.autoPaused ? '▶' : '⏸';
      pauseBtn.title = state.autoPaused ? '恢复自动推进' : '暂停自动推进';
    }
    var card = $('#monthCard');
    if (card && lastRenderedMonth !== month) {
      lastRenderedMonth = month;
      card.classList.remove('flip-in');
      void card.offsetWidth;          // 重启动画
      card.classList.add('flip-in');
    }
  
    renderEcho();
    renderFriendCard();
    renderPocketsLive();
    checkAchievements();
    if (state.fast && state.fast.on && state.timelineMode === 'near') { fastSyncNextBtn(); fastUpdateBar(); }
  }

  var lastRenderedMonth = -1;

  /** 学年结算卡：这一年你换了什么。 */
  function renderYearSettle(y) {
    var from = y * 12;
    var to = Math.min(NEAR_MONTHS - 1, from + 11);
    var parts = monthParts(from);
    var auto = 0, manual = 0, touched = 0;
    for (var m = from; m <= to; m++) {
      var d = state.near.decisions[m];
      if (!d || !d.plan) continue;
      touched++;
      if (d.auto) auto++; else manual++;
    }
    // 这一年发生的事
    var events = state.near.events.filter(function (e) { return e.y >= parts.year && e.y < parts.year + 1; });
    var chose = events.filter(function (e) { return e.chosen; });
    var skipped = events.filter(function (e) { return e.chosen === false; });
    var trips = events.filter(function (e) { return e.t && e.t.indexOf('去了') === 0; });

    $('#settleTitle').textContent = '第 ' + (y + 1) + ' 年结束了';
    var body = $('#settleBody');
    var lines = [];
    lines.push('<div class="settle-line"><span>这一年你亲手决定的月份</span><b>' + manual + ' 个</b></div>');
    lines.push('<div class="settle-line"><span>按方案自动跑的月份</span><b>' + auto + ' 个</b></div>');
    if (trips.length) lines.push('<div class="settle-line"><span>去过的地方</span><b>' + trips.map(function (t) { return t.t.replace('去了', ''); }).join('、') + '</b></div>');
    if (chose.length) lines.push('<div class="settle-line"><span>你选择花掉的</span><b>' + chose.length + ' 次</b></div>');
    if (skipped.length) lines.push('<div class="settle-line"><span>你放过的</span><b>' + skipped.length + ' 次</b></div>');
    lines.push('<div class="settle-line"><span>年末五口袋</span><b>' + fmtMoney(nearPocketTotal()) + '</b></div>');
    var quote = auto > manual
      ? '这一年大部分时间，钱是按习惯自己走的。'
      : '这一年你几乎每个月都亲自管了钱。';
    body.innerHTML = lines.join('') + '<p class="settle-quote">' + quote + '</p>';
  }

  /** 顶部三行摘要（身份 / 学校 / 生日）。 */
  function syncHeader() {
    // 目前不需要额外元素，保留钩子便于后续加抬头信息
  }

  /** 按真实月份切换背景季节：春 3–5、夏 6–8、秋 9–11、冬 12–2。 */
  function applySeason(monthIndex) {
    var m = monthParts(monthIndex).month;
    var season = (m >= 3 && m <= 5) ? 'spring'
      : (m >= 6 && m <= 8) ? 'summer'
        : (m >= 9 && m <= 11) ? 'autumn' : 'winter';
    if (document.body.getAttribute('data-season') !== season) {
      document.body.setAttribute('data-season', season);
      buildSeasonParticles();
    }
  }

  /* ---------- 学年模式：定方案 → 自动跑 → 特殊日子打断 ---------- */

  function yearIndex(monthIndex) { return Math.floor(monthIndex / 12); }

  /** 把百分比方案换算成这个月的具体金额。 */
  function scalePlan(split, free) {
    var out = {};
    var used = 0;
    POCKETS.forEach(function (k) {
      var v = Math.round(free * (split[k] || 0));
      out[k] = v;
      used += v;
    });
    // 四舍五入的零头补进钱袋
    out.money = (out.money || 0) + (free - used);
    return out;
  }

  /** 选一个学年方案，然后自动跑这一年。 */
  function choosePlan(key) {
    var plan = null;
    PLANS.forEach(function (p) { if (p.key === key) plan = p; });
    if (!plan) return;
    state.near.plans[yearIndex(state.slider)] = plan.split;
    autoRunYear();
  }

  /** 小学年模式里，小事件按学年方案自动决定。 */
  function autoResolveEvent(m, ev) {
    var d = state.near.decisions[m] || {};
    if (d.eventChoice) return;
    var plan = state.near.plans[yearIndex(m)] || state.near.plans[yearIndex(m) - 1] || {};
    var opts = (ev.options || []).slice();
    if (!opts.length) return;

    // 有"花 / 不花"配对时，按学年方案的份额决定
    var yes = opts.filter(function (o) { return o.key === 'yes' || o.key === 'meal' || o.key === 'gift'; })[0];
    var skip = opts.filter(function (o) { return o.key === 'skip'; })[0];
    if (yes && skip) {
      var share = plan[yes.pocket] || 0;
      d.eventChoice = share >= 0.2 ? yes.key : 'skip';
      state.near.decisions[m] = d;
      return;
    }

    // 其它事件：挑一个真实存在的最省选项，绝不写不存在的 key
    var cheapest = opts.slice().sort(function (a, b) { return (a.cost || 0) - (b.cost || 0); })[0];
    d.eventChoice = cheapest.key;
    state.near.decisions[m] = d;
  }

  /**
   * 从当前月开始，按方案自动跑到「本学年结束」或「下一个大日子」。
   * 小事件按方案自动决定，不会停下来打扰玩家。
   */
  function autoRunYear() {
    var start = state.slider;
    var y = yearIndex(start);
    var plan = state.near.plans[y];
    if (!plan) return;
    var end = Math.min(NEAR_MONTHS - 1, y * 12 + 11);

    for (var m = start; m <= end; m++) {
      var d = state.near.decisions[m];
      var ev = eventFor(m);

      // 大日子：还没决定就停下来问
      if (isMajorEvent(ev) && !(d && d.eventChoice)) {
        state.slider = m;
        renderNear();
        return;
      }
      // 小事件：按方案自动决定
      if (isAskingEvent(ev) && !(d && d.eventChoice)) {
        autoResolveEvent(m, ev);
      }
      // 普通月份：按方案自动分配
      if (!(d && d.plan)) {
        var free = monthFreeMoney(m);
        if (free > 0) {
          // v112：保留本月已做的事件/意外选择，只补 plan；旧写法 {plan,auto} 会把 eventChoice 冲掉，
          // 导致学年模式下“选了事件 → 自动跑年 → 选择丢失 → 事件下月继续出现”
          state.near.decisions[m] = Object.assign({}, d || {}, { plan: scalePlan(plan, free), auto: true });
        }
      }
    }
    state.slider = end;
    renderNear();
  }

  /** 进入下一学年。 */
  function nextYear() {
    var next = Math.min(NEAR_MONTHS - 1, (yearIndex(state.slider) + 1) * 12);
    state.slider = next;
    $('#timeSlider').value = state.slider;
    renderNear();
  }

  /** 统计：手动决定 vs 自动跑。 */
  function paceStats() {
    var auto = 0, manual = 0;
    for (var m = 0; m < NEAR_MONTHS; m++) {
      var d = state.near.decisions[m];
      if (!d || !d.plan) continue;
      if (d.auto) auto++; else manual++;
    }
    return { auto: auto, manual: manual };
  }

  /* ---------- 生活建档：首月过一遍日子 ---------- */

  // 固定项（不在建档里问，直接计入）
  var DAILY_COST = 180;    // 洗护、纸巾、杂项
  var TELECOM_COST = 49;  // 校园套餐

  // 五个微场景：每项选出来的数字要么是"每天"，要么是"每月"
  var ARCHIVE_QUESTIONS = [
    {
      key: 'breakfast', unit: 'day', scene: '第 1 天 · 早上',
      text: '闹钟响了三次。你冲出宿舍，食堂已经排上了队。',
      options: [
        { v: 4, label: '食堂吃', sub: '一碗粥 + 一个包子，4 元' },
        { v: 5, label: '路上买', sub: '包子豆浆，5 元' },
        { v: 8, label: '点外卖', sub: '懒得动，8 元' }
      ]
    },
    {
      key: 'lunch', unit: 'day', scene: '第 3 天 · 中午',
      text: '室友都在点外卖。食堂的队从二楼排到了一楼。',
      options: [
        { v: 12, label: '去食堂', sub: '一荤一素，12 元' },
        { v: 18, label: '混着吃', sub: '食堂 + 偶尔外卖，18 元' },
        { v: 25, label: '跟室友点外卖', sub: '25 元' }
      ]
    },
    {
      key: 'dinner', unit: 'day', scene: '第 5 天 · 晚上',
      text: '晚自习结束，食堂快关门了。',
      options: [
        { v: 10, label: '食堂剩什么吃什么', sub: '10 元' },
        { v: 15, label: '校门口小炒', sub: '15 元' },
        { v: 22, label: '夜宵外卖', sub: '22 元' }
      ]
    },
    {
    key: 'transport', unit: 'month', scene: '第 6 天 · 出门',
    text: '从宿舍到教学楼 1.8 公里。走路二十分钟，骑车七八分钟。',
    options: [
      { v: 0, label: '走过去', sub: '0 元/月 · 二十分钟，顺便听两首歌' },
      { v: 15, label: '共享单车月卡', sub: '15 元/月' },
      { v: 40, label: '电动车月卡', sub: '40 元/月 · 充电和停车' }
    ]
    },
    {
      key: 'social', unit: 'month', scene: '第 7 天 · 周末',
      text: '社团群里说这周末聚餐，AA 65。',
      options: [
        { v: 50, label: '很少出去', sub: '50 元/月' },
        { v: 100, label: '偶尔聚聚', sub: '100 元/月' },
        { v: 200, label: '局挺多', sub: '200 元/月' }
      ]
    }
  ];

  function profileAnswered() {
    var p = state.profile;
    if (!p) return false;
    return ARCHIVE_QUESTIONS.every(function (q) { return typeof p[q.key] === 'number'; });
  }

  function profileMeal() {
    var p = state.profile;
    if (!p) return 0;
    return ((p.breakfast || 0) + (p.lunch || 0) + (p.dinner || 0)) * 30;
  }

  /** 每月固定支出（不含波动）。 */
  function profileFixed() {
    var p = state.profile;
    if (!p) return Math.round(state.budget * 0.55);
    return profileMeal() + (p.transport || 0) + DAILY_COST + TELECOM_COST + (p.social || 0);
  }

  /** 同样的画像换成最省的一档，用来做对照。 */
  function profileFixedFrugal() {
    return (4 + 12 + 10) * 30 + 0 + DAILY_COST + TELECOM_COST + 50;
  }

  /**
   * 降一档：在现有档案基础上每顿各砍一点、交通改单车、社交减半，
   * 但不低于最省的下限。已经是最省的人降不动。
   */
  function profileFixedDowngraded() {
    var p = state.profile;
    if (!p || !profileAnswered()) return profileFixedFrugal();
    var b = Math.max(4, (p.breakfast || 0) - 2);
    var l = Math.max(12, (p.lunch || 0) - 3);
    var d = Math.max(10, (p.dinner || 0) - 2);
    var transport = Math.min(typeof p.transport === 'number' ? p.transport : 15, 15);
    var social = Math.max(50, Math.round((p.social || 0) / 2));
    return (b + l + d) * 30 + transport + DAILY_COST + TELECOM_COST + social;
  }

  /** 还能不能再降。 */
  function canDowngrade() {
    return profileFixedDowngraded() < profileFixed();
  }

  /* ---------- 事件引擎：按月份确定性生成 ---------- */

  function monthRng(m) {
    return mulberry32(20260901 + m * 7919 + (state.birthday || 6) * 31);
  }

  /** 按月缓存事件，保证回看/回放时结果不变。 */
  function eventFor(monthIndex) {
    var n = state.near;
    if (!n.eventCache) n.eventCache = {};
    if (Object.prototype.hasOwnProperty.call(n.eventCache, monthIndex)) return n.eventCache[monthIndex];
    var ev = null;
    try { ev = buildEvent(monthIndex); } catch (e) { ev = null; }
    n.eventCache[monthIndex] = ev;
    return ev;
  }

  /**
   * 事件池：每个事件声明"哪几个月可能出现"+"在什么状态下可能出现"。
   * 生成时先按状态筛候选，再按优先级 + 月份种子挑一个。
   * 这样同一个月份在不同状态下会遇到不同的事，重复感自然下降。
   *
   * 选项分三类：kind: 'save'（省钱）/ 'invest'（投资）/ 'relate'（关系），
   * 除了钱，还会改变状态层（st）。
   */
  var EVENT_POOL = [
    /* ---------- 学业线 ---------- */
    {
      months: [6, 1], priority: 3,
      when: function (s) { return s.study <= 3; },
      build: function (parts) {
        return {
          key: 'final', tag: '期末', date: parts.month + ' 月下旬', major: true, scene: 'final',
          title: '这学期有点悬',
          text: '两门课点名你都没到，作业拖到最后一天才交。期末周来了。',
          options: [
            { key: 'cram', kind: 'invest', label: '报个冲刺班', sub: '300 元 · 学业 +2', cost: 300, pocket: 'skill', st: { study: 2 }, memory: '期末报了冲刺班' },
            { key: 'self', kind: 'save', label: '自己啃，通宵突击', sub: '0 元 · 学业 +0.5 · 身体 −1', cost: 0, st: { study: 0.5, body: -1 }, memory: '期末通宵突击' },
            { key: 'giveup', kind: 'save', label: '摆烂，能过就过', sub: '0 元 · 学业 −1', cost: 0, st: { study: -1 }, memory: '期末摆烂了' }
          ]
        };
      }
    },
    {
      months: [6, 1], priority: 2,
      when: function (s) { return s.study > 3; },
      build: function (parts) {
        return {
          key: 'final', tag: '期末', date: parts.month + ' 月下旬', major: false, scene: 'final',
          title: '期末周',
          text: ((state.near.stats.body || 5) <= 3 ? '你已经连着一周没在两点前睡。书翻到第三遍，字开始飘。' : ((state.near.stats.study || 0) >= 7 ? '该背的都背了，剩下的看状态。图书馆的位置得靠抢。' : '该背的还没背完，剩下的看运气。图书馆的位置得靠抢。')),
          options: [
            { key: 'study', kind: 'invest', label: '泡图书馆两周', sub: '80 元 · 学业 +1.5 · 身体 −1', cost: 80, pocket: 'skill', st: { study: 1.5, body: -1 }, memory: '期末泡了两周图书馆' },
            { key: 'normal', kind: 'save', label: '正常复习', sub: '0 元 · 学业 +0.5', cost: 0, st: { study: 0.5 }, memory: '期末正常复习' },
            { key: 'slack', kind: 'save', label: '看情况，先玩两天', sub: '0 元 · 学业 −0.5 · 经历 +1', cost: 0, st: { study: -0.5, exp: 1 }, memory: '期末先玩了两天' }
          ]
        };
      }
    },
    {
      months: [6, 1], priority: 2,
      when: function (s) { return s.study >= 7; },
      build: function (parts) {
        return {
          key: 'scholar', tag: '奖学金', date: parts.month + ' 月', major: false, scene: 'final', noAccident: true,
          title: '奖学金评选',
          text: '成绩排在前面，辅导员问你要不要申请国家励志奖学金。材料不少。',
          options: [
            { key: 'apply', kind: 'invest', label: '认真准备材料', sub: '0 元 · 学业 +1 · 拿到 5,000', cost: 0, st: { study: 1 }, memory: '申请了奖学金', gain: 5000, flag: 'scholarDone' },
            { key: 'skip', kind: 'save', label: '太麻烦，不申', sub: '0 元', cost: 0, flag: 'scholarDone' },
            { key: 'share', kind: 'relate', label: '把名额让给室友', sub: '0 元 · 交情 +3', cost: 0, rel: 3, memory: '把奖学金名额让给了室友', flag: 'scholarDone' }
          ]
        };
      }
    },
    {
      months: [12], priority: 2,
      when: function (s, m, year) { return year >= 3; },
      build: function (parts) {
        return {
          key: 'kaoyan', tag: '考研', date: '12 月下旬', major: true, scene: 'kaoyan',
          title: '考研报名最后一天',
          text: '江苏报名费 120 元。报不报，这是个岔路口。',
          options: [
            { key: 'full', kind: 'invest', label: '报名 + 冲刺班', sub: '620 元 · 学业 +2', cost: 620, pocket: 'skill', st: { study: 2 }, memory: '报名考研，还报了冲刺班' },
            { key: 'signup', kind: 'invest', label: '只报名', sub: '120 元 · 学业 +0.5', cost: 120, pocket: 'skill', st: { study: 0.5 }, memory: '报了考研' },
            { key: 'job', kind: 'save', label: '直接找工作', sub: '0 元 · 经历 +1', cost: 0, st: { exp: 1 }, memory: '没考研，直接找工作' }
          ]
        };
      }
    },
    {
      months: [12], priority: 1,
      when: function () { return true; },
      build: function (parts) {
        return {
          key: 'cet', tag: '四六级', date: '12 月中旬', major: false, scene: 'cet',
          title: '四六级报名',
          text: '江苏笔试 30 元/人。过了六级，简历上能多写一行。',
          options: [
            { key: 'full', kind: 'invest', label: '报名 + 真题', sub: '80 元 · 学业 +1', cost: 80, pocket: 'skill', st: { study: 1 }, memory: '四六级认真准备了' },
            { key: 'signup', kind: 'save', label: '只报名', sub: '30 元 · 学业 +0.3', cost: 30, pocket: 'skill', st: { study: 0.3 }, memory: '报了四六级' },
            { key: 'skip', kind: 'save', label: '不考了', sub: '0 元 · 学业 −0.5', cost: 0, st: { study: -0.5 }, memory: '放弃四六级' }
          ]
        };
      }
    },

    /* ---------- 钱线 ---------- */
    {
      months: [1], priority: 3,
      when: function () { return true; },
      build: function (parts) {
        return {
          key: 'winter-home', tag: '寒假', date: '1 月中下旬', major: false, scene: 'winter-home',
          title: '回家过年',
          text: '南京南到家里的高铁。学生票一年只有 4 次，且限家—校区间。',
          options: [
            { key: 'hsr', kind: 'relate', label: '高铁回家', sub: '400 元 · 交情 +2', cost: 400, pocket: 'relation', rel: 2, st: { social: 1 }, memory: '坐高铁回家过年' },
            { key: 'hard', kind: 'save', label: '12 小时硬座', sub: '200 元 · 交情 +1 · 身体 −1', cost: 200, pocket: 'relation', rel: 1, st: { body: -1 }, memory: '坐硬座回家' },
            { key: 'stay', kind: 'save', label: '留校打工', sub: '收入 +800 · 经历 +1 · 交情 −2', cost: 0, gain: 800, st: { exp: 1, social: -1 }, rel: -2, memory: '寒假留校打工没回家' }
          ]
        };
      }
    },
    {
      months: [2], priority: 3,
      when: function () { return true; },
      build: function (parts) {
        return {
          key: 'lucky-money', tag: '春节', date: '2 月中旬', major: false, scene: 'lucky-money',
          title: '压岁钱怎么用',
          text: '长辈给的 2,000 元压岁钱到账了。这是你一年里最大的一笔“横财”。',
          options: [
            { key: 'save', kind: 'save', label: '一分不动，全存起来', sub: '0 元 · 全进钱袋', cost: 0, moveToMoney: 2000, memory: '压岁钱全存了' },
            { key: 'family', kind: 'relate', label: '请家里人吃顿饭', sub: '300 元 · 交情 +3', cost: 300, pocket: 'relation', rel: 3, st: { social: 1 }, memory: '用压岁钱请家人吃饭' },
            { key: 'want', kind: 'save', label: '买一直想要的东西', sub: '800 元 · 经历 +1', cost: 800, pocket: 'memory', st: { exp: 1 }, memory: '用压岁钱买了想要的东西' }
          ]
        };
      }
    },
    {
      months: [3, 9], priority: 2,
      when: function () { return true; },
      build: function (parts) {
        var spring = parts.month === 3;
        return {
          key: spring ? 'newterm' : 'newterm2', tag: spring ? '春季开学' : '秋季开学',
          date: parts.month + ' 月初', major: false, scene: spring ? 'newterm' : 'newterm2',
          title: '开学采购',
          text: ((state.near.debt && (state.near.debt.online || 0) > 0) ? '教材、打印、日用品。分期还没还完，这一学期的书单又来了。' : '教材、打印、日用品。一学期 300 元起步，但怎么买是你的事。'),
          options: [
            { key: 'full', kind: 'invest', label: '全新教材 + 新耳机', sub: '500 元 · 学业 +1', cost: 500, pocket: 'skill', st: { study: 1 }, memory: '开学买了全新教材' },
            { key: 'used', kind: 'save', label: '二手教材', sub: '150 元 · 学业 +0.5', cost: 150, pocket: 'skill', st: { study: 0.5 }, memory: '开学买二手教材' },
            { key: 'min', kind: 'save', label: '只买必须的', sub: '80 元 · 学业 −0.3', cost: 80, pocket: 'skill', st: { study: -0.3 }, memory: '开学只买了必需品' }
          ]
        };
      }
    },
    {
      months: [8], priority: 3,
      when: function () { return true; },
      build: function (parts) {
        return {
          key: 'intern', tag: ((function () { var y = yearIndex(state.near.buildingMonth || 0) + 1; var a = state.near.afterGrad; return y >= 5 && a === 'work' ? '职场' : (y >= 5 && a === 'grad' ? '读研' : (y >= 5 && a === 'exam' ? '备考' : '实习')); })()), date: '8 月', major: false, scene: 'intern',
          title: ((function () { var y = yearIndex(state.near.buildingMonth || 0) + 1; var a = state.near.afterGrad; if (y >= 5 && a === 'work') return '项目奖金到手'; if (y >= 5 && a === 'grad') return '助研补贴到账'; if (y >= 5 && a === 'exam') return '兼职收入到手'; return '实习工资到手'; })()),
          text: ((function () { var y = yearIndex(state.near.buildingMonth || 0) + 1; var a = state.near.afterGrad; if (y >= 5 && a === 'work') return '项目结项，发了 3,000 元奖金。'; if (y >= 5 && a === 'grad') return '导师课题的补贴到账 3,000 元。'; if (y >= 5 && a === 'exam') return '备考间隙做的兼职结了账，3,000 元。'; return '这个暑假你实习了，拿到 3,000 元。第一笔自己挣的钱。'; })()),
          options: [
            { key: 'all-save', kind: 'save', label: '全部存起来', sub: '0 元 · 全进钱袋', cost: 0, moveToMoney: 3000, st: { study: 0.5 }, memory: '实习工资全存了' },
            { key: 'treat', kind: 'relate', label: '请室友吃一顿', sub: '200 元 · 交情 +2', cost: 200, pocket: 'relation', rel: 2, st: { social: 1 }, memory: '用实习工资请了室友' },
            { key: 'gear', kind: 'invest', label: '买个新键盘/显示器', sub: '600 元 · 学业 +1', cost: 600, pocket: 'skill', st: { study: 1 }, memory: '用工资升级了装备' }
          ]
        };
      }
    },
    {
      months: [11], priority: 3,
      when: function () { return true; },
      build: function (parts) {
        return {
          key: 'double11', tag: '双十一', date: '11 月 11 日', major: false, scene: 'double11',
          title: '双十一',
          text: ((state.near.debt && (state.near.debt.online || 0) > 0) ? '购物车里的东西，你已经放了三个月没舍得清。今晚它又降了 50。' : (state.near.cash < 200 ? '购物车躺了很多东西。你算了算这个月剩下的钱，有点犹豫。' : '购物车里躺了很多东西。今天不打折的东西，明天也不会打折。')),
          options: [
            { key: 'stockpile', kind: 'save', label: '囤够一学期日用品', sub: '500 元 · 之后 4 个月固定支出 −60/月', cost: 500, pocket: 'relation', memory: '双十一囤了一学期日用品' },
            { key: 'need', kind: 'save', label: '只买急用的', sub: '150 元', cost: 150, pocket: 'relation', memory: '双十一只买急用的' },
            { key: 'none', kind: 'save', label: '什么都不买', sub: '0 元 · 交情 −1', cost: 0, rel: -1, memory: '双十一什么都没买' }
          ]
        };
      }
    },

    /* ---------- 经历线 ---------- */
    {
      months: [7], priority: 3,
      when: function (s, m, year) { return year <= 3; },   // 大四七月已毕业离校，不再有暑假旅行
      build: function (parts, stats, rnd) {
        var companions = COMPANIONS.map(function (c) {
          return { key: c.key, name: c.name, desc: c.desc, factor: c.factor, romance: rnd() < c.romance };
        });
        // 年份解锁：大一周边，大二近邻，大三远行，毕业旅行在 6 月的毕业季事件里
        var eligible = TRAVEL_POOL.filter(function (p) { return (p.minYear || 1) <= parts.year; });
        if (eligible.length > 7) {
          var homeOpts = eligible.filter(function (p) { return p.cost === 0; });
          var paid = eligible.filter(function (p) { return p.cost > 0; });
          paid.sort(function (a, b) { return a.cost - b.cost; });
          var picked = [];
          var rest = paid.slice();
          while (picked.length < 6 && rest.length) {
            var idx = Math.floor(rnd() * rest.length);
            picked.push(rest.splice(idx, 1)[0]);
          }
          picked.sort(function (a, b) { return a.cost - b.cost; });
          eligible = picked.concat(homeOpts);
        }
        var places = eligible.map(function (p) {
          var th = TRAVEL_THEME[p.theme] || TRAVEL_THEME.near;
          var st = {};
          Object.keys(th.st).forEach(function (k) { st[k] = th.st[k]; });
          return {
            key: 'go-' + p.key, label: p.name,
            sub: p.cost ? fmtMoney(p.cost) + ' · ' + p.desc : p.desc,
            cost: p.cost, pocket: 'memory', place: p.name, kind: p.cost ? 'relate' : 'save',
            st: p.cost ? st : {},
            memory: p.cost ? '去了' + p.name + '，' + p.memo : '暑假留在家里'
          };
        });
        return {
          key: 'summer', tag: '暑假', date: '7 月', major: true,
          title: '暑假到了',
          text: '你攒了一个学期的旅行基金。跟谁去、去哪，都得自己定。',
          scene: 'summer', companions: companions, options: places
        };
      }
    },
    {
      months: [4, 9, 11], priority: 2,
      when: function () { return true; },
      build: function (parts, stats, rnd) {
        if (rnd() >= 0.45) return null;
        var artist = ARTISTS[Math.floor(rnd() * ARTISTS.length)];
        var tiers = artist.tiers.map(function (t) {
          return {
            key: 'tier-' + t.zone, kind: 'relate',
            label: t.zone + ' ' + (t.price ? fmtMoney(t.price) : '免费'),
            sub: t.price ? '抢票（约 ' + Math.round((1 - artist.hot) * 100) + '% 抢到）' : '学校礼堂，随便进',
            cost: t.price, pocket: 'memory', win: rnd() < (1 - artist.hot),
            st: { exp: 1.5, social: 0.5 },
            memory: '看了' + artist.name
          };
        });
        return {
          key: 'concert', tag: '演唱会', date: parts.month + ' 月周末', major: true,
          title: artist.name + ' 来南京了',
          text: '大麦 10:00 开票。你知道自己抢不过那两万人，但还是在电脑前坐好了。',
          scene: 'concert', artist: artist, tiers: tiers,
          scalper: { extra: 300, fake: rnd() < 0.15 },
          options: tiers.concat([{ key: 'skip', kind: 'save', label: '算了，看直播', sub: '不花钱', cost: 0 }])
        };
      }
    },
    {
      months: [4], priority: 1,
      when: function () { return true; },
      build: function (parts) {
        return {
          key: 'qingming', tag: '清明', date: '4 月 4–6 日', major: false, scene: 'qingming',
          title: '踏青',
          text: '南京的春天只有几周。栖霞山或玄武湖，出门就是春天。',
          options: [
            { key: 'go', kind: 'relate', label: '去栖霞山', sub: '100 元 · 经历 +1', cost: 100, pocket: 'memory', st: { exp: 1 }, memory: '清明去了栖霞山' },
            { key: 'city', kind: 'save', label: '市内逛逛', sub: '30 元 · 经历 +0.5', cost: 30, pocket: 'memory', st: { exp: 0.5 }, memory: '清明在市区转了转' },
            { key: 'sleep', kind: 'save', label: '在宿舍躺着', sub: '0 元 · 身体 +1', cost: 0, st: { body: 1 }, memory: '清明在宿舍躺了两天' }
          ]
        };
      }
    },
    {
      months: [5], priority: 2,
      when: function () { return true; },
      build: function (parts) {
        return {
          key: 'labour', tag: '五一', date: '5 月 1–5 日', major: false, scene: 'labour',
          title: '五一去哪',
          text: '五天假。出去玩、兼职、还是补觉，都可以。',
          options: [
            { key: 'trip', kind: 'relate', label: '去扬州两天', sub: '400 元 · 经历 +1.5', cost: 400, pocket: 'memory', st: { exp: 1.5, body: -0.5 }, memory: '五一去了扬州' },
            { key: 'parttime', kind: 'invest', label: '兼职三天', sub: '赚 600 元 · 身体 −1', cost: 0, gain: 600, st: { body: -1, exp: 0.5 }, memory: '五一兼职赚了 600' },
            { key: 'rest', kind: 'save', label: '在学校补觉', sub: '0 元 · 身体 +1', cost: 0, st: { body: 1 }, memory: '五一在学校补觉' }
          ]
        };
      }
    },
    {
      months: [10], priority: 1,
      when: function () { return true; },
      build: function (parts) {
        return {
          key: 'autumn', tag: '国庆·秋游', date: '10 月 1–7 日', major: false, scene: 'autumn',
          title: '栖霞山看红叶',
          text: '旺季门票 50 元，学生半价 25。南京的秋天只有几周。',
          options: [
            { key: 'go', kind: 'relate', label: '约朋友一起去', sub: '80 元 · 经历 +1 · 交情 +1', cost: 80, pocket: 'memory', st: { exp: 1 }, rel: 1, memory: '国庆和朋友去看了红叶' },
            { key: 'solo', kind: 'save', label: '一个人去', sub: '25 元 · 经历 +0.5', cost: 25, pocket: 'memory', st: { exp: 0.5 }, memory: '国庆一个人去看了红叶' },
            { key: 'skip', kind: 'save', label: '人太多，不去', sub: '0 元', cost: 0, memory: '国庆没出门' }
          ]
        };
      }
    },
    {
      months: [6], priority: 3,
      when: function (s, m, year) { return year === 4 && !(curRomance() && curRomance().stage === 'dating'); },
      build: function (parts) {
        return {
          key: 'graduation', tag: '毕业季', date: '6 月下旬', major: true, scene: 'graduation',
          title: '毕业季',
          text: '最后一顿饭、最后一张合照。很多人会在这个月花掉一大笔。',
          options: [
            { key: 'trip', kind: 'relate', label: '毕业旅行', sub: '3,500 元 · 经历 +2 · 交情 +2', cost: 3500, pocket: 'memory', st: { exp: 2, social: 1 }, rel: 2, memory: '毕业旅行' },
            { key: 'dinner', kind: 'relate', label: '送别饭', sub: '300 元 · 交情 +1.5', cost: 300, pocket: 'relation', rel: 1.5, st: { social: 1 }, memory: '请了送别饭' },
            { key: 'save', kind: 'save', label: '不花这笔钱', sub: '0 元 · 交情 −1', cost: 0, rel: -1, memory: '毕业季没花钱' }
          ]
        };
      }
    },

    /* ---------- 社交线 ---------- */
    {
      months: [10], priority: 2,
      when: function (s, m, year) { return year <= 4; },
      build: function (parts) {
        return {
          key: 'club', tag: '社团', date: '10 月', major: false, scene: 'newterm',
          title: '社团招新',
          text: '操场上摆满了摊位。加一个社团，可能会认识一群人。',
          options: [
            { key: 'join', kind: 'relate', label: '加一个，交会费', sub: '100 元 · 社交 +1.5 · 经历 +0.5', cost: 100, pocket: 'relation', st: { social: 1.5, exp: 0.5 }, memory: '加入了社团', flag: 'club' },
            { key: 'free', kind: 'save', label: '加个免费的', sub: '0 元 · 社交 +0.5', cost: 0, st: { social: 0.5 }, memory: '加入了免费的社团', flag: 'club' },
            { key: 'none', kind: 'save', label: '不感兴趣', sub: '0 元 · 学业 +0.5', cost: 0, st: { study: 0.5 }, memory: '没加社团', flag: 'club' }
          ]
        };
      }
    },
    {
      months: [12], priority: 1,
      when: function () { return true; },
      build: function (parts) {
        return {
          key: 'newyear', tag: '跨年', date: '12 月 31 日', major: false, scene: 'newyear',
          title: '跨年',
          text: '朋友约你跨年，人均 300 元。你也可以一个人在宿舍看直播。',
          options: [
            { key: 'party', kind: 'relate', label: '和朋友一起跨年', sub: '300 元 · 社交 +1.5', cost: 300, pocket: 'relation', st: { social: 1.5 }, rel: 1, memory: '和朋友一起跨年' },
            { key: 'home', kind: 'relate', label: '回家陪家人', sub: '200 元 · 交情 +1 · 身体 +0.5', cost: 200, pocket: 'relation', rel: 1, st: { body: 0.5 }, memory: '回家跨年' },
            { key: 'alone', kind: 'save', label: '一个人在宿舍', sub: '0 元 · 经历 −0.5', cost: 0, st: { exp: -0.5 }, memory: '一个人跨年' }
          ]
        };
      }
    },
    {
      months: [3, 4, 9, 10, 11, 12, 1, 2, 5, 6, 7, 8], priority: 1,
      when: function (s) { return s.social <= 3; },
      build: function (parts) {
        return {
          key: 'dorm', tag: '宿舍', date: parts.month + ' 月', major: false, scene: 'birthday',
          title: '宿舍有点冷',
          text: '室友最近不怎么跟你说话。你也说不清是从哪件事开始的。' + dormKeeper() + '在群里发了通知：这周查寝，记得收东西。',
          options: [
            { key: 'talk', kind: 'relate', label: '主动坐下来聊聊', sub: '0 元 · 社交 +1.5', cost: 0, rel: 1.5, st: { social: 1.5 }, memory: '主动和解了宿舍关系' },
            { key: 'meal', kind: 'relate', label: '请他们吃顿夜宵', sub: '120 元 · 社交 +2', cost: 120, pocket: 'relation', rel: 2, st: { social: 2 }, memory: '请室友吃夜宵和好' },
            { key: 'ignore', kind: 'save', label: '算了，各过各的', sub: '0 元 · 社交 −1', cost: 0, st: { social: -1 }, memory: '和室友渐行渐远' }
          ]
        };
      }
    },
    {
      months: [3, 4, 5, 9, 10, 11, 12, 1, 2, 6, 7, 8], priority: 2,
    when: function (s, m) { var r = curRomance(); if (!r || r.stage !== 'dating') return false; var cid = r.charId || 'x'; var last = (state.near.flags || {})['r_date_' + cid] || 0; return !last || (m - last) >= 3; },
      build: function (parts) {
        var name = (curRomance() && curRomance().name) || 'TA';
        return {
          key: 'dating', tag: '恋爱', date: parts.month + ' 月', major: false, scene: 'birthday',
          title: '周末有没有空',
          text: name + '问你周末有没有空。',
          options: [
            { key: 'date', kind: 'relate', label: '出去约会', sub: '150 元 · 好感 +1.5 · 经历 +0.5', cost: 150, pocket: 'relation', st: { exp: 0.5 }, love: { op: 'love', n: 1.5 }, flag: 'date', memory: '和' + name + '约会' },
            { key: 'cheap', kind: 'save', label: '在学校走走', sub: '0 元 · 好感 +0.8', cost: 0, love: { op: 'love', n: 0.8 }, flag: 'date', memory: '和' + name + '在校园里散步' },
            { key: 'busy', kind: 'invest', label: '说忙，要复习', sub: '0 元 · 学业 +1 · 好感 −1.5', cost: 0, st: { study: 1 }, love: { op: 'love', n: -1.5 }, flag: 'date', memory: '为了复习推掉了约会' }
          ]
        };
      }
    },
    {
      months: [1], priority: 4,
      when: function (s, m) { return neverHomeFor3Years(m); },
      build: function (parts) {
        return {
          key: 'callback-home', tag: '回望', date: '1 月', major: false, scene: 'winter-home',
          title: '家里问你：今年回不回？',
          text: '你已经连着三年寒假没回家了。电话那头沉默了一会儿。',
          options: [
            { key: 'go', kind: 'relate', label: '这次回去', sub: '400 元 · 交情 +4', cost: 400, pocket: 'relation', rel: 4, st: { social: 1 }, memory: '三年后终于回家过年' },
            { key: 'call', kind: 'save', label: '回不去，多打几个电话', sub: '0 元 · 交情 +1', cost: 0, rel: 1, memory: '只给家里打了电话' },
            { key: 'ignore', kind: 'save', label: '继续不回', sub: '0 元 · 交情 −3', cost: 0, rel: -3, memory: '还是没回家' }
          ]
        };
      }
    },

    /* ================= 扩容：学业 / 社交 / 经历 / 健康 / 回调 ================= */

    /* ---------- 学业线 ---------- */
    {
      months: [4, 5, 11], priority: 1,
      when: function () { return true; },
      build: function (parts) {
        return {
          key: 'assignment', tag: '大作业', date: parts.month + ' 月', major: false, scene: 'final',
          title: '小组作业没人牵头',
          text: '四个人一组，两个人在群里不说话。截止日期在两周后。',
          options: [
            { key: 'lead', kind: 'invest', label: '我来牵头', sub: '0 元 · 学业 +1.5 · 身体 −0.5', cost: 0, st: { study: 1.5, body: -0.5 }, memory: '小组作业我牵的头' },
            { key: 'split', kind: 'save', label: '各写各的，最后拼', sub: '0 元 · 学业 +0.3', cost: 0, st: { study: 0.3 }, memory: '小组作业各写各的' },
            { key: 'free', kind: 'save', label: '跟着混，反正有人做', sub: '0 元 · 学业 −1', cost: 0, st: { study: -1 }, memory: '小组作业跟着混' }
          ]
        };
      }
    },
    {
      months: [10, 11], priority: 2,
      when: function (s) { return s.study >= 6; },
      build: function (parts) {
        return {
          key: 'scholar-apply', tag: '评优', date: parts.month + ' 月', major: false, scene: 'scholar', noAccident: true,
          title: '评优材料',
          text: '辅导员在群里发通知：评奖学金要交材料，截止后天晚上。',
          options: [
            { key: 'full', kind: 'invest', label: '花一晚写满', sub: '0 元 · 学业 +1 · 奖学金 3,000', cost: 0, st: { study: 1 }, memory: '认真准备了评优材料', gain: 3000 },
            { key: 'brief', kind: 'save', label: '简单交一份', sub: '0 元 · 学业 +0.3', cost: 0, st: { study: 0.3 }, memory: '评优材料简单交了' },
            { key: 'skip', kind: 'save', label: '不评了', sub: '0 元 · 身体 +0.5', cost: 0, st: { body: 0.5 }, memory: '没参加评优' }
          ]
        };
      }
    },
    {
      months: [3, 9], priority: 2,
      when: function (s, m, year) { return year >= 2; },
      build: function (parts) {
        return {
          key: 'intern-apply', tag: '实习', date: parts.month + ' 月', major: false, scene: 'intern',
          title: '简历投不投',
          text: genderWord('学长', '学姐') + '在群里发了内推码。要求不低，但也不是完全没戏。',
          options: [
            { key: 'apply', kind: 'invest', label: '改简历，投', sub: '0 元 · 经历 +1.5 · 学业 −0.3', cost: 0, st: { exp: 1.5, study: -0.3 }, memory: '投了实习简历' },
            { key: 'ask', kind: 'relate', label: '先请' + genderWord('学长', '学姐') + '喝杯咖啡', sub: '60 元 · 交情 +1.5 · 经历 +1', cost: 60, pocket: 'relation', rel: 1.5, st: { exp: 1 }, memory: '请学长喝咖啡问实习' },
            { key: 'skip', kind: 'save', label: '再等等', sub: '0 元 · 身体 +0.5', cost: 0, st: { body: 0.5 }, memory: '暂时没投实习' }
          ]
        };
      }
    },
    {
      months: [5, 10], priority: 1,
      when: function (s) { return s.study >= 5; },
      build: function (parts) {
        return {
          key: 'contest', tag: '竞赛', date: parts.month + ' 月', major: false, scene: 'final',
          title: '学科竞赛报名',
          text: '老师问你要不要组队参加。要占掉几个周末。',
          options: [
            { key: 'join', kind: 'invest', label: '组队参加', sub: '200 元 · 学业 +1.5 · 经历 +1', cost: 200, pocket: 'skill', st: { study: 1.5, exp: 1 }, memory: '参加了学科竞赛' },
            { key: 'watch', kind: 'save', label: '去看看，不参赛', sub: '0 元 · 经历 +0.5', cost: 0, st: { exp: 0.5 }, memory: '去看了竞赛没参赛' },
            { key: 'no', kind: 'save', label: '不参加，保成绩', sub: '0 元 · 学业 +0.5', cost: 0, st: { study: 0.5 }, memory: '没参加竞赛' }
          ]
        };
      }
    },

    /* ---------- 社交线 ---------- */
    {
      months: [4, 11], priority: 2,
      when: function (s) { return s.social >= 5; },
      build: function (parts) {
        return {
          key: 'roommate-borrow', tag: '借钱', date: parts.month + ' 月', major: false, scene: 'dorm',
          title: '室友开口借钱',
          text: '他家里出了点事，问你能不能先借 800，说下个月还。',
          options: [
            { key: 'lend', kind: 'relate', label: '借 800', sub: '800 元（下月还）· 交情 +4', cost: 800, pocket: 'freedom', rel: 4, st: { social: 2 }, receivable: { name: '室友', amount: 800, after: 1 }, memory: '借给室友 800' },
            { key: 'half', kind: 'relate', label: '借 300，说明手头也紧', sub: '300 元（下月还）· 交情 +2', cost: 300, pocket: 'freedom', rel: 2, st: { social: 1 }, receivable: { name: '室友', amount: 300, after: 1 }, memory: '借给室友 300' },
            { key: 'no', kind: 'save', label: '说自己也没钱', sub: '0 元 · 交情 −1.5', cost: 0, rel: -1.5, st: { social: -0.5 }, memory: '没借钱给室友' }
          ]
        };
      }
    },
    {
      months: [10, 12, 5], priority: 1,
      when: function () { return true; },
      build: function (parts) {
        return {
          key: 'class-dinner', tag: '聚餐', date: parts.month + ' 月', major: false, scene: 'dorm',
          title: '班级聚餐',
          text: '群里接龙报名，AA 制，人均 120。',
          options: [
            { key: 'go', kind: 'relate', label: '去，和大家熟络一下', sub: '120 元 · 社交 +1.5', cost: 120, pocket: 'relation', rel: 1, st: { social: 1.5 }, memory: '去了班级聚餐' },
            { key: 'show', kind: 'save', label: '露个面先走', sub: '60 元 · 社交 +0.5', cost: 60, pocket: 'relation', st: { social: 0.5 }, memory: '班级聚餐露了个面' },
            { key: 'skip', kind: 'save', label: '不去了', sub: '0 元 · 社交 −0.5', cost: 0, st: { social: -0.5 }, memory: '没去班级聚餐' }
          ]
        };
      }
    },
    {
      months: [3, 9, 11], priority: 2,
      when: function (s) { return s.social >= 6; },
      build: function (parts) {
        return {
          key: 'friend-ask', tag: '求助', date: parts.month + ' 月', major: false, scene: 'dorm',
          title: '朋友找你帮忙',
          text: '他明天有个答辩，想借你的笔记本电脑用一下午。你自己也要用。',
          options: [
            { key: 'yes', kind: 'relate', label: '借给他', sub: '0 元 · 交情 +2 · 学业 −0.5', cost: 0, rel: 2, st: { social: 1, study: -0.5 }, memory: '把电脑借给了朋友' },
            { key: 'later', kind: 'relate', label: '说晚上才能借', sub: '0 元 · 交情 +1', cost: 0, rel: 1, st: { social: 0.5 }, memory: '晚上才把电脑借给朋友' },
            { key: 'no', kind: 'save', label: '说自己要用', sub: '0 元 · 交情 −1', cost: 0, rel: -1, st: { study: 0.5 }, memory: '没借电脑给朋友' }
          ]
        };
      }
    },

    /* ---------- 经历线 ---------- */
    {
      months: [4, 10], priority: 1,
      when: function () { return true; },
      build: function (parts) {
        return {
          key: 'hiking', tag: '爬山', date: parts.month + ' 月', major: false, scene: 'qingming',
          title: '周末去紫金山',
          text: '天气预报说晴。地铁坐到山脚下，一天能来回。',
          options: [
            { key: 'go', kind: 'relate', label: '去，走走', sub: '40 元 · 经历 +1 · 身体 +0.5', cost: 40, pocket: 'memory', st: { exp: 1, body: 0.5 }, memory: '周末去爬了紫金山' },
            { key: 'night', kind: 'save', label: '睡到中午再说', sub: '0 元 · 身体 +1', cost: 0, st: { body: 1 }, memory: '周末睡到中午' },
            { key: 'group', kind: 'relate', label: '叫上朋友一起', sub: '80 元 · 经历 +1 · 社交 +1', cost: 80, pocket: 'memory', rel: 1, st: { exp: 1, social: 1 }, memory: '和朋友一起爬紫金山' }
          ]
        };
      }
    },
    {
      months: [5, 9], priority: 1,
      when: function () { return true; },
      build: function (parts) {
        return {
          key: 'museum', tag: '看展', date: parts.month + ' 月', major: false, scene: 'autumn',
          title: '南京博物院有特展',
          text: '免费预约，但要抢。展厅在负一层。',
          options: [
            { key: 'go', kind: 'save', label: '抢个预约自己去', sub: '0 元 · 经历 +1', cost: 0, st: { exp: 1 }, memory: '去南博看了特展' },
            { key: 'with', kind: 'relate', label: '约人一起，顺便吃个饭', sub: '90 元 · 经历 +1 · 社交 +1', cost: 90, pocket: 'memory', rel: 1, st: { exp: 1, social: 1 }, memory: '约人一起看了特展' },
            { key: 'skip', kind: 'save', label: '懒得抢', sub: '0 元', cost: 0, memory: '没去看特展' }
          ]
        };
      }
    },
    {
      months: [9, 3], priority: 2,
      when: function (s, m) { var r = curRomance(); return !!r && r.stage === 'dating' && (m - (r.since || 0)) >= 12 && !(state.near.flags && state.near.flags.datingAnniv); },
      build: function (parts) {
        var name = (curRomance() && curRomance().name) || '对方';
        return {
          key: 'dating-anniv', tag: '纪念日', date: parts.month + ' 月', major: false, scene: 'birthday',
          title: '在一起一周年',
          text: name + '没提，但你记得。',
          options: [
            { key: 'gift', kind: 'relate', label: '准备个礼物', sub: '300 元 · 好感 +2.5', cost: 300, pocket: 'relation', st: { exp: 0.5 }, love: { op: 'love', n: 2.5 }, flag: 'datingAnniv', memory: '纪念日送了' + name + '礼物' },
            { key: 'letter', kind: 'save', label: '写封信，不花钱', sub: '0 元 · 好感 +1.5', cost: 0, love: { op: 'love', n: 1.5 }, flag: 'datingAnniv', memory: '纪念日写了封信' },
            { key: 'forget', kind: 'save', label: '装作忘了', sub: '0 元 · 好感 −2', cost: 0, love: { op: 'love', n: -2 }, flag: 'datingAnniv', memory: '把纪念日忘了' }
          ]
        };
      }
    },

    /* ---------- 健康线 ---------- */
    {
      months: [10, 11], priority: 2,
      when: function () { return true; },
      build: function (parts) {
        return {
          key: 'sports-meet', tag: '校运会', date: parts.month + ' 月', major: false, scene: 'labour',
          title: '校运会报名',
          text: '班里缺人，体委来问你报不报 1500 米。',
          options: [
            { key: 'run', kind: 'invest', label: '报，练两周', sub: '0 元 · 身体 +1.5 · 社交 +1', cost: 0, st: { body: 1.5, social: 1 }, memory: '报了校运会 1500 米' },
            { key: 'cheer', kind: 'relate', label: '去当啦啦队', sub: '0 元 · 社交 +1', cost: 0, st: { social: 1 }, memory: '校运会去当啦啦队' },
            { key: 'skip', kind: 'save', label: '不报', sub: '0 元 · 学业 +0.5', cost: 0, st: { study: 0.5 }, memory: '没报校运会' }
          ]
        };
      }
    },
    {
      months: [3, 9], priority: 1,
      when: function (s) { return s.body <= 5; },
      build: function (parts) {
        return {
          key: 'gym-card', tag: '健身', date: parts.month + ' 月', major: false, scene: 'newterm',
          title: '学校健身房办卡',
          text: '一学期 300，学期卡。你已经很久没运动了。',
          options: [
            { key: 'buy', kind: 'invest', label: '办一张，逼自己去', sub: '300 元 · 身体 +2', cost: 300, pocket: 'freedom', st: { body: 2 }, memory: '办了健身房学期卡' },
            { key: 'run', kind: 'save', label: '先跑步，不办卡', sub: '0 元 · 身体 +1', cost: 0, st: { body: 1 }, memory: '开始自己跑步' },
            { key: 'skip', kind: 'save', label: '算了', sub: '0 元 · 身体 −0.5', cost: 0, st: { body: -0.5 }, memory: '没办健身卡' }
          ]
        };
      }
    },

    /* ---------- 回调：过去的选择被翻出来 ---------- */
    {
      months: [6], priority: 3,
      when: function (s, m, year) { return year >= 4 && s.study >= 6.5; },
      build: function (parts) {
        return {
          key: 'callback-path', tag: '岔路', date: '6 月', major: true, scene: 'graduation',
          title: '毕业前的岔路',
          text: '成绩不错，三条路都还开着：保研、考研、直接工作。',
          options: [
            { key: 'postgrad', kind: 'invest', label: '争取保研', sub: '0 元 · 学业 +1 · 经历 +0.5', cost: 0, st: { study: 1, exp: 0.5 }, memory: '决定争取保研' },
            { key: 'job', kind: 'invest', label: '直接工作', sub: '0 元 · 经历 +2', cost: 0, st: { exp: 2 }, memory: '决定直接工作' },
            { key: 'rest', kind: 'save', label: '先休息一学期', sub: '0 元 · 身体 +2 · 学业 −1', cost: 0, st: { body: 2, study: -1 }, memory: '毕业后先休息了一学期' }
          ]
        };
      }
    },
    {
      months: [2, 5, 8, 11], priority: 1,
      when: function (s, m, year) { return year >= 3 && s.study <= 3; },
      build: function (parts) {
        return {
          key: 'callback-warn', tag: '回望', date: parts.month + ' 月', major: false, scene: 'final',
          title: '辅导员找你谈话',
          text: '成绩单不太好看。她说：再这样下去，毕业会麻烦。',
          options: [
            { key: 'change', kind: 'invest', label: '这学期重新来', sub: '0 元 · 学业 +2 · 身体 −0.5', cost: 0, st: { study: 2, body: -0.5 }, memory: '被谈话后重新开始学' },
            { key: 'part', kind: 'save', label: '先补最要紧的两门', sub: '0 元 · 学业 +1', cost: 0, st: { study: 1 }, memory: '补了最要紧的两门课' },
            { key: 'ignore', kind: 'save', label: '嘴上答应，回去照旧', sub: '0 元 · 学业 −1', cost: 0, st: { study: -1 }, memory: '谈话之后照旧' }
          ]
        };
      }
    }
,

    /* ================= 恋爱线：机会 → 暧昧 → 在一起 → 磨合 → 现实 → 抉择 → 分手 ================= */

    {
      months: [2, 3, 4, 5, 9, 10, 11, 12], priority: 4,   // 遇见：提前到大事件层，否则会被舍友日常挤掉
      when: function () { return false; },   // 遇见已改为独立机会（romanceMeetEvent）
      build: function (parts, stats, rnd) {
        if (rnd() >= 0.5) return null;              // 遇到人本身是概率（遇到不等于在一起）
        var pick = pickRomanceChar(stats, rnd);
        if (!pick) return null;
        var name = pick.name;
        var pTalk = Math.min(0.85, 0.32 + stats.social * 0.06);
        var pContact = Math.min(0.6, 0.18 + stats.social * 0.04);
        return {
          key: 'meet', tag: '遇见', date: parts.month + ' 月', major: true, scene: 'dating',
          title: '有个人挺有意思',
          text: pick.intro + ' ' + name + '：' + pick.lines[0],
          options: [
            { key: 'talk', kind: 'relate', label: '主动搭话，约下次', sub: '0 元 · 社交越高越稳', cost: 0,
              win: rnd() < pTalk, love: { op: 'crush', name: name, charId: pick.id }, st: { social: 0.5 },
              failText: '你主动开了口，但话没接上', memory: '主动和' + name + '搭话' },
            { key: 'contact', kind: 'save', label: '先加个微信，慢慢来', sub: '0 元 · 成功率低一些',
              win: rnd() < pContact, love: { op: 'crush', name: name, charId: pick.id },
              failText: '微信加上了，但一直没说话', memory: '加了' + name + '的微信' },
            { key: 'pass', kind: 'save', label: '算了，没往那想', sub: '0 元',
              love: { op: 'none', text: '有人和你顺路走了一段，你没接话' }, memory: '没接住那次搭话', slowId: pick.id },
            { key: 'notalk', kind: 'save', label: '现在不想谈', sub: '0 元 · 把时间留给自己', cost: 0, flag: 'noRomance',
              love: { op: 'none', text: '你把话岔开了，心里想的是：现在不想谈' }, memory: '现在更想一个人' }
          ]
        };
      }
    },
    {
      months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], priority: 4,
      when: function (s, m) {
        var r = curRomance();
        return false;   // v107：crush-confess 已移到 romanceEventFor（高事件之前），带窗口延长与兜底
      },
      build: function (parts, stats) {
        var r = curRomance();
        return {
          key: 'crush-confess', tag: '暧昧', date: parts.month + ' 月', major: true, scene: 'dating',
          title: '要不要说开',
          text: r.name + '到了一点还在回你消息。一条一条，都是「嗯」。',
          options: [
            { key: 'confess', kind: 'relate', label: '直接说开', sub: '0 元 · 社交越高越稳',
              love: { op: 'start', name: r.name, love: 6 }, memory: '和' + r.name + '说开了' },
            { key: 'slow', kind: 'save', label: '慢慢来，先说做朋友', sub: '0 元 · 起点低一些',
              love: { op: 'start', name: r.name, love: 4 }, memory: '和' + r.name + '从朋友做起' },
            { key: 'giveup', kind: 'save', label: '算了，不说了', sub: '0 元',
              love: { op: 'none', text: '你最终没和' + r.name + '说出口' }, memory: '没和' + r.name + '说开' }
          ]
        };
      }
    },
    {
      months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], priority: 4,
      when: function (s, m) {
        var r = curRomance();
        return false;   // v107：love-friction 已移到 romanceEventFor，按角色写具体冲突
      },
      build: function (parts) {
        var r = curRomance();
        return {
          key: 'love-friction', tag: '磨合', date: parts.month + ' 月', major: true, scene: 'dating',
          title: '第一次真的吵架',
          text: '为了很碎的事吵了一架。你发现' + r.name + '花钱的样子，跟你想的不一样。',
          options: [
            { key: 'talk', kind: 'relate', label: '坐下来认真聊一次', sub: '0 元 · 好感 +2 · 学业 −0.3', cost: 0,
              love: { op: 'love', n: 2 }, st: { study: -0.3 }, memory: '和' + r.name + '认真聊了一次' },
            { key: 'compromise', kind: 'relate', label: '各退一步，请顿饭', sub: '100 元 · 好感 +1', cost: 100, pocket: 'relation',
              love: { op: 'love', n: 1 }, memory: '和' + r.name + '各退一步' },
            { key: 'cold', kind: 'save', label: '冷战几天再说', sub: '0 元 · 好感 −3 · 社交 −0.5',
              love: { op: 'love', n: -3 }, st: { social: -0.5 }, memory: '和' + r.name + '冷战了几天' }
          ]
        };
      }
    },
    {
      months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], priority: 4,
      when: function (s, m, year) {
        var r = curRomance();
        return false;   // v107：love-distance 已移到 romanceEventFor，取消 4 个月窄窗
      },
      build: function (parts) {
        var r = curRomance();
        return {
          key: 'love-distance', tag: '现实', date: parts.month + ' 月', major: true, scene: 'dating',
          title: '一个要考研，一个要工作',
          text: '你们第一次认真谈"以后"。方向不一样，谁也不肯先松口。',
          options: [
            { key: 'travel', kind: 'relate', label: '每月见一次，先扛着', sub: '300 元 · 好感 +2', cost: 300, pocket: 'relation', recurring: { key: 'love-distance', label: '每月见一次（车票）', amount: 300, kind: 'spend' },
              love: { op: 'love', n: 2 }, flag: 'distance', memory: '为了' + r.name + '每月往回跑' },
            { key: 'less', kind: 'save', label: '减少见面，各自忙', sub: '0 元 · 好感 −2',
              love: { op: 'love', n: -2 }, flag: 'distance', memory: '和' + r.name + '见面越来越少了' },
            { key: 'split', kind: 'save', label: '谈分开吧', sub: '0 元 · 身体 −1 · 社交 −1',
              love: { op: 'end', reason: '你们的计划里放不下对方' }, st: { body: -1, social: -1 }, flag: 'distance', memory: '和' + r.name + '分开了' }
          ]
        };
      }
    },
    {
      months: [6], priority: 9,   // 优先于通用毕业季
      when: function (s, m, year) {
        var r = curRomance();
        return false;   // v107：love-graduation 统一由 deadlineEventFor / loveGraduationEventFor 触发
      },
      build: function (parts) {
        var r = curRomance();
        var strong = r.love >= 6;
        return {
          key: 'love-graduation', tag: '毕业抉择', date: '6 月', major: true, scene: 'graduation',
          title: '毕业了，你们怎么办',
          text: strong
            ? r.name + '把两个城市的租房信息都发给了你。'
            : '你们都知道这一天要来。谁都没先开口。',
          options: [
            { key: 'together', kind: 'relate', label: '去同一个城市', sub: '0 元 · 好感 +2 · 经历 +0.5', cost: 0,
              love: { op: 'love', n: 2 }, st: { exp: 0.5 }, flag: 'together', gradChoice: 'together', memory: '毕业时和' + r.name + '去了同一座城市' },
            { key: 'apart', kind: 'save', label: '先异地试试', sub: '0 元 · 好感 −1',
              love: { op: 'love', n: -1 }, gradChoice: 'longdist', memory: '和' + r.name + '开始异地' },
            { key: 'break', kind: 'save', label: '分手吧', sub: '0 元 · 身体 −1.5 · 社交 −1',
              love: { op: 'end', reason: '毕业那天，你们谁也没说"等我"' }, gradChoice: 'end', st: { body: -1.5, social: -1 }, memory: '毕业时和' + r.name + '分手' }
          ]
        };
      }
    },
    {
      months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], priority: 2,
      when: function (s, m) {
        var r = curRomance();
        return !!r && r.stage === 'ended' && m === r.endedAt + 1;
      },
      build: function (parts) {
        var r = curRomance();
        return {
          key: 'love-after', tag: '空窗', date: parts.month + ' 月', major: false, scene: 'dorm',
          title: '分开后的第一个月',
          text: r.name + '还在置顶。你没删，也没点开。',
          options: [
            { key: 'walk', kind: 'save', label: '一个人出去走走', sub: '0 元 · 身体 +1 · 经历 +0.5', cost: 0,
              st: { body: 1, exp: 0.5 }, memory: '分开后一个人出去走了走' },
            { key: 'drink', kind: 'relate', label: '找朋友吃一顿', sub: '200 元 · 社交 +1.5', cost: 200, pocket: 'relation',
              st: { social: 1.5 }, memory: '分开后和朋友吃了顿夜宵' },
            { key: 'study', kind: 'invest', label: '把精力全压回学习', sub: '0 元 · 学业 +1.5 · 身体 −0.5',
              st: { study: 1.5, body: -0.5 }, memory: '分开后把自己埋进书里' }
          ]
        };
      }
    },

    /* ---------- 四六级：保研的第一道硬门槛 ---------- */
    {
      months: [6, 12], priority: 3,
      when: function (s, m, year) {
        var level = year <= 1 ? 4 : 6;
        var c = state.near.certs || {};
        return !(c['cet' + level] >= 425);      // 没过才可以重考
      },
      build: function (parts, stats) {
        var level = parts.year <= 1 ? 4 : 6;
        var c = state.near.certs || {};
        var retake = (c['cet' + level] || 0) > 0;
        return {
          key: 'cet', tag: '四六级', date: parts.month + ' 月 · 考试', major: false, scene: 'final',
          title: level === 4 ? '英语四级考试' : '英语六级考试',
          text: (level === 4
            ? '报名费 30 元，考场在老校区，早上 8 点入场。'
            : '六级比四级难一档，425 分是很多学校保研的硬线。') +
            (retake ? ' 你上次差了 ' + (425 - (c['cet' + level] || 0)) + ' 分。' : ''),
          level: level,
          options: [
            { key: 'take', kind: 'invest', label: '报名，认真准备两周', sub: '30 元 · 备考占时间 · 分数更高', cost: 30, pocket: 'skill', st: { study: 0.5, body: -0.2 }, memory: '考了英语' + (level === 4 ? '四级' : '六级') },
            { key: 'bare', kind: 'save', label: '裸考，碰碰运气', sub: '30 元 · 全看平时', cost: 30, pocket: 'skill', memory: '裸考了英语' + (level === 4 ? '四级' : '六级') },
            { key: 'skip', kind: 'save', label: '这次不报，下次再说', sub: '0 元', memory: '错过了英语' + (level === 4 ? '四级' : '六级') + '报名' }
          ]
        };
      }
    },
    /* ---------- 样板角色：小王 ---------- */
    {
      months: [2, 4, 6, 8, 10], priority: 2,
      when: function (s, m, year) { return year >= 1; },
      build: function (parts, stats, rnd) {
        if (rnd() >= 0.55) return null;
        var c = state.near.chars && state.near.chars.xiaowang;
        if (c && c.lastAt != null && (state.slider - c.lastAt) < 2) return null;
        return {
          key: 'xw-talk', tag: '朋友 · 小王', date: parts.month + ' 月', major: false, scene: 'dorm',
          title: '熄灯前，小王在打游戏',
          text: '熄灯前他还在打，一局一局，都在输。耳机没摘。',
          options: [
            { key: 'small', kind: 'relate', label: '寒暄一句：「今天打得怎么样」', sub: '安全 · 亲近 +1', cost: 0, st: { social: 0.2 }, memory: '和小王寒暄了几句' },
            { key: 'deep', kind: 'relate', label: '问他：「你最近是不是不太对劲」', sub: '交心 · 信任 ≥3：信任 +2、亲近 +1；否则信任 −1', cost: 0, memory: '问小王最近怎么了' },
            { key: 'cross', kind: 'relate', label: '直接说：「有事别自己扛，我可以帮你」', sub: '越界 · 信任 ≥5：信任 +3、亲近 +2；否则信任 −2、亲近 −1', cost: 0, memory: '跟小王说了有事我帮你' },
            { key: 'ball', kind: 'relate', label: '约他明天去打球', sub: '180 元 · 亲近 +2 · 身体 +0.3', cost: 180, pocket: 'relation', st: { body: 0.3 }, memory: '约小王打了场球' }
          ]
        };
      }
    },
    {
      months: [11], priority: 3,
      when: function (s, m, year) {
        var c = state.near.chars && state.near.chars.xiaowang;
        return year === 1 && !(c && c.flags.n1);
      },
      build: function (parts) {
        return {
          key: 'xw-1', tag: '朋友 · 小王', date: '11 月 · 深夜', major: false, scene: 'dorm',
          title: '熄灯了，小王还没回',
          text: '十一点半。床上是空的。楼门十点就锁了。',
          options: [
            { key: 'wait', kind: 'relate', label: '下楼等他', sub: '0 元 · 亲近 +1.5 · 信任 +0.5', cost: 0, st: { body: -0.3 }, memory: '在楼下等小王回来' },
            { key: 'msg', kind: 'relate', label: '发消息问一句「到哪了」', sub: '0 元 · 信任 +1', cost: 0, memory: '发消息问小王到哪了' },
            { key: 'sleep', kind: 'save', label: '不管了，先睡', sub: '0 元', cost: 0, memory: '没等小王就睡了' }
          ]
        };
      }
    },
    {
      months: [5], priority: 3,
      when: function (s, m, year) {
        var c = state.near.chars && state.near.chars.xiaowang;
        return year === 2 && !(c && c.flags.n2);
      },
      build: function (parts) {
        return {
          key: 'xw-2', tag: '朋友 · 小王', date: '5 月', major: true, scene: 'dorm',
          title: '小王说他想退学',
          text: '他坐在床沿，脚边一双没洗的袜子。「不想念了。」',
          options: [
            { key: 'talk', kind: 'relate', label: '陪他把话说完', sub: '0 元 · 信任 +2', cost: 0, memory: '陪小王聊了一整晚' },
            { key: 'tutor', kind: 'invest', label: '帮他补课，一起过', sub: '200 元 · 信任 +1.5 · 学业 +0.5', cost: 200, pocket: 'skill', st: { study: 0.5 }, memory: '帮小王补课' },
            { key: 'let', kind: 'save', label: '说「你自己想清楚」', sub: '0 元 · 信任 −1', cost: 0, memory: '没劝小王' }
          ]
        };
      }
    },
    {
      months: [4], priority: 4,
      when: function (s, m, year) {
        var c = state.near.chars && state.near.chars.xiaowang;
        return year === 3 && !(c && c.flags.n3);
      },
      build: function (parts) {
        return {
          key: 'xw-3', tag: '朋友 · 小王', date: '4 月', major: true, scene: 'dorm',
          title: '小王开口借三千块',
          text: '他第一次提家里的事。说完把脸转开：「算了。当我没说。」',
          options: [
            { key: 'lend', kind: 'relate', label: '借他 3,000', sub: '3,000 元（约半年后还）· 信任 +3', cost: 3000, pocket: 'freedom', receivable: { name: '小王', amount: 3000, after: 6 }, memory: '借给小王 3,000' },
            { key: 'half', kind: 'relate', label: '借 1,500，剩下一起想办法', sub: '1,500 元（约半年后还）· 信任 +2', cost: 1500, pocket: 'freedom', receivable: { name: '小王', amount: 1500, after: 6 }, memory: '借给小王 1,500' },
            { key: 'stay', kind: 'relate', label: '没钱，但陪你坐一晚上', sub: '0 元 · 信任 +1.5', cost: 0, memory: '没钱但陪小王坐了一晚' }
          ]
        };
      }
    }
  ];

  /** 连续三年寒假都没回家（留校打工那条路走到底）。 */
  function neverHomeFor3Years(monthIndex) {
    var cnt = 0;
    for (var k = 1; k <= 3; k++) {
      var m = monthIndex - k * 12;
      if (m < 0) return false;
      var d = state.near.decisions[m];
      if (d && d.eventChoice === 'stay') cnt++;
    }
    return cnt >= 3;
  }

  /* ---------- 门槛事件：状态跨过某个值的那一个月，触发专属剧情 ---------- */

  /**
   * 每个门槛事件绑定一个状态区间，只在"刚刚跨过"的那一个月触发一次
   * （用前后两个月快照比较，天然确定、可回放，不需要额外记账）。
   */
  function statCrossed(monthIndex, key, pred) {
    var now = statsBefore(monthIndex);
    if (!pred(now[key])) return false;
    if (monthIndex <= 0) return false;           // 第一个月不算"跨过"
    var before = statsBefore(monthIndex - 1);
    return !pred(before[key]);
  }

  var THRESHOLD_EVENTS = [
    /* ---------- 学业 ---------- */
    {
      key: 'th-study-high', stat: 'study', test: function (v) { return v >= 8; },
      build: function (parts) {
        return {
          key: 'th-study-high', tag: '学业 · 拔尖', date: parts.month + ' 月', major: true, scene: 'final',
          title: '导师问你有没有兴趣进课题组',
          text: '成绩一直排在前头。导师在办公室叫住你，说组里缺人，问你要不要跟着做点东西。',
          options: [
            { key: 'join', kind: 'invest', label: '进组，跟项目', sub: '0 元 · 学业 +1 · 身体 −0.5', cost: 0, st: { study: 1, body: -0.5 }, memory: '进了导师的课题组' },
            { key: 'listen', kind: 'save', label: '先去旁听两周', sub: '0 元 · 学业 +0.5', cost: 0, st: { study: 0.5 }, memory: '去课题组旁听过' },
            { key: 'decline', kind: 'save', label: '婉拒，先把课学扎实', sub: '0 元 · 身体 +0.5', cost: 0, st: { body: 0.5 }, memory: '婉拒了课题组' }
          ]
        };
      }
    },
    {
      key: 'th-study-low', stat: 'study', test: function (v) { return v <= 2; },
      build: function (parts) {
        return {
          key: 'th-study-low', tag: '学业 · 亮红灯', date: parts.month + ' 月', major: true, scene: 'final',
          title: '两门课亮了红灯',
          text: '教务系统里跳出提醒：两门课学分不够，其中一门还是必修。',
          options: [
            { key: 'fix', kind: 'invest', label: '找老师补课，硬拉回来', sub: '200 元 · 学业 +1.5', cost: 200, pocket: 'skill', st: { study: 1.5 }, memory: '找老师补课把成绩拉回来' },
            { key: 'drop', kind: 'save', label: '退掉一门，保住另一门', sub: '0 元 · 学业 +0.5 · 经历 −0.5', cost: 0, st: { study: 0.5, exp: -0.5 }, memory: '退掉了一门课' },
            { key: 'ignore', kind: 'save', label: '先这样，能过就过', sub: '0 元 · 学业 −0.5', cost: 0, st: { study: -0.5 }, memory: '对挂科无动于衷' }
          ]
        };
      }
    },

    /* ---------- 社交 ---------- */
    {
      key: 'th-social-high', stat: 'social', test: function (v) { return v >= 8; },
      build: function (parts) {
      var role = state.gender === 'female' ? '伴娘' : '伴郎';
        return {
          key: 'th-social-high', tag: '社交 · 人情', date: parts.month + ' 月', major: true, scene: 'birthday',
          title: '朋友结婚，请你去当' + role,
          text: '高中最好的朋友结婚。对方说：你要是不来，这婚礼少一半意思。',
          options: [
            { key: 'groom', kind: 'relate', label: '去当' + role + '，随 800', sub: '800 元 · 交情 +3 · 社交 +1', cost: 800, pocket: 'relation', rel: 3, st: { social: 1 }, memory: '去当了' + role },
            { key: 'money', kind: 'relate', label: '人到不了，随 500', sub: '500 元 · 交情 +1.5', cost: 500, pocket: 'relation', rel: 1.5, memory: '给朋友的婚礼随了份子' },
            { key: 'skip', kind: 'save', label: '说去不了，也没随', sub: '0 元 · 交情 −2', cost: 0, rel: -2, st: { social: -1 }, memory: '没去朋友的婚礼' }
          ]
        };
      }
    },
    {
      key: 'th-social-low', stat: 'social', test: function (v) { return v <= 2; },
      build: function (parts) {
        return {
          key: 'th-social-low', tag: '社交 · 冷场', date: parts.month + ' 月', major: true, scene: 'dorm',
          title: '没人叫你一起吃饭',
          text: '宿舍群里他们三个在约饭，没人 @ 你。你已经很多天没和人一起吃过饭了。',
          options: [
            { key: 'join', kind: 'relate', label: '主动问一句"我能去吗"', sub: '100 元 · 社交 +1.5', cost: 100, pocket: 'relation', st: { social: 1.5 }, memory: '主动问了要不要一起吃饭' },
            { key: 'alone', kind: 'save', label: '自己去吃', sub: '0 元 · 身体 +0.5', cost: 0, st: { body: 0.5 }, memory: '一个人去食堂吃饭' },
            { key: 'takeout', kind: 'save', label: '点外卖回宿舍', sub: '30 元 · 社交 −0.5', cost: 30, pocket: 'relation', st: { social: -0.5 }, memory: '一个人点外卖在宿舍吃' }
          ]
        };
      }
    },

    /* ---------- 经历 ---------- */
    {
      key: 'th-exp-high', stat: 'exp', test: function (v) { return v >= 8; },
      build: function (parts) {
        return {
          key: 'th-exp-high', tag: '经历 · 分享', date: parts.month + ' 月', major: true, scene: 'newterm',
          title: '学弟学妹请你去讲一讲',
          text: '学院办分享会，请你去讲"大学这几年怎么过的"。台下坐了一百多人。',
          options: [
            { key: 'talk', kind: 'relate', label: '去讲，认真准备', sub: '0 元 · 经历 +0.5 · 社交 +1', cost: 0, st: { exp: 0.5, social: 1 }, memory: '去做了经验分享' },
            { key: 'casual', kind: 'save', label: '去讲，随口聊聊', sub: '0 元 · 经历 +0.3', cost: 0, st: { exp: 0.3 }, memory: '随便讲了讲' },
            { key: 'no', kind: 'save', label: '婉拒', sub: '0 元 · 学业 +0.5', cost: 0, st: { study: 0.5 }, memory: '婉拒了分享会' }
          ]
        };
      }
    },
    {
      key: 'th-exp-low', stat: 'exp', test: function (v) { return v <= 2; },
      build: function (parts) {
        return {
          key: 'th-exp-low', tag: '经历 · 空白', date: parts.month + ' 月', major: true, scene: 'labour',
          title: '在南京四年，没出过城',
          text: '学妹问你南京周边有什么好玩的，你发现自己一个都没去过。',
          options: [
            { key: 'go', kind: 'relate', label: '补一次短途，就去扬州', sub: '400 元 · 经历 +2', cost: 400, pocket: 'memory', st: { exp: 2 }, memory: '临时去了一趟扬州' },
            { key: 'near', kind: 'save', label: '先去趟紫金山也行', sub: '40 元 · 经历 +1', cost: 40, pocket: 'memory', st: { exp: 1 }, memory: '去爬了紫金山' },
            { key: 'skip', kind: 'save', label: '算了，反正快毕业了', sub: '0 元 · 经历 −0.5', cost: 0, st: { exp: -0.5 }, memory: '毕业前也没出去过' }
          ]
        };
      }
    },

    /* ---------- 身体 ---------- */
    {
      key: 'th-body-high', stat: 'body', test: function (v) { return v >= 8; },
      build: function (parts) {
        return {
          key: 'th-body-high', tag: '身体 · 状态好', date: parts.month + ' 月', major: true, scene: 'labour',
          title: '体测全优，被选进校队',
          text: '体测成绩出来，体育老师在群里问你要不要进校队，一周两练。',
          options: [
            { key: 'team', kind: 'invest', label: '进校队', sub: '0 元 · 身体 +1 · 社交 +0.5', cost: 0, st: { body: 1, social: 0.5 }, memory: '进了校队' },
            { key: 'sometimes', kind: 'save', label: '偶尔去练', sub: '0 元 · 身体 +0.5', cost: 0, st: { body: 0.5 }, memory: '偶尔去校队训练' },
            { key: 'no', kind: 'save', label: '算了，时间不够', sub: '0 元 · 学业 +0.5', cost: 0, st: { study: 0.5 }, memory: '没进校队' }
          ]
        };
      }
    },
    {
      key: 'th-body-low', stat: 'body', test: function (v) { return v <= 2; },
      build: function (parts) {
        return {
          key: 'th-body-low', tag: '身体 · 警报', date: parts.month + ' 月', major: true, scene: 'intern',
          title: '体检报告有几项异常',
          text: '校医院把报告递给你，圈了三处，说：最好去外面医院复查一下。',
          options: [
            { key: 'check', kind: 'invest', label: '去大医院复查', sub: '400 元 · 身体 +1.5', cost: 400, pocket: 'freedom', st: { body: 1.5 }, memory: '去大医院做了复查' },
            { key: 'rest', kind: 'save', label: '先调整作息，按时睡觉', sub: '0 元 · 身体 +0.8', cost: 0, st: { body: 0.8 }, memory: '开始按时作息' },
            { key: 'ignore', kind: 'save', label: '拖着，等放假再说', sub: '0 元 · 身体 −1', cost: 0, st: { body: -1 }, memory: '体检异常一直拖着' }
          ]
        };
      }
    }
  ];

  /* ---------- 关系门槛（用关系聚合值判定） ---------- */
  var REL_THRESHOLD_EVENTS = [
    {
      stat: 'relMax', test: function (v) { return v >= 6; },
      build: function (parts) {
        return {
          key: 'th-rel-best', tag: '关系 · 过硬', date: parts.month + ' 月', major: true, scene: 'birthday',
          title: '他把你当自己人',
          text: '关系最好的那个朋友半夜忽然说：以后你要是有事，跟我说一声。',
          options: [
            { key: 'promise', kind: 'relate', label: '认真应下，也请他记着这句', sub: '0 元 · 交情 +2 · 社交 +1', cost: 0, rel: 2, st: { social: 1 }, memory: '和最好的朋友约定互相照应' },
            { key: 'meal', kind: 'relate', label: '第二天请他吃顿饭', sub: '200 元 · 交情 +1.5', cost: 200, pocket: 'relation', rel: 1.5, st: { social: 0.5 }, memory: '第二天请朋友吃了饭' },
            { key: 'joke', kind: 'save', label: '当玩笑听过就算了', sub: '0 元 · 交情 −1', cost: 0, rel: -1, memory: '把朋友那句话当玩笑' }
          ]
        };
      }
    },
    {
      stat: 'relTotal', test: function (v) { return v <= 1; },
      build: function (parts) {
        return {
          key: 'th-rel-cold', tag: '关系 · 点头之交', date: parts.month + ' 月', major: true, scene: 'dorm',
          title: '你把他们都处成了点头之交',
          text: '翻了一圈通讯录，想找个人说说话，发现没有一个能直接拨出去。',
          options: [
            { key: 'reach', kind: 'relate', label: '挑一个，主动约出来', sub: '120 元 · 交情 +2 · 社交 +1', cost: 120, pocket: 'relation', rel: 2, st: { social: 1 }, memory: '主动约了老朋友出来' },
            { key: 'family', kind: 'relate', label: '给家里打个电话', sub: '0 元 · 交情 +1 · 身体 +0.5', cost: 0, rel: 1, st: { body: 0.5 }, memory: '给家里打了个长电话' },
            { key: 'alone', kind: 'save', label: '把手机放下，一个人待着', sub: '0 元 · 社交 −0.5', cost: 0, st: { social: -0.5 }, memory: '一个人待着没找人说话' }
          ]
        };
      }
    }
  ];



  /** 这个月有没有"刚跨过门槛"的特殊事件。 */
  function thresholdEventFor(monthIndex, parts) {
    var all = THRESHOLD_EVENTS.concat(REL_THRESHOLD_EVENTS);
    for (var i = 0; i < all.length; i++) {
      var t = all[i];
      if (statCrossed(monthIndex, t.stat, t.test)) return t.build(parts);
    }
    return null;
  }

  /** 构造一次「遇见」事件：给 2 张候选卡，由玩家决定认识谁；随机只决定候选组合。 */
  function buildMeetEvent(picks, parts, stats, rnd, opts) {
    var list = Array.isArray(picks) ? picks : [picks];
    var A = list[0], B = list[1] || null;
    if (!A) return null;
    var forced = !!(opts && opts.forced);
    var pTalk = forced ? 1 : Math.min(0.85, 0.32 + stats.social * 0.06);
    var pContact = forced ? 1 : Math.min(0.6, 0.18 + stats.social * 0.04);
    function card(c, label) {
      return label + '｜' + c.name + ' · ' + c.scene + '\n' +
        c.intro + ' ' + ((c.lines && c.lines[0]) || '') + '\n' +
        '看起来' + (c.traits || []).join('、') + ' ｜ 花钱观：' + moneyViewWord(c.moneyView);
    }
    var lines = [card(A, 'A')];
    if (B) { lines.push(''); lines.push(card(B, 'B')); }
    lines.push(''); lines.push('想认识谁？还是这学期先一个人？');
    lines.push('（一次只能选一位；没选的，之后不会再以新人出现。）');
    var options = [];
    function addFor(c, tag) {
      options.push({
        key: 'talk' + tag, kind: 'relate', label: '主动认识' + c.name + '，约下次', sub: '0 元 · 社交越高越稳', cost: 0,
        win: forced ? true : (rnd() < pTalk), love: { op: 'crush', name: c.name, charId: c.id }, st: { social: 0.5 },
        failText: '你主动开了口，但话没接上', failMemory: '和' + c.name + '搭话，但没接上', memory: '主动认识了' + c.name
      });
      options.push({
        key: 'contact' + tag, kind: 'save', label: '先加' + c.name + '的微信，慢慢来', sub: '0 元 · 成功率低一些', cost: 0,
        win: forced ? true : (rnd() < pContact), love: { op: 'crush', name: c.name, charId: c.id }, st: { social: 0.2 },
        failText: '微信加上了，但一直没说话', failMemory: '加了' + c.name + '的微信，但没再说话', memory: '加了' + c.name + '的微信'
      });
    }
    addFor(A, 'a');
    if (B) addFor(B, 'b');
    options.push({
      key: 'pass', kind: 'save', label: '都没往那想', sub: '0 元', cost: 0,
      love: { op: 'none', text: '这个月遇见了人，你没往那想' }, memory: '没接住这个月的遇见', slowId: A.id
    });
    options.push({
      key: 'notalk', kind: 'save', label: '这学期先一个人', sub: '0 元 · 把时间留给自己', cost: 0, focus: 'alone',
      love: { op: 'none', text: '你把话岔开了，这学期更想一个人' }, memory: '这学期更想一个人', slowId: A.id
    });
    // v111：这次遇见里的 A/B 都算“见过”；以后不会再以陌生人身份重新自我介绍；想续上只能靠“又碰到了”
    options.forEach(function (o) { o.markMet = [A.id].concat(B ? [B.id] : []); });
    return {
      key: 'meet', tag: '遇见', date: parts.month + ' 月', major: true, scene: 'dating',
      title: B ? '这个月，遇见两个人' : ('在' + A.scene + '遇见' + A.name),
      text: lines.join('\n'), options: options
    };
  }

  /** 独立机会：符合条件的月份按概率遇到一到两个人。 */
  function romanceMeetEvent(m, parts, stats, rnd) {
    if (hasCurrentRomance()) return null;
    if (state.romanceIntent === 'none') return null;
    if (state.near.flags && state.near.flags.noRomance) return null;
    if (curRomance() && curRomance().stage === 'ended' && curRomance().endedAt != null && (m - curRomance().endedAt) < 3) return null;
    // 快速版：不要把「手机/电脑/毕业岔路/毕业去向」等关键节点月占掉（遇见节点本身除外）
    if (state.fast && state.fast.on) {
      if (m === 12 || m === 13) return null;   // 让路给交换窗口（m12）与手机节点（m13）；早期遇见由 m18 保底
      var __keyMonth = FAST_NODES.some(function (n) { return n.m === m && n.keys.indexOf('meet') < 0 && n.keys.indexOf('pursued') < 0 && n.keys.indexOf('slow') < 0; });
      if (__keyMonth) return null;
    }
    var year = yearIndex(m) + 1;
    if (year < 2) return null;   // 大一不谈：先适应大学生活（第 2–7 年都可以）
    if (stats.social < 3) return null;
    var mo = parts.month;
    if ([3, 4, 9, 10].indexOf(mo) < 0) return null;   // 3/4/9/10 月：春秋学期中段，避开大事件
    if (rnd() >= (state.near.focus === 'alone' ? 0.06 : 0.18)) return null;
    var picks = pickRomanceCandidates(stats, rnd, 2);
    if (!picks.length) return null;
    return buildMeetEvent(picks, parts, stats, rnd, { forced: false });
  }

  /** 保底：到第 2 年 3 月（m18）还没遇见过 → 必遇；到第 3 年 8 月（m35）仍单身 → 再给一次明确机会。 */
  function romanceDeadlineEventFor(m, parts, stats, rnd) {
    var n = state.near;
    if (state.romanceIntent === 'none') return null;
    if (n.flags && n.flags.noRomance) return null;
    if (hasCurrentRomance()) return null;
    var metCount = Object.keys(n.romanceMet || {}).length;
    var force = false;
    if (m === 18 && !hasCurrentRomance()) force = true;   // v111：只要还单着就保底一次（已见过的从候选里排除）
    if (m === 35) force = true;
    if (!force) return null;
    var picks = pickRomanceCandidates(stats, rnd, m === 35 ? 1 : 2);
    if (!picks.length) return null;
    return buildMeetEvent(picks, parts, stats, rnd, { forced: true });
  }

  /* ================= 恋爱线：钱观事件 / 分歧 / 分手 ================= */
    function hasCurrentRomance() {
    var r = curRomance();
    return !!(r && (r.stage === 'dating' || r.stage === 'crush'));
  }
  function partnerGenderNow() {
    var r = curRomance();
    return (r && r.gender) || 'none';
  }
  function partnerPronounFor(g) { return g === 'male' ? '他' : (g === 'female' ? '她' : 'TA'); }
  function partnerPronoun() { return partnerPronounFor(partnerGenderNow()); }
  function partnerTitle() { var g = partnerGenderNow(); return g === 'male' ? '男朋友' : (g === 'female' ? '女朋友' : '对象'); }
  function playerMoneyView() {
    var n = state.near;
    if (typeof n.moneyView === 'number') return n.moneyView;
    var mv = 5;
    if (state.profile && state.budget) {
      var ratio = profileFixed() / state.budget;
      mv = ratio < 0.68 ? 3 : (ratio > 0.82 ? 7 : 5);   // 花得省 / 均衡 / 花得多
    }
    n.moneyView = mv;
    return mv;
  }
  function shiftMoneyView(d) {
    state.near.moneyView = Math.max(0, Math.min(10, playerMoneyView() + d));
  }
  function loveGap() {
    var r = curRomance();
    if (!r) return 0;
    var c = romanceCharById(r.charId);
    if (!c) return r.gap || 0;
    return Math.min(2, Math.max(0, Math.abs(playerMoneyView() - c.moneyView) - 1)) + (r.gapBonus || 0);   // 小差异从 0 起算，靠事件累积
  }

    function gapLevel() {
      var g = loveGap();
      return g >= 3 ? 2 : (g >= 2 ? 1 : 0);
    }
  function loveFlags() {     var r = curRomance();     var cid = (r && r.charId) || 'x';     var store = state.near.flags || (state.near.flags = {});     var o = {};     ['aa','gift','rent','warnMoney','parents','saveTogether','story','storyDone','mine','time','fam','future','distance','friction','date'].forEach(function (k) {       Object.defineProperty(o, k, { get: function () { return store['r_' + k + '_' + cid]; }, set: function (v) { store['r_' + k + '_' + cid] = v; } });     });     return o;   }
  /** 钱观事件：每次给 2–3 个方向，没有标准答案。 */
  /** 恋爱故事选项：按故事分别写，不再用一套“陪着/买东西/什么也没做”套所有钱观冲突。 */
  var LOVE_STORY_OPTS = {
    'xb-1': [
      { key: 'a', kind: 'relate', label: '把外套还回去，一起走', sub: '0 元 · 好感 +1', cost: 0, love: { op: 'love', n: 1 }, memory: '闭馆时把外套还了回去' },
      { key: 'b', kind: 'relate', label: '披着，第二天洗干净还', sub: '0 元 · 好感 +2', cost: 0, love: { op: 'love', n: 2 }, memory: '披着TA的外套回了宿舍' },
      { key: 'c', kind: 'invest', label: '第二天买杯热饮还人情', sub: '15 元 · 好感 +1', cost: 15, pocket: 'relation', love: { op: 'love', n: 1 }, memory: '第二天请TA喝了热饮' }
    ],
    'xb-2': [
      { key: 'a', kind: 'relate', label: '装作没看见，照常打招呼', sub: '0 元 · 好感 +2', cost: 0, love: { op: 'love', n: 2 }, memory: '撞见TA兼职，没多问' },
      { key: 'b', kind: 'invest', label: '买瓶水，多付 20 不用找', sub: '20 元 · 好感 +1', cost: 20, pocket: 'relation', love: { op: 'love', n: 1 }, memory: '在便利店多付了 20' },
      { key: 'c', kind: 'save', label: '劝TA别那么累', sub: '0 元 · 好感 −1 · 分歧 +1', cost: 0, gap: 1, love: { op: 'love', n: -1 }, memory: '劝TA别那么累' }
    ],
    'xb-3': [
      { key: 'a', kind: 'invest', label: '收下，回送一件差不多的', sub: '200 元 · 好感 +2', cost: 200, pocket: 'relation', mv: -1, love: { op: 'love', n: 2 }, memory: '收了笔，回了礼' },
      { key: 'b', kind: 'relate', label: '收下，记在心里', sub: '0 元 · 好感 +2', cost: 0, love: { op: 'love', n: 2 }, memory: '收下TA送的笔' },
      { key: 'c', kind: 'save', label: '太贵了，退回去', sub: '0 元 · 好感 −1 · 分歧 +1', cost: 0, gap: 1, love: { op: 'love', n: -1 }, memory: '把笔退了回去' }
    ],
    'xq-1': [
      { key: 'a', kind: 'invest', label: '去，费用我来出一半', sub: '400 元 · 好感 +3 · 经历 +0.5', cost: 400, pocket: 'memory', mv: -1, st: { exp: 0.5 }, love: { op: 'love', n: 3 }, memory: '说走就走去了黄山' },
      { key: 'b', kind: 'invest', label: '去，AA', sub: '300 元 · 好感 +2 · 经历 +0.5', cost: 300, pocket: 'memory', st: { exp: 0.5 }, love: { op: 'love', n: 2 }, memory: 'AA 去了黄山' },
      { key: 'c', kind: 'save', label: '这周要复习，下次吧', sub: '0 元 · 好感 −1', cost: 0, love: { op: 'love', n: -1 }, memory: '没去成说走就走的旅行' }
    ],
    'xq-2': [
      { key: 'a', kind: 'relate', label: '支持，陪TA一起挑', sub: '0 元 · 好感 +2', cost: 0, love: { op: 'love', n: 2 }, memory: '支持TA买相机' },
      { key: 'b', kind: 'relate', label: '先算算这个月还剩多少', sub: '0 元 · 好感 +1', cost: 0, love: { op: 'love', n: 1 }, memory: '和TA算了买相机的账' },
      { key: 'c', kind: 'save', label: '五千块，太冲动了', sub: '0 元 · 好感 −2 · 分歧 +1', cost: 0, gap: 1, love: { op: 'love', n: -2 }, memory: '说TA买相机太冲动' }
    ],
    'xq-3': [
      { key: 'a', kind: 'invest', label: '早起去，全程陪着', sub: '200 元 · 好感 +2 · 经历 +0.5', cost: 200, pocket: 'memory', mv: -1, st: { exp: 0.5 }, love: { op: 'love', n: 2 }, memory: '周末和TA去了城郊' },
      { key: 'b', kind: 'invest', label: '只去一天，另一天复习', sub: '100 元 · 好感 +1', cost: 100, pocket: 'memory', love: { op: 'love', n: 1 }, memory: '陪TA去了半天' },
      { key: 'c', kind: 'save', label: '这周末想自己待着', sub: '0 元 · 好感 −1', cost: 0, love: { op: 'love', n: -1 }, memory: '周末没陪TA出去' }
    ],
    'xj-1': [
      { key: 'a', kind: 'relate', label: '夸一句，也把自己的账给它看', sub: '0 元 · 好感 +2', cost: 0, love: { op: 'love', n: 2 }, memory: '和TA互相看了记账表' },
      { key: 'b', kind: 'save', label: '开玩笑说太细了', sub: '0 元 · 好感 −1 · 分歧 +1', cost: 0, gap: 1, love: { op: 'love', n: -1 }, memory: '笑TA记账太细' },
      { key: 'c', kind: 'relate', label: '问TA要不要一起用同一个表', sub: '0 元 · 好感 +2', cost: 0, love: { op: 'love', n: 2 }, memory: '和TA共用一本账' }
    ],
    'xj-2': [
      { key: 'a', kind: 'invest', label: '值，我陪你一起报', sub: '400 元 · 好感 +2 · 学业 +0.5', cost: 400, pocket: 'skill', mv: -1, st: { study: 0.5 }, love: { op: 'love', n: 2 }, memory: '陪TA报了考研班' },
      { key: 'b', kind: 'relate', label: '先试听，别急着交钱', sub: '0 元 · 好感 +1', cost: 0, love: { op: 'love', n: 1 }, memory: '建议TA先试听' },
      { key: 'c', kind: 'save', label: '太贵了，自学不行吗', sub: '0 元 · 好感 −1 · 分歧 +1', cost: 0, gap: 1, love: { op: 'love', n: -1 }, memory: '觉得考研班太贵' }
    ],
    'xj-3': [
      { key: 'a', kind: 'relate', label: '好，从下个月开始', sub: '0 元 · 好感 +2', cost: 0, love: { op: 'love', n: 2 }, memory: '答应和TA一起存钱' },
      { key: 'b', kind: 'save', label: '先各存各的，看一年', sub: '0 元 · 好感 0', cost: 0, love: { op: 'love', n: 0 }, memory: '说先各存各的' },
      { key: 'c', kind: 'save', label: '钱的事以后再说', sub: '0 元 · 好感 −1 · 分歧 +1', cost: 0, gap: 1, love: { op: 'love', n: -1 }, memory: '钱的事往后推了' }
    ],
    'xl-1': [
      { key: 'a', kind: 'invest', label: '这次我来买', sub: '200 元 · 好感 +2', cost: 200, pocket: 'relation', mv: -1, love: { op: 'love', n: 2 }, memory: '第三次终于我来买单' },
      { key: 'b', kind: 'relate', label: '把账算清楚，AA 吧', sub: '0 元 · 好感 +1', cost: 0, love: { op: 'love', n: 1 }, memory: '提出 AA' },
      { key: 'c', kind: 'save', label: '随TA去，下次再说', sub: '0 元 · 好感 −1 · 分歧 +1', cost: 0, gap: 1, love: { op: 'love', n: -1 }, memory: '让TA买了第三次单' }
    ],
    'xl-2': [
      { key: 'a', kind: 'invest', label: '先帮TA把最低还款垫上', sub: '300 元 · 好感 +2', cost: 300, pocket: 'relation', mv: -1, love: { op: 'love', n: 2 }, memory: '帮TA垫了花呗最低还款' },
      { key: 'b', kind: 'relate', label: '陪TA一起列还款计划', sub: '0 元 · 好感 +2', cost: 0, love: { op: 'love', n: 2 }, memory: '陪TA列了还款计划' },
      { key: 'c', kind: 'save', label: '装作没看见', sub: '0 元 · 好感 0 · 分歧 +1', cost: 0, gap: 1, love: { op: 'love', n: 0 }, memory: '当没看见TA的账单' }
    ],
    'xl-3': [
      { key: 'a', kind: 'invest', label: '「那这个月我请，一起花」', sub: '150 元 · 好感 +1 · 经历 +0.5', cost: 150, pocket: 'memory', mv: -1, st: { exp: 0.5 }, love: { op: 'love', n: 1 }, memory: '陪TA把钱花了' },
      { key: 'b', kind: 'save', label: '「攒一点，心里不慌」', sub: '0 元 · 好感 −1 · 分歧 +1', cost: 0, gap: 1, love: { op: 'love', n: -1 }, memory: '劝TA攒一点' },
      { key: 'c', kind: 'save', label: '各有各的活法，不接话', sub: '0 元 · 好感 0', cost: 0, love: { op: 'love', n: 0 }, memory: '没接TA的话' }
    ],
    'xz-1': [
      { key: 'a', kind: 'relate', label: '尊重TA，把账分开', sub: '0 元 · 好感 +2', cost: 0, love: { op: 'love', n: 2 }, memory: '和TA各付各的' },
      { key: 'b', kind: 'invest', label: '这顿我请，下次你请', sub: '120 元 · 好感 +1', cost: 120, pocket: 'relation', love: { op: 'love', n: 1 }, memory: '这顿我请，下次TA请' },
      { key: 'c', kind: 'save', label: '有点见外，坚持我来', sub: '0 元 · 好感 −1', cost: 0, love: { op: 'love', n: -1 }, memory: '坚持买单让TA有点不自在' }
    ],
    'xz-2': [
      { key: 'a', kind: 'relate', label: '收回来，问TA真正想要什么', sub: '0 元 · 好感 +2', cost: 0, love: { op: 'love', n: 2 }, memory: '把礼物收回，问TA想要什么' },
      { key: 'b', kind: 'save', label: '留着，换个方式送', sub: '0 元 · 好感 0', cost: 0, love: { op: 'love', n: 0 }, memory: '礼物被退回，没再坚持' },
      { key: 'c', kind: 'save', label: '生气：我一片心意', sub: '0 元 · 好感 −2 · 分歧 +1', cost: 0, gap: 1, love: { op: 'love', n: -2 }, memory: '为退礼物生了气' }
    ],
    'xz-3': [
      { key: 'a', kind: 'relate', label: '让TA请，认真吃完这顿', sub: '0 元 · 好感 +2', cost: 0, love: { op: 'love', n: 2 }, memory: '吃了TA奖学金请的饭' },
      { key: 'b', kind: 'invest', label: '这顿我来，算祝贺', sub: '120 元 · 好感 +1', cost: 120, pocket: 'relation', love: { op: 'love', n: 1 }, memory: '请TA吃了顿庆功饭' },
      { key: 'c', kind: 'save', label: '替你高兴，但饭就算了', sub: '0 元 · 好感 0', cost: 0, love: { op: 'love', n: 0 }, memory: '没去吃那顿奖学金饭' }
    ]
  };

  function romanceEventFor(m, parts, stats, rnd) {
    var n = state.near;
    var r = curRomance();
    var mo = parts.month;
    var year = yearIndex(m) + 1;
    var P = partnerPronoun();
    var since = r && r.since != null ? r.since : m;

    /* 0) 暧昧：说开（v107：高事件之前，窗口 6 个月，四年级起每月兜底；最后两月必出） */
    if (r && r.stage === 'crush' && m >= since + 1 && (m <= since + 6 || year >= 4 || m >= NEAR_MONTHS - 2)) {
      return {
        key: 'crush-confess', tag: '暧昧', date: mo + ' 月', major: true, scene: 'dating',
        title: '要不要说开',
        text: '凌晨一点，' + r.name + '还在回你消息。你盯着那句「嗯」，打了又删。',
        options: [
          { key: 'confess', kind: 'relate', label: '直接说开', sub: '0 元 · 社交越高越稳',
            love: { op: 'start', name: r.name, love: 6 }, memory: '和' + r.name + '说开了' },
          { key: 'slow', kind: 'save', label: '慢慢来，先说做朋友', sub: '0 元 · 起点低一些',
            love: { op: 'start', name: r.name, love: 4 }, memory: '和' + r.name + '从朋友做起' },
          { key: 'giveup', kind: 'save', label: '算了，不说了', sub: '0 元',
            love: { op: 'none', text: '你最终没和' + r.name + '说出口' }, memory: '没和' + r.name + '说开' }
        ]
      };
    }

    /* 1) 单身：被追求 */
    if (!hasCurrentRomance() && stats.social >= 6 && [3, 4, 9, 10].indexOf(mo) >= 0 && rnd() < 0.12) {
      var __pool = (romanceRoster() || []).filter(function (c) { return !(state.near.romanceMet || {})[c.id]; });
      var pickCh = __pool.length ? __pool[Math.floor(rnd() * __pool.length)] : null;
      if (pickCh) {
        var __OPEN = {
          xb: '「图书馆那本书我看完了，你要不要？」',
          xq: '「周末有个展，票多了一张。」',
          xj: '「我做了个复习表，发你一份？」',
          xl: '「社团今晚聚餐，来吗？」',
          xz: '「兼职那边缺人，我帮你问了。」'
        };
        return {
          key: 'pursued', tag: '被追求', date: mo + ' 月', major: true, scene: 'dating',
          title: pickCh.name + '先开了口',
          text: '手机亮了一下，是' + pickCh.name + '。\n' + (__OPEN[pickCh.id] || '「在吗？」') + '\n' + pickCh.name + ' · ' + pickCh.scene + ' ｜ 看起来' + (pickCh.traits || []).join('、') + ' ｜ 花钱观：' + moneyViewWord(pickCh.moneyView),
          options: [
            { key: 'yes', kind: 'relate', label: '想认真认识一下', sub: '0 元 · 也许能开始', cost: 0,
              love: { op: 'crush', name: pickCh.name, charId: pickCh.id }, st: { social: 0.5 }, markMet: [pickCh.id],
              memory: '和' + pickCh.name + '聊了起来' },
            { key: 'friend', kind: 'save', label: '先当朋友，慢慢了解', sub: '0 元 · 不急着开始', cost: 0,
              love: { op: 'none', text: '你回得客气，先当朋友' }, markMet: [pickCh.id], memory: '和' + pickCh.name + '先做朋友', slowId: pickCh.id },
            { key: 'no', kind: 'save', label: '婉拒：最近有点忙', sub: '0 元',
              love: { op: 'none', text: '有人先开了口，你婉拒了' }, markMet: [pickCh.id], memory: '婉拒了' + pickCh.name }
          ]
        };
      }
    }

    /* 2) 单身：慢热（上次错过的人又出现） */
    if (!hasCurrentRomance() && n.slowId && [3, 4, 5, 10].indexOf(mo) >= 0 && rnd() < 0.3) {
      var sc = romanceCharById(n.slowId);
      n.slowId = null;
      if (sc) {
        var scP = partnerPronounFor(romancePartnerGender(sc.id));
        return {
          key: 'slow', tag: '又遇到', date: mo + ' 月', major: true, scene: 'dating',
          title: '又碰到了',
          text: sc.scene + '，又看见' + sc.name + '。' + scP + '先看见的你：' + ((sc.lines && sc.lines[1]) || '「上次那件事，后来怎么样了？」'),
          options: [
            { key: 'eat', kind: 'relate', label: '一起走一段', sub: '0 元 · 社交 +0.5', cost: 0,
              love: { op: 'crush', name: sc.name, charId: sc.id }, st: { social: 0.5 }, mv: 0,
              memory: '又遇到' + sc.name + '，一起走了一段' },
            { key: 'help', kind: 'save', label: '帮' + scP + '个小忙', sub: '0 元',
              love: { op: 'crush', name: sc.name, charId: sc.id }, mv: 1,
              memory: '又遇到' + sc.name + '，帮了个忙' },
            { key: 'nod', kind: 'save', label: '点了下头就走', sub: '0 元',
              love: { op: 'none', text: '又碰到了，你点了下头' }, memory: '又碰到，只是点了下头' }
          ]
        };
      }
    }

    /* 3) 恋爱中：钱观事件 */
    if (r && r.stage === 'dating') {
      var f = loveFlags();
      var P2 = P;
      var __cs = romanceCharById(r.charId);
      var __done = f.storyDone || 0;
      var __mon = m - (r.since != null ? r.since : m);
      if (__cs && __cs.stories && __cs.stories[__done] && ((__done === 0 && __mon >= 2) || (__done === 1 && __mon >= 8) || (__done === 2 && __mon >= 16))) {
        f.storyDone = __done + 1;
        var __st = __cs.stories[__done];
        return {
          key: 'love-story', tag: '关系', date: mo + ' 月', major: true, scene: 'dating',
          title: __st.title,
          text: __st.text,
    options: (LOVE_STORY_OPTS[__st.key] || [
      { key: 'with', kind: 'relate', label: '陪着' + P2, sub: '0 元 · 好感 +2', cost: 0, love: { op: 'love', n: 2 }, memory: '陪' + P2 + '走过一段难的时候' },
      { key: 'gift', kind: 'invest', label: '买点东西送' + P2, sub: '200 元 · 好感 +3', cost: 200, pocket: 'relation', mv: -1, love: { op: 'love', n: 3 }, memory: '给' + P2 + '买了点东西' },
      { key: 'none', kind: 'save', label: '什么也没做', sub: '0 元 · 好感 −1', cost: 0, gap: 1, love: { op: 'love', n: -1 }, memory: '那段时间什么也没做' }
    ])
        };
      }
      /* 磨合：+3 个月的第一场钱观冲突（v107：具体场景，不再“为了很碎的事”） */
      if (!f.friction && m >= since + 3) {
        f.friction = true;
        var __mvF = __cs ? __cs.moneyView : 5;
        var __sceneF = __mvF <= 4
          ? '一杯 32 块的奶茶，' + P2 + '坚持转你 16。你说不用，' + P2 + '还是转了。你盯着那条转账消息，心里有点不是滋味。'
          : (__mvF >= 7
            ? '这周第三次，' + P2 + '抢着把单买了。你说「下次我来」，' + P2 + '笑：「没多少钱。」你算了算，这个月已经超了。'
            : '超市结账，' + P2 + '顺手拿了两盒草莓，又放回去一盒。你说「拿吧」，' + P2 + '说：「这个月超了。」');
        return {
          key: 'love-friction', tag: '磨合', date: mo + ' 月', major: true, scene: 'dating',
          title: '第一次为钱闹别扭',
          text: __sceneF,
          options: [
            { key: 'talk', kind: 'relate', label: '把「我有点不舒服」说清楚', sub: '0 元 · 好感 +2 · 学业 −0.3', cost: 0,
              love: { op: 'love', n: 2 }, st: { study: -0.3 }, flag: 'friction', memory: '和' + P2 + '把钱的别扭聊开了' },
            { key: 'compromise', kind: 'relate', label: '各退一步，请顿饭', sub: '100 元 · 好感 +1', cost: 100, pocket: 'relation',
              love: { op: 'love', n: 1 }, flag: 'friction', memory: '和' + P2 + '各退一步' },
            { key: 'cold', kind: 'save', label: '冷战几天再说', sub: '0 元 · 好感 −3 · 社交 −0.5',
              love: { op: 'love', n: -3 }, st: { social: -0.5 }, flag: 'friction', memory: '和' + P2 + '冷战了几天' }
          ]
        };
      }
      if (year >= 5 && !f.parents && mo === 10 && r.love >= 6 && (m - (r.since || 0)) >= 18) {
        f.parents = true;
        return {
          key: 'love-parents', tag: '见家长', date: mo + ' 月', major: true, scene: 'dating',
          title: '见家长',
          text: P2 + '说：「我妈想见见你。」你查了高铁，往返 420；' + P2 + '又补了一句：「她说不用带东西，家里炖了汤。」你还是把礼物加进了购物车，500 起。',
          options: [
            { key: 'go', kind: 'relate', label: '去，买好礼物', sub: '800 元 · 好感 +3', cost: 800, pocket: 'relation', love: { op: 'love', n: 3 }, flag: 'parents', memory: '去见了' + P2 + '的家长' },
            { key: 'wait', kind: 'save', label: '「等毕业吧」', sub: '0 元 · 好感 −1', cost: 0, love: { op: 'love', n: -1 }, flag: 'parents', memory: '见家长的事往后推了' },
            { key: 'host', kind: 'relate', label: '让' + P2 + '先来你家', sub: '0 元', cost: 0, love: { op: 'love', n: 1 }, flag: 'parents', memory: '让' + P2 + '先来自己家' }
          ]
        };
      }
      if (year >= 5 && !f.saveTogether && mo === 3 && r.love >= 6 && (m - (r.since || 0)) >= 6) {
        f.saveTogether = true;
        return {
          key: 'love-save', tag: '钱观', date: mo + ' 月', major: true, scene: 'dating',
          title: '要不要一起存钱',
          text: P2 + '把手机递过来，屏幕上是刚建好的共同账户，备注只打了两个字：「我们」。' + P2 + '说：「每月各存 500，试试？」',
          options: [
            { key: 'yes', kind: 'save', label: '好，一起存', sub: '每月 500 · 好感 +2 · 分歧 −1', cost: 0, mv: 0, gap: -1, love: { op: 'love', n: 2 }, flag: 'saveTogether', memory: '和' + P2 + '开始每月各存 500', recurring: { key: 'love-save', label: '和 TA 每月各存 500', amount: 500, kind: 'joint' } },
            { key: 'half', kind: 'save', label: '先各存各的', sub: '0 元', cost: 0, love: { op: 'love', n: 0 }, flag: 'saveTogether', memory: '存钱的事各存各的' },
            { key: 'no', kind: 'save', label: '「现在不想被绑住。」', sub: '0 元 · 好感 −1', cost: 0, gap: 1, love: { op: 'love', n: -1 }, flag: 'saveTogether', memory: '没答应一起存钱' }
          ]
        };
      }
      /* 现实：以后在哪（+8 个月起，取消 4 个月窄窗；按 afterGrad 写不同版本） */
      if (!f.distance && year >= 3 && m >= since + 8) {
        f.distance = true;
        var __agD = n.afterGrad;
        var __distTxt = __agD === 'grad'
          ? '你打算读研，' + P2 + '想直接工作。一个留在学校，一个要去别的城市。'
          : (__agD === 'work'
            ? '你们都准备工作了，但' + P2 + '想留南京，你还没想好要不要回去。'
            : (__agD === 'exam'
              ? '你要再考一年，' + P2 + '已经开始上班。'
              : '你们第一次认真谈"以后"。' + P2 + '想留在这座城市，你还没想好。'));
        return {
          key: 'love-distance', tag: '现实', date: mo + ' 月', major: true, scene: 'dating',
          title: '第一次认真谈以后',
          text: __distTxt + ' 谁也没先松口。',
          options: [
            { key: 'travel', kind: 'relate', label: '每月见一次，先扛着', sub: '300 元 · 好感 +2', cost: 300, pocket: 'relation', recurring: { key: 'love-distance', label: '每月见一次（车票）', amount: 300, kind: 'spend' },
              love: { op: 'love', n: 2 }, flag: 'distance', memory: '为了' + P2 + '每月往回跑' },
            { key: 'less', kind: 'save', label: '减少见面，各自忙', sub: '0 元 · 好感 −2',
              love: { op: 'love', n: -2 }, flag: 'distance', memory: '和' + P2 + '见面越来越少了' },
            { key: 'split', kind: 'save', label: '谈分开吧', sub: '0 元 · 身体 −1 · 社交 −1',
              love: { op: 'end', reason: '你们的计划里放不下对方' }, st: { body: -1, social: -1 }, flag: 'distance', memory: '和' + P2 + '分开了' }
          ]
        };
      }

      /* G1 价值观冲突：以后去哪（关系满 16 个月，和现实事件拉开） */
      if (!f.future && (m - since) >= 16 && r.love >= 6) {
        f.future = true;
        return {
          key: 'love-future', tag: '以后', date: mo + ' 月', major: true, scene: 'dating',
          title: '以后去哪',
          text: (n.afterGrad === 'grad' ? '你打算读研，' + P2 + '想留在这座城市工作。'
            : (n.afterGrad === 'work' ? '你们都在工作，' + P2 + '想留在这座城市。'
            : (n.afterGrad === 'exam' ? '你要再考一年，' + P2 + '已经在看房子。'
            : P2 + '说：「我想留在这座城市。」你还没想好。'))) + ' 你们第一次把「以后」摆到桌面上。',
          options: [
            { key: 'stay', kind: 'relate', label: '留在这座城市，一起', sub: '0 元 · 好感 +2', cost: 0, love: { op: 'love', n: 2 }, flag: 'future', futureChoice: 'stay', memory: '说好一起留在这座城市' },
            { key: 'home', kind: 'save', label: '各回各家', sub: '0 元 · 好感 −1', cost: 0, love: { op: 'love', n: -1 }, gap: 1, flag: 'future', futureChoice: 'home', memory: '说好各回各家' },
            { key: 'follow', kind: 'relate', label: '跟' + P2 + '去同一个城市', sub: '0 元 · 经历 +0.5', cost: 0, st: { exp: 0.5 }, love: { op: 'love', n: 2 }, flag: 'future', futureChoice: 'follow', memory: '决定跟' + P2 + '去同一个城市' },
            { key: 'gap', kind: 'save', label: '先各自缓一年', sub: '0 元 · 好感 −1', cost: 0, love: { op: 'love', n: -1 }, flag: 'future', futureChoice: 'gap', memory: '说好先各自缓一年' }
          ]
        };
      }
      
      /* G2 家庭冲突：每人一条，关系满 10 个月，固定触发 */
      if (!f.fam && (m - (r.since || 0)) >= 10 && __cs) {
        f.fam = true;
        var __FAM = {
          xz: { t: '小紫接了个电话', x: '电话那头是医院。小紫只说了句「知道了」，回来坐下，把袖口挽了挽，眼睛是红的。', o: [
            ['「需要我做什么？」', '0 元 · 好感 +2', 0, 2, 0, '问TA要不要帮忙'],
            ['陪 TA 去医院', '0 元 · 好感 +2 · 身体 −0.5', 0, 2, 0, '陪TA去了医院'],
            ['装作没看见', '0 元 · 好感 −1', 0, -1, 0, '没问TA家里的事'] ] },
          xj: { t: '小金想回去接店', x: '小金的电话打了很久。挂了以后说：「我爸想让我回去接店。」柜台后头，' + __cs.name + '的爸爸把账本推过来，纸角卷着。', o: [
            ['「你想回去吗？」', '0 元 · 好感 +2', 0, 2, 0, '问TA自己想不想回去'],
            ['「留在南京，我陪你。」', '0 元 · 好感 +2', 0, 2, 0, '让TA留在南京'],
            ['「回去也挺好。」', '0 元 · 好感 −1', 0, -1, 0, '劝TA回老家'] ] },
          xq: { t: '小青想去西北', x: '小青说想去西北一年。「趁年轻。」' + __cs.name + '看着你，手机里存着路线图，已经标了七个点。', o: [
            ['「去吧，我等你。」', '0 元 · 好感 +2', 0, 2, 0, '支持TA去间隔年'],
            ['一起算一遍钱', '0 元 · 好感 +1', 0, 1, 0, '和TA一起算间隔年的账'],
            ['「太不稳了。」', '0 元 · 好感 −2', 0, -1, 1, '劝TA别去间隔年'] ] },
          xb: { t: '小白问：过年去谁家', x: '小白把车票截图发给你，又撤回，换成一句：「过年……你回哪边？」爸妈在外地打工，一年就见这一回。', o: [
            ['去小白家', '300 元 · 好感 +2', 300, 2, 0, '过年去了小白家'],
            ['各回各家', '0 元 · 好感 0', 0, 0, 0, '过年各回各家'],
            ['让 TA 来你家', '0 元 · 好感 +1', 0, 1, 0, '让TA来自己家过年'] ] },
          xl: { t: '小蓝的花呗被家里发现了', x: '小蓝的妈妈打来电话，声音很大。小蓝把手机拿远了一点，回来还笑了一下：「没事，我妈嗓门大。」', o: [
            ['帮 TA 理一遍账单', '0 元 · 好感 +2', 0, 2, 0, '帮TA理清了账单'],
            ['陪 TA 跟家里说清楚', '0 元 · 好感 +1', 0, 1, 0, '陪TA跟家里说清楚'],
            ['先替 TA 还上', '600 元 · 好感 +1 · 分歧 +1', 600, 1, 1, '替TA还了花呗'] ] }
        };
        var __f = __FAM[__cs.id];
        if (__f) {
          var __opts = __f.o.map(function (a) {
            var oo = { key: 'fam-' + a[5], kind: 'relate', label: a[0].replace(/TA/g, __cs.name).replace(/\s+/g, ' '), sub: a[1], cost: a[2], love: { op: 'love', n: a[3] }, flag: 'fam', memory: a[5].replace(/TA/g, __cs.name).replace(/\s+/g, ' ') };
            if (a[4]) oo.gap = a[4];
            if (a[2] > 0) oo.pocket = 'relation';
            return oo;
          });
          return {
            key: 'love-family', tag: '家里', date: mo + ' 月', major: true, scene: 'dating',
            title: __f.t, text: __f.x, options: __opts
          };
        }
      }
      
      if (!f.mine && r.love >= 6 && __cs && (m - (r.since || 0)) >= 3 && rnd() < 0.22) {
        f.mine = true;
        return {
          key: 'love-mine', tag: '关系', date: mo + ' 月', major: true, scene: 'dating',
          title: '一句话说重了',
          text: (function () {
            var __ML = { xb: '「这顿我请吧，你别总省着。」', xq: '「你是不是想得太简单了？」', xj: '「你这计划，是不是太满了？」', xl: '「你能不能别老想着玩？」', xz: '「这钱我来吧，你别硬撑。」' };
            return '你顺口说了一句：' + (__ML[__cs.id] || '「你最近是不是有点过了？」') + ' ' + P2 + '没接话，低头看手机。你这才想起，' + P2 + '最在意的，是' + (__cs.minefield || '有些话') + '。';
          })(),
          options: [
            { key: 'apologize', kind: 'relate', label: '先道个歉，把话说开', sub: '0 元 · 好感 +2', cost: 0, love: { op: 'love', n: 2 }, flag: 'mine', memory: '说错话后道了歉' },
            { key: 'explain', kind: 'save', label: '解释一下：我不是那个意思', sub: '0 元 · 好感 +1', cost: 0, love: { op: 'love', n: 1 }, flag: 'mine', memory: '说错话后解释了一下' },
            { key: 'ignore', kind: 'save', label: '装作没说过', sub: '0 元 · 好感 −2', cost: 0, gap: 1, love: { op: 'love', n: -2 }, flag: 'mine', memory: '说错话，装作没说过' }
          ]
        };
      }
      if (!f.time && r.love >= 6 && (stats.study || 0) >= 7 && (m - (r.since || 0)) >= 4 && rnd() < 0.25) {
        f.time = true;
        return {
          key: 'love-time', tag: '关系', date: mo + ' 月', major: true, scene: 'dating',
          title: '你又在图书馆',
          text: P2 + '说：「你这周都没空。」你看了看摊开的书，还剩两章。',
          options: [
            { key: 'stay', kind: 'invest', label: '把这两章看完', sub: '0 元 · 学业 +0.5 · 好感 −1', cost: 0, st: { study: 0.5 }, love: { op: 'love', n: -1 }, flag: 'time', memory: '为了看完书没去见面' },
            { key: 'go', kind: 'relate', label: '合上书，去找' + P2, sub: '0 元 · 好感 +2', cost: 0, love: { op: 'love', n: 2 }, flag: 'time', memory: '合上书去找' + P2 },
            { key: 'half', kind: 'relate', label: '再看半小时', sub: '0 元 · 学业 +0.2 · 好感 +1', cost: 0, st: { study: 0.2 }, love: { op: 'love', n: 1 }, flag: 'time', memory: '看了半小时才走' }
          ]
        };
      }
      if (!f.aa && [3, 4, 5, 9, 10].indexOf(mo) >= 0) {
        var __mvA = __cs ? __cs.moneyView : 5;
        var __aaTxt = __mvA <= 4
          ? '食堂三楼，两份 18 块的套餐。' + P2 + '先刷了卡，又把手机递过来：「你转我 18 就行。」你看着那个精确到个位的数字，愣了一下。'
          : (__mvA >= 7
            ? '这顿 86。结账时' + P2 + '已经把码扫了：「我来我来。」你说「下次我请」，' + P2 + '摆摆手：「没多少钱。」'
            : '这顿 86。' + P2 + '先付了，说「你转我 43 就好」。你转了 50，' + P2 + '又退回 7 块，备注写「多了」。');
        return {
          key: 'money-aa', tag: '钱观', date: mo + ' 月', major: true, scene: 'dating',
          title: '第一顿饭怎么付',
          text: __aaTxt,
          options: [
            { key: 'half', kind: 'relate', label: '坚持转一半', sub: '0 元 · 各付各的', cost: 0, mv: 1, gap: -1,
              love: { op: 'love', n: 1 }, flag: 'aa', memory: '坚持把这顿饭钱转给了' + P2 },
            { key: 'next', kind: 'save', label: '「那下次我请。」', sub: '0 元', cost: 0, mv: 0, gap: 0,
              love: { op: 'love', n: 1 }, flag: 'aa', memory: '说下次我请' },
            { key: 'accept', kind: 'save', label: '没说，让' + P2 + '付了', sub: '0 元', cost: 0, mv: -1, gap: 1,
              love: { op: 'love', n: 0 }, flag: 'aa', memory: '这顿饭让' + P2 + '付了' }
          ]
        };
      }
      if (!f.gift && (mo === 11 || mo === 4)) {
        /* v109：礼物物件、价格与选项一一对应；不再出现“看到她想要海，却只能买鞋” */
        var __G = {
          xb: { look: '帆布包磨出了毛边，借书卡还套着胶带。', opts: [
            { key: 'g1', label: '买一个新帆布包', price: 129, love: 2, mv: -1, gap: 1, memory: '给小白买了个新帆布包' },
            { key: 'g2', label: '买一支好写的笔', price: 89, love: 1, mv: 1, gap: -1, memory: '给小白买了支好写的笔' },
            { key: 'g3', label: '自己做顿饭', price: 60, love: 2, mv: 1, gap: -1, memory: '给小白做了顿饭' } ] },
          xj: { look: '记账 App 里连一瓶水都记着，手机壳背面贴着一张便利贴。', opts: [
            { key: 'g1', label: '一本皮面手账', price: 49, love: 2, mv: 1, gap: -1, memory: '给小金买了本皮面手账' },
            { key: 'g2', label: '一套真题', price: 199, love: 2, mv: -1, gap: 0, memory: '给小金买了套真题' },
            { key: 'g3', label: '自己做顿饭', price: 60, love: 2, mv: 1, gap: -1, memory: '给小金做了顿饭' } ] },
          xq: { look: '相册里存着好几张海边的照片，收藏夹里还有车票。', opts: [
            { key: 'g1', label: '两张去海边的车票', price: 320, love: 3, mv: -1, gap: 0, memory: '给小青买了两张去海边的车票' },
            { key: 'g2', label: '一台二手胶片机', price: 450, love: 2, mv: -1, gap: 0, memory: '给小青买了台二手胶片机' },
            { key: 'g3', label: '把海的照片做成册子', price: 80, love: 2, mv: 1, gap: -1, memory: '给小青做了本海边相册' } ] },
          xl: { look: '球鞋鞋底已经磨平了，鞋带还是新换的。', opts: [
            { key: 'g1', label: '一双新球鞋', price: 489, love: 2, mv: -1, gap: 1, memory: '给小蓝买了双新球鞋' },
            { key: 'g2', label: '请社团吃一顿', price: 200, love: 2, mv: -1, gap: 0, memory: '以小蓝的名义请社团吃了一顿' },
            { key: 'g3', label: '自己做顿饭', price: 60, love: 1, mv: 1, gap: -1, memory: '给小蓝做了顿饭' } ] },
          xz: { look: '手机壳裂了一道缝，用透明胶粘着还在用。', opts: [
            { key: 'g1', label: '一个新手机壳', price: 39, love: 2, mv: 1, gap: -1, memory: '给小紫买了个新手机壳' },
            { key: 'g2', label: '一双舒服的鞋', price: 199, love: 2, mv: 0, gap: 0, memory: '给小紫买了双舒服的鞋' },
            { key: 'g3', label: '自己做顿饭', price: 60, love: 2, mv: 1, gap: -1, memory: '给小紫做了顿饭' } ] }
        };
        var __GX = __G[__cs ? __cs.id : ''] || __G.xb;
        return {
          key: 'money-gift', tag: '钱观', date: mo + ' 月', major: true, scene: 'dating',
          title: '挑个生日礼物',
          text: P2 + '快过生日了。你注意到' + __cs.name + '的' + __GX.look + ' 你翻了翻购物车，也想了想别的办法。',
          options: __GX.opts.map(function (g) {
            return { key: g.key, kind: 'relate', label: g.label, sub: g.price + ' 元 · 好感 +' + g.love, cost: g.price, pocket: 'relation', mv: g.mv, gap: g.gap, love: { op: 'love', n: g.love }, flag: 'gift', memory: g.memory };
          })
        };
      }
      if (!f.rent && year >= 4 && (mo === 5 || mo === 6 || mo === 7) && (m - (r.since || 0)) >= 6) {
        return {
          key: 'money-rent', tag: '钱观', date: mo + ' 月', major: true, scene: 'dating',
          title: '押一付三',
          text: '中介把合同推过来：押一付三，8,000，月底前定。' + P2 + '翻了翻，说：「一人一半。」',
          options: [
            { key: 'together', kind: 'relate', label: '一起租', sub: '4,000 元 · 一起过', cost: 4000, pocket: 'freedom', mv: 0, gap: 0,
              love: { op: 'love', n: 3 }, flag: 'rent', memory: '和' + P2 + '一起租了房子' },
            { key: 'longdist', kind: 'save', label: '先异地', sub: '0 元 · 各住各的', cost: 0, mv: 1, gap: 1,
              love: { op: 'love', n: -1 }, flag: 'rent', memory: '和' + P2 + '先异地' },
            { key: 'end', kind: 'save', label: '「算了吧。」', sub: '0 元', cost: 0, mv: 0, gap: 0,
              love: { op: 'end', reason: '距离没解决，你们还是散了' }, flag: 'rent', memory: '和' + P2 + '在租房前分开了' }
          ]
        };
      }
      /* 分歧警告 / 分手 */
      if (loveGap() >= 3) {
        if (!f.warnMoney) {
          return {
            key: 'money-warn', tag: '钱观', date: mo + ' 月', major: true, scene: 'dating',
            title: '你们对钱的看法差得有点远',
            text: '为了很碎的事吵起来。' + P2 + '说：「不就一顿饭钱。」你没接话。',
            options: [
              { key: 'adjust', kind: 'relate', label: '试着各让一步', sub: '0 元 · 钱观靠近一点', cost: 0,
                mv: playerMoneyView() > 5 ? -2 : 2, gap: -2, love: { op: 'love', n: 1 }, flag: 'warnMoney',
                memory: '为了钱吵过，后来各让了一步' },
              { key: 'persuade', kind: 'relate', label: '试着说服' + P2 + '每月存一点', sub: '0 元 · 钱观靠近', cost: 0,
                mv: 0, gap: -1, love: { op: 'love', n: 1 }, flag: 'warnMoney',
                memory: '为了钱吵过，试着说服' + P2 + '一起存钱' },
              { key: 'avoid', kind: 'save', label: '不说了', sub: '0 元', cost: 0, gap: 1,
                love: { op: 'love', n: -1 }, flag: 'warnMoney', memory: '为了钱吵过，没谈下去' }
            ]
          };
        }
        return {
          key: 'money-break', tag: '钱观', date: mo + ' 月', major: true, scene: 'dating',
          title: '差得越来越远',
          text: P2 + '说：「我们分开吧。」你张了张嘴，没说出话。',
          options: [
            { key: 'over', kind: 'save', label: '「好。」', sub: '0 元', cost: 0,
              love: { op: 'end', reason: '不是因为不喜欢，是对钱的看法差得太远' },
              memory: '和' + P2 + '分开了，因为钱观' },
            { key: 'try', kind: 'relate', label: '「再试一次。」', sub: '0 元 · 各让一步', cost: 0,
              mv: playerMoneyView() > 5 ? -2 : 2, gap: -2, love: { op: 'love', n: -1 },
              memory: '差点分开，又试了一次' }
          ]
        };
      }
    }

    /* 4) 分手后的偶遇 */
    if (r && r.stage === 'ended' && year >= 3 && rnd() < 0.18) {
      var ec = romanceCharById(r.charId);
      if (ec) {
        return {
          key: 'ex-meet', tag: '偶遇', date: mo + ' 月', major: false, scene: 'dating',
          title: '在食堂看见' + ec.name,
          text: ec.name + '端着餐盘，从你旁边走过去。' + P + '没看见你。',
          options: [
            { key: 'back', kind: 'relate', label: '「要不要再试试。」', sub: '0 元 · 重新开始', cost: 0,
              love: { op: 'start', name: ec.name, charId: ec.id, love: 5 }, memory: '在食堂和' + ec.name + '说要不要再试试' },
            { key: 'bye', kind: 'relate', label: '叫住' + P + '，好好说声再见', sub: '0 元', cost: 0,
              love: { op: 'none', text: '在食堂叫住了' + ec.name + '，把话说开了' }, memory: '在食堂好好告了个别' },
            { key: 'pass', kind: 'save', label: '低头吃饭', sub: '0 元', cost: 0, memory: '在食堂装作没看见' }
          ]
        };
      }
    }
    return null;
  }

  /** 每学期初：这学期你更常去哪 —— 决定遇见谁。 */
  function focusEventFor(m, parts, stats) {
    var n = state.near;
    var mo = parts.month;
    var year = yearIndex(m) + 1;
    if (year > 2) return null;   // 大三大四让位给 4/10 月普通事件（清明/秋游/社团/运动会等），避免 focus 永久挡住
    if (state.birthday && Number(state.birthday) === mo) return null;
    if (mo !== 4 && mo !== 10) return null;   // 4/10 月：避开 3/9 月开学采购与 2 月春节
    var slot = year + '-' + (mo === 10 ? 'fall' : 'spring');
    if (!n.focusSlots) n.focusSlots = {};
    if (n.focusSlots[slot]) return null;
    n.focusSlots[slot] = true;
    return {
      key: 'focus', tag: '这学期', date: mo + ' 月', major: false, scene: 'newterm',
      title: '这学期，你更常去哪',
      text: '课表排好了。空出来的时间，总得有个去处。这学期的去处，也会影响你遇见谁。',
      options: [
        { key: 'library', kind: 'invest', label: '图书馆', sub: '0 元 · 学业 +0.3 · 更容易遇见安静的人', cost: 0, st: { study: 0.3 }, focus: 'library', memory: '这学期常去图书馆' },
        { key: 'club', kind: 'relate', label: '社团', sub: '0 元 · 社交 +0.3 · 更容易遇见外向的人', cost: 0, st: { social: 0.3 }, focus: 'club', memory: '这学期常去社团' },
        { key: 'parttime', kind: 'invest', label: '兼职', sub: '0 元 · 经历 +0.3 · 更容易遇见务实的人', cost: 0, st: { exp: 0.3 }, focus: 'parttime', memory: '这学期在做兼职' },
        { key: 'travel', kind: 'relate', label: '往外走', sub: '0 元 · 经历 +0.3 · 更容易遇见爱往外走的人', cost: 0, st: { exp: 0.3 }, focus: 'travel', memory: '这学期常往外走' },
        { key: 'alone', kind: 'save', label: '一个人待着', sub: '0 元 · 遇见的机会变少', cost: 0, focus: 'alone', memory: '这学期想一个人待着' }
      ]
    };
  }


  /** 毕业后（第 5–7 年）的专属事件：工作 / 读研 / 备考，各一条，每年 10 月出现。 */
  function postgradEventFor(m, parts) {
    var n = state.near;
    var year = yearIndex(m) + 1;
    if (year < 5 || parts.month !== 10) return null;
    var ag = n.afterGrad;
    if (ag === 'work') {
      return {
        key: 'pg-work', tag: '职场', date: '10 月', major: false, scene: 'intern',
        title: '年底的绩效面谈',
        text: '入职一年多了。主管把自评表推过来：「照实写。」',
        options: [
          { key: 'push', kind: 'invest', label: '把成绩写满，争一争', sub: '0 元 · 经历 +1 · 身体 −0.5', cost: 0, st: { exp: 1, body: -0.5 }, memory: '年底绩效面谈，争了一次' },
          { key: 'steady', kind: 'save', label: '按部就班', sub: '0 元 · 社交 +0.5', cost: 0, st: { social: 0.5 }, memory: '绩效面谈按部就班' },
          { key: 'slack', kind: 'save', label: '差不多就行', sub: '0 元 · 身体 +0.5', cost: 0, st: { body: 0.5 }, memory: '绩效面谈没太用力' }
        ]
      };
    }
    if (ag === 'grad') {
      return {
        key: 'pg-grad', tag: '读研', date: '10 月', major: false, scene: 'final',
        title: '导师的新课题',
        text: '组会上，导师把新课题分给了你：「这学期先跟这个。」',
        options: [
          { key: 'lab', kind: 'invest', label: '泡在实验室', sub: '0 元 · 学业 +1 · 身体 −0.5', cost: 0, st: { study: 1, body: -0.5 }, memory: '这学期泡在实验室' },
          { key: 'intern', kind: 'relate', label: '偷偷去实习', sub: '0 元 · 经历 +1.5 · 学业 −0.5', cost: 0, st: { exp: 1.5, study: -0.5 }, memory: '读研期间偷偷去实习' },
          { key: 'chill', kind: 'save', label: '先混着', sub: '0 元 · 身体 +0.5', cost: 0, st: { body: 0.5 }, memory: '课题先混着' }
        ]
      };
    }
    if (ag === 'exam') {
      return {
        key: 'pg-exam', tag: '备考', date: '10 月', major: false, scene: 'newterm',
        title: '第二次备考',
        text: '书还是那几本，人比去年安静。',
        options: [
          { key: 'full', kind: 'invest', label: '脱产再冲一年', sub: '0 元 · 学业 +1 · 身体 −0.5', cost: 0, st: { study: 1, body: -0.5 }, memory: '脱产再冲一年' },
          { key: 'part', kind: 'relate', label: '边做兼职边考', sub: '0 元 · 经历 +1 · 学业 +0.3', cost: 0, st: { exp: 1, study: 0.3 }, memory: '边做兼职边备考' },
          { key: 'job', kind: 'save', label: '先找份工作', sub: '0 元 · 经历 +0.5 · 社交 +0.5', cost: 0, st: { exp: 0.5, social: 0.5 }, memory: '先找了份工作' }
        ]
      };
    }
    return null;
  }

  /** 毕业后不再出现的校园事件（避免"毕业后还在上大学"）。 */
  var CAMPUS_KEYS = { newterm: 1, newterm2: 1, final: 1, cet: 1, club: 1, 'sports-meet': 1, 'class-dinner': 1, 'callback-path': 1, 'callback-warn': 1, graduation: 1, 'roommate-borrow': 1, 'scholar-apply': 1, scholar: 1, 'gym-card': 1, assignment: 1, contest: 1, 'intern-apply': 1, 'xw-talk': 1, dorm: 1 };
  function campusBlocked(m, ev) {
    if (yearIndex(m) + 1 < 5) return false;
    var k = ev && ev.key;
    if (k === 'kaoyan') return state.near.afterGrad !== 'exam';
    return !!CAMPUS_KEYS[k];
  }

  /** 大四 7 月：毕业去向（决定第 5 年起的收入与固定支出）。 */
  function afterGradEventFor(m, parts) {
    var n = state.near;
    if (yearIndex(m) + 1 !== 4) return null;
    if (parts.month !== 7 && parts.month !== 8) return null;
    if (n.afterGrad) return null;
    return {
      key: 'after-grad', tag: '毕业去向', date: parts.month + ' 月', major: true, scene: 'graduation',
      title: '毕业去向',
      text: '毕业证拿到了。接下来去哪，得自己定。',
      options: [
        { key: 'work', kind: 'relate', label: '工作', sub: '起薪 6,200 · 房租、通勤、社保自己扛', cost: 0, afterGrad: 'work', memory: '毕业后去工作' },
        { key: 'grad', kind: 'invest', label: '读研', sub: '补贴 + 家里 · 住宿舍', cost: 0, afterGrad: 'grad', memory: '毕业后读研' },
        { key: 'exam', kind: 'save', label: '再考一年', sub: '家里给 1,500 · 住家里', cost: 0, afterGrad: 'exam', memory: '毕业后先备考' }
      ]
    };
  }


  /** 大额消费：换手机（一次性 / 12 期 / 二手）。 */
  function bigSpendEventFor(m, parts) {
    var n = state.near;
    var yr = yearIndex(m) + 1;
    var mo = parts.month;
    var f = n.flags || (n.flags = {});
    // 手机：大二 4/5/9/10 月
    if (yr === 2 && [4, 5, 9, 10].indexOf(mo) >= 0 && !f.bigPhone) {
      return {
        key: 'big-phone', tag: '大额消费', date: mo + ' 月', major: true, scene: 'intern',
        title: '手机不太行了',
        text: '屏幕摔过，电池一天要充两次。换新的 4,500，分 12 期每期 420（含手续费）。',
        options: [
          { key: 'full', kind: 'relate', label: '一次性买新的', sub: '4,500 元 · 一次付清', cost: 4500, pocket: 'relation', flag: 'bigPhone', memory: '一次性换了新手机' },
          { key: 'inst', kind: 'relate', label: '分 12 期', sub: '每月 420 × 12 · 共 5,040', cost: 0, installment: { key: 'phone', label: '手机分期', monthly: 420, left: 12 }, flag: 'bigPhone', memory: '分期换了新手机' },
          { key: 'second', kind: 'save', label: '买台二手的', sub: '1,200 元', cost: 1200, pocket: 'relation', flag: 'bigPhone', memory: '买了台二手手机' },
          { key: 'keep', kind: 'save', label: '还能用，先不换', sub: '0 元', cost: 0, flag: 'bigPhone', memory: '手机凑合着用' }
        ]
      };
    }
    // 电脑：大二 10/11 月、大三 3 月
    if (((yr === 2 && [10, 11].indexOf(mo) >= 0) || (yr === 3 && mo === 3)) && !f.bigPc) {
      return {
        key: 'big-pc', tag: '大额消费', date: mo + ' 月', major: true, scene: 'intern',
        title: '电脑跑不动了',
        text: '专业课要跑软件，旧电脑风扇一直响。新的 6,500；分 12 期每期 600（共 7,200）；二手的 4,000。',
        options: [
          { key: 'new', kind: 'invest', label: '买新的', sub: '6,500 元 · 学业 +1', cost: 6500, pocket: 'skill', flag: 'bigPc', st: { study: 1 }, memory: '换了台新电脑' },
          { key: 'inst', kind: 'invest', label: '分 12 期', sub: '每月 600 × 12 · 共 7,200', cost: 0, installment: { key: 'pc', label: '电脑分期', monthly: 600, left: 12 }, flag: 'bigPc', memory: '分期买了新电脑' },
          { key: 'second', kind: 'save', label: '买二手的', sub: '4,000 元 · 学业 +0.5', cost: 4000, pocket: 'skill', flag: 'bigPc', st: { study: 0.5 }, memory: '买了台二手电脑' },
          { key: 'fix', kind: 'save', label: '修一修继续用', sub: '1,500 元', cost: 1500, pocket: 'skill', flag: 'bigPc', memory: '把旧电脑修了修' }
        ]
      };
    }
    // 相机：大三 4/5/10/11 月
    if (yr === 3 && [4, 5, 7, 10, 11].indexOf(mo) >= 0 && !f.bigCam) {
      return {
        key: 'big-camera', tag: '大额消费', date: mo + ' 月', major: true, scene: 'qingming',
        title: '想买台相机',
        text: '你越来越常拍照。新的 5,000；二手的 3,000。买了，周末就坐不住了。',
        options: [
          { key: 'new', kind: 'relate', label: '买新的', sub: '5,000 元 · 经历 +1', cost: 5000, pocket: 'memory', flag: 'bigCam', st: { exp: 1 }, memory: '买了台新相机' },
          { key: 'second', kind: 'save', label: '买二手的', sub: '3,000 元 · 经历 +0.5', cost: 3000, pocket: 'memory', flag: 'bigCam', st: { exp: 0.5 }, memory: '买了台二手相机' },
          { key: 'no', kind: 'save', label: '手机拍拍就行', sub: '0 元', cost: 0, flag: 'bigCam', memory: '没买相机' }
        ]
      };
    }
    return null;
  }


  /** 朋友线事件：小张（信息/内推）、小郑（经验/避坑）。 */
  function friendsEventFor(m, parts) {
    var n = state.near;
    var fr = n.friends || {};
    var year = yearIndex(m) + 1, mo = parts.month;
    var z = fr.zh, g = fr.zhg;
    if (z && year >= 2 && year <= 3 && [10, 3, 4].indexOf(mo) >= 0 && !(n.flags && n.flags.f_zh_intern)) {
      return {
        key: 'friend-zh-intern', tag: '朋友', date: mo + ' 月', major: true, scene: 'intern',
        title: '小张发来一个内推码',
        text: '晚上十点，小张甩来一个链接：「我们组缺人，你投不投？」后面跟着内推码。',
        options: [
          { key: 'coffee', kind: 'relate', label: '回一句：请你喝咖啡', sub: '40 元 · 信任 +1 · 欠她一个人情', cost: 40, pocket: 'relation', flag: 'f_zh_intern', friend: { id: 'zh', closeness: 1, trust: 1 }, favor: { from: 'zh', text: '给了你内推码' }, st: { exp: 1 }, memory: '收下小张的内推码，请了杯咖啡' },
          { key: 'code', kind: 'save', label: '只收下码，回头再说', sub: '0 元 · 信任 −1', cost: 0, flag: 'f_zh_intern', friend: { id: 'zh', closeness: 0, trust: -1 }, st: { exp: 0.5 }, memory: '收了小张的内推码，没表示' },
          { key: 'no', kind: 'save', label: '算了，不投了', sub: '0 元', cost: 0, flag: 'f_zh_intern', memory: '没投小张的内推' }
        ]
      };
    }
    if (g && year === 1 && [3, 4].indexOf(mo) >= 0 && !(n.flags && n.flags.f_zhg_tips)) {
      return {
        key: 'friend-zhg-tips', tag: '朋友', date: mo + ' 月', major: false, scene: 'newterm',
        title: '小郑说，那两门课别选',
        text: '「给分低，作业还多。」小郑把两个课号发过来，又补一句：「信我。」',
        options: [
          { key: 'take', kind: 'save', label: '听他的，换掉', sub: '0 元 · 学业 +0.5 · 亲近 +1', cost: 0, flag: 'f_zhg_tips', friend: { id: 'zhg', closeness: 1, trust: 1 }, st: { study: 0.5 }, memory: '听了小郑的选课建议' },
          { key: 'ignore', kind: 'save', label: '没听，选了自己想上的', sub: '0 元', cost: 0, flag: 'f_zhg_tips', memory: '没听小郑的选课建议' }
        ]
      };
    }
    // 人情到期：2 个月后对方来找你
    var __fv = (n.favors || []).filter(function (x) { return x.owed && (m - x.at) >= 2; })[0];
    if (__fv) {
      var __ff = fr[__fv.from] || {};
      var __fn = __ff.name || '朋友';
      return {
        key: 'friend-favor', tag: '人情', date: mo + ' 月', major: true, scene: 'newterm',
        title: '该还人情了',
        text: __fn + '发来消息：「帮个小忙，行不行？」上次' + __fv.text + '的事，你还没表示。',
        options: [
          { key: 'help', kind: 'relate', label: '「行，说吧。」', sub: '0 元 · 信任 +1 · 身体 −0.3', cost: 0, st: { body: -0.3 }, clearFavor: true, friend: { id: __fv.from, closeness: 1, trust: 1 }, memory: '帮' + __fn + '还了个人情' },
          { key: 'treat', kind: 'relate', label: '请吃顿饭，当面谢', sub: '150 元 · 信任 +2 · 亲近 +1', cost: 150, pocket: 'relation', clearFavor: true, friend: { id: __fv.from, closeness: 1, trust: 2 }, memory: '请' + __fn + '吃了顿饭，还了人情' },
          { key: 'later', kind: 'save', label: '「下次吧。」', sub: '0 元 · 信任 −1 · 亲近 −1', cost: 0, clearFavor: true, friend: { id: __fv.from, closeness: -1, trust: -1 }, memory: '拖着没还' + __fn + '的人情' }
        ]
      };
    }
    
    return null;
  }


  /** 超支危机：连续 2 个月结余为负时触发（每月只一次）。 */
  function crisisEventFor(m, parts) {
    var n = state.near;
    if ((n.overspend || 0) < 2) return null;
    if (n.flags && typeof n.flags.crisisAt === 'number' && (m - n.flags.crisisAt) < 4) return null;   // 冷却 4 个月
    return {
      key: 'crisis', tag: '超支', date: parts.month + ' 月', major: true, scene: 'newterm',
      title: '这个月撑不住了',
      text: '连续两个月，花得比进的多。手机里躺着待还的账单。',
      options: [
        { key: 'family', kind: 'relate', label: '跟家里坦白', sub: '负债减半', cost: 0, crisis: 'family', memory: '跟家里坦白了欠款' },
        { key: 'part', kind: 'invest', label: '去找兼职', sub: '0 元 · 身体 −1 · 现金 +800', cost: 0, st: { body: -1 }, gain: 800, crisis: 'part', memory: '开始兼职补窟窿' },
        { key: 'cut', kind: 'save', label: '砍掉非必要开支', sub: '下月固定支出 −15%', cost: 0, crisis: 'cut', memory: '决定缩紧开支' },
        { key: 'drag', kind: 'save', label: '先拖着', sub: '0 元', cost: 0, crisis: 'drag', memory: '超支的事先拖着' }
      ]
    };
  }


  /** 限时窗口：只在窗口月出现，错过就记一笔。 */
  function windowEventFor(m, parts) {
    var n = state.near;
    var year = yearIndex(m) + 1, mo = parts.month;
    if (year === 2 && (mo === 9 || mo === 10) && !(n.flags && n.flags.w_exchange)) {
      return {
        key: 'win-exchange', tag: '限时', date: '9 月', major: true, scene: 'newterm',
        title: '交换项目报名',
        text: '学院群里发了通知：下学期交换名额，本周截止。成绩单够，就有机会。',
        options: [
          { key: 'apply', kind: 'invest', label: '填表报名', sub: '0 元 · 经历 +1', cost: 0, st: { exp: 1 }, flag: 'w_exchange', memory: '报了交换项目' },
          { key: 'skip', kind: 'save', label: '再想想（过期不候）', sub: '0 元 · 记一次错过', cost: 0, flag: 'w_exchange', missed: '交换项目报名', memory: '错过了交换项目报名' }
        ]
      };
    }
    if (year === 3 && (mo === 4 || mo === 5) && !(n.flags && n.flags.w_intern)) {
      return {
        key: 'win-intern', tag: '限时', date: '4 月', major: true, scene: 'intern',
        title: '实习提前批截止',
        text: '招聘群里说，提前批这周关网。简历你还没改。',
        options: [
          { key: 'submit', kind: 'invest', label: '熬夜把简历改完', sub: '0 元 · 身体 −0.5 · 经历 +1', cost: 0, st: { body: -0.5, exp: 1 }, flag: 'w_intern', memory: '赶在截止前投了提前批' },
          { key: 'skip', kind: 'save', label: '这批不投了', sub: '0 元 · 记一次错过', cost: 0, flag: 'w_intern', missed: '实习提前批', memory: '错过了实习提前批' }
        ]
      };
    }
    return null;
  }


  /** 奖学金（v101：1 月兜底；大二/大三 study≥7 且未评过时必现一次）。 */
  function scholarEventFor(parts) {
    return {
      key: 'scholar', tag: '奖学金', date: parts.month + ' 月', major: false, scene: 'final', noAccident: true,
      title: '奖学金评选',
      text: '成绩排在前面，辅导员问你要不要申请国家励志奖学金。材料不少。',
      options: [
        { key: 'apply', kind: 'invest', label: '认真准备材料', sub: '0 元 · 学业 +1 · 拿到 5,000', cost: 0, st: { study: 1 }, memory: '申请了奖学金', gain: 5000, flag: 'scholarDone' },
        { key: 'skip', kind: 'save', label: '太麻烦，不申', sub: '0 元', cost: 0, flag: 'scholarDone' },
        { key: 'share', kind: 'relate', label: '把名额让给室友', sub: '0 元 · 交情 +3', cost: 0, rel: 3, memory: '把奖学金名额让给了室友', flag: 'scholarDone' }
      ]
    };
  }

  /** 社团招新（v101：大一大二被 focus 挡住的窗口，大四 10 月兜底；任何选项都会打 club 标记）。 */
  function clubEventFor(parts) {
    return {
      key: 'club', tag: '社团', date: '10 月', major: false, scene: 'newterm',
      title: '社团招新',
      text: '操场上摆满了摊位。加一个社团，可能会认识一群人。',
      options: [
        { key: 'join', kind: 'relate', label: '加一个，交会费', sub: '100 元 · 社交 +1.5 · 经历 +0.5', cost: 100, pocket: 'relation', st: { social: 1.5, exp: 0.5 }, flag: 'club', memory: '加入了社团' },
        { key: 'free', kind: 'save', label: '加个免费的', sub: '0 元 · 社交 +0.5', cost: 0, st: { social: 0.5 }, flag: 'club', memory: '加入了免费的社团' },
        { key: 'none', kind: 'save', label: '不感兴趣', sub: '0 元 · 学业 +0.5', cost: 0, st: { study: 0.5 }, flag: 'club', memory: '没加社团' }
      ]
    };
  }

  /** D7：高学业期末兜底（大一大二大三 6 月，学业 ≥7），避免被毕业/实习等高优先事件抢占。 */
  function finalHighEventFor(parts) {
    return {
      key: 'final', tag: '期末', date: parts.month + ' 月下旬', major: false, scene: 'final',
      title: '期末周',
      text: ((state.near.stats.body || 5) <= 3 ? '你已经连着一周没在两点前睡。书翻到第三遍，字开始飘。' : '该背的都背了，剩下的看状态。图书馆的位置得靠抢。'),
      options: [
        { key: 'study', kind: 'invest', label: '泡图书馆两周', sub: '80 元 · 学业 +1.5 · 身体 −1', cost: 80, pocket: 'skill', st: { study: 1.5, body: -1 }, memory: '期末泡了两周图书馆' },
        { key: 'normal', kind: 'save', label: '正常复习', sub: '0 元 · 学业 +0.5', cost: 0, st: { study: 0.5 }, memory: '期末正常复习' },
        { key: 'slack', kind: 'save', label: '看情况，先玩两天', sub: '0 元 · 学业 −0.5 · 经历 +1', cost: 0, st: { study: -0.5, exp: 1 }, memory: '期末先玩了两天' }
      ]
    };
  }

  /** 大四 6 月：毕业前的岔路（成绩够时）。选完即定去向（afterGrad），7 月不再重复问。 */
  function callbackPathEventFor(m, parts, stats) {
    var n = state.near;
    if (yearIndex(m) + 1 !== 4 || parts.month !== 6) return null;
    if (n.flags && n.flags.callbackPath) return null;
    if (n.afterGrad) return null;
    if (!stats || (stats.study || 0) < 6.5) return null;
    return {
      key: 'callback-path', tag: '岔路', date: '6 月', major: true, scene: 'graduation',
      title: '毕业前的岔路',
      text: '成绩不错，三条路都还开着：保研、直接工作、再考一年。',
      options: [
        { key: 'postgrad', kind: 'invest', label: '争取保研', sub: '0 元 · 学业 +1 · 经历 +0.5 · 去向：读研', cost: 0, st: { study: 1, exp: 0.5 }, flag: 'callbackPath', afterGrad: 'grad', memory: '决定争取保研' },
        { key: 'job', kind: 'invest', label: '直接工作', sub: '0 元 · 经历 +2 · 去向：工作', cost: 0, st: { exp: 2 }, flag: 'callbackPath', afterGrad: 'work', memory: '决定直接工作' },
        { key: 'rest', kind: 'save', label: '再考一年，先不就业', sub: '0 元 · 身体 +2 · 学业 −1 · 去向：备考', cost: 0, st: { body: 2, study: -1 }, flag: 'callbackPath', afterGrad: 'exam', memory: '毕业后先备考一年' }
      ]
    };
  }

  /** 大四 6 月：毕业恋爱抉择（在一起才出现，且只问一次）。 */
  function loveGraduationEventFor(m, parts) {
    var n = state.near;
    if (yearIndex(m) + 1 !== 4 || parts.month !== 6) return null;
    if (n.flags && n.flags.gradChoice) return null;
    var r = curRomance();
    if (!r || r.stage !== 'dating') return null;
    var strong = r.love >= 6;
    return {
      key: 'love-graduation', tag: '毕业抉择', date: '6 月', major: true, scene: 'graduation',
      title: '毕业了，你们怎么办',
      text: strong
        ? r.name + '把两个城市的租房信息都发给了你。'
        : '你们都知道这一天要来。谁都没先开口。',
      options: [
        { key: 'together', kind: 'relate', label: '去同一个城市', sub: '0 元 · 好感 +2 · 经历 +0.5', cost: 0, love: { op: 'love', n: 2 }, st: { exp: 0.5 }, flag: 'together', gradChoice: 'together', memory: '毕业时和' + r.name + '去了同一座城市' },
        { key: 'apart', kind: 'save', label: '先异地试试', sub: '0 元 · 好感 −1', cost: 0, love: { op: 'love', n: -1 }, gradChoice: 'longdist', memory: '和' + r.name + '开始异地' },
        { key: 'break', kind: 'save', label: '分手吧', sub: '0 元 · 身体 −1.5 · 社交 −1', cost: 0, love: { op: 'end', reason: '毕业那天，你们谁也没说"等我"' }, gradChoice: 'end', st: { body: -1.5, social: -1 }, memory: '毕业时和' + r.name + '分手' }
      ]
    };
  }

  /** 一次性关键事件的兜底：到最后一个窗口月仍未出现，就强制安排（在余波之后、余波/门槛/危机之前）。 */
  function deadlineEventFor(m, parts, stats) {
    var n = state.near;
    var f = n.flags || {};
    var ev = null;
    if (m === 13 && !f.w_exchange) { ev = windowEventFor(m, parts); if (ev) return ev; }      // 交换：大二 9/10 月，最后 10 月
    if (m === 20 && !f.bigPhone) { ev = bigSpendEventFor(m, parts); if (ev && ev.key === 'big-phone') return ev; }  // 手机：大二 4/5/9/10 月，最后 5 月
    if (m === 30 && !f.bigPc) { ev = bigSpendEventFor(m, parts); if (ev && ev.key === 'big-pc') return ev; }        // 电脑：大三 3 月
    if (m === 32 && !f.w_intern) { ev = windowEventFor(m, parts); if (ev) return ev; }          // 实习：大三 4/5 月，最后 5 月
    if (m === 34 && !f.bigCam) { ev = bigSpendEventFor(m, parts); if (ev && ev.key === 'big-camera') return ev; }   // 相机：大三 4/5/7/10/11 月，最后 7 月
    if ((m === 17 || m === 29) && stats && (stats.study || 0) >= 7 && !f.scholarDone) return scholarEventFor(parts);   // v101：奖学金 1 月兜底（大二/大三）
    if (m === 31 && !f.paidClass) { var __bk = bigEventFor(m, parts); if (__bk) return __bk; }   // v101：考研班兜底（大三 4 月；m30 被电脑、m32 被实习占用）
    if (m === 37 && !f.club) return clubEventFor(parts);   // v101：大四 10 月社团兜底（大一大二被 focus 挡；若前面已出现则跳过）
    if ((m === 9 || m === 21 || m === 33) && stats && (stats.study || 0) >= 7) return finalHighEventFor(parts);   // D7：高学业期末必现（大一大二大三 6 月）
    if (m === 45) {   // 大四 6 月：先恋爱毕业抉择，再成绩岔路（两者都带去向/抉择，且只问一次）
      var __lg = loveGraduationEventFor(m, parts);
      if (__lg) return __lg;
      var __cp = callbackPathEventFor(m, parts, stats);
      if (__cp) return __cp;
    }
    if (m === 47 && !n.afterGrad) { ev = afterGradEventFor(m, parts); if (ev) return ev; }      // 毕业去向：大四 7/8 月，最后 8 月
    return null;
  }

  function buildEvent(m) {
    state.near.buildingMonth = m;
    var parts = monthParts(m);
    var rnd = monthRng(m);
    var stats = statsBefore(m);
    var mo = parts.month;
    var year = yearIndex(m) + 1;

    // 1. 余波最高优先
    var fu = followupFor(m);
    if (fu) return fu;
    var dl = deadlineEventFor(m, parts, stats);
    if (dl) return dl;

    // 余波之后：状态刚跨过门槛的那个月，演专属剧情
    var th = thresholdEventFor(m, parts);
    if (th) return th;
    var __cr = crisisEventFor(m, parts);
    if (__cr) return __cr;

    // v107：恋爱保底（m18 必遇 / m35 再给一次机会）；遇见的自然机会提前到 high 之前
    var rforce = romanceDeadlineEventFor(m, parts, stats, rnd);
    if (rforce) return rforce;
    var rme = romanceEventFor(m, parts, stats, rnd);
    if (rme) return rme;
    if (year >= 5) {
      var __pg = postgradEventFor(m, parts);
      if (__pg) return __pg;
    }
    var rm = romanceMeetEvent(m, parts, stats, rnd);
    if (rm) return rm;


    // 3. 优先级 3 的大事件先挑（暑假 / 寒假 / 春节 / 双十一 / 实习 / 毕业 / 期末）
    var high = tryBuildGroup(candsFor(mo, stats, m, year, 3, 99), parts, stats, rnd, m, year);
    // (已移除未本地化的 early return)

    // 宿舍剧情点：大事件让路，排在大事件之后
    if (high) return localizeFriendText(high);
    var we = windowEventFor(m, parts);
    if (we) return we;
    var bp = bigSpendEventFor(m, parts);
    var bge = bigEventFor(m, parts);
    if (bge) return bge;
    if (bp) return bp;
    var fe = friendsEventFor(m, parts);
    if (fe) return fe;
    var ag = afterGradEventFor(m, parts);
    if (ag) return ag;
    var fo = focusEventFor(m, parts, stats);
    if (fo) return fo;

    // 3. 生日优先于普通事件池
    if (state.birthday && mo === Number(state.birthday)) return birthdayEvent(mo);
    var friend = FRIENDS.filter(function (f) { return f.birthday === mo; })[0];
    if (friend && rnd() < 0.55) return localizeFriendText(friendBirthdayEvent(friend, mo, m, year));

    // 4. 普通事件池（清明/秋游/社团/运动会/评优/借笔记…）放在舍友日常之前，避免被 focus/日常长期挤到不可见
    var poolEv = tryBuildGroup(candsFor(mo, stats, m, year, 1, 2), parts, stats, rnd, m, year);
    if (poolEv) return localizeFriendText(poolEv);

    // 5. 舍友剧情点兜底（毕业后不再出现）
    if (year < 5) {
      var ch = charEventFor(m, parts, stats, rnd, false);
      if (ch) return localizeFriendText(ch);
      var chd = charEventFor(m, parts, stats, rnd, true);
      if (chd) return localizeFriendText(chd);
    }
    return null;
  }

  /** 按月份 + 状态 + 优先级区间筛候选。 */
  function candsFor(mo, stats, m, year, minP, maxP) {
    var out = [];
    EVENT_POOL.forEach(function (def) {
      var pr = def.priority || 1;
      if (pr < minP || pr > maxP) return;
      if (def.months && def.months.indexOf(mo) < 0) return;
      if (def.when && !def.when(stats, m, year)) return;
      out.push(def);
    });
    return out;
  }

  /** 组内按月份种子洗牌后依次尝试构建。 */
  function tryBuildGroup(group, parts, stats, rnd, m, year) {
    for (var i = group.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var t = group[i]; group[i] = group[j]; group[j] = t;
    }
    for (var k = 0; k < group.length; k++) {
      var ev = typeof group[k].build === 'function'
        ? group[k].build(parts, stats, rnd, m, year)
        : group[k].build;
      if (ev && !campusBlocked(m, ev)) return ev;
    }
    return null;
  }

  function birthdayEvent(mo) {
    return {
      key: 'birthday', tag: '生日', date: mo + ' 月', major: true, scene: 'birthday',
      title: '你的生日', text: '生日这个月，你可以请朋友吃顿饭，也可以自己过。',
      options: [
        { key: 'yes', kind: 'relate', label: '请大家吃顿饭', sub: '300 元 · 社交 +2', cost: 300, pocket: 'relation', rel: 2, st: { social: 2 }, memory: '生日请了大家' },
        { key: 'small', kind: 'relate', label: '只叫最好的几个', sub: '120 元 · 社交 +1', cost: 120, pocket: 'relation', rel: 1, st: { social: 1 }, memory: '生日只叫了几个朋友' },
        { key: 'skip', kind: 'save', label: '自己过', sub: '0 元 · 省钱，也清静', cost: 0, memory: '生日一个人过' }
      ]
    };
  }

  /** 关系档位：决定生日会出现什么样的情节。 */

  /** 四六级分数：由学业决定，备考会加分；六级比四级难一档。 */
  function cetScoreFor(monthIndex, level, prep) {
    var stats = statsBefore(monthIndex);
    var rnd = monthRng(monthIndex + (level === 6 ? 900 : 800));
    var base = 330 + stats.study * 20 + (prep ? 40 : 0) + rnd() * 90;
    if (level === 6) base -= 60;
    return Math.round(Math.max(250, Math.min(650, base)));
  }


  /* ================= 样板角色：小王 ================= */
  var XW_DEFAULT = { closeness: 2, trust: 1, flags: {}, log: [] };

  function xw() {
    var n = state.near;
    n.chars = n.chars || {};
    if (!n.chars.xiaowang) n.chars.xiaowang = JSON.parse(JSON.stringify(XW_DEFAULT));
    var c = n.chars.xiaowang;
    if (!c.flags) c.flags = {};
    if (!c.log) c.log = [];
    return c;
  }

  function xwTier(c) {
    if (c.trust >= 5) return '能说心里话';
    if (c.trust >= 3) return '可以交心';
    if (c.closeness >= 4) return '挺熟的朋友';
    return '点头之交';
  }

  function xwTalk(key) {
    var c = xw();
    var msg = '';
    if (key === 'small') { c.closeness += 1; msg = '"还行。"耳机没摘。'; }
    else if (key === 'deep') {
      if (c.trust >= 3) { c.trust += 2; c.closeness += 1; msg = '他把耳机摘了。"其实……"没说完。'; }
      else { c.trust = Math.max(0, c.trust - 1); msg = '"没什么。"耳机又戴回去了。'; }
    } else if (key === 'cross') {
      if (c.trust >= 5) { c.trust += 3; c.closeness += 2; c.flags.deepTalk = true; msg = '他愣了半天，笑了一下。"……行。"那天聊到三点。'; }
      else { c.trust = Math.max(0, c.trust - 2); c.closeness = Math.max(0, c.closeness - 1); msg = '他站起来，很有声。"我不用你可怜。"'; }
    } else if (key === 'ball') { c.closeness += 2; msg = '球场上话不多。最后一场他投进一个，回头冲你笑。'; }
    c.lastAt = state.slider;
    c.log.push({ m: state.slider, text: msg });
    if (c.log.length > 6) c.log.shift();
    return msg;
  }


  /* ================= 宿舍角色系统 ================= */
  var CHARS = {
    xl: {
      id: 'xl', name: '小林', role: '室友 · 学霸',
      traits: '目标明确 · 家里要求严格 · 争保研',
      fear: '让家里失望',
      like: '被理解，而不是被否定',
      dislike: '被说"你太卷了"'
    },
    az: {
      id: 'az', name: '阿哲', role: '室友 · 南京本地人',
      traits: '幽默 · 会玩 · 摄影与文学 · 大方',
      fear: '辜负家里的宽容',
      like: '被当成一个有意思的人',
      dislike: '被说"你不务正业""靠家里"'
    },
    xw: {
      id: 'xw', name: '小王', role: '室友 · 内敛',
      traits: '话少 · 守规矩 · 来自小城市',
      fear: '自己真的没出息',
      like: '被尊重、不被当众开玩笑',
      dislike: '被同情、被调侃'
    }
  };

  function charState(id) {
    var n = state.near;
    n.chars = n.chars || {};
    if (!n.chars[id]) n.chars[id] = { closeness: 2, trust: 1, flags: {}, log: [], lastAt: null };
    var c = n.chars[id];
    if (!c.flags) c.flags = {};
    if (!c.log) c.log = [];
    return c;
  }

  function charTier(c) {
    if (c.trust >= 5) return '能说心里话';
    if (c.trust >= 3) return '可以交心';
    if (c.closeness >= 4) return '挺熟的朋友';
    return '点头之交';
  }

  function charLog(c, m, msg) {
    c.lastAt = m;
    c.log.push({ m: m, text: msg });
    if (c.log.length > 6) c.log.shift();
  }

  /** 通用结算：寒暄 / 交心 / 越界 三档。 */
  function applyCharEvent(ev, key, opt, monthIndex) {
    var c = charState(ev.charId);
    var msg = opt.say || '';
    var depth = opt.depth || 'small';
    if (depth === 'deep') {
      if (c.trust >= (opt.need || 3)) { c.trust += 2; c.closeness += 1; msg = opt.okMsg || msg; }
      else { c.trust = Math.max(0, c.trust - 1); msg = opt.failMsg || msg; }
    } else if (depth === 'cross') {
      if (c.trust >= (opt.need || 5)) { c.trust += 3; c.closeness += 2; msg = opt.okMsg || msg; }
      else { c.trust = Math.max(0, c.trust - 2); c.closeness = Math.max(0, c.closeness - 1); msg = opt.failMsg || msg; }
    } else {
      if (opt.eff) {
        c.closeness += opt.eff.closeness || 0;
        c.trust += opt.eff.trust || 0;
      }
      msg = opt.okMsg || msg;
    }
    if (opt.flag) c.flags[opt.flag] = true;
    if (opt.st) addStats(opt.st);
    charLog(c, monthIndex, msg);
    state.near.memories.push({ text: msg.slice(0, 24), y: state.near.stats ? 0 : 0, m: 0 });
    return msg;
  }

  /** 三人共同的"日常"模板：每个角色一套台词。 */
  function dailyFor(id) {
    if (id === 'xl') {
      return {
        key: 'ch-xl-talk', charId: 'xl', tag: '朋友 · 小林', major: false, scene: 'final',
        title: '熄灯前，小林的台灯还亮着',
        text: '台灯还亮着。三本笔记摊开，字小得挤在一起。他没抬头。',
        options: [
          { key: 'small', label: '问一句"还不睡？"', sub: '安全 · 亲近 +1', cost: 0, eff: { closeness: 1 }, okMsg: '"再写两道。"他头都没抬。' },
          { key: 'deep', label: '问他"你是不是太拼了"', sub: '交心 · 看你们够不够熟', cost: 0, depth: 'deep', need: 3, okMsg: '他停了笔。"我家……"停了停，"算了。"', failMsg: '"没事。"他把台灯转向另一边。' },
          { key: 'cross', label: '直接说"你这样下去会垮的"', sub: '越界 · 可能更近，也可能翻脸', cost: 0, depth: 'cross', need: 5, okMsg: '很久。"我怕考不上。"', failMsg: '他把书合上，很响。"你懂什么。"' },
          { key: 'food', label: '帮他带份夜宵', sub: '30 元 · 亲近 +2', cost: 30, pocket: 'relation', eff: { closeness: 2 }, okMsg: '他愣了一下，说了句谢谢，继续写。' }
        ]
      };
    }
    if (id === 'az') {
      return {
        key: 'ch-az-talk', charId: 'az', tag: '朋友 · 阿哲', major: false, scene: 'dorm',
        title: '阿哲在阳台调相机',
        text: '他蹲在阳台上，对着楼下那排梧桐按快门。嘴里哼着歌，跑调。',
        options: [
          { key: 'small', label: '凑过去看他的照片', sub: '安全 · 亲近 +1', cost: 0, eff: { closeness: 1 }, okMsg: '"这张光好。"他把相机递给你看。' },
          { key: 'deep', label: '问他"你家里到底什么情况"', sub: '交心 · 看你们够不够熟', cost: 0, depth: 'deep', need: 3, okMsg: '他笑了一下。"我爸妈不问我考多少。"顿了顿，"就让我别学坏。"', failMsg: '"问这个干嘛。"他把相机收起来了。' },
          { key: 'cross', label: '说"你是不是不打算努力了"', sub: '越界 · 可能更近，也可能翻脸', cost: 0, depth: 'cross', need: 5, okMsg: '他愣住。"……我怕我配不上。"', failMsg: '"你觉得我很差，是吧。"' },
          { key: 'eat', label: '让他带你去吃点地道的小吃', sub: '60 元 · 亲近 +2 · 经历 +0.5', cost: 60, pocket: 'memory', eff: { closeness: 2 }, st: { exp: 0.5 }, okMsg: '他一路讲哪家店开了二十年，眼睛是亮的。' }
        ]
      };
    }
    return null;
  }

  /** 按月份生成角色剧情（剧情点优先，其次是日常）。 */

  /* ---------- 大额支出：考研报班 / 租房押金 ---------- */
  function bigEventFor(m, parts) {
    var year = yearIndex(m) + 1, mo = parts.month;   // v101：按学年（原 parts.year 在 1 月跳年，窗口错位）
    var n = state.near;
    if (!n.flags) n.flags = {};
    if (year === 3 && mo >= 3 && mo <= 6 && !n.flags.paidClass) {
      return {
        key: 'big-kaoyan', tag: '大额支出', date: parts.month + ' 月', major: true, scene: 'final',
        title: '考研班要交钱了',
        text: '全程班 5,800，含资料和模考。报名的人排到了走廊尽头。',
        options: [
          { key: 'pay', kind: 'invest', label: '报全程班，交 5,800', sub: '5,800 元 · 学业 +2', cost: 5800, pocket: 'skill', st: { study: 2 }, flag: 'paidClass', memory: '报了 5,800 的考研班' },
          { key: 'self', kind: 'save', label: '自己啃，不报班', sub: '0 元 · 身体 −0.5', cost: 0, st: { body: -0.5 }, flag: 'paidClass', memory: '没报考研班，自己复习' },
          { key: 'part', kind: 'invest', label: '只报线上的冲刺', sub: '1,200 元 · 学业 +0.8', cost: 1200, pocket: 'skill', st: { study: 0.8 }, flag: 'paidClass', memory: '报了 1,200 的线上冲刺' }
        ]
      };
    }
    if (year === 4 && mo >= 2 && mo <= 5 && !n.flags.rentDeposit) {
      return {
        key: 'big-rent', tag: '大额支出', date: parts.month + ' 月', major: true, scene: 'intern',
        title: '签租房合同，押一付三',
        text: '工作定了，房子也看好了。押一付三，一次性交 6,000。',
        options: [
          { key: 'sign', kind: 'invest', label: '签，交 6,000', sub: '6,000 元 · 经历 +1 · 身体 +0.5', cost: 6000, pocket: 'freedom', st: { exp: 1, body: 0.5 }, flag: 'rentDeposit', memory: '交了 6,000 的房租押金' },
          { key: 'share', kind: 'save', label: '找人合租，只出 3,000', sub: '3,000 元 · 经历 +0.5 · 社交 −0.3', cost: 3000, pocket: 'freedom', st: { exp: 0.5, social: -0.3 }, flag: 'rentDeposit', memory: '合租，只出了 3,000' },
          { key: 'later', kind: 'save', label: '先住青旅，等发工资', sub: '600 元 · 身体 −1', cost: 600, pocket: 'freedom', st: { body: -1 }, flag: 'rentDeposit', memory: '先住青旅等工资' }
        ]
      };
    }
    return null;
  }


  function charEventFor(m, parts, stats, rnd, allowDaily) {
    var __big = bigEventFor(m, parts);
    if (__big) return __big;
    var year = parts.year, mo = parts.month;
    var n = state.near;
    n.chars = n.chars || {};

    function ev(charId, key, title, text, tag, options, extra) {
      var o = { key: key, charId: charId, tag: tag || ('朋友 · ' + CHARS[charId].name), date: parts.month + ' 月', major: false, scene: 'dorm', title: title, text: text, options: options };
      if (extra) Object.keys(extra).forEach(function (k) { o[k] = extra[k]; });
      return o;
    }

    /* ---- 小林（学霸）剧情 ---- */
    var xl = n.chars.xl;
    if (year === 1 && mo >= 3 && mo <= 5 && !(xl && xl.flags.n1)) {
      return ev('xl', 'ch-xl-1', '他把你名字报进了竞赛队', '"报名表我填了。"他没抬头。"你要是不去，我自己去。"', '朋友 · 小林', [
        { key: 'join', label: '那就一起干', sub: '0 元 · 信任 +2 · 学业 +0.5', cost: 0, eff: { trust: 2 }, st: { study: 0.5 }, flag: 'n1', okMsg: '他难得笑了一下："这才对。"' },
        { key: 'help', label: '我只帮你们打杂', sub: '0 元 · 亲近 +1', cost: 0, eff: { closeness: 1 }, flag: 'n1', okMsg: '"行吧，反正你也来。"他说。' },
        { key: 'no', label: '退了吧，我不去', sub: '0 元 · 信任 −1', cost: 0, eff: { trust: -1 }, flag: 'n1', okMsg: '他看了你一眼，没再说什么。' }
      ]);
    }
    if (year === 2 && mo >= 3 && mo <= 5 && !(xl && xl.flags.n2)) {
      return ev('xl', 'ch-xl-2', '小林从校医院回来了', '脸色白。手里还攥着那本笔记。', '朋友 · 小林', [
        { key: 'stay', label: '陪他去食堂喝点热粥', sub: '20 元 · 信任 +2', cost: 20, pocket: 'relation', eff: { trust: 2 }, flag: 'n2', okMsg: '他慢慢喝完："好像很久没好好吃饭了。"' },
        { key: 'push', label: '劝他今天别学了', sub: '0 元 · 信任 +1', cost: 0, eff: { trust: 1 }, flag: 'n2', okMsg: '他犹豫了一下，把书合上了。' },
        { key: 'mock', label: '说"早劝过你了"', sub: '0 元 · 信任 −2', cost: 0, eff: { trust: -2 }, flag: 'n2', okMsg: '他没说话，把粥推到了一边。' }
      ]);
    }
    if (year === 3 && mo >= 9 && mo <= 11 && !(xl && xl.flags.n3)) {
      return ev('xl', 'ch-xl-3', '保研名额只剩一个', '楼道里。"名单快定了。"他靠着墙，"只能上一个的话……你上。"', '朋友 · 小林', [
        { key: 'fair', label: '公平竞争，谁强谁上', sub: '0 元 · 信任 +2 · 学业 +0.5', cost: 0, eff: { trust: 2 }, st: { study: 0.5 }, flag: 'n3', okMsg: '他点点头："好。这样我心里踏实。"' },
        { key: 'give', label: '让给他', sub: '0 元 · 信任 +3 · 学业 −0.5', cost: 0, eff: { trust: 3 }, st: { study: -0.5 }, flag: 'n3', okMsg: '他愣了很久："……我会记得的。"' },
        { key: 'grab', label: '自己去争，不告诉他', sub: '0 元 · 学业 +0.5 · 信任 −3', cost: 0, st: { study: 0.5 }, eff: { trust: -3 }, flag: 'n3', okMsg: '名单出来后，他再没跟你一起吃过饭。' }
      ], { major: true, scene: 'final' });
    }
    if (year === 2 && mo === 12 && !(xl && xl.flags.fam)) {
      return ev('xl', 'ch-xl-fam', '小林在楼道打电话', '声音压得很低。"……掉了两名，我知道。""我没有不努力。"', '家人 · 小林', [
        { key: 'listen', label: '站在旁边，等他说完', sub: '0 元 · 信任 +2', cost: 0, eff: { trust: 2 }, flag: 'fam', okMsg: '挂了电话他冲你笑了笑："让你听见了。"' },
        { key: 'warm', label: '说"你不用考第一"', sub: '0 元 · 信任 +1.5', cost: 0, eff: { trust: 1.5 }, flag: 'fam', okMsg: '他低头站了很久，说了句"谢谢"。' },
        { key: 'leave', label: '装作没听见', sub: '0 元', cost: 0, flag: 'fam', okMsg: '你走开了。他一个人站在楼道里。' }
      ]);
    }

    /* ---- 阿哲（本地人）剧情 ---- */
    var az = n.chars.az;
    if (year === 1 && mo >= 10 && mo <= 12 && !(az && az.flags.n1)) {
      return ev('az', 'ch-az-1', '阿哲说要带你去吃一家店', '"有家店，我从小吃到大。"他说着就往外走，"老板认得我。"', '朋友 · 阿哲', [
        { key: 'go', label: '去，跟着他走', sub: '40 元 · 亲近 +2 · 经历 +0.5', cost: 40, pocket: 'memory', eff: { closeness: 2 }, st: { exp: 0.5 }, flag: 'n1', okMsg: '他一路跟老板打招呼，像回到自己家。' },
        { key: 'later', label: '说下次吧', sub: '0 元 · 亲近 +0', cost: 0, flag: 'n1', okMsg: '"行，随时。"他还是笑。' },
        { key: 'ask', label: '问他"你到底多有钱"', sub: '越界 · 信任 −2', cost: 0, depth: 'cross', need: 99, failMsg: '他愣了一下："……你这话什么意思。"', flag: 'n1' }
      ]);
    }
    if (year === 2 && mo >= 5 && mo <= 7 && !(az && az.flags.n2)) {
      return ev('az', 'ch-az-2', '阿哲的摄影展落选了', '相机放在桌上。没开。', '朋友 · 阿哲', [
        { key: 'sit', label: '陪他坐着，不说话', sub: '0 元 · 信任 +2', cost: 0, eff: { trust: 2 }, flag: 'n2', okMsg: '过了很久他说："我可能真的不适合。"你说"再拍一年看看"。' },
        { key: 'cheer', label: '说"你拍得真的挺好"', sub: '0 元 · 信任 +1.5', cost: 0, eff: { trust: 1.5 }, flag: 'n2', okMsg: '他笑了一下，眼里还有点红。' },
        { key: 'logic', label: '说"这就是个兴趣，别当真"', sub: '0 元 · 信任 −2', cost: 0, eff: { trust: -2 }, flag: 'n2', okMsg: '他把相机收进包里："对，就是个兴趣。"' }
      ]);
    }
    if (year === 3 && mo >= 11 && mo <= 12 && !(az && az.flags.n3)) {
      return ev('az', 'ch-az-3', '阿哲家里让他回南京考编', '"我该走吗。"他说得很轻，像怕被人听见。', '朋友 · 阿哲', [
        { key: 'think', label: '先问他"你想要什么"', sub: '0 元 · 信任 +2.5', cost: 0, eff: { trust: 2.5 }, flag: 'n3', okMsg: '他想了很久："我想再拍两年。"' },
        { key: 'push', label: '鼓励他自己闯', sub: '0 元 · 信任 +1.5 · 经历 +0.3', cost: 0, eff: { trust: 1.5 }, st: { exp: 0.3 }, flag: 'n3', okMsg: '"好。"他说这话时声音有点抖。' },
        { key: 'advice', label: '说"你家里条件好，稳妥点"', sub: '0 元 · 信任 −1.5', cost: 0, eff: { trust: -1.5 }, flag: 'n3', okMsg: '他没说话。你知道这不是他想听的。' }
      ], { major: true });
    }
    if (year === 2 && mo === 8 && !(az && az.flags.fam)) {
      return ev('az', 'ch-az-fam', '阿哲妈妈打来电话', '免提开着。那边只问："最近开心吗。"', '家人 · 阿哲', [
        { key: 'listen', label: '听他们聊完', sub: '0 元 · 信任 +1.5', cost: 0, eff: { trust: 1.5 }, flag: 'fam', okMsg: '他挂了电话说："我妈从不问我考多少。"' },
        { key: 'joke', label: '笑他"你家真佛系"', sub: '0 元 · 信任 −1', cost: 0, eff: { trust: -1 }, flag: 'fam', okMsg: '他笑了笑，没接话。' }
      ]);
    }

    /* ---- 宿舍群像 ---- */
    if (year === 1 && mo === 12 && !(n.chars.__group1)) {
      return {
        key: 'ch-group-1', charId: '_group', tag: '宿舍 · 夜谈', date: '12 月 · 熄灯后', major: false, scene: 'dorm',
        title: '熄灯后，三个人都在说',
        text: '小林在说保研，阿哲在说今天那束光。小王一直没出声。灯灭了，谁也没睡着。',
        options: [
          { key: 'xl', label: '接小林的话，聊以后', sub: '0 元 · 小林亲近 +1.5 · 小王 −0.5', cost: 0, group: { xl: { closeness: 1.5 }, xw: { closeness: -0.5 } }, okMsg: '小林说得很起劲，小王翻了个身。' },
          { key: 'az', label: '让阿哲讲讲那张照片', sub: '0 元 · 阿哲亲近 +1.5 · 小林 −0.5', cost: 0, group: { az: { closeness: 1.5 }, xl: { closeness: -0.5 } }, okMsg: '阿哲讲得眉飞色舞，小林叹了口气。' },
          { key: 'xw', label: '问小王："你呢？"', sub: '0 元 · 小王信任 +2', cost: 0, group: { xw: { trust: 2 } }, okMsg: '安静了一会儿，小王说："我想让家里放心。"' },
          { key: 'sleep', label: '说自己困了，先睡', sub: '0 元 · 身体 +0.3', cost: 0, st: { body: 0.3 }, group: {}, okMsg: '你闭上眼睛，听见他们还在小声说。' }
        ],
        groupOnly: true
      };
    }
    if (year === 4 && mo === 6 && !(n.chars.__group4)) {
      return {
        key: 'ch-group-4', charId: '_group', tag: '宿舍 · 散伙饭', date: '6 月 · 毕业前', major: false, scene: 'graduation',
        title: '最后一次坐在一起',
        text: '小馆子里挤了四个人。菜单传了一圈，谁都没点。',
        options: [
          { key: 'toast', label: '先说一句"这四年谢谢你们"', sub: '0 元 · 三人信任各 +2', cost: 0, group: { xl: { trust: 2 }, az: { trust: 2 }, xw: { trust: 2 } }, okMsg: '小林低头喝水，阿哲笑着骂你肉麻，小王说了句"我也是"。' },
          { key: 'plan', label: '聊以后去哪', sub: '0 元 · 三人亲近 +1', cost: 0, group: { xl: { closeness: 1 }, az: { closeness: 1 }, xw: { closeness: 1 } }, okMsg: '你们说了一堆"以后一定"。' },
          { key: 'silent', label: '什么也不说，多吃两口', sub: '0 元', cost: 0, group: {}, okMsg: '那顿饭吃得很快。谁也没哭。' }
        ],
        groupOnly: true
      };
    }

    /* ---- 日常（低频，避免挤占） ---- */
    if (allowDaily && mo % 3 === 0 && rnd() < 0.45) {
      var order = m % 2 === 0 ? ['xl', 'az'] : ['az', 'xl'];
      for (var i = 0; i < order.length; i++) {
        var c = n.chars[order[i]];
        if (c && c.lastAt != null && (m - c.lastAt) < 3) continue;
        var d = dailyFor(order[i]);
        if (d) return d;
      }
    }
    return null;
  }


  /* ================= 负债：借钱、利息、还款 ================= */
  var DEBT_LIMIT = { family: 3600, friend: 2000, online: 1000 };
  function debtLimitFor(k) {
    if (state.challenge === 'survive') return 0;
    if (state.challenge === 'balance') return Math.round((DEBT_LIMIT[k] || 0) / 2);
    return DEBT_LIMIT[k] || 0;
  }
  function maxFriendTrust() {
    var fr = (state.near && state.near.friends) || {};
    var mx = 0;
    Object.keys(fr).forEach(function (k) { if ((fr[k].trust || 0) > mx) mx = fr[k].trust || 0; });
    return mx;
  }

  function debtTotal() {
    var d = state.near.debt || {};
    return (d.family || 0) + (d.friend || 0) + (d.online || 0);
  }

  /** 现金和口袋都不够时借钱：家里 → 朋友 → 网贷，各有上限。 */
  function borrowMoney(need) {
    var n = state.near;
    n.debt = n.debt || { family: 0, friend: 0, online: 0 };
    var left = need;
    var took = 0;
    var __pref = state.near.borrowPref || null;
    var __order = __pref ? [__pref].concat(['family', 'friend', 'online'].filter(function (x) { return x !== __pref; })) : ['family', 'friend', 'online'];
    __order.forEach(function (k) {
      if (left <= 0) return;
      var room = k === 'friend' ? Math.max(0, Math.min(debtLimitFor('friend'), maxFriendTrust() * 500) - (n.debt[k] || 0)) : Math.max(0, debtLimitFor(k) - (n.debt[k] || 0));
      var take = Math.min(room, left);
      n.debt[k] = (n.debt[k] || 0) + take;
      if (take > 0) { n.flags = n.flags || {}; n.flags.debtEver = true; }
      left -= take;
      took += take;
    });
    if (left > 0) {
      // 借满了也还差：强制放弃（不再产生无限负现金）
      n.flags.debtCapped = true;
      n.cash = Math.max(0, n.cash - left);
    }
    return took;
  }

  /** 每月：网贷利息 + 有余钱自动还（先还利息最高的）。 */
  function settleDebt() {
    var n = state.near;
    if (!n.debt) return;
    var d = n.debt;
    if (d.online > 0) d.online = Math.round(d.online * 1.02);   // 网贷月息 2%
    var total = debtTotal();
    if (total <= 0) return;
    var avail = Math.max(0, n.cash - 200);   // 留 200 生活费
    if (avail > 0) {
      var pay = Math.min(avail, total);   // 留 200 生活费，余钱按 网贷→朋友→家里 顺序还
      var left = pay;
      ['online', 'friend', 'family'].forEach(function (k) {
        if (left <= 0) return;
        var take = Math.min(d[k] || 0, left);
        d[k] = (d[k] || 0) - take;
        left -= take;
      });
      n.cash -= (pay - left);
    }
    if (n.flags.debtCapped && debtTotal() < 500) n.flags.debtCapped = false;
  }

  function relTier(v) {
    if (v >= 5) return 3;
    if (v >= 2) return 2;
    return 1;
  }

  function relTierName(t) { return t === 3 ? genderWord('铁哥们', '好闺蜜') : (t === 2 ? '普通朋友' : '点头之交'); }

  function friendBirthdayEvent(friend, mo, monthIndex, year) {
    var nm = friend.charId ? charName(friend.charId) : friend.name;
    var n = state.near;
  var __fid0 = (friend.name === '小张') ? 'zh' : (friend.name === '小郑' ? 'zhg' : null);
  var rel = __fid0 ? ((n.friends && n.friends[__fid0] && n.friends[__fid0].closeness) || 0) : ((n.relations && n.relations['交情']) || 0);
    var tier = relTier(rel);

    // 去年同一个月的关系值 → 判断今年是不是"升级了"
    var prevRel = null;
    if (!__fid0 && n.relSnap && n.relSnap[monthIndex - 12] && typeof n.relSnap[monthIndex - 12]['交情'] === 'number') prevRel = n.relSnap[monthIndex - 12]['交情'];
    var upgraded = prevRel != null && relTier(prevRel) < tier;

    var head = '';
    if (upgraded) head = '你们的关系到了「' + relTierName(tier) + '」。';

    var yearTone = '';
    if (year <= 1) yearTone = '这是你们一起过的第一个生日。';
    else if (year >= 4) yearTone = '毕业前的最后一个生日，他说以后大概凑不齐了。';
    else yearTone = '你们已经一起过了' + year + '个生日。';

    var title = nm + ' 过生日';
    var text = '你的' + friend.role + nm + '要过生日了。' + yearTone;
    var options = [];

    if (tier === 1) {
      // 还不熟：只有轻量选项
      text = '你的' + friend.role + nm + '要过生日了。你们还不算熟。' + yearTone;
      options = [
        { key: 'redpack', kind: 'save', label: '发个红包意思一下', sub: '66 元 · 交情 +0.5', cost: 66, pocket: 'relation', rel: 0.5, st: { social: 0.3 }, memory: '给' + nm + '发了生日红包' },
        { key: 'gift', kind: 'relate', label: '挑个小礼物', sub: '150 元 · 交情 +1.5', cost: 150, pocket: 'relation', rel: 1.5, st: { social: 0.5 }, memory: '送了' + nm + '礼物' },
        { key: 'skip', kind: 'save', label: '装作不知道', sub: '0 元 · 交情 −2', cost: 0, rel: -2, memory: '错过了' + nm + '的生日' }
      ];
    } else if (tier === 2) {
      options = [
        { key: 'meal', kind: 'relate', label: '请他吃顿饭', sub: '200 元 · 交情 +2', cost: 200, pocket: 'relation', rel: 2, st: { social: 1 }, memory: '给' + nm + '过生日' },
        { key: 'gift', kind: 'relate', label: '送他一直想要的那本书', sub: '150 元 · 交情 +1.5', cost: 150, pocket: 'relation', rel: 1.5, st: { social: 0.5 }, memory: '送了' + nm + '一本书' },
        { key: 'redpack', kind: 'save', label: '发个红包', sub: '66 元 · 交情 +0.5', cost: 66, pocket: 'relation', rel: 0.5 },
        { key: 'forget', kind: 'save', label: '忘了，第二天才想起来', sub: '0 元 · 交情 −2.5', cost: 0, rel: -2.5, st: { social: -1 }, memory: '忘了' + nm + '的生日' }
      ];
    } else {
      // 铁哥们：专属情节
      text = '你的' + friend.role + nm + '要过生日了。' + yearTone + '你们已经很熟，熟到不用太客气。';
      options = [
        { key: 'talk', kind: 'relate', label: '陪他走一圈操场，听他说说心里话', sub: '180 元 · 交情 +2.5 · 社交 +1', cost: 180, pocket: 'relation', rel: 2.5, st: { social: 1, body: -0.3 }, memory: '陪' + nm + '喝了一场，听他说了心里话' },
        { key: 'wish', kind: 'relate', label: '把他念叨过的东西买下来', sub: '300 元 · 交情 +2', cost: 300, pocket: 'relation', rel: 2, st: { social: 0.5 }, memory: '把' + nm + '念叨的东西买下来了' },
        { key: 'simple', kind: 'save', label: '就一起吃个食堂', sub: '30 元 · 交情 +1', cost: 30, pocket: 'relation', rel: 1, memory: '和' + nm + '在食堂过了生日' }
      ];
    }

  // 小张/小郑 已在新朋友面板：生日效果写进 friends（亲近/信任），不再只写隐藏的旧 relations
  var __fid = __fid0;
  if (__fid) {
    options.forEach(function (o) {
      if (typeof o.rel !== "number") return;
      var __tr = o.rel > 0 ? 0.5 : (o.rel < 0 ? -0.3 : 0);
      o.friend = { id: __fid, closeness: o.rel, trust: __tr };
      o.sub = o.sub.replace(/交情 ([+−])([\d.]+)/, function (m0, s0, v0) { return '亲近 ' + s0 + v0 + (__tr ? (' · 信任 ' + (__tr > 0 ? '+' : '−') + '0.5') : ''); });
    });
  }

    if (upgraded) text = head + text;

    return {
      key: 'friend-' + nm, tag: upgraded ? '生日会 · 关系升级' : '生日会',
      date: mo + ' 月', major: false, title: title, text: text,
      scene: 'birthday', friend: friend, tier: tier, upgraded: upgraded, options: options
    };
  }

  function isAskingEvent(ev) {
    return !!ev && Array.isArray(ev.options) && ev.options.length > 0;
  }

  function isMajorEvent(ev) {
    return isAskingEvent(ev) && ev.major === true;
  }

  /* ---------- 意外余波：几个月后才回来找你 ---------- */

  /**
   * 余波在固定的偏移月份触发，读的是当时那张意外卡的选择。
   * 因为选择存在 decisions 里，回放时结果完全一致。
   */
  function accidentChoiceAt(monthIndex, optionKey) {
    if (monthIndex < 0) return false;
    var d = state.near.decisions[monthIndex];
    return !!(d && d.accidentChoice === optionKey);
  }

  function followupFor(monthIndex) {
    // 借室友手机 → 半年后他提起
    if (accidentChoiceAt(monthIndex - 6, 'borrow')) {
      return {
        key: 'fu-phone', tag: '余波', date: '半年后', major: false, scene: 'fu-phone',
        title: '室友提起了那部旧手机',
        text: '他说：“那手机你要用就先用着。”语气很轻，但你知道意思。',
        options: [
          { key: 'meal', label: '请他吃顿饭', sub: '200 元 · 交情 +2', cost: 200, pocket: 'relation', rel: 2, memory: '请室友吃饭，还了手机人情' },
          { key: 'newone', label: '买台新的还他', sub: '1,200 元 · 交情 +4', cost: 1200, pocket: 'relation', rel: 4, memory: '还了室友一台新手机' },
          { key: 'ignore', label: '当没听懂', sub: '0 元 · 交情 −2', cost: 0, rel: -2, memory: '欠了室友的人情没还' }
        ]
      };
    }
    // 生病硬扛 → 三个月后身体报警
    if (accidentChoiceAt(monthIndex - 3, 'endure')) {
      return {
        key: 'fu-weak', tag: '余波', date: '三个月后', major: false, scene: 'fu-weak',
        title: '身体明显不如从前',
        text: '这几个月你总觉得累，换季必感冒。校医院的人说：先别熬夜了。',
        options: [
          { key: 'gym', label: '办张健身卡', sub: '300 元 · 把身体扳回来', cost: 300, pocket: 'freedom', clearFlag: 'weak', memory: '办了健身卡，身体慢慢好了' },
          { key: 'sleep', label: '开始早睡，不花钱', sub: '0 元 · 慢一点恢复', cost: 0, clearFlag: 'weak', memory: '开始早睡，身体缓过来了' },
          { key: 'ignore', label: '年轻，扛得住', sub: '0 元 · 病根留着', cost: 0, flag: 'weak', memory: '身体一直没缓过来' }
        ]
      };
    }
    // 挂科硬扛 → 八个月后教务通知
    if (accidentChoiceAt(monthIndex - 8, 'delay')) {
      return {
        key: 'fu-delay', tag: '余波', date: '八个月后', major: true, scene: 'fu-delay',
        title: '教务通知：还有一门课没过',
        text: '拖了大半年，这门课现在变成毕业前必须解决的事。',
        options: [
          { key: 'cram', label: '报个冲刺班', sub: '500 元 · 一把过', cost: 500, pocket: 'skill', clearFlag: 'delay', memory: '报班把那门课补过了' },
          { key: 'beg', label: '找老师求情', sub: '0 元 · 交情 −2，五成能过', cost: 0, rel: -2, gamblePass: 0.5, memory: '找老师求情，过了' },
          { key: 'giveup', label: '继续拖', sub: '0 元 · 延毕风险真的来了', cost: 0, flag: 'delay', memory: '重修一直拖到毕业' }
        ]
      };
    }
    return null;
  }

  /* ---------- 意外：按场景触发 + 第二幕事件卡 ---------- */

  function accidentRng(m) {
    return mulberry32(90001 + m * 104729 + (state.birthday || 6) * 17);
  }

  /**
   * 这个月有没有触发意外。第一幕（当月事件）没演完就不会有第二幕。
   * 触发点按场景挂：旅行/演唱会/火车站 → 手机；开学季 → 诈骗；
   * 期末 → 挂科；换季 → 住院。
   */
  function accidentFor(monthIndex) {
    var ev = eventFor(monthIndex);
    var d = state.near.decisions[monthIndex];
    if (ev && !eventResolved(ev, d)) return null;
    var dk = d ? d.eventChoice : null;
    var mo = monthParts(monthIndex).month;
    var scene = null;

    if (ev) {
      if (ev.key === 'summer' && dk && dk !== 'go-home') scene = 'phone';
      else if (ev.key === 'concert') {
        if (dk === 'scalper') scene = 'phone';
        else if (dk && dk.indexOf('tier-') === 0) {
          var tier = (ev.options || []).filter(function (o) { return o.key === dk; })[0];
          if (tier && tier.win) scene = 'phone';
        }
      }
      else if (ev.key === 'winter-home' && dk === 'yes') scene = 'phone';
      else if (ev.key === 'final' && !ev.noAccident) scene = 'fail';
      else if (ev.key === 'newterm2' || ev.key === 'intern') scene = 'fraud';
    }
    // 换季：没人安排，但身体会
    if (!scene && [11, 12, 1, 3].indexOf(mo) >= 0) scene = 'illness';
    if (!scene) return null;
    // 余波月不再叠加新意外
    if (ev && ev.key.indexOf('fu-') === 0) return null;

    var rate = ACCIDENT_RATE[scene];
    // 硬扛过生病的人，之后更容易再病
    var before = (state.near.flagsAtMonth && state.near.flagsAtMonth[monthIndex]) || {};
    if (scene === 'illness' && before.weak) rate *= 2;
    if (accidentRng(monthIndex)() >= rate) return null;
    return ACCIDENTS[scene];
  }

  function accidentResolved(monthIndex) {
    if (!accidentFor(monthIndex)) return true;
    var d = state.near.decisions[monthIndex];
    return !!(d && d.accidentChoice);
  }

  /** 应用意外卡的选择（回放时也走这里，结果确定）。 */
  function applyAccidentChoice(monthIndex, acc, key) {
    var opt = (acc.options || []).filter(function (o) { return o.key === key; })[0];
    if (!opt) return;
    var n = state.near;
    var parts = monthParts(monthIndex);
    var cost = opt.cost || 0;
    if (cost > 0) spendCash(cost, 'freedom');
    // 拼一把：输了再亏 1,200
    if (typeof opt.gamble === 'number') {
      if (accidentRng(monthIndex + 500)() > opt.gamble) {
        spendCash(1200, 'freedom');
        cost += 1200;
      }
    }
    if (opt.rel) addRelation('交情', opt.rel);
    if (opt.flag) {
      n.flags = n.flags || {};
      n.flags[opt.flag] = true;
    }
    if (opt.memory) n.memories.push({ text: opt.memory, y: parts.year, m: parts.month });
    n.events.push({
      t: acc.name, y: parts.year, m: parts.month, amt: -cost,
      note: opt.label, accident: true, chosen: true
    });
  }

  /* ---------- 事件应用 ---------- */

  function addRelation(name, delta) {
    // 旧朋友/室友统一记入“交情”一个账本；小张/小郑走 friends（不再并存同名两套）
    var n = state.near;
    n.relations = n.relations || {};
    var key = '交情';
    n.relations[key] = Math.max(0, Math.round(((n.relations[key] || 0) + delta) * 10) / 10);
    return n.relations[key];
  }

  function spendFrom(pocket, amount) {
    var n = state.near;
    if (!amount) return;
    if (pocket && n[pocket] >= amount) { n[pocket] -= amount; return; }
    var rest = amount - (pocket ? n[pocket] : 0);
    if (pocket) n[pocket] = 0;
    n.cash -= rest;
  }

  /**
   * 事件花销从"这个月的现金"里出——因为事件发生在分配之前。
   * 现金不够时依次动用手边口袋；仍然不够就记为超支（负现金）。
   */

  /* ================= 反馈：音效 / 数字动画 / 即时回响 ================= */

  var sfxState = { muted: false, ctx: null };
  try { sfxState.muted = window.localStorage && localStorage.getItem('oyl.sfx') === 'off'; } catch (e) { }

  function sfxCtx() {
    if (!sfxState.ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { sfxState.ctx = new AC(); } catch (e) { return null; }
    }
    return sfxState.ctx;
  }

  function tone(freq, dur, type, gain, delay) {
    var c = sfxCtx();
    if (!c) return;
    var t0 = c.currentTime + (delay || 0);
    var o = c.createOscillator();
    var g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain || 0.05, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }

  function sfx(name) {
    if (sfxState.muted) return;
    var c = sfxCtx();
    if (!c) return;
    if (c.state === 'suspended') c.resume();
    if (name === 'pick') { tone(520, 0.09, 'sine', 0.05); }
    else if (name === 'coin') { tone(660, 0.08, 'triangle', 0.05, 0); tone(880, 0.09, 'triangle', 0.045, 0.07); }
    else if (name === 'spend') { tone(420, 0.12, 'sine', 0.05, 0); tone(300, 0.14, 'sine', 0.04, 0.06); }
    else if (name === 'accident') { tone(170, 0.28, 'sawtooth', 0.05, 0); tone(120, 0.34, 'sine', 0.05, 0.04); }
    else if (name === 'page') { tone(720, 0.05, 'sine', 0.028, 0); }
    else if (name === 'end') { [523, 659, 784].forEach(function (f, i) { tone(f, 0.5, 'sine', 0.05, i * 0.12); }); }
  }

  function bindGender() {
    var box = $('#genderChips');
    if (!box) return;
    function paint() {
      Array.prototype.forEach.call(box.querySelectorAll('.chip'), function (b) {
        b.classList.toggle('is-on', b.getAttribute('data-gender') === state.gender);
      });
    }
    Array.prototype.forEach.call(box.querySelectorAll('.chip'), function (b) {
      b.addEventListener('click', function () {
        state.gender = b.getAttribute('data-gender') || 'none';
        paint();
      });
    });
    paint();
  }

  /** 对象性别：唯一一处把状态同步到 chip；重开时也复用。 */
  function paintPartnerGender() {
    var box = $('#partnerGenderChips');
    if (!box) return;
    Array.prototype.forEach.call(box.querySelectorAll('.chip'), function (b) {
      b.classList.toggle('is-on', b.getAttribute('data-partner-gender') === state.partnerGender);
    });
  }

  function bindPartnerGender() {
    var box = $('#partnerGenderChips');
    if (!box) return;
    box.addEventListener('click', function (e) {
      var chip = e.target.closest('.chip');
      if (!chip) return;
      state.partnerGender = chip.getAttribute('data-partner-gender') || 'any';
      paintPartnerGender();
    });
    paintPartnerGender();
  }

  /** 恋爱意向：身份页显式选择，避免「一次拒绝=永久关闭恋爱线」。 */
  function paintRomanceIntent() {
    var box = $('#romanceIntentChips');
    if (!box) return;
    Array.prototype.forEach.call(box.querySelectorAll('.chip'), function (b) {
      b.classList.toggle('is-on', b.getAttribute('data-romance-intent') === (state.romanceIntent || 'open'));
    });
  }
  function bindRomanceIntent() {
    var box = $('#romanceIntentChips');
    if (!box) return;
    box.addEventListener('click', function (e) {
      var chip = e.target.closest('.chip');
      if (!chip) return;
      state.romanceIntent = chip.getAttribute('data-romance-intent') === 'none' ? 'none' : 'open';
      paintRomanceIntent();
    });
    paintRomanceIntent();
  }

  function bindSfx() {
    var b = $('#sfxBtn');
    if (!b) return;
    function paint() {
      b.textContent = '♪';
      b.classList.toggle('is-muted', sfxState.muted);
      b.setAttribute('aria-pressed', sfxState.muted ? 'true' : 'false');
    }
    paint();
    b.addEventListener('click', function () {
      sfxState.muted = !sfxState.muted;
      try { localStorage.setItem('oyl.sfx', sfxState.muted ? 'off' : 'on'); } catch (e) { }
      paint();
      if (!sfxState.muted) sfx('coin');
    });
  }

  /** 数字滚动：把元素从当前值滚到目标值。 */
  function animateNumber(el, to) {
    if (!el) return;
    var from = Number(el.getAttribute('data-v'));
    if (isNaN(from)) from = to;
    el.setAttribute('data-v', to);
    if (from === to) { el.textContent = fmtMoney(to); return; }
    var start = null;
    function tick(t) {
      if (start == null) start = t;
      var p = Math.min(1, (t - start) / 420);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = fmtMoney(Math.round(from + (to - from) * eased));
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = fmtMoney(to);
    }
    requestAnimationFrame(tick);
  }

  /** 决策前后的资产/状态快照。 */
  function moneySnapshot() {
    var n = state.near;
    return {
      cash: Math.round(n.cash), money: Math.round(n.money), skill: Math.round(n.skill),
      memory: Math.round(n.memory), relation: Math.round(n.relation), freedom: Math.round(n.freedom),
      study: n.stats.study, social: n.stats.social, exp: n.stats.exp, body: n.stats.body,
      rel: Math.round(relTotalOf(n.relations) * 10) / 10,
      love: (n.romance && n.romance.love) || 0
    };
  }

  function snapshotChanges(a, b) {
    var out = [];
    function push(label, from, to, unit) {
      var d = Math.round(((to == null ? 0 : to) - (from == null ? 0 : from)) * 10) / 10;
      if (Math.abs(d) < 0.05) return;
      out.push({ label: label, v: d, unit: unit || '' });
    }
    push('现金', a.cash, b.cash, '¥');
    push('钱袋', a.money, b.money, '¥');
    push('能力', a.skill, b.skill, '¥');
    push('经历', a.memory, b.memory, '¥');
    push('关系袋', a.relation, b.relation, '¥');
    push('应急', a.freedom, b.freedom, '¥');
    push('学业', a.study, b.study, '');
    push('社交', a.social, b.social, '');
    push('经历值', a.exp, b.exp, '');
    push('身体', a.body, b.body, '');
    push('关系', a.rel, b.rel, '');
    push('好感', a.love, b.love, '');
    push('亲近', a.xwC, b.xwC, '');
    push('信任', a.xwT, b.xwT, '');
    return out;
  }

  function showEcho(title, before, after, month) {
    state.near.lastEcho = { month: month, title: title, chips: snapshotChanges(before, after) };
  }

  function renderEcho() {
    var el = $('#echoLine');
    if (!el) return;
    var e = state.near.lastEcho;
    if (!e || e.month !== state.slider) { el.hidden = true; return; }
    el.hidden = false;
    var chips = (e.chips || []).map(function (c) {
      var cls = c.v < 0 ? 'is-down' : 'is-up';
      var sign = c.v > 0 ? '+' : '';
      var val = c.unit === '¥' ? '¥' + c.v : sign + c.v;
      return '<span class="echo-chip ' + cls + '">' + c.label + ' ' + val + '</span>';
    }).join('');
    el.innerHTML = '<b>' + e.title + '</b>' + (chips || '<span class="echo-chip is-flat">没有明显变化</span>');
  }

  /* ---------- 结局：三个"如果" ---------- */
  function counterfactuals() {
    var n = state.near;
    var out = [];

    var spends = (n.events || []).filter(function (e) { return typeof e.amt === 'number' && e.amt < 0; });
    if (spends.length) {
      var worst = spends.slice().sort(function (a, b) { return a.amt - b.amt; })[0];
      out.push({
        t: '如果第 ' + worst.y + ' 年 ' + worst.m + ' 月，你没有「' + worst.t + '」',
        d: '今天会多 ' + fmtMoney(Math.abs(worst.amt)) + '。放进钱袋按年化 3% 滚下去，只会更多。'
      });
    }

    var g = gearDowngradeCount();
    if (g > 0) {
      out.push({
        t: '如果那 ' + g + ' 次你没有选择降档',
        d: '每次降档只顶一个月——你吃得比平时省，省下的钱撑过了那个月。这不是失败，是缓了一口气。'
      });
    }

    var near = (n.romanceLog || []).filter(function (x) { return x.kind === 'near'; }).length;
    var rr = n.romance;
    if (!rr) {
      if (near > 0) out.push({ t: '如果那次有人和你顺路时，你多说了那一句', d: '你在 ' + near + ' 次擦肩里都没有开口。也许结局会不一样，也许不会。' });
      else out.push({ t: '如果这七年里你主动过一次', d: '你把时间留给了自己。这不是遗憾，只是另一种答案。' });
    } else if (rr.stage === 'ended') {
      out.push({ t: '如果当时你们没有分开', d: '（' + (rr.name || 'TA') + '）不是因为不喜欢，是对钱的看法差得太远。' });
    } else if (rr.stage === 'dating') {
      out.push({ t: '如果毕业时你们选了同一个城市', d: '（' + (rr.name || 'TA') + '）你们试过靠近，也试过放下。' });
      if (near > 0) out.push({ t: '如果第一次见面时你多说了一句', d: '有些话当时没说，后来也就不说了。' });
    } else {
      out.push({ t: '如果当时你说出口', d: '（' + (rr.name || 'TA') + '）你们停在了一次又一次「嗯」里。' });
    }

    if (out.length < 3) {
      out.push({
        t: '如果每个月你多存 100 元',
        d: '七年就是 ' + fmtMoney(100 * 84) + '。不算复利，也够一次说走就走的远行。'
      });
    }
    return out.slice(0, 3);
  }

  function renderCounterfactuals() {
    var box = $('#ifCards');
    var list = $('#ifList');
    if (!box || !list) return;
    var items = counterfactuals();
    if (!items.length) { box.hidden = true; return; }
    box.hidden = false;
    list.innerHTML = items.map(function (it) {
      return '<div class="if-card"><p class="if-t">' + it.t + '</p><p class="if-d">' + it.d + '</p></div>';
    }).join('');
  }

  var POCKET_LABEL = {
    money: '钱袋', skill: '能力袋', memory: '经历袋', relation: '人情袋', freedom: '应急备用金'
  };

  /**
   * 规划一笔支出从哪来（纯函数，保证回放确定）：
   *   现金 → 对应类别口袋 → 钱袋 → 其它口袋 → 应急备用金 → 超支
   * 事故类支出可以把"对应口袋"指定为应急备用金（这才是它该用的地方）。
   */
  function planSpend(amount, preferPocket) {
    var n = state.near;
    var plan = { cash: 0, pockets: {}, freedom: 0, short: 0, amount: amount || 0 };
    var rest = Math.max(0, amount || 0);
    if (!rest) return plan;

    var fromCash = Math.min(Math.max(0, n.cash), rest);
    plan.cash = fromCash;
    rest -= fromCash;

    function take(k) {
      if (rest <= 0 || !k) return;
      var avail = Math.max(0, n[k] || 0);
      if (k === 'freedom') {
        var tf = Math.min(avail, rest);
        if (tf > 0) { plan.freedom += tf; rest -= tf; }
        return;
      }
      var t = Math.min(avail, rest);
      if (t > 0) { plan.pockets[k] = (plan.pockets[k] || 0) + t; rest -= t; }
    }

    // 1) 对应类别口袋（事故类直接走应急金）
    if (preferPocket === 'freedom') take('freedom');
    else take(preferPocket);

    // 2) 钱袋（纯储蓄）
    take('money');

    // 3) 其它口袋（经历 → 关系 → 能力）
    ['memory', 'relation', 'skill'].forEach(function (k) {
      if (k !== preferPocket) take(k);
    });

    // 4) 应急备用金垫底（挪用需玩家确认）
    if (preferPocket !== 'freedom') take('freedom');

    plan.short = rest;
    return plan;
  }

  /** 按规划真正扣钱，并记下这次支出结构供界面展示。 */
  function spendCash(amount, preferPocket) {
    var n = state.near;
    var plan = planSpend(amount, preferPocket);
    if (plan.cash > 0) n.cash -= plan.cash;
    Object.keys(plan.pockets).forEach(function (k) {
      n[k] = Math.max(0, n[k] - plan.pockets[k]);
    });
    if (plan.freedom > 0) n.freedom = Math.max(0, n.freedom - plan.freedom);
    if (plan.short > 0) {
      var __got = borrowMoney(plan.short);
      if (__got < plan.short) n.cash = Math.max(0, n.cash - (plan.short - __got));
    }
    n.lastPay = plan;
    return plan;
  }

  /** 应用一次事件选择（回放时也走这里，保证确定性）。 */
  function applyEventChoice(monthIndex, ev, key, extra) {
    var n = state.near;
    var opt = (ev.options || []).filter(function (o) { return o.key === key; })[0];
    if (!opt) return;
    var parts = monthParts(monthIndex);
    var y = parts.year, mo = parts.month;

    // 演唱会：没抢到
    if (ev.key === 'concert' && opt.win === false) {
      n.events.push({ t: '没抢到' + ev.artist.name, y: y, m: mo, amt: 0, note: '3 秒售罄', special: 'concert', chosen: false });
      return;
    }
    // 黄牛
    if (ev.key === 'concert' && key === 'scalper') {
      var fake = ev.scalper && ev.scalper.fake;
      var price = (extra && extra.basePrice ? extra.basePrice : 680) + (ev.scalper ? ev.scalper.extra : 300);
      if (fake) {
        spendCash(price, 'memory');
        n.events.push({ t: '买到了假票', y: y, m: mo, amt: -price, note: '报警也追不回来', special: 'concert', chosen: true });
      } else {
        spendCash(price, 'memory');
        n.events.push({ t: '看了' + ev.artist.name, y: y, m: mo, amt: -price, note: '黄牛加价', special: 'concert', chosen: true });
        n.memories.push({ text: '看了' + ev.artist.name, y: y, m: mo });
      }
      return;
    }

    // 旅行
    if (ev.key === 'summer' && opt.place) {
      var comp = null;
      (ev.companions || []).forEach(function (c) { if (c.key === (extra && extra.companion)) comp = c; });
      if (!comp) comp = (ev.companions || [])[0] || { key: 'solo', name: '一个人', factor: 1, romance: false };
      var cost = Math.round(opt.cost * comp.factor / 10) * 10;
      if (cost > 0) spendCash(cost, 'memory');
      n.events.push({
        t: opt.place === '哪也不去' ? '暑假留在家里' : '去了' + opt.place,
        y: y, m: mo, amt: -cost, note: comp.name, special: 'summer', chosen: cost > 0
      });
      if (cost > 0) n.memories.push({ text: comp.name + '去了' + opt.place, y: y, m: mo });
      // 恋爱不再由旅行自动触发：改由「遇见」事件的主动选择决定
      return;
    }

    // 通用
    var cost2 = opt.cost || 0;
    var __dd2 = state.near.decisions && state.near.decisions[monthIndex];
    state.near.borrowPref = (__dd2 && __dd2.borrow) || null;
    if (cost2 > 0) spendCash(cost2, opt.pocket);
    if (cost2 > 0 && /^(money-|love-|win-|ex-)/.test(ev.key)) state.near.loveSpent = (state.near.loveSpent || 0) + cost2;
    state.near.borrowPref = null;
    if (opt.moveToMoney) { var __mv = Math.min(opt.moveToMoney, Math.max(0, state.near.cash)); state.near.cash -= __mv; state.near.money += __mv; }
  if (opt.receivable) { state.near.receivables = state.near.receivables || []; state.near.receivables.push({ name: opt.receivable.name, amount: opt.receivable.amount, due: monthIndex + (opt.receivable.after || 1), text: opt.receivable.text || '借出去的钱' }); }
    // 宿舍角色事件
    if (ev.charId) {
      var __msg = '';
      if (ev.groupOnly) {
        var g = opt.group || {};
        Object.keys(g).forEach(function (id) {
          var c = charState(id);
          if (g[id].closeness) c.closeness += g[id].closeness;
          if (g[id].trust) c.trust += g[id].trust;
          charLog(c, monthIndex, (opt.okMsg || '').slice(0, 30));
        });
        state.near.chars.__group1 = state.near.chars.__group1 || (ev.key === 'ch-group-1');
        state.near.chars.__group4 = state.near.chars.__group4 || (ev.key === 'ch-group-4');
        __msg = opt.okMsg || '';
      } else {
        __msg = applyCharEvent(ev, key, opt, monthIndex);
      }
      if (opt.st) addStats(opt.st);
      state.near.memories.push({ text: __msg.slice(0, 24), y: y, m: mo });
      return;
    }
    // 小王：亲近与信任两条线
    if (ev.key && ev.key.indexOf('xw-') === 0) {
      var __c = xw();
      var __msg = '';
      if (ev.key === 'xw-talk') { __msg = xwTalk(key); }
      else {
        if (key === 'wait') { __c.closeness += 1.5; __c.trust += 0.5; __msg = '他十一点五十才回来，看见你站在楼下，愣了一下。'; }
        else if (key === 'msg') { __c.trust += 1; __msg = '"马上到。"他回得很快。'; }
        else if (key === 'sleep') { __msg = '你翻了个身。第二天他也没提。'; }
        else if (key === 'talk') { __c.trust += 2; __c.closeness += 1; __msg = '他说到一半哭了。你递了纸巾，没说话。'; }
        else if (key === 'tutor') { __c.trust += 1.5; __c.closeness += 1; __msg = '你们在自习室待到闭馆。他最后过了。'; }
        else if (key === 'let') { __c.trust = Math.max(0, __c.trust - 1); __msg = '"行吧。"他躺下了。'; }
        else if (key === 'lend') { __c.trust += 3; __c.closeness += 1; __msg = '他没说谢谢，但第二天你的水杯被洗干净了。'; }
        else if (key === 'half') { __c.trust += 2; __c.closeness += 1; __msg = '"一半也行。"他声音有点抖。'; }
        else if (key === 'stay') { __c.trust += 1.5; __msg = '你们在楼道坐到两点。他没有再提钱。'; }
        __c.flags['n' + (ev.key === 'xw-1' ? 1 : ev.key === 'xw-2' ? 2 : 3)] = true;
        __c.lastAt = monthIndex;
        __c.log.push({ m: monthIndex, text: __msg });
        if (__c.log.length > 6) __c.log.shift();
      }
      if (opt.st) addStats(opt.st);
      n.memories.push({ text: __msg.slice(0, 24), y: y, m: mo });
      return;
    }

    // 四六级：考试分数与证书
    if (ev.key === 'cet') {
      if (key === 'skip') {
        n.memories.push({ text: '错过了英语' + (ev.level === 4 ? '四级' : '六级') + '报名', y: y, m: mo });
        if (opt.st) addStats(opt.st);
        return;
      }
      var prep = key === 'take';
      var score = cetScoreFor(monthIndex, ev.level, prep);
      var ck = 'cet' + ev.level;
      n.certs = n.certs || {};
      if (!n.certs[ck] || score > n.certs[ck]) n.certs[ck] = score;
      var pass = score >= 425;
      if (pass && ev.level === 6) n.flags.cet6 = true;
      if (pass && ev.level === 4) n.flags.cet4 = true;
      n.events.push({
        t: '英语' + (ev.level === 4 ? '四级' : '六级') + ' ' + score + ' 分',
        y: y, m: mo, amt: 0, note: pass ? '过了' : '没过', special: 'cet', chosen: true
      });
      n.memories.push({ text: '英语' + (ev.level === 4 ? '四级' : '六级') + '考了 ' + score + ' 分', y: y, m: mo });
      if (opt.st) addStats(opt.st);
      return;
    }
    if (opt.gain) {
      n.cash += opt.gain;
      n.events.push({ t: ev.title + '（收入）', y: y, m: mo, amt: opt.gain, note: '到账', special: ev.key });
    }
    if (opt.rel && !opt.friend) addRelation('交情', opt.rel);   // 小张/小郑只走 friends，避免双记
    // 恋爱：选项带 win 时先判定，失败只留一条"差点"
    if (opt.love) {
      if (opt.win === false) {
        loveLog(monthIndex, (opt.failText || '你开了口，但没接上'), 'near');
        // v111：没接上也算认识过；记下 slowId，之后是“又碰到了”，不再发一张陌生人卡
        if (opt.love.charId) n.slowId = opt.love.charId;
      } else {
        applyLoveEffect(monthIndex, opt);
      }
    }
    if (opt.st) addStats(opt.st);
    // 求情类的拼一把：过了就清掉延期标记
    if (typeof opt.gamblePass === 'number') {
      if (accidentRng(monthIndex + 900)() <= opt.gamblePass) n.flags[opt.clearFlag || 'delay'] = false;
    }
    if (opt.flag) n.flags[opt.flag] = true;
    if (opt.flag && ['aa','gift','rent','warnMoney','parents','saveTogether','mine','time','fam','future','distance','friction','date'].indexOf(opt.flag) >= 0) { var __rr0 = curRomance(); if (__rr0) n.flags['r_' + opt.flag + '_' + (__rr0.charId || 'x')] = true; }
    if (opt.clearFlag) n.flags[opt.clearFlag] = false;
    if (opt.focus) state.near.focus = opt.focus;
    if (opt.afterGrad) state.near.afterGrad = opt.afterGrad;
    if (opt.recurring) addRecurring(opt.recurring);
    if (opt.installment) addInstallment(opt.installment);
    if (opt.gradChoice) state.near.flags.gradChoice = opt.gradChoice;
    if (opt.futureChoice) state.near.flags.futureChoice = opt.futureChoice;
    if (opt.missed) { (state.near.missed || (state.near.missed = [])).push({ y: y, m: mo, text: opt.missed }); }
    if (opt.crisis) {
      var __n = state.near;
      if (opt.crisis === 'family') {
        var __dd = __n.debt || {};
        var __cut = Math.round(debtTotal() / 2);
        ['online', 'friend', 'family'].forEach(function (k) { var t = Math.min(__dd[k] || 0, __cut); __dd[k] = (__dd[k] || 0) - t; __cut -= t; });
      }
      if (opt.crisis === 'cut') { __n.flags.cutMonth = monthIndex + 1; }
      __n.flags.crisisAt = monthIndex;
      __n.overspend = 0;
    }
    if (opt.friend) { var __fr0 = state.near.friends && state.near.friends[opt.friend.id]; if (__fr0) { __fr0.closeness = Math.max(0, Math.min(10, (__fr0.closeness || 0) + (opt.friend.closeness || 0))); __fr0.trust = Math.max(0, Math.min(10, (__fr0.trust || 0) + (opt.friend.trust || 0))); __fr0.lastAt = monthIndex; } }
    if (__fr0) (state.near.friendLog || (state.near.friendLog = [])).push({ y: y, m: mo, text: __fr0.name + '：' + (opt.memory || '') });
    if (opt.favor) { (state.near.favors || (state.near.favors = [])).push({ from: opt.favor.from, text: opt.favor.text, owed: true, at: monthIndex }); }
    if (opt.clearFavor) { var __fc = (state.near.favors || []).filter(function (x) { return x.owed && x.from === (opt.friend && opt.friend.id); })[0]; if (__fc) __fc.owed = false; }
    if (opt.slowId) state.near.slowId = opt.slowId;
    if (opt.markMet) { n.romanceMet = n.romanceMet || {}; opt.markMet.forEach(function (id) { if (id) n.romanceMet[id] = true; }); }
    var __RM = { 'money-aa': '第一次谈谁付钱', 'money-gift': '挑了一份生日礼物', 'love-mine': '说重了一句话', 'love-time': '这周没怎么见面', 'love-distance': '谈了以后去哪', 'love-parents': '去见了家长', 'love-save': '开始一起存钱', 'money-rent': '一起租了房子', 'money-warn': '为了钱吵了一架', 'money-break': '为了钱分开了', 'love-family': '见了家人', 'love-future': '谈了以后去哪', 'love-mine-2': '', 'slow': '又遇到了', 'pursued': '有人先开了口' };
    if (ev.key === 'love-story') loveLog(monthIndex, ((n.romance && n.romance.name) || 'TA') + '：' + (ev.title || '一件事'), 'note');
    if (ev.key === 'love-family') loveLog(monthIndex, ev.title || '一件家里的事', 'note'); else if (__RM[ev.key]) loveLog(monthIndex, __RM[ev.key], 'note');
    if (typeof opt.gap === 'number') { var __r = curRomance(); if (__r) __r.gapBonus = (__r.gapBonus || 0) + opt.gap; }
    var __memText = (opt.win === false && opt.failMemory) ? opt.failMemory : opt.memory;
    if (__memText && (cost2 > 0 || opt.flag || opt.clearFlag || opt.st || opt.focus)) {
      n.memories.push({ text: __memText, y: y, m: mo });
    }
    n.events.push({
      t: opt.key === 'skip' ? ev.title : (__memText || ev.title),
      y: y, m: mo, amt: -cost2, note: opt.key === 'skip' ? '你放弃了' : (ev.tag || ''),
      special: ev.key, chosen: opt.key !== 'skip'
    });
  }

  /* ---------- 自动推进 / 进度 / 氛围 ---------- */

  var autoTimer = 0;

  /**
   * 决定做完后自动往下走：逐月模式推进一个月，学年模式继续跑这一年。
   * 如果这个月还有没决定的事（闲钱没分配 / 大日子没回应），就原地等。
   */
  function maybeAdvance() {
    if (state.fast && state.fast.on) return;   // v105：快速版由「继续 →」控制节点，不自动跳月
    if (state.timelineMode !== 'near' || state.autoPaused) return;
    clearTimeout(autoTimer);
    autoTimer = setTimeout(function () {
      if (state.timelineMode !== 'near' || state.autoPaused) return;
      var m = state.slider;
      var ev = eventFor(m);
      var d = state.near.decisions[m];
      // 事件还没处理完（含抢票失败后的黄牛/放弃）：等
      if (!eventResolved(ev, d)) return;
      // 第二幕意外还没回应：等
      if (!accidentResolved(m)) return;

      if (state.pace === 'yearly') {
        var y = yearIndex(m);
        if (!state.near.plans[y]) return;   // 还没定方案：等
        if ((m % 12) === 11) return;        // 学年末：停下看结算
        autoRunYear();
        return;
      }
      // 逐月：闲钱还没分配就等
      if (!monthDecided(m) && monthFreeMoney(m) > 0) return;
      if (m >= NEAR_MONTHS - 1) return;
      nextMonth();
    }, 620);
  }

  /** 取消待执行的自动推进（玩家手动操作时调用）。 */
  function cancelAdvance() {
    clearTimeout(autoTimer);
    autoTimer = 0;
  }

  /** 学年 12 格进度条。 */
  function renderYearStrip() {
    var strip = $('#yearStrip');
    if (!strip) return;
    var y = yearIndex(state.slider);
    strip.innerHTML = '';
    for (var i = 0; i < 12; i++) {
      var m = y * 12 + i;
      var cell = document.createElement('div');
      cell.className = 'year-cell';
      var mp = monthParts(m);
      if (mp.month === 2 || mp.month === 7 || mp.month === 8) cell.classList.add('is-break');
      if (m < state.slider) cell.classList.add('is-done');
      if (m === state.slider) cell.classList.add('is-now');
      cell.title = '第 ' + mp.year + ' 年 ' + mp.month + ' 月';
      strip.appendChild(cell);
    }
  }

  /** 每个月一句生活化的旁白，让月份之间有差别。 */
  var FLAVOR = {
    1: ['寒假在家，被亲戚问了一整周“以后想做什么”。', '南京的冬天湿冷，被窝以外都是远方。'],
    2: ['春节，红包和问题一起到。', '过完年，体重和账单都涨了一点。'],
    3: ['开学第一周，课表比上学期满。', '图书馆的座位又开始难抢。'],
    4: ['樱花开了，鸡鸣寺那条路人挤人。', '春天短得像没来过。'],
    5: ['五一前，全班都在计划去哪。', '天气好得让人不想上课。'],
    6: ['期末周，打印店排队到楼梯口。', '宿舍的灯亮到凌晨三点。'],
    7: ['暑假第一天，你在家睡到中午。', '南京热得像蒸笼，能不出门就不出。'],
    8: ['空调房和实习通勤，构成了这个夏天。', '朋友圈里全是旅行照。'],
    9: ['九月，梧桐还没黄，课已经满了。', '新学期的第一件事是抢洗衣房。'],
    10: ['南京的秋天只有两周，银杏和梧桐一起黄。', '早晚要穿外套了。'],
    11: ['双十一的购物车，加了又删。', '天冷得很快，外卖订单变多了。'],
    12: ['年末了，自习室开始通宵。', '跨年的朋友圈，一年比一年长。']
  };

  function renderFlavor(monthIndex) {
    var el = $('#flavorLine');
    if (!el) return;
    var mp = monthParts(monthIndex);
    var list = FLAVOR[mp.month] || [];
    if (!list.length) { el.textContent = ''; return; }
    var pick = list[(yearIndex(monthIndex) + mp.month) % list.length];
    el.textContent = pick;
  }

  /** 季节飘落物：春樱 / 夏光 / 秋叶 / 冬雪。 */
  function buildSeasonParticles() {
    var layer = $('#seasonLayer');
    if (!layer) return;
    layer.innerHTML = '';
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;
    for (var i = 0; i < 14; i++) {
      var el = document.createElement('i');
      var size = 3 + Math.random() * 6;
      el.style.setProperty('--x', Math.round(Math.random() * 100) + '%');
      el.style.setProperty('--s', size.toFixed(1) + 'px');
      el.style.setProperty('--d', (10 + Math.random() * 10).toFixed(1) + 's');
      el.style.setProperty('--delay', (-Math.random() * 14).toFixed(1) + 's');
      layer.appendChild(el);
    }
  }

  /** 统一控制收入摘要的显隐（摘要与明细一起）。 */
  function setIncomeVisible(visible) {
    var summary = $('#incomeSummary');
    if (summary) summary.hidden = !visible;
    if (!visible) {
      var detail = $('#incomeDetail');
      if (detail) detail.hidden = true;
      if (summary) summary.classList.remove('is-open');
    }
  }

  /** 朋友关系值与恋爱状态。 */
  function renderRelations() {
    var section = $('#relationSection');
    var list = $('#relationList');
    if (!section || !list) return;
    var rel = state.near.relations || {};
  var __fr = state.near.friends || {};
  var __fnames = {};
  Object.keys(__fr).forEach(function (id) { __fnames[__fr[id].name] = 1; });
    var names = Object.keys(rel);
    var romance = curRomance();
    if (!names.length && !romance && !(state.near.friends && Object.keys(state.near.friends).length)) { section.hidden = true; return; }
    section.hidden = false;
    var html = '';
  names = names.filter(function (n) { return !__fnames[n]; });   // 小张/小郑 已由新朋友面板显示
    names.forEach(function (name) {
      var v = rel[name];
      var mood = v >= 4 ? '很铁' : v >= 2 ? '不错' : v > 0 ? '一般' : '有点冷';
      html += '<div class="rel-row"><span>' + name + ' · ' + mood + '</span><b>' + v.toFixed(1) + '</b></div>';
    });
    if (romance) {
      var stageLabel = romance.stage === 'dating' ? '恋爱中' : (romance.stage === 'ended' ? '已分开' : '暧昧中');
      var __g = loveGap();
      var __lv = gapLevel();
      var moneyLine = __lv >= 2 ? '你们对钱：需要谈谈' : (__lv >= 1 ? '你们对钱：有分歧' : '你们对钱：同频');
      html += '<div class="rel-row"><span>' + moneyLine + '</span><b></b></div>';
      var when = '第 ' + romance.year + ' 年 ' + romance.month + ' 月起';
      if (romance.stage === 'ended' && romance.endedYear) when = '第 ' + romance.year + ' 年 ' + romance.month + ' 月起 · 第 ' + romance.endedYear + ' 年 ' + romance.endedMonth + ' 月分开';
      var partnerLabel = romance.name || 'TA';
      if (romance.stage === 'dating') partnerLabel += ' · ' + partnerTitle();
      html += '<div class="rel-row"><span>' + partnerLabel + ' · ' + stageLabel + '（' + when + '）</span><b>' + stageLabel + '</b></div>';
    }
    var __fr = state.near.friends || {};
    Object.keys(__fr).forEach(function (id) {
      var f = __fr[id];
      var stage = f.trust >= 4 ? '能托付' : (f.trust >= 2 ? '不错' : '点头之交');
      html += '<div class="rel-row"><span>' + f.name + ' · ' + f.role + '（亲近 ' + f.closeness + ' · 信任 ' + f.trust + '）</span><b>' + stage + '</b></div>';
    });
    list.innerHTML = html + '<p class="rel-legend">交情＝室友/老朋友合计（旧账已并入这一本）；亲近·信任＝小张/小郑；好感＝恋爱；人情＝钱口袋（请客/家人/朋友）。</p>';
  }

  /** 状态层：学业 / 社交 / 经历 / 身体。 */
  function renderStats() {
    var strip = $('#statStrip');
    if (!strip) return;
    var s = state.near.stats || blankStats();
    strip.innerHTML = STAT_KEYS.map(function (k) {
      var v = s[k];
      var cls = v >= 7 ? ' is-high' : (v <= 2 ? ' is-low' : '');
      return '<span class="stat-chip' + cls + '">' + STAT_MARKS[k] + ' · ' + STAT_NAMES[k] +
        ' <b>' + v.toFixed(1) + '</b></span>';
    }).join('');
  }

  /** 价格与出处：让评审能当场核对每个数字。 */
  function renderPrices() {
    var list = $('#priceList');
    var note = $('#priceNote');
    if (!list) return;
    var data = window.PRICE_DATA;
    if (!data || !Array.isArray(data.items) || !data.items.length) {
      list.innerHTML = '<p class="price-note">暂无价格数据。</p>';
      return;
    }
    if (note) note.textContent = (data.note || '') + '（更新于 ' + (data.updatedAt || '—') + '）';
    list.innerHTML = data.items.map(function (it) {
      var src = it.source || {};
      var verified = /待双人复核/.test(it.status || '');
      return '<div class="price-row">' +
        '<div class="price-main">' +
          '<span class="price-label">' + it.label + '</span>' +
          '<b class="price-value">' + fmtMoney(it.value) + '</b>' +
        '</div>' +
        '<div class="price-meta">' +
          (it.usedIn ? '<span>用于：' + it.usedIn + '</span>' : '') +
          '<a href="' + (src.url || '#') + '" target="_blank" rel="noopener noreferrer">' + (src.name || '来源') + ' ↗</a>' +
          '<span class="price-status' + (verified ? ' is-pending' : '') + '">' + (it.status || '') + '</span>' +
        '</div>' +
      '</div>';
    }).join('');
  }
  /** 生活档案（固定支出的来源）。 */
  function renderProfile() {
    var section = $('#profileSection');
    var list = $('#profileList');
    if (!section || !list) return;
    var p = state.profile;
    if (!p || !profileAnswered()) { section.hidden = true; return; }
    section.hidden = false;
    var rows = [
      ['餐费', '早 ' + p.breakfast + ' / 午 ' + p.lunch + ' / 晚 ' + p.dinner + ' 元', profileMeal()],
      ['交通', p.transport + ' 元/月', p.transport],
      ['日用 + 通讯', DAILY_COST + ' + ' + TELECOM_COST, DAILY_COST + TELECOM_COST],
      ['社交', p.social + ' 元/月', p.social]
    ];
    list.innerHTML = rows.map(function (r) {
      return '<div class="rel-row"><span>' + r[0] + ' · ' + r[1] + '</span><b>' + fmtMoney(r[2]) + '</b></div>';
    }).join('') +
      '<div class="rel-row"><span>合计（每月会有 ±8% 波动）</span><b>' + fmtMoney(profileFixed()) + '</b></div>';
  }

  function renderPockets() {
    var segs = { money: $('#pocketMoney'), skill: $('#pocketSkill'), memory: $('#pocketMemory'), relation: $('#pocketRelation'), freedom: $('#pocketFreedom') };
    var maxPocket = Math.max(nearPocketTotal(), 1);
    POCKETS.forEach(function (k) {
      var seg = segs[k];
      if (!seg) return;
      seg.setAttribute('data-name', POCKET_NAMES[k]);
      seg.style.width = (state.near[k] / maxPocket * 100) + '%';
    });

    var list = $('#pocketList');
    list.innerHTML = '';
    POCKETS.forEach(function (k) {
      var row = document.createElement('div');
      row.className = 'pocket-row';
      var note = POCKET_NOTES[k];
      row.innerHTML = '<span><span class="p-dot" style="background:' + POCKET_COLORS[k] + '"></span>' +
        '<span class="p-name">' + POCKET_NAMES[k] + '</span> <span class="p-note">' + note + '</span></span>' +
        '<span class="p-value">' + fmtMoney(state.near[k]) + '</span>';
      list.appendChild(row);
    });
  }

  /** 本月账本：收入、支出、决策带来的变化。 */
  function renderMonthLog(month) {
    var wrap = $('#monthLogWrap');
    var body = $('#monthLog');
    var parts = monthParts(month);
    var events = state.near.events.filter(function (e) { return e.y === parts.year && e.m === parts.month; });
    var decided = state.near.decisions[month];
    var lines = [];

    if (events.length === 0 && !(decided && decided.plan)) {
      wrap.hidden = true;
      return;
    }
    wrap.hidden = false;

    if (decided && decided.plan) {
      POCKETS.forEach(function (k) {
        var v = decided.plan[k] || 0;
        if (v > 0) lines.push('<div class="log-line"><span>' + POCKET_ICONS[k] + ' 放入' + POCKET_NAMES[k] + '</span><b>−' + fmtMoney(v) + '</b></div>');
      });
    }
    events.forEach(function (e) {
      var cls = e.accident ? ' accident' : (e.amt < 0 ? ' spend' : ' gain');
      var sign = e.amt > 0 ? '+' : (e.amt < 0 ? '−' : '');
      var amtText = e.amt === 0 ? '放弃' : sign + fmtMoney(Math.abs(e.amt));
      lines.push('<div class="log-line' + cls + '"><span>' + e.t + ' <small>' + e.note + '</small></span><b>' + amtText + '</b></div>');
    });
    body.innerHTML = lines.join('') || '<div class="log-line"><span>这个月没有特别的事</span><b>—</b></div>';
  }

  var POCKET_ICONS = { money: '存', skill: '学', memory: '历', relation: '人', freedom: '备' };
  var POCKET_NOTES = {
    money: '存下来的钱',
    skill: '书 / 课 / 证 / 考研',
    memory: '旅行 / 演唱会 / 经历',
    relation: '请客 / 家人 / 朋友',
    freedom: '应急备用金'
  };

  /** 玩家点了某个分配选项：把钱放进对应口袋。 */
  /** 玩家自己分配：plan 里各口袋金额之和 ≤ 当月可分配。 */
  function decidePlan(plan) {
    var month = state.slider;
    var free = monthFreeMoney(month);
    if (free <= 0) return;
    var clean = {};
    var total = 0;
    POCKETS.forEach(function (k) {
      var v = Math.max(0, Math.min(free, Math.round((plan && plan[k] || 0) / 10) * 10));
      if (v > 0) { clean[k] = v; total += v; }
    });
    if (total > free) {
      var scale = free / total;
      total = 0;
      POCKETS.forEach(function (k) {
        if (clean[k]) { clean[k] = Math.floor(clean[k] * scale / 10) * 10; total += clean[k]; }
      });
    }
    var d = state.near.decisions[month] || {};
    d.plan = clean;
    state.near.decisions[month] = d;
    runNearTo(month);
    renderNear();
    maybeAdvance();
  }


  function decidePocket(key) {
    var month = state.slider;
    var free = monthFreeMoney(month);
    if (free <= 0) return;
    var plan = {};
    plan[key] = free;
    // 合并而不是覆盖：别把这个月已经做过的换挡/事件选择冲掉
    var d = state.near.decisions[month] || {};
    d.plan = plan;
    state.near.decisions[month] = d;
    runNearTo(month);
    renderNear();
    maybeAdvance();
  }

  /** 玩家做了一个事件选择。 */
  function decideEvent(key, extra) {
    var month = state.slider;
    var ev = eventFor(month);
    if (!ev) return;
    var __autoBorrow = extra && extra.autoBorrow;
    if (!(extra && extra.borrow)) {
      var __opt0 = (ev.options || []).filter(function (o) { return o.key === key; })[0];
      var __cost0 = eventCostFor(month, { eventChoice: key, companion: extra && extra.companion, basePrice: extra && extra.basePrice });
      if (!__cost0 && __opt0 && __opt0.cost) __cost0 = __opt0.cost;
      if (__cost0 > 0) {
        var __plan0 = planSpend(__cost0, __opt0 ? __opt0.pocket : null);
        if (__plan0.short > 0) {
          if (__autoBorrow) {
            extra = { companion: extra && extra.companion, basePrice: extra && extra.basePrice, borrow: __autoBorrow };
          } else {
            askBorrow(__plan0, function (src) {
              if (src === 'cancel') return;
              decideEvent(key, { companion: extra && extra.companion, basePrice: extra && extra.basePrice, borrow: src });
            });
            return;
          }
        }
      }
    }

    var __before = moneySnapshot();
    var d = state.near.decisions[month] || {};
    d.eventChoice = key;
    if (extra && extra.borrow) d.borrow = extra.borrow; else if (d.borrow) delete d.borrow;
    if (extra && extra.companion) d.companion = extra.companion;
    if (extra && extra.basePrice) d.basePrice = extra.basePrice;
    state.near.decisions[month] = d;
    runNearTo(month);
    renderNear();
    // 抢票失败时还要继续选（找黄牛 / 算了），不自动推进
    var opt = (ev.options || []).filter(function (o) { return o.key === key; })[0];
    if (ev.key === 'concert' && opt && opt.win === false) return;
    var __opt = (ev.options || []).filter(function (o) { return o.key === key; })[0];
    showEcho('你选了「' + ((__opt && __opt.label) || key) + '」' + ((__opt && __opt.win === false) ? ' · ' + (__opt.failText || '没接上') : ''), __before, moneySnapshot(), month);
    renderEcho();
    sfx(__opt && __opt.cost > 0 ? 'spend' : 'pick');
    maybeAdvance();
    fastAfterChoice();
  }

  /** 回应意外卡（第二幕）。 */
  function decideAccident(key) {
    var month = state.slider;
    var acc = accidentFor(month);
    if (!acc) return;
    var __beforeA = moneySnapshot();
    var d = state.near.decisions[month] || {};
    d.accidentChoice = key;
    state.near.decisions[month] = d;
    runNearTo(month);
    renderNear();
    var __accOpt = (acc.options || []).filter(function (o) { return o.key === key; })[0];
    showEcho('意外：' + ((__accOpt && __accOpt.label) || key), __beforeA, moneySnapshot(), month);
    renderEcho();
    sfx('accident');
    maybeAdvance();
    fastAfterChoice();
  }

  /** 回答换挡提示：降档 / 不降。 */
  function answerGear(choice) {
    var month = state.slider;
    var d = state.near.decisions[month] || {};
    d.gearChoice = choice;
    state.near.decisions[month] = d;
    runNearTo(month);
    renderNear();
    maybeAdvance();
  }

  /** 当前选择的同行者（旅行用）。 */
  var travelCompanion = 'solo';

  function setCompanion(key) {
    travelCompanion = key;
    var row = document.querySelectorAll('.comp-row .comp-chip');
    for (var i = 0; i < row.length; i++) {
      row[i].classList.toggle('is-on', row[i].getAttribute('data-comp') === key);
  // 即时换算：把可见的暑期选项小字按同行者系数重算（结算用同一系数）
  var __ev = eventFor(state.slider);
  if (__ev && __ev.companions) {
    var __comp = __ev.companions.filter(function (c) { return c.key === key; })[0] || { factor: 1 };
    Array.prototype.forEach.call(document.querySelectorAll('#specialBody [data-ev]'), function (btn) {
      var kk = btn.getAttribute('data-ev');
      var oo = (__ev.options || []).filter(function (x) { return x.key === kk; })[0];
      if (!oo || !oo.cost) return;
      var sm = btn.querySelector('small');
      if (sm) sm.textContent = oo.sub.replace(fmtMoney(oo.cost), fmtMoney(Math.round(oo.cost * __comp.factor / 10) * 10));
    });
  }
    }
  }

  /** 下一个月。 */
  function nextMonth() {
    sfx('page');
    // 离开第一个月时，把它存下的钱记成基准
    if (state.slider === 0 && typeof state.near.baseline !== 'number') {
      state.near.baseline = monthFreeMoney(0);
    }
    if (state.slider >= NEAR_MONTHS - 1) {
      go('replay');
      return;
    }
    state.slider = state.slider + 1;
    $('#timeSlider').value = state.slider;
    // 大一逐月教学结束：进入第 2 学年时自动切到「学年模式」
    if (state.slider >= 12 && state.slider % 12 === 0 && state.pace === 'monthly') {
      state.pace = 'yearly';
    }
    renderNear();
  }

  /** 重来这一个月。 */
  function resetMonth() {
    // 学年模式：重来这一年（清掉方案和本年自动记录）
    if (state.pace === 'yearly') {
      var y = yearIndex(state.slider);
      delete state.near.plans[y];
      for (var m = y * 12; m <= Math.min(NEAR_MONTHS - 1, y * 12 + 11); m++) {
        delete state.near.decisions[m];
      }
      state.slider = y * 12;
    } else {
      delete state.near.decisions[state.slider];
    }
    runNearTo(state.slider);
    renderNear();
  }

  function narrationNear(month, ev) {
    var d = state.near.decisions[month];
    if (d && d.plan) {
      var picked = Object.keys(d.plan).filter(function (k) { return d.plan[k] > 0; });
      if (picked.length) {
        return '你把这笔钱放进了' + picked.map(function (k) { return POCKET_NAMES[k]; }).join('、') +
          '。第 ' + (month + 1) + ' 个月，就这样过去了。';
      }
    }
    if (ev && ev.gain) return ev.title + '：' + ev.text;
    if (ev) return ev.title + '。' + ev.text;
    if (month === 0) return '毕业前还有 ' + NEAR_MONTHS + ' 个月。每一个月，你都要决定一次。';
    return '第 ' + (month + 1) + ' 个月。这个月没什么特别的事，日子照样过。';
  }

  function narrationFar(y, actual, ideal) {
    if (y === 0) return '三十年后，三条线从这里出发。';
    if (y < 5) return '第 ' + y + ' 年。三条线还靠在一起。';
    if (y < 10) return '第 ' + y + ' 年。实际开始跟不上理想——这就是人性税。';
    if (y < 18) return '第 ' + y + ' 年。差距像滚雪球一样滚大。';
    return '第 ' + y + ' 年。实际：' + fmtMoney(actual) + '，理想：' + fmtMoney(ideal) + '。差的那部分，是你中途松手的日子。';
  }

  function disclaimerText() {
    if (state.timelineMode === 'near') {
      return '价格均为真实口径：高铁二等座按 12306（南京南→成都东 679 元、→西安 550 元、→扬州 70 元），景区学生票按官方（熊猫基地 27、兵马俑 60、瘦西湖 50），四六级 30 元、考研报名 120 元（江苏）。意外按真实概率掷骰。';
    }
    return '长期按年化 ' + rateLabel() + ' 计算；「理想」假设你一直坚持，「实际」假设你中途松手（人性税）。8% 是长期股票指数的历史假设，不是承诺。';
  }

  /* 播放 */
  var playRaf = 0;

  function setPlayLabel(playing) {
    $('#playBtn').textContent = playing ? '⏸ 暂停' : '▶ 让它自己走';
  }

  function togglePlay() {
    // 近期模式：不是"播放"，而是快进——没决定的月份全部按「存起来」自动处理
    if (state.timelineMode === 'near') {
      for (var m = 0; m < NEAR_MONTHS; m++) {
        if (!monthDecided(m) && monthFreeMoney(m) > 0) {
          state.near.decisions[m] = Object.assign({}, state.near.decisions[m] || {}, { plan: { money: monthFreeMoney(m) } });
        }
      }
      state.slider = NEAR_MONTHS - 1;
      runNearTo(state.slider);
      go('replay');
      return;
    }

    var slider = $('#timeSlider');
    if (playRaf) {
      cancelAnimationFrame(playRaf);
      playRaf = 0;
      setPlayLabel(false);
      return;
    }
    var max = FAR_YEARS;
    var from = state.slider >= max - 1 ? 0 : state.slider;
    var started = 0;
    var duration = 8000;
    setPlayLabel(true);
    var step = function (now) {
      if (!started) started = now;
      var k = Math.min(1, (now - started) / duration);
      var eased = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      state.slider = Math.round(from + (max - from) * eased);
      slider.value = state.slider;
      sync();
      if (k < 1) {
        playRaf = requestAnimationFrame(step);
      } else {
        playRaf = 0;
        setPlayLabel(false);
      }
    };
    playRaf = requestAnimationFrame(step);
  }

  /* 重掷意外 */
  function rerollAccident() {
    if (state.timelineMode !== 'near') return;
    state.slider = Math.max(0, state.slider - 12);
    sync();
  }

  /* ---------- 回放：七年快放 ---------- */

  var recapTimer = 0;

  /** 把七年里值得回看的事整理成一串条目。 */
  function buildRecapItems() {
    var items = [];
    for (var y = 1; y <= 7; y++) {
      items.push({ kind: 'year', year: y });
      var picked = [];
      var seen = {};
      state.near.events.forEach(function (e) {
        if (e.y !== y) return;
        var kind = null;
        if (e.special === 'romance') kind = 'romance';
        else if (typeof e.t === 'string' && e.t.indexOf('去了') === 0) kind = 'trip';
        else if (e.accident) kind = 'accident';
        else if (e.special && e.chosen === true) kind = 'spend';
        else if (e.special && e.chosen === false) kind = 'skip';
        if (!kind) return;
        var key = kind + ':' + e.t;
        if (seen[key]) return;
        seen[key] = 1;
        picked.push({ kind: kind, text: e.t, amt: e.amt, note: e.note });
      });
      picked.slice(0, 3).forEach(function (p) { items.push(p); });
    }
    return items;
  }

  /** 播放回放；结束或跳过后进入反转幕。 */
  function playRecap() {
    clearInterval(recapTimer);
    var items = buildRecapItems();
    var feed = $('#recapFeed');
    feed.innerHTML = '';
    $('#recapBar').style.width = '0%';
    $('#recapYear').textContent = '第 1 年';
    $('#recapTotal').textContent = '0';

    var finalTotal = nearPocketTotal();
    var idx = 0;
    var tick = function () {
      if (idx >= items.length) {
        clearInterval(recapTimer);
        recapTimer = setTimeout(function () { go('reveal'); }, 900);
        return;
      }
      var item = items[idx];
      if (item.kind === 'year') {
        $('#recapYear').textContent = '第 ' + item.year + ' 年';
      } else {
        var row = document.createElement('div');
        row.className = 'recap-item ' + item.kind;
        var icon = item.kind === 'trip' ? '行'
          : item.kind === 'accident' ? '⚠️'
            : item.kind === 'romance' ? '心'
              : item.kind === 'skip' ? '舍' : '择';
        var label = item.kind === 'skip' ? item.text + '（你放弃了）' : item.text;
        var amt = item.amt ? (item.amt > 0 ? '+' : '−') + fmtMoney(Math.abs(item.amt)) : '';
        row.innerHTML = '<span>' + icon + ' ' + label + '</span><span class="r-amt">' + amt + '</span>';
        feed.appendChild(row);
        // 只保留最近 5 条，旧的变淡
        var rows = feed.querySelectorAll('.recap-item');
        for (var i = 0; i < rows.length; i++) {
          rows[i].classList.toggle('dim', i < rows.length - 3);
        }
        if (rows.length > 6) rows[0].remove();
      }
      idx++;
      $('#recapBar').style.width = Math.round(idx / items.length * 100) + '%';
      $('#recapTotal').textContent = fmtMoney(finalTotal * idx / items.length);
    };
    tick();
    recapTimer = setInterval(tick, 420);
  }

  function skipRecap() {
    clearInterval(recapTimer);
    recapTimer = 0;
    go('reveal');
  }

  /* ---------- 星图 ---------- */

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var starCache = null;
  var STAR_ARMS = 3;
  var STAR_TURNS = 3.2;

  function buildStars(width, height) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var canvas = document.createElement('canvas');
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var cx = width / 2;
    var cy = height / 2;
    var reach = Math.min(width, height) * 0.46;
    var rnd = mulberry32(20261027);
    var COUNT = DAYS_FAR; // 10950 天

    var glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, reach * 0.9);
    glow.addColorStop(0, 'rgba(255, 220, 160, .30)');
    glow.addColorStop(0.4, 'rgba(228, 160, 86, .10)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    var buckets = [[], [], [], [], []];
    for (var i = 0; i < COUNT; i++) {
      var arm = i % STAR_ARMS;
      var t = Math.pow((i / COUNT), 0.72);
      var radius = t * reach;
      var spread = 0.05 + 0.13 * t;
      var angle = t * STAR_TURNS * Math.PI * 2 + arm * (Math.PI * 2 / STAR_ARMS) + (rnd() - 0.5) * spread;
      var jitter = (rnd() - 0.5) * spread * reach * 0.55;

      var x = cx + Math.cos(angle) * (radius + jitter);
      var y = cy + Math.sin(angle) * (radius + jitter) * 0.8;

      var bucket = Math.min(4, Math.floor(Math.pow(rnd(), 0.55) * 5));
      buckets[bucket].push(x, y);
    }

    var alphas = [0.14, 0.26, 0.42, 0.64, 0.95];
    for (var b = 0; b < buckets.length; b++) {
      var coords = buckets[b];
      ctx.fillStyle = 'rgba(255, 208, 145, ' + alphas[b] + ')';
      for (var j = 0; j < coords.length; j += 2) {
        ctx.fillRect(coords[j], coords[j + 1], b === 4 ? 1.5 : 1.1, b === 4 ? 1.5 : 1.1);
      }
    }

    return { canvas: canvas, width: width, height: height, dpr: dpr, cx: cx, cy: cy, reach: reach };
  }

  function armPoint(u, cx, cy, reach) {
    var r = Math.pow(u, 0.82) * reach;
    var a = u * STAR_TURNS * Math.PI * 2;
    return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * 0.8 };
  }

  function drawStars() {
    var canvas = $('#stars');
    var width = canvas.clientWidth || 420;
    var height = 300;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    if (!starCache || starCache.width !== width) {
      starCache = buildStars(width, height);
    }
    var ctx = canvas.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(starCache.canvas, 0, 0);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var cx = starCache.cx;
    var cy = starCache.cy;
    var reach = starCache.reach;
    var from = 0.015;
    var to = 0.93;
    var steps = 64;

    var paint = function (headU) {
      var curve = [];
      for (var s = 0; s <= steps; s++) {
        var u = from + (headU - from) * (s / steps);
        curve.push(armPoint(u, cx, cy, reach));
      }

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(curve[0].x, curve[0].y);
      for (var p = 1; p < curve.length; p++) ctx.lineTo(curve[p].x, curve[p].y);
      ctx.strokeStyle = 'rgba(24, 18, 14, .92)';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 236, 200, .98)';
      ctx.lineWidth = 1.8;
      ctx.shadowColor = 'rgba(255, 186, 96, .95)';
      ctx.shadowBlur = 12;
      ctx.stroke();
      ctx.restore();

      var head = curve[curve.length - 1];
      ctx.save();
      ctx.beginPath();
      ctx.arc(head.x, head.y, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = '#ffeccb';
      ctx.shadowColor = '#ffbe6a';
      ctx.shadowBlur = 16;
      ctx.fill();
      ctx.restore();
    };

    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      paint(to);
      return;
    }

    var started = 0;
    var duration = 1500;
    var frame = function (now) {
      if (!started) started = now;
      var k = Math.min(1, (now - started) / duration);
      var eased = 1 - Math.pow(1 - k, 3);
      paint(from + (to - from) * eased);
      if (k < 1) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  /* ---------- 结局三线 ---------- */

  /* ---------- 结局接入状态：七年之后你成了谁 ---------- */

  /**
   * 根据最后的状态层 + 意外标记，算出"人生走向"。
   * 这是让前面 84 次选择真正有意义的地方：钱只是结果之一，状态决定你去哪。
   */
  function lifePathBase() {
    var s = state.near.stats || blankStats();
    var n = state.near;
    var flags = n.flags || {};
    var total = nearPocketTotal();
    var friends = n.relations || {};
    var bestFriend = Object.keys(friends).sort(function (x, y) { return friends[y] - friends[x]; })[0];
    var relTotal = relTotalOf(friends);
    var romance = n.romance;
    var ag = n.afterGrad || null;
    var __gc0 = flags.gradChoice || '';

    var ENDING_IDS = {


      '延期毕业': 'delay', '身体先亮了红灯': 'body-red', '两个人一起往上走': 'both-up',


      '保研（带着人脉）': 'baoyan-rel', '保研': 'baoyan', '考研上岸': 'kaoyan', '六级这一关': 'cet-block',


      '两个人一起走': 'together', '先异地试试': 'longdist', '谈过，但没走到最后': 'ended',


      '一直在路上': 'ontheroad', '直接工作': 'work', '带着第一桶金': 'firstpot',


      '人脉很厚': 'network', '一个人也很好': 'single-near', '独行的七年': 'single',


      '普通地毕业': 'normal'


    };


    function pick(tag, title, text, later) {


      return { tag: tag, title: title, text: text, later: later, id: ENDING_IDS[tag] || 'normal' };
    }

    // 硬约束优先：健康和延期是"现实先落下来"的那两件事
    if (flags.delay) {
      return pick('延期毕业',
        '你比同届晚了半年才拿到毕业证',
        '那门课一直拖着没修。七年的账本最后少了一个月，但账面上看不出来。',
        '十年后：你比同届晚半年入职，起点低了一级，花了三年才追上。');
    }
    if (s.body <= 2) {
      return pick('身体先亮了红灯',
        '你在毕业前住了一次院',
        '那些通宵、那些硬扛，最后都记在了体检报告上。钱还在，身体先欠了账。',
        '十年后：你把"早睡"写进了日程表，体检报告成了你每年最紧张的一张纸。');
    }

    // 明确的毕业恋爱抉择优先：选“分手吧”就不再被学业/去向结局覆盖
    if (__gc0 === 'end') {
      return pick('谈过，但没走到最后', '你在大学里爱过一个人',
        '（' + ((romance && romance.name) || '那个人') + '）毕业那天，你们把话说开了，也把路分开了。',
        '十年后：你偶尔还会想起那几年。后来的感情里，你学会了先说清楚要什么。');
    }

    // 恋爱与学业同时在线：一条合并的结局
    if (romance && romance.stage === 'dating' && romance.love >= 7 && s.study >= 6.5) {
      return pick('两个人一起往上走',
        '你们把两件事都办成了',
        '（' + (romance.name || '那个人') + '）一个考研、一个工作，最后把落脚点选在了同一座城市。',
        '十年后：你们在一间不大的出租屋里回过头看，那几年最紧的时候，也是最好过的时候。');
    }

    // 学业高 + 社交不差：读书这条路走得最顺（只有去向允许读书时才走学术结局：工作/备考不产出保研；选了恋爱毕业抉择也交给恋爱线）
    var __academic = (ag !== 'work' && ag !== 'exam') && !__gc0;
    if (__academic && s.study >= 8.5 && s.social >= 6 && flags.cet6) {
      return pick('保研（带着人脉）',
        '你保研去了另一座城市，导师是朋友介绍的',
        '成绩一直排在前头，关系也没落下。有人替你说了那句话。',
        '十年后：你留在了那座城市，' + genderWord('师兄', '师姐') + '成了合伙人，你们一起开了间小公司。');
    }
    // 学业够，但卡在六级——这是现实里最常见的一种"差一点"
    if (__academic && s.study >= 7.5 && !flags.cet6) {
      return pick('六级这一关',
        '你的成绩够保研，但六级没过',
        '排名在前，老师也愿意要你。最后卡在一条 425 的线上。',
        '十年后：你偶尔还会想起那次考试。后来你花了很多时间补英语，也算补上了。');
    }
    if (__academic && s.study >= 8 && flags.cet6) {
      return pick('保研',
        '你去了另一座城市读研',
        '成绩一直排在前面。毕业那天，导师问你愿不愿意直博，你想了想，说再读三年吧。',
        '十年后：你在实验室里带自己的学生，偶尔想起当年那 84 次选择。');
    }
    if (__academic && s.study >= 6.5) {
      return pick('考研上岸',
        '你把那半年交给了图书馆',
        '初试过了，复试也过了。录取通知来的时候，你在出租屋里自己煮了碗面。',
        '十年后：你在一线城市做着不算热爱但很稳定的工作，每年回一次南京。');
    }

    // 读研 / 二战：去向是“读研/备考”但学术条件没够时，仍给一个与去向一致的结局
    if (ag === 'grad' && !__gc0) {
      return pick('考研上岸', '你去了另一座城市读研',
        '分数不算拔尖，调剂系统开的那晚你守到两点。',
        '十年后：你在那座城市留了下来，偶尔回南京。');
    }
    if (ag === 'exam' && s.study >= 6.5 && !__gc0) {
      return pick('考研上岸', '第二年，你上岸了',
        '书还是那几本，人比去年安静。录取通知来的时候，你正在兼职的店里。',
        '十年后：你比同届晚了一年入职，但更清楚自己要什么。');
    }

    // 恋爱线收束
    // 恋爱线：在一起 / 谈过但分开
    var nearMisses = (n.romanceLog || []).filter(function (x) { return x.kind === 'near'; }).length;
    if ((!romance || (romance && romance.stage === 'ended')) && flags.noRomance) {
      var __hadEx = !!(romance && romance.stage === 'ended');
      return pick('独行的七年', __hadEx ? '后来你选择了一个人' : '你选择了不谈恋爱',
        __hadEx ? '你谈过一次，后来发现一个人更自在。不是失败，是选择。' : '不是没人追，也不是错过——是你把时间留给了自己，把日子过成了自己的。',
        '十年后：你不觉得少了什么。');
    }

    // 中途分手（love-distance / money-break）也收束到“谈过，但没走到最后”；毕业抉择的分手在上面已提前返回
    if (romance && romance.stage === 'ended' && !flags.noRomance) {
      return pick('谈过，但没走到最后', '你在大学里爱过一个人',
        '（' + (romance.name || '那个人') + '）后来的路，你们没有一起走。',
        '十年后：你偶尔还会想起那几年。后来的感情里，你学会了先说清楚要什么。');
    }

    if (romance && romance.stage === 'dating') {
      var nm = romance.name || '那个人';
      var __gc = flags.gradChoice || '';
      var __fc = flags.futureChoice || '';
      if (__gc === 'end') {
        return pick('谈过，但没走到最后', '你在大学里爱过一个人',
          '（' + nm + '）毕业那天，你们把话说开了，也把路分开了。',
          '十年后：你偶尔还会想起那几年。后来的感情里，你学会了先说清楚要什么。');
      }
      var __together;
      if (__gc === 'together') __together = true;
      else if (__gc === 'longdist') __together = false;
      else if (__fc) __together = (__fc === 'stay' || __fc === 'follow');
      else __together = romance.love >= 6;
      if (__together) {
        return pick('两个人一起走', '毕业时你们决定去同一座城市',
          '（' + nm + '）' + (__fc === 'follow' ? '你跟着 TA 去了那座城市。' : '你们算了一晚上房租和通勤，最后选了一个中间点。'),
          '十年后：你们还在那座城市，房东换了三个，家没换。');
      }
      return pick('先异地试试', '你们没分手，只是先去了不同的城市',
        '（' + nm + '）' + (__fc === 'home' ? '你们各回了各家，说好每周视频。' : (__fc === 'gap' ? '你们说好先各自缓一年，再谈以后。' : '你们约定每周视频一次，谁也没提"以后"。')),
        '十年后：那段异地撑了两年。你们最后没在一起，但都记得那些夜里的话。');
    }
    if (romance && romance.stage === 'ended') {
      return pick('谈过，但没走到最后',
        '你在大学里爱过一个人',
        '（' + (romance.name || '那个人') + '）分开那天你照常去上了晚课，只是没听进去。',
        '十年后：你偶尔还会想起那几年。后来的感情里，你学会了先说清楚要什么。');
    }

    // 经历极厚：走出去的那条路
    if (s.exp >= 8) {
      return pick('一直在路上',
        '你没急着安定下来',
        '简历上写满了去过的地方和做过的事。有人问你为什么不找份稳定的工作。',
        '十年后：你靠写东西和接项目活着，收入不稳，但从没后悔过。');
    }
    if (s.exp >= 7) {
      return pick('直接工作',
        '你没再读书，直接进了社会',
        '简历上写满了去过的地方、做过的事。面试官说，你比同龄人更知道钱难挣。',
        '十年后：你在一家公司做到了中层，出差时会特意多留半天走走。');
    }

    // 钱与关系：两条容易被忽略的路
    if (total >= 40000) {
      return pick('带着第一桶金',
        '毕业时你手上有一笔钱',
        '不多，但那是七年里一个月一个月攒下来的。你决定先不动它。',
        '十年后：那笔钱变成了首付的一部分。你偶尔会想，如果当年多花一点会怎样。');
    }
    if (s.social >= 8) {
      return pick('人脉很厚',
        '毕业时有一群人送你',
        '你不太会存钱，但谁有事都会想到你。很多年后你才发现，这也是一种资产。',
        '十年后：你换了三份工作，两份是朋友介绍的。');
    }

    // 单身：不是缺失，是另一种过法
    if (!romance && nearMisses > 0) {
      return pick('一个人也很好',
        '有人走近过，你没让那一步发生',
        '你数得出来那几次：' + nearMisses + ' 次话到嘴边又咽回去。你并不后悔，只是偶尔会想"如果当时"。',
        '十年后：你把那几年过得很扎实。再想起那些人时，心里是平的。');
    }
    if (!romance && (s.exp >= 6 || relTotal >= 5)) {
      return pick('独行的七年',
        '你没谈恋爱，但七年没白过',
        '你把时间给了自己、给了朋友、给了外面那些地方。',
        '十年后：回想起来，你不觉得少了什么。');
    }

    // 去向兜底：工作 / 备考不能被归成“普通毕业”或学术结局
    if (ag === 'work') {
      return pick('直接工作', '毕业第二天，你就去上班了',
        '没有间隔年，也没有再考一次。第一份工资到账那天，你请自己吃了顿好的。',
        '十年后：你还在这个行业，换过两座城市。');
    }
    if (ag === 'exam') {
      return pick('直接工作', '考了一年，最后还是先去上班了',
        '书收进了纸箱。简历上多了一年空白，你学会了在面试里解释它。',
        '十年后：你偶尔还会想起那间自习室。');
    }

    return pick('普通地毕业',
      '你和大多数同学一样，按时毕业',
      '没有特别高的成绩，也没有特别糟的运气。这已经比很多人好。',
      '十年后：你有了一份普通的工作、一间租来的房子，和几个还能约出来的朋友。');
  }

  /** 关系副线：无论主结局是什么，都补一行"关系怎样了"。 */
  /** 朋友副线：关系现在怎样（还联系 / 欠人情 / 淡了）。 */
  function friendEpilogueText() {
    var n = state.near;
    var fr = n.friends || {};
    var ids = Object.keys(fr);
    if (!ids.length) return '';
    var parts = ids.map(function (id) {
      var f = fr[id];
      var gap = f.lastAt ? (state.slider - f.lastAt) : 99;
      var owed = (n.favors || []).some(function (x) { return x.owed && x.from === id; });
      var st = owed ? '还欠一个人情' : (gap >= 4 ? '很久没联系了' : (gap >= 2 ? '最近没怎么联系' : '还常联系'));
      return f.name + '（' + st + '）';
    });
    return '朋友：' + parts.join('、') + '。';
  }

  function romanceEpilogueText() {
    var r = state.near.romance;
    if (!r) {
      if (state.near.flags && state.near.flags.noRomance) return '关系：你选择了不谈恋爱，一个人走过了这七年。';
      var near = (state.near.romanceLog || []).filter(function (x) { return x.kind === 'near'; }).length;
      return '关系：这七年你一个人走过' + (near > 0 ? '，有几次差一点。' : '。');
    }
    if (r.stage === 'dating') {
      return '关系：还和' + r.name + '在一起。' + (gapLevel() === 2 ? '你们对钱，还需要谈谈。' : (gapLevel() === 1 ? '你们对钱，有些分歧，还在磨合。' : '你们对钱，算合得来。'));
    }
    if (r.stage === 'crush') return '关系：和' + r.name + '差一点，最后没说出口。';
    return '关系：和' + (r.name || 'TA') + '分开了。';
  }
  /** 恋爱花销的机会成本：按 8% 复利 30 年。 */
  function loveOpportunityText() {
    var ls = state.near.loveSpent || 0;
    if (ls <= 0) return '';
    var fut = Math.round(ls * Math.pow(1.08, 30));
    return '这七年为恋爱花掉 ' + fmtMoney(ls) + '；按 8% 复利 30 年 ≈ ' + fmtMoney(fut) + '。';
  }

  /** v101：结局“档案”行：把学校/专业/年级写进结局，兑现身份承诺（不改变 84 月长度）。 */
  var MAJOR_LABELS = { stem: '理工', econ: '经管', human: '文史', med: '医药', art: '艺术' };
  function schoolLabel() {
    var sc = state.school;
    return sc === 'seu' ? '东南大学' : (sc === 'nj' ? '南京其他高校' : (sc === 'other' ? '其他城市' : '—'));
  }
  function majorLabel() { return MAJOR_LABELS[state.major] || '其他专业'; }
  function gradeLabel() { return (GRADES[state.grade] && GRADES[state.grade].label) || '大一'; }
  /** v102：档案写“起点…（入学）→ 毕业后第三年”，不再把开学年级当成毕业时的身份；其他城市不再写成南京。 */
  function __identityArchText() {
    return '档案：' + schoolLabel() + ' · ' + majorLabel() + ' · 起点' + gradeLabel() + '（入学）→ 毕业后第三年。';
  }

  function lifePath() {
    var p = lifePathBase();
    var base = p.later || '';
    var arch = __identityArchText();
    var rom = romanceEpilogueText();
    var fr = friendEpilogueText();
    var lo = loveOpportunityText();
    p.sections = [];
    if (base) p.sections.push({ k: '十年后', v: base.replace(/^十年后：/, '') });
    if (arch) p.sections.push({ k: '档案', v: arch.replace(/^档案：/, '') });
    if (rom) p.sections.push({ k: '关系', v: rom.replace(/^关系：/, '') });
    if (fr) p.sections.push({ k: '朋友', v: fr.replace(/^朋友：/, '') });
    if (lo) p.sections.push({ k: '恋爱花销', v: lo });
    p.later = p.sections.map(function (x) { return x.v; }).join(' ');   // 兼容旧调用（视频/分享等）
    return p;
  }


  /** 挑战模式评分（100 分制）。 */
  function challengeScore() {
    var n = state.near;
    var s = n.stats || {};
    var parts = [];
    var total = 0;
    var eid = 'normal';
    try { eid = lifePathBase().id || 'normal'; } catch (e) {}
    var endingPts = 20;
    if (['both-up', 'firstpot', 'network', 'baoyan-rel'].indexOf(eid) >= 0) endingPts = 35;
    else if (['baoyan', 'kaoyan', 'together', 'work', 'ontheroad'].indexOf(eid) >= 0) endingPts = 28;
    else if (['ended', 'single', 'single-near'].indexOf(eid) >= 0) endingPts = 24;
    parts.push('结局 ' + endingPts);
    total += endingPts;
    var statsPts = Math.round(((s.study || 0) / 10) * 12.5 + ((s.body || 0) / 10) * 12.5);
    parts.push('学业/身体 ' + statsPts);
    total += statsPts;
    var __target = state.challenge === 'balance' ? 12000 : (state.challenge === 'poor' ? 8000 : 5000);
    var savePts = Math.min(20, Math.round((n.money || 0) / __target * 20));
    parts.push('存款 ' + savePts);
    total += savePts;
    var socPts = Math.round((((s.social || 0) + (s.exp || 0)) / 20) * 20);
    parts.push('社交/经历 ' + socPts);
    total += socPts;
    var debt = debtTotal();
    var debtPts = -Math.min(25, Math.round(debt / 100));
    parts.push('负债 ' + debtPts);
    total += debtPts;
    return { total: Math.max(0, Math.min(100, total)), parts: parts };
  }
  function renderChallengeResult() {
    var old = document.querySelector('#challengeResult');
    if (old) old.remove();
    if (!state.challenge || !CHALLENGES[state.challenge]) return;
    var host = document.querySelector('#lifeCard');
    if (!host || !host.parentNode) return;
    var sc = challengeScore();
    var div = document.createElement('div');
    div.id = 'challengeResult';
    div.className = 'challenge-result';
    div.innerHTML = '<b>挑战 · ' + CHALLENGES[state.challenge].name + '</b> · 得分 <b>' + sc.total + '</b> / 100<br><small>' + sc.parts.join(' · ') + '</small>';
    host.parentNode.insertBefore(div, host.nextSibling);
  }


  function renderEnding() {
    var seed = state.near.money;
    var actual = farLineActual();
    var ideal = farLineIdeal();
    var zero = farLineZero();
    $('#lineActual').textContent = fmtMoney(actual);
    $('#lineIdeal').textContent = fmtMoney(ideal);
    $('#lineZero').textContent = fmtMoney(zero);
    $('#lineActualNote').textContent = '按你实际攒下的 ' + fmtMoney(seed) + ' 复利 30 年';
    $('#lineIdealNote').textContent = '理想：全程坚持 + 之后继续存';
    $('#lineZeroNote').textContent = '一分没存';
    $('#taxLine').textContent = '「人性税」：理想与实际之差 = ' + fmtMoney(ideal - actual) +
      '。这三个人，都是你。';

    // 节奏统计：这几年里，有多少是自动跑的
    var st = paceStats();
    var totalDecided = st.auto + st.manual;
    if (totalDecided > 0) {
      var autoShare = Math.round(st.auto / totalDecided * 100);
      var yearsText = (st.auto / 12).toFixed(1);
      $('#paceLine').textContent = '七年里，你有 ' + st.auto + ' 个月是「按方案自动走的」' +
        '（约 ' + yearsText + ' 年，占 ' + autoShare + '%），' +
        st.manual + ' 个月是你亲手决定的。';
      $('#paceLine').hidden = false;
    } else {
      $('#paceLine').hidden = true;
    }
    if (state.fast && state.fast.on) {
      var __kn = state.fast.direct ? 0 : (state.fast.nodesSeen || state.fast.nodeNo || 0);
      $('#paceLine').textContent = state.fast.direct
        ? '七年里，84 个月都按「' + fastStrategyLabel(state.fast.strategy) + '」自动安排（测试直达）。'
        : '七年里，其余 ' + Math.max(0, NEAR_MONTHS - __kn) + ' 个月按「' + fastStrategyLabel(state.fast.strategy) + '」自动安排；' + __kn + ' 个关键节点由你亲手决定。';
      $('#paceLine').hidden = false;
    }
    var __fn0 = $('#fastNoteEnding');
    if (__fn0) {
      if (state.fast && state.fast.on) {
        __fn0.hidden = false;
        __fn0.textContent = state.fast.direct
          ? '快速体验版 · 测试直达：84 个月按「' + fastStrategyLabel(state.fast.strategy) + '」全自动跑完。'
          : '快速体验版 · 关键节点版：其余月份自动安排；结局、海报与 17 结局判定与完整版一致。';
      } else { __fn0.hidden = true; }
    }

    // 记录本局结局，解锁图鉴
    var __path = lifePath();
    state.near.currentEndingId = __path.id;
    unlockEnding(__path.id);

    // 情感年表：谈过的、差点谈的，都记下来
    var tl = $('#loveTimeline');
    if (tl) {
      var __log = state.near.romanceLog || [];
        var rows = __log.length <= 10 ? __log : __log.slice(0, 2).concat(__log.slice(-8));
      if (!rows.length) {
        tl.hidden = true;
      } else {
        tl.hidden = false;
        tl.innerHTML = '<p class="love-title">情感年表</p>' +
          rows.map(function (r) {
            var cls = r.kind === 'start' ? ' is-start' : (r.kind === 'end' ? ' is-end' : (r.kind === 'near' ? ' is-near' : ''));
            return '<div class="love-row' + cls + '">' +
              '<span class="love-when">第 ' + r.y + ' 年 ' + r.m + ' 月</span>' +
              '<span class="love-text">' + r.text + '</span></div>';
          }).join('');
      }
    }

    // v102：第一屏就给“你的结局”，可跳到人生走向卡（不再让人先看三笔钱）
    var __lead = $('#endingLead');
    if (__lead) {
      __lead.hidden = false;
      $('#endingLeadTag').textContent = __path.tag;
      $('#endingLeadTitle').textContent = '「' + __path.title + '」';
      var __jb = $('#endingJump');
      if (__jb) __jb.onclick = function () { var lc = $('#lifeCard'); if (lc && lc.scrollIntoView) lc.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
    }

    // 人生走向：状态层决定你成了谁
    var path = lifePath();
    var pathCard = $('#lifeCard');
    if (pathCard) {
      pathCard.hidden = false;
      $('#lifeTag').textContent = path.tag;
      $('#lifeTitle').textContent = path.title;
      $('#lifeText').textContent = path.text;
      renderChallengeResult();
      var laterEl = $('#lifeLater');
    if (laterEl) {
      if (path.sections && path.sections.length) {
        laterEl.innerHTML = path.sections.map(function (x) { return '<div class="later-row"><b class="later-k">' + x.k + '</b><span>' + x.v + '</span></div>'; }).join('');
        laterEl.hidden = false;
      } else {
        laterEl.textContent = path.later || '';
        laterEl.hidden = !path.later;
      }
    }
      var s2 = state.near.stats || blankStats();
      $('#lifeStats').textContent = '学业 ' + s2.study.toFixed(1) +
        ' · 社交 ' + s2.social.toFixed(1) +
        ' · 经历 ' + s2.exp.toFixed(1) +
        ' · 身体 ' + s2.body.toFixed(1);
    }
  
    renderCounterfactuals();
    sfx('end');
    checkAchievements();
  }

  /* ---------- 纪念海报 ---------- */

  var reportCanvas = null;
  var reportStoryCanvas = null;

  function wrapText(ctx, text, maxWidth) {
    var lines = [];
    var line = '';
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      if (ch === '\n') { lines.push(line); line = ''; continue; }
      var next = line + ch;
      var PUNCT = '。，、；：！？）」』】…,.!?;:)';   // v103：标点不另起一行
      if (line && ctx.measureText(next).width > maxWidth && PUNCT.indexOf(ch) < 0) {
        lines.push(line);
        line = ch;
      } else {
        line = next;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  function reportRows() {
    var rows = [];
    var school = SCHOOLS[state.school] ? SCHOOLS[state.school].label : '—';
    var grade = GRADES[state.grade] ? GRADES[state.grade].label : '—';
    rows.push(['身份', school + ' · ' + grade]);
    var __r = state.near.romance;
    var __rel = !__r ? (state.near.flags && state.near.flags.noRomance ? '一个人（自己选的）' : '一个人')
      : __r.stage === 'dating' ? '恋爱中（' + __r.name + '）'
      : __r.stage === 'ended' ? '谈过，后来分开' : '差一点（' + __r.name + '）';
    rows.push(['关系', __rel]);
    rows.push(['每月生活费', fmtMoney(state.budget) + ' / 月']);
    rows.push(['每天随手花掉', fmtMoney(state.amount)]);
    rows.push(['七年后五口袋合计', fmtMoney(nearPocketTotal())]);
    rows.push(['其中·钱袋', fmtMoney(state.near.money)]);
    rows.push(['其中·能力袋', fmtMoney(state.near.skill)]);
    rows.push(['其中·经历袋', fmtMoney(state.near.memory)]);
    rows.push(['三十年后·实际', fmtMoney(farLineActual())]);
    rows.push(['三十年后·理想', fmtMoney(farLineIdeal())]);
    return rows;
  }

  /** v102：海报记忆碎片（从本局真实记忆/事件里抽 3 条短句，不用空泛模板）。 */
  function posterFragments() {
    var n = state.near || {};
    var seen = {}, out = [];
    var src = [];
    (n.memories || []).forEach(function (m) { if (m && m.text && m.text.length <= 14) src.push(m.text); });
    (n.events || []).forEach(function (e) { if (e && e.t && e.t.length <= 14 && ['cet', 'gain', 'rent', 'save'].indexOf(e.special) < 0) src.push(e.t); });
    for (var i = src.length - 1; i >= 0 && out.length < 3; i--) {
      var t = String(src[i]).replace(/[。.]$/, '').trim();
      if (!t || seen[t]) continue;
      if (/^(英语四|四六级|体检|分期|生活费|固定支出|每天省)/.test(t)) continue;
      seen[t] = 1; out.push(t);
    }
    return out.reverse();
  }

  /** v102：海报插画母题——按结局家族画剪纸/几何风小画（本地绘制，不冒充 AI 生成图）。 */
  function drawPosterMotif(ctx, fam, cx, cy, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = 0.9;
    if (fam.key === 'study') {
      ctx.beginPath(); ctx.moveTo(-38, -8); ctx.lineTo(0, 4); ctx.lineTo(38, -8); ctx.lineTo(38, 24); ctx.lineTo(0, 36); ctx.lineTo(-38, 24); ctx.closePath(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(0, 36); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-26, 2); ctx.lineTo(-10, 7); ctx.moveTo(10, 7); ctx.lineTo(26, 2); ctx.stroke();
    } else if (fam.key === 'work') {
      ctx.strokeRect(-34, -4, 68, 42);
      ctx.beginPath(); ctx.moveTo(-12, -4); ctx.lineTo(-12, -18); ctx.lineTo(12, -18); ctx.lineTo(12, -4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-34, 14); ctx.lineTo(34, 14); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 14, 5, 0, Math.PI * 2); ctx.fill();
    } else if (fam.key === 'love') {
      ctx.beginPath(); ctx.arc(-14, 8, 25, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(14, 8, 25, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-8, -16); ctx.lineTo(-8, 34); ctx.stroke();
    } else if (fam.key === 'body') {
      ctx.beginPath(); ctx.moveTo(0, 32); ctx.bezierCurveTo(-46, 2, -34, -30, 0, -8); ctx.bezierCurveTo(34, -30, 46, 2, 0, 32); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-24, 6); ctx.lineTo(-10, 6); ctx.lineTo(-4, -6); ctx.lineTo(4, 16); ctx.lineTo(10, 6); ctx.lineTo(24, 6); ctx.stroke();
    } else if (fam.key === 'single') {
      ctx.strokeRect(-30, -26, 60, 56);
      ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(0, 30); ctx.moveTo(-30, 2); ctx.lineTo(30, 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(16, -12, 8, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.beginPath(); ctx.moveTo(-36, 6); ctx.lineTo(0, -26); ctx.lineTo(36, 6); ctx.stroke();
      ctx.strokeRect(-26, 6, 52, 34);
      ctx.beginPath(); ctx.moveTo(-8, 40); ctx.lineTo(-8, 20); ctx.lineTo(8, 20); ctx.lineTo(8, 40); ctx.stroke();
    }
    ctx.restore();
  }

  /* ---------- v103：AI 辅助预生成插画 & 候选金句（本地素材，不依赖运行时） ---------- */
  var AI_ART = {
    study: 'img/ai/study.png',
    work: 'img/ai/work.png',
    love: 'img/ai/love.png',
    body: 'img/ai/body.png',
    single: 'img/ai/single.png',
    normal: 'img/ai/normal.png'
  };
  var AI_ART_CACHE = {};
  function loadArtImage(key) {
    return new Promise(function (resolve) {
      if (AI_ART_CACHE[key]) { resolve(AI_ART_CACHE[key]); return; }
      var im = new Image();
      im.onload = function () { AI_ART_CACHE[key] = im; resolve(im); };
      im.onerror = function () { resolve(null); };
      im.src = AI_ART[key] || '';
    });
  }

  /** AI 预生成候选金句（每个结局家族 3 句，程序按结局 id + 每天金额稳定选一句；保底模板仍在 endingFamily.second）。 */
  var ENDING_QUOTES = {
    study: ['剩下的，时间替你翻成了下一页。', '剩下的，时间替你换了一张更长的书桌。', '书合上了，路还长。'],
    work: ['剩下的，时间替你换成了下一站。', '剩下的，时间替你换成了工牌和早班车。', '钱开始有了去处，人也是。'],
    love: ['剩下的，时间替你留成了两个人的账。', '剩下的，时间替你留了一盏两个人的灯。', '账一起算，日子也一起过。'],
    body: ['剩下的，时间先替你记在了身体上。', '剩下的，时间替你换成了早睡和体检单。', '慢一点，也是往前走。'],
    single: ['剩下的，时间替你留给了自己。', '剩下的，时间替你留成了一个人的房间。', '一个人的账，也算得清清楚楚。'],
    normal: ['剩下的，时间替你慢慢放好了。', '剩下的，时间替你折进了普通的一天。', '普通的日子，也是一笔一笔过出来的。']
  };

  /** 圆角矩形路径（兼容旧浏览器）。 */
  function rrPath(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  /** 以 cover 方式把插画裁进圆角框；失败时退回本地矢量母题。 */
  function drawArtFrame(ctx, img, fam, x, y, w, h, r, label) {
    ctx.save();
    rrPath(ctx, x, y, w, h, r);
    ctx.clip();
    if (img && img.width) {
      var ir = img.width / img.height, br = w / h;
      var sw, sh, sx, sy;
      if (ir > br) { sh = img.height; sw = sh * br; sx = (img.width - sw) / 2; sy = 0; }
      else { sw = img.width; sh = sw / br; sx = 0; sy = (img.height - sh) / 2; }
      ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
    } else {
      ctx.fillStyle = '#f3ead8'; ctx.fillRect(x, y, w, h);
      drawPosterMotif(ctx, fam, x + w / 2, y + h / 2, fam.color);
    }
    ctx.restore();
    ctx.strokeStyle = fam.color; ctx.lineWidth = 2; rrPath(ctx, x, y, w, h, r); ctx.stroke();
    if (label) {
      ctx.save();
      ctx.fillStyle = 'rgba(248,242,230,.92)';
      rrPath(ctx, x + 8, y + h - 30, w - 16, 22, 8); ctx.fill();
      ctx.fillStyle = fam.color; ctx.textAlign = 'center';
      var __f = ctx.font; ctx.font = '600 12px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(label, x + w / 2, y + h - 14);
      ctx.font = __f; ctx.textAlign = 'left';
      ctx.restore();
    }
  }

  function renderReport() {
    var path = lifePath();
    var fam = endingFamily(path.id);
    return loadArtImage(fam.key).then(function (art) {
      reportCanvas = drawReportCanvas(path, fam, art);
      reportStoryCanvas = drawStoryCanvas(path, fam, art);
      var img = $('#reportImg');
      img.src = reportCanvas.toDataURL('image/png');
      img.dataset.ready = '1';
      var sImg = $('#reportStoryImg');
      if (sImg) { sImg.src = reportStoryCanvas.toDataURL('image/png'); sImg.dataset.ready = '1'; }
      $('#reportLine').textContent = '一张拉页版画：你的结局、五口袋、三十年，和只属于这一局的话。手机竖版（9:16）已一并生成。';
      var __fr0 = $('#fastNoteReport');
      if (__fr0) {
        if (state.fast && state.fast.on) {
          __fr0.hidden = false;
          __fr0.textContent = state.fast.direct ? '快速体验版 · 测试直达 · 84 个月全自动' : '快速体验版 · 关键节点 ' + (state.fast.nodesSeen || state.fast.nodeNo || 0) + ' 个 · 倾向「' + fastStrategyLabel(state.fast.strategy) + '」';
        } else { __fr0.hidden = true; }
      }
      return true;
    });
  }

  /** v104 拉页版画 · 720×1080 主海报：满版插画 + 大标题 + 引号金句 + 堆叠条 + 三柱 + 票根 + 编者按 + 期号/印章。 */
function drawReportCanvas(path, fam, art) {
  var canvas = document.createElement('canvas');
  var W = 720, H = 1080;
  canvas.width = W; canvas.height = H;
  var ctx = canvas.getContext('2d');
  var C = { paper: '#f6efe2', paperHi: '#fbf7ee', ink: '#241f1b', soft: '#6b5f54', mute: '#8b7c68', terra: '#bf5a2c', line: '#dccbb2', jade: '#2f5d50', gold: '#c9a227', zero: '#d8cbb4' };
  var SANS = '"PingFang SC","Microsoft YaHei",sans-serif';
  var SERIF = '"Songti SC","STSong","SimSun",serif';
  var MONO = 'Georgia,"Times New Roman",serif';
  function font(weight, size, family) { ctx.font = (weight || 400) + ' ' + size + 'px ' + (family || SANS); }
  function fill(c) { ctx.fillStyle = c; }

  fill(C.paper); ctx.fillRect(0, 0, W, H);
  var rnd = mulberry32(77);
  fill('rgba(36,31,27,.05)');
  for (var i = 0; i < 1200; i++) { ctx.fillRect(Math.floor(rnd() * W), Math.floor(rnd() * H), 1.6, 1.6); }

  /* 满版插画 */
  var HERO = 430, SHEET = 350;
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, W, HERO); ctx.clip();
  if (art && art.width) {
    var ir = art.width / art.height, br = W / HERO, sw, sh, sx, sy;
    if (ir > br) { sh = art.height; sw = sh * br; sx = (art.width - sw) / 2; sy = 0; }
    else { sw = art.width; sh = sw / br; sx = 0; sy = (art.height - sh) / 2; }
    ctx.drawImage(art, sx, sy, sw, sh, 0, 0, W, HERO);
  } else {
    fill('#efe6d1'); ctx.fillRect(0, 0, W, HERO);
    drawPosterMotif(ctx, fam, W / 2, HERO / 2 + 10, fam.color);
  }
  fill('rgba(246,239,226,.10)'); ctx.fillRect(0, 0, W, HERO);
  var fade = ctx.createLinearGradient(0, HERO - 140, 0, HERO);
  fade.addColorStop(0, 'rgba(246,239,226,0)'); fade.addColorStop(1, 'rgba(246,239,226,.96)');
  fill(fade); ctx.fillRect(0, HERO - 140, W, 140);
  ctx.restore();

  /* 顶部标签（纸签） */
  function chip(x, y, w, h, r) { ctx.fillStyle = 'rgba(246,239,226,.93)'; rrPath(ctx, x, y, w, h, r || 2); ctx.fill(); }
  var brand = 'AI 创客大赛 · 数字交互类';
  font(500, 11.5, SANS);
  var bw = ctx.measureText(brand).width;
  chip(44, 30, bw + 22, 26);
  fill(C.ink); ctx.fillText(brand, 55, 47);
  var e1 = 'NO. 01 — 2026', e2 = 'THE SEVEN-YEAR LEDGER';
  font(400, 9.5, MONO); var ew = Math.max(ctx.measureText(e1).width, ctx.measureText(e2).width);
  var ex = W - 44 - ew - 22;
  chip(ex, 30, ew + 22, 40);
  fill(C.ink);
  ctx.fillText(e1, ex + 11, 45); ctx.fillText(e2, ex + 11, 60);
  /* 结局小标 */
  var et1 = '结局', et2 = fam.name + ' · ' + path.tag;
  font(500, 9.5, SANS); var w1 = ctx.measureText(et1).width;
  font(700, 18, SERIF); var w2 = ctx.measureText(et2).width;
  if (w2 > 470) { font(700, 16, SERIF); w2 = ctx.measureText(et2).width; }
  var tagW = 11 + w1 + 9 + w2 + 13;
  ctx.save();
  ctx.shadowColor = 'rgba(36,31,27,.10)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 2;
  chip(44, 68, tagW, 34);
  ctx.restore();
  fill(C.terra); ctx.fillRect(44, 68, 3, 34);
  font(500, 9.5, SANS); fill(C.terra); ctx.fillText(et1, 55, 89);
  font(700, 18, SERIF); fill(C.ink); ctx.fillText(et2, 55 + w1 + 9, 91);
  /* 插画图注 */
  var cap = '插画 · ' + fam.name + '母题 · AI 辅助设计 / 本地预生成矢量';
  font(400, 8.5, SANS); var cw = ctx.measureText(cap).width;
  chip(44, 314, cw + 16, 22);
  fill(C.ink); ctx.fillText(cap, 52, 329);

  /* 纸页（顶部圆角叠压在插画上） */
  function sheetPath() {
    ctx.beginPath();
    ctx.moveTo(0, H); ctx.lineTo(0, SHEET + 30);
    ctx.quadraticCurveTo(0, SHEET, 30, SHEET);
    ctx.lineTo(W - 30, SHEET); ctx.quadraticCurveTo(W, SHEET, W, SHEET + 30);
    ctx.lineTo(W, H); ctx.closePath();
  }
  ctx.save();
  ctx.shadowColor = 'rgba(36,31,27,.22)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = -10;
  fill(C.paper); sheetPath(); ctx.fill();
  ctx.restore();
  ctx.save(); sheetPath(); ctx.clip();
  var sg = ctx.createLinearGradient(0, SHEET, 0, H);
  sg.addColorStop(0, 'rgba(255,255,255,.28)'); sg.addColorStop(.5, 'rgba(255,255,255,0)'); sg.addColorStop(1, 'rgba(206,189,160,.16)');
  fill(sg); ctx.fillRect(0, SHEET, W, H - SHEET);
  ctx.restore();

  /* 印章 */
  ctx.save();
  ctx.shadowColor = 'rgba(36,31,27,.30)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 7;
  fill(C.terra); ctx.beginPath(); ctx.arc(642, 383, 43, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  font(700, 27, SERIF); fill(C.paper); ctx.textAlign = 'center';
  ctx.fillText('¥1', 642, 391);
  font(400, 8.5, SANS); ctx.fillText('一块钱', 642, 409);
  ctx.textAlign = 'left';

  var M = 48, R = W - 48, CW = R - M;

  /* 眉题 + 大标题 */
  ctx.strokeStyle = C.terra; ctx.lineWidth = 1; ctx.beginPath();
  ctx.moveTo(M, 400); ctx.lineTo(M + 26, 400); ctx.stroke();
  font(500, 11, SANS); fill(C.terra);
  ctx.fillText('第 07 年 · 夏　/　你走成了谁', M + 36, 404);
  font(700, 44, SERIF); fill(C.ink);
  var tl = wrapText(ctx, path.title, 600);
  if (tl.length > 2) { tl = tl.slice(0, 2); tl[1] = tl[1].slice(0, Math.max(1, tl[1].length - 1)) + '…'; }
  for (var ti = 0; ti < tl.length; ti++) ctx.fillText(tl[ti], M, 452 + ti * 54);

  /* 发丝线 */
  var lg = ctx.createLinearGradient(M, 0, R, 0);
  lg.addColorStop(0, '#241f1b'); lg.addColorStop(.72, 'rgba(36,31,27,.22)'); lg.addColorStop(1, 'rgba(36,31,27,0)');
  fill(lg); ctx.fillRect(M, 540, CW, 1);

  /* 拉页金句 */
  var qLines = cardQuote().split('\n');
  font(400, 58, MONO); fill(C.terra);
  ctx.fillText('\u201C', M - 4, 588);
  function quoteLine(text, x, y, maxW, color) {
    var size = 22;
    font(400, size, SERIF);
    while (ctx.measureText(text).width > maxW && size > 15) { size -= 1; font(400, size, SERIF); }
    fill(color); ctx.fillText(text, x, y);
  }
  quoteLine(qLines[0] || '', M + 32, 592, 560, '#3a3129');
  if (qLines[1]) quoteLine(qLines[1], M + 32, 634, 560, fam.color);

  /* 档案 */
  var arch = schoolLabel() + ' · ' + majorLabel() + ' · 起点' + gradeLabel() + '（入学）→ 毕业后第三年';
  var ax = M;
  font(500, 9.5, SANS); fill(C.mute); ctx.fillText('档案', ax, 670); ax += 32;
  var asz = 11.5; font(700, asz, SERIF);
  while (ctx.measureText(arch).width > CW - 32 && asz > 9) { asz -= .5; font(700, asz, SERIF); }
  fill(C.ink); ctx.fillText(arch, ax, 670);

  /* 五口袋：堆叠条 + 图例 */
  font(500, 10, SANS); fill(C.mute); ctx.fillText('五口袋', M, 698);
  font(400, 9, MONO); fill(C.terra); ctx.fillText('FIVE POCKETS', M + 50, 698);
  var pk = [
    ['钱袋', state.near.money, '#bf5a2c'],
    ['能力', state.near.skill, '#7c9a83'],
    ['经历', state.near.memory, '#5b6f8c'],
    ['人情', state.near.relation, '#d2a94f'],
    ['选择权', state.near.freedom, '#b9a58a']
  ];
  var total = 0; pk.forEach(function (it) { total += Math.max(0, it[1] || 0); });
  var barX = M, barY = 710, barW = 376, barH = 14;
  fill('rgba(220,203,178,.55)'); ctx.fillRect(barX, barY, barW, barH);
  if (total > 0) {
    var used = 0;
    for (var pi = 0; pi < pk.length; pi++) {
      var val = Math.max(0, pk[pi][1] || 0);
      if (val <= 0) continue;
      var seg = Math.max(3, Math.round(barW * val / total));
      if (pi === pk.length - 1 || used + seg > barW) seg = barW - used;
      fill(pk[pi][2]); ctx.fillRect(barX + used, barY, seg, barH);
      used += seg;
      if (used >= barW) break;
    }
  }
  var lx = M, ly = 742;
  for (var li = 0; li < pk.length; li++) {
    var lab = pk[li][0], vtxt = fmtMoney(pk[li][1] || 0);
    font(400, 10, SANS); var lw = ctx.measureText(lab).width;
    font(600, 10, MONO); var vw = ctx.measureText(vtxt).width;
    var need = 8 + 5 + lw + 4 + vw + 12;
    if (lx + need > M + 398 && lx > M) { lx = M; ly += 20; }
    fill(pk[li][2]); ctx.beginPath(); ctx.arc(lx + 4, ly - 3, 3.6, 0, Math.PI * 2); ctx.fill();
    font(400, 10, SANS); fill('#4a4038'); ctx.fillText(lab, lx + 12, ly);
    font(600, 10, MONO); fill(C.ink); ctx.fillText(vtxt, lx + 12 + lw + 5, ly);
    lx += need;
  }
  var stampsY = ly + 22;

  /* 记忆票根 */
  var frags = posterFragments();
  if (frags.length) {
    var fx = M;
    for (var fi = 0; fi < frags.length && fi < 3; fi++) {
      var ft = String(frags[fi]).replace(/[。.]$/, '');
      font(400, 10, SANS);
      if (ctx.measureText(ft).width > 150) ft = ft.slice(0, 12) + '…';
      var fw2 = ctx.measureText(ft).width + 20;
      if (fx + fw2 > M + 398) break;
      ctx.save();
      ctx.translate(fx + fw2 / 2, stampsY); ctx.rotate((fi - 1) * 0.018);
      ctx.setLineDash([4, 3]); ctx.strokeStyle = 'rgba(36,31,27,.34)'; ctx.lineWidth = 1;
      rrPath(ctx, -fw2 / 2, -15, fw2, 30, 2); ctx.stroke();
      ctx.setLineDash([]);
      fill('#4a4038'); ctx.textAlign = 'center'; ctx.fillText(ft, 0, 4);
      ctx.textAlign = 'left'; ctx.restore();
      fx += fw2 + 9;
    }
  }

  /* 三十年三柱 */
  var cx0 = 470, cw = R - cx0;
  ctx.strokeStyle = 'rgba(36,31,27,.13)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(448, 690); ctx.lineTo(448, 838); ctx.stroke();
  font(500, 10, SANS); fill(C.mute); ctx.fillText('三十年后', cx0 + 4, 698);
  font(400, 9, MONO); fill(C.terra); ctx.fillText('30 YRS', cx0 + 58, 698);
  var sv = [Math.max(0, farLineActual()), Math.max(0, farLineIdeal()), 0];
  var labels = ['实际', '理想', '从未省过'];
  var cols = ['#bf5a2c', '#2f5d50', '#d8cbb4'];
  var maxV = Math.max(sv[0], sv[1], 1);
  var baseY = 806, maxH = 66, bw2 = 40;
  for (var si = 0; si < 3; si++) {
    var bx = cx0 + 12 + si * 60;
    var bh = si === 2 ? 3 : Math.max(4, Math.round(maxH * sv[si] / maxV));
    fill(cols[si]); ctx.fillRect(bx, baseY - bh, bw2, bh);
    font(600, 13, MONO); fill(si === 2 ? C.mute : C.ink); ctx.textAlign = 'center';
    ctx.fillText(fmtMoney(sv[si]), bx + bw2 / 2, baseY - bh - 7);
    font(400, 9, SANS); fill(C.mute);
    ctx.fillText(labels[si], bx + bw2 / 2, baseY + 18);
    ctx.textAlign = 'left';
  }

  /* 编者按 */
  fill(C.terra); ctx.fillRect(M, 868, 2, 68);
  font(500, 8.5, SANS); fill(C.terra); ctx.fillText('编者按', M + 14, 878);
  font(400, 14, SERIF); fill('#4a4038');
  var note = '这不是一张账单。它记下你把 84 个月、一次次选择，换成了哪一种人生。三十年后，钱会变成数字；那几年怎么过，才是版面上的正文。';
  var nl = wrapText(ctx, note, 560);
  for (var ni = 0; ni < nl.length && ni < 3; ni++) ctx.fillText(nl[ni], M + 14, 901 + ni * 22);

  /* PLATE / 页脚 */
  ctx.strokeStyle = C.terra; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(M, 962); ctx.lineTo(M + 22, 962); ctx.stroke();
  font(500, 9.5, SANS); fill(C.terra);
  ctx.fillText('PLATE 01 · 你的这一种人生', M + 30, 966);

  font(700, 11, SERIF); fill(C.ink); ctx.fillText('一块钱的两万种人生', M, 1014);
  font(400, 9.5, SANS); fill(C.mute); ctx.fillText('五类去向，互相转化 · 每一条路都算数', M, 1032);
  font(400, 9, MONO); fill(C.mute); ctx.textAlign = 'right';
  ctx.fillText('EDITION 001 / 2026', R, 1014);
  font(400, 8.5, SANS); ctx.fillText('插画与金句 · AI 辅助预生成（本地素材）', R, 1032);
  ctx.textAlign = 'left';

  /* 纸纹 */
  fill('rgba(36,31,27,.022)');
  for (var gi = 0; gi < 34; gi++) ctx.fillRect(0, SHEET + 26 + gi * 22, W, 1);
  return canvas;
}

/** v104 拉页版画 · 1080×1920 手机竖版（9:16）：插画满版上 1/3，安全区排版。 */
function drawStoryCanvas(path, fam, art) {
  var canvas = document.createElement('canvas');
  var W = 1080, H = 1920;
  canvas.width = W; canvas.height = H;
  var ctx = canvas.getContext('2d');
  var C = { paper: '#f6efe2', ink: '#241f1b', soft: '#6b5f54', mute: '#8b7c68', terra: '#bf5a2c', line: '#dccbb2', jade: '#2f5d50', gold: '#c9a227' };
  var SANS = '"PingFang SC","Microsoft YaHei",sans-serif';
  var SERIF = '"Songti SC","STSong","SimSun",serif';
  var MONO = 'Georgia,"Times New Roman",serif';
  function font(weight, size, family) { ctx.font = (weight || 400) + ' ' + size + 'px ' + (family || SANS); }
  function fill(c) { ctx.fillStyle = c; }
  fill(C.paper); ctx.fillRect(0, 0, W, H);
  var rnd = mulberry32(91);
  fill('rgba(36,31,27,.05)');
  for (var i = 0; i < 2400; i++) { ctx.fillRect(Math.floor(rnd() * W), Math.floor(rnd() * H), 2.2, 2.2); }

  /* 满版插画（上 1/3 强） */
  var HERO = 700, SHEET = 610;
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, HERO); ctx.clip();
  if (art && art.width) {
    var ir = art.width / art.height, br = W / HERO, sw, sh, sx, sy;
    if (ir > br) { sh = art.height; sw = sh * br; sx = (art.width - sw) / 2; sy = 0; }
    else { sw = art.width; sh = sw / br; sx = 0; sy = (art.height - sh) / 2; }
    ctx.drawImage(art, sx, sy, sw, sh, 0, 0, W, HERO);
  } else {
    fill('#efe6d1'); ctx.fillRect(0, 0, W, HERO);
    drawPosterMotif(ctx, fam, W / 2, HERO / 2 + 10, fam.color);
  }
  fill('rgba(246,239,226,.10)'); ctx.fillRect(0, 0, W, HERO);
  var fade = ctx.createLinearGradient(0, HERO - 210, 0, HERO);
  fade.addColorStop(0, 'rgba(246,239,226,0)'); fade.addColorStop(1, 'rgba(246,239,226,.96)');
  fill(fade); ctx.fillRect(0, HERO - 210, W, 210);
  ctx.restore();

  /* 顶部纸签 */
  function chip(x, y, w, h, r) { ctx.fillStyle = 'rgba(246,239,226,.93)'; rrPath(ctx, x, y, w, h, r || 3); ctx.fill(); }
  var brand = 'AI 创客大赛 · 数字交互类';
  font(500, 19, SANS); var bw = ctx.measureText(brand).width;
  chip(64, 44, bw + 34, 40);
  fill(C.ink); ctx.fillText(brand, 81, 71);
  var e1 = 'NO. 01 — 2026', e2 = 'THE SEVEN-YEAR LEDGER';
  font(400, 15, MONO); var ew = Math.max(ctx.measureText(e1).width, ctx.measureText(e2).width);
  var ex = W - 64 - ew - 34;
  chip(ex, 44, ew + 34, 62);
  fill(C.ink); ctx.fillText(e1, ex + 17, 68); ctx.fillText(e2, ex + 17, 92);
  var et1 = '结局', et2 = fam.name + ' · ' + path.tag;
  font(500, 15, SANS); var w1 = ctx.measureText(et1).width;
  font(700, 30, SERIF); var w2 = ctx.measureText(et2).width;
  if (w2 > 720) { font(700, 26, SERIF); w2 = ctx.measureText(et2).width; }
  var tagW = 18 + w1 + 13 + w2 + 20;
  ctx.save(); ctx.shadowColor = 'rgba(36,31,27,.10)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 3;
  chip(64, 100, tagW, 52); ctx.restore();
  fill(C.terra); ctx.fillRect(64, 100, 4, 52);
  font(500, 15, SANS); fill(C.terra); ctx.fillText(et1, 82, 134);
  font(700, 30, SERIF); fill(C.ink); ctx.fillText(et2, 82 + w1 + 13, 136);
  var cap = '插画 · ' + fam.name + '母题 · AI 辅助设计 / 本地预生成矢量';
  font(400, 14, SANS); var cw = ctx.measureText(cap).width;
  chip(64, 556, cw + 24, 34);
  fill(C.ink); ctx.fillText(cap, 76, 578);

  /* 纸页 */
  function sheetPath() {
    ctx.beginPath();
    ctx.moveTo(0, H); ctx.lineTo(0, SHEET + 46);
    ctx.quadraticCurveTo(0, SHEET, 46, SHEET);
    ctx.lineTo(W - 46, SHEET); ctx.quadraticCurveTo(W, SHEET, W, SHEET + 46);
    ctx.lineTo(W, H); ctx.closePath();
  }
  ctx.save(); ctx.shadowColor = 'rgba(36,31,27,.24)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = -16;
  fill(C.paper); sheetPath(); ctx.fill(); ctx.restore();
  ctx.save(); sheetPath(); ctx.clip();
  var sg = ctx.createLinearGradient(0, SHEET, 0, H);
  sg.addColorStop(0, 'rgba(255,255,255,.28)'); sg.addColorStop(.5, 'rgba(255,255,255,0)'); sg.addColorStop(1, 'rgba(206,189,160,.16)');
  fill(sg); ctx.fillRect(0, SHEET, W, H - SHEET); ctx.restore();

  /* 印章 */
  ctx.save(); ctx.shadowColor = 'rgba(36,31,27,.30)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 10;
  fill(C.terra); ctx.beginPath(); ctx.arc(966, 648, 62, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  font(700, 40, SERIF); fill(C.paper); ctx.textAlign = 'center';
  ctx.fillText('¥1', 966, 660);
  font(400, 12, SANS); ctx.fillText('一块钱', 966, 682);
  ctx.textAlign = 'left';

  var M = 76, R = W - 76, CW = R - M;

  /* 眉题 + 标题 */
  ctx.strokeStyle = C.terra; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(M, 674); ctx.lineTo(M + 40, 674); ctx.stroke();
  font(500, 17, SANS); fill(C.terra);
  ctx.fillText('第 07 年 · 夏　/　你走成了谁', M + 54, 680);
  font(700, 56, SERIF); fill(C.ink);
  var tl = wrapText(ctx, path.title, 900);
  if (tl.length > 2) { tl = tl.slice(0, 2); tl[1] = tl[1].slice(0, Math.max(1, tl[1].length - 1)) + '…'; }
  for (var ti = 0; ti < tl.length; ti++) ctx.fillText(tl[ti], M, 752 + ti * 70);

  var lg = ctx.createLinearGradient(M, 0, R, 0);
  lg.addColorStop(0, '#241f1b'); lg.addColorStop(.72, 'rgba(36,31,27,.22)'); lg.addColorStop(1, 'rgba(36,31,27,0)');
  fill(lg); ctx.fillRect(M, 864, CW, 1.5);

  /* 金句 */
  var qLines = cardQuote().split('\n');
  font(400, 90, MONO); fill(C.terra); ctx.fillText('\u201C', M - 6, 930);
  function quoteLine(text, x, y, maxW, color) {
    var size = 38; font(400, size, SERIF);
    while (ctx.measureText(text).width > maxW && size > 24) { size -= 1; font(400, size, SERIF); }
    fill(color); ctx.fillText(text, x, y);
  }
  quoteLine(qLines[0] || '', M + 54, 938, 860, '#3a3129');
  if (qLines[1]) quoteLine(qLines[1], M + 54, 998, 860, fam.color);

  /* 档案 */
  var arch = schoolLabel() + ' · ' + majorLabel() + ' · 起点' + gradeLabel() + '（入学）→ 毕业后第三年';
  var ax = M; font(500, 14, SANS); fill(C.mute); ctx.fillText('档案', ax, 1052); ax += 46;
  var asz = 18; font(700, asz, SERIF);
  while (ctx.measureText(arch).width > CW - 46 && asz > 12) { asz -= 1; font(700, asz, SERIF); }
  fill(C.ink); ctx.fillText(arch, ax, 1052);

  /* 五口袋 */
  font(500, 15, SANS); fill(C.mute); ctx.fillText('五口袋', M, 1098);
  font(400, 13, MONO); fill(C.terra); ctx.fillText('FIVE POCKETS', M + 74, 1098);
  var pk = [['钱袋', state.near.money, '#bf5a2c'], ['能力', state.near.skill, '#7c9a83'], ['经历', state.near.memory, '#5b6f8c'], ['人情', state.near.relation, '#d2a94f'], ['选择权', state.near.freedom, '#b9a58a']];
  var total = 0; pk.forEach(function (it) { total += Math.max(0, it[1] || 0); });
  var barX = M, barY = 1114, barW = 600, barH = 22;
  fill('rgba(220,203,178,.55)'); ctx.fillRect(barX, barY, barW, barH);
  if (total > 0) {
    var used = 0;
    for (var pi = 0; pi < pk.length; pi++) {
      var val = Math.max(0, pk[pi][1] || 0);
      if (val <= 0) continue;
      var seg = Math.max(5, Math.round(barW * val / total));
      if (pi === pk.length - 1 || used + seg > barW) seg = barW - used;
      fill(pk[pi][2]); ctx.fillRect(barX + used, barY, seg, barH);
      used += seg; if (used >= barW) break;
    }
  }
  var lx = M, ly = 1172;
  for (var li = 0; li < pk.length; li++) {
    var lab = pk[li][0], vtxt = fmtMoney(pk[li][1] || 0);
    font(400, 16, SANS); var lw = ctx.measureText(lab).width;
    font(600, 16, MONO); var vw = ctx.measureText(vtxt).width;
    var need = 12 + 8 + lw + 6 + vw + 18;
    if (lx + need > R && lx > M) { lx = M; ly += 30; }
    fill(pk[li][2]); ctx.beginPath(); ctx.arc(lx + 6, ly - 5, 5.4, 0, Math.PI * 2); ctx.fill();
    font(400, 16, SANS); fill('#4a4038'); ctx.fillText(lab, lx + 18, ly);
    font(600, 16, MONO); fill(C.ink); ctx.fillText(vtxt, lx + 18 + lw + 7, ly);
    lx += need;
  }
  var stampsY = ly + 34;

  /* 记忆票根 */
  var frags = posterFragments();
  if (frags.length && stampsY < 1420) {
    var fx = M;
    for (var fi = 0; fi < frags.length && fi < 3; fi++) {
      var ft = String(frags[fi]).replace(/[。.]$/, '');
      font(400, 15, SANS);
      if (ctx.measureText(ft).width > 230) ft = ft.slice(0, 14) + '…';
      var fw2 = ctx.measureText(ft).width + 28;
      if (fx + fw2 > R) break;
      ctx.save(); ctx.translate(fx + fw2 / 2, stampsY); ctx.rotate((fi - 1) * 0.018);
      ctx.setLineDash([6, 4]); ctx.strokeStyle = 'rgba(36,31,27,.34)'; ctx.lineWidth = 1.5;
      rrPath(ctx, -fw2 / 2, -20, fw2, 40, 3); ctx.stroke(); ctx.setLineDash([]);
      fill('#4a4038'); ctx.textAlign = 'center'; ctx.fillText(ft, 0, 5);
      ctx.textAlign = 'left'; ctx.restore();
      fx += fw2 + 13;
    }
    stampsY += 52;
  }

  /* 三十年三柱 */
  var chartY = Math.max(stampsY + 10, 1290);
  font(500, 15, SANS); fill(C.mute); ctx.fillText('三十年后', M, chartY);
  font(400, 13, MONO); fill(C.terra); ctx.fillText('30 YRS', M + 74, chartY);
  var sv = [Math.max(0, farLineActual()), Math.max(0, farLineIdeal()), 0];
  var labels = ['实际', '理想', '从未省过'];
  var cols = ['#bf5a2c', '#2f5d50', '#d8cbb4'];
  var maxV = Math.max(sv[0], sv[1], 1);
  var baseY = chartY + 128, maxH = 88, bw2 = 62;
  for (var si = 0; si < 3; si++) {
    var bx = M + 10 + si * 112;
    var bh = si === 2 ? 3 : Math.max(5, Math.round(maxH * sv[si] / maxV));
    fill(cols[si]); ctx.fillRect(bx, baseY - bh, bw2, bh);
    font(600, 21, MONO); fill(si === 2 ? C.mute : C.ink); ctx.textAlign = 'center';
    ctx.fillText(fmtMoney(sv[si]), bx + bw2 / 2, baseY - bh - 10);
    font(400, 14, SANS); fill(C.mute); ctx.fillText(labels[si], bx + bw2 / 2, baseY + 26);
    ctx.textAlign = 'left';
  }

  /* 编者按 */
  var noteY = baseY + 74;
  fill(C.terra); ctx.fillRect(M, noteY - 14, 3, 96);
  font(500, 13, SANS); fill(C.terra); ctx.fillText('编者按', M + 20, noteY);
  font(400, 21, SERIF); fill('#4a4038');
  var note = '这不是一张账单。它记下你把 84 个月、一次次选择，换成了哪一种人生。三十年后，钱会变成数字；那几年怎么过，才是版面上的正文。';
  var nl = wrapText(ctx, note, 880);
  for (var ni = 0; ni < nl.length && ni < 3; ni++) ctx.fillText(nl[ni], M + 20, noteY + 36 + ni * 33);

  /* PLATE / 页脚 */
  fill(C.terra); ctx.fillRect(M, H - 170, 30, 2);
  font(500, 14, SANS); fill(C.terra); ctx.fillText('PLATE 01 · 你的这一种人生', M + 42, H - 164);
  font(700, 18, SERIF); fill(C.ink); ctx.fillText('一块钱的两万种人生', M, H - 112);
  font(400, 14, SANS); fill(C.mute); ctx.fillText('五类去向，互相转化 · 每一条路都算数', M, H - 84);
  font(400, 13, MONO); fill(C.mute); ctx.textAlign = 'right';
  ctx.fillText('EDITION 001 / 2026', R, H - 112);
  font(400, 12, SANS); ctx.fillText('插画与金句 · AI 辅助预生成（本地素材）', R, H - 84);
  ctx.textAlign = 'left';

  /* 纸纹 */
  fill('rgba(36,31,27,.022)');
  for (var gi = 0; gi < 45; gi++) ctx.fillRect(0, SHEET + 36 + gi * 27, W, 1.5);
  return canvas;
}

function endingFamily(id) {
    if (['baoyan-rel', 'baoyan', 'kaoyan', 'cet-block'].indexOf(id) >= 0) return { key: 'study', name: '学业', color: '#2f5d50', second: '剩下的，时间替你翻成了下一页。' };
    if (['work', 'firstpot', 'network', 'ontheroad'].indexOf(id) >= 0) return { key: 'work', name: '工作', color: '#2f4b6e', second: '剩下的，时间替你换成了下一站。' };
    if (['both-up', 'together', 'longdist', 'ended'].indexOf(id) >= 0) return { key: 'love', name: '恋爱', color: '#b4553f', second: '剩下的，时间替你留成了两个人的账。' };
    if (['body-red', 'delay'].indexOf(id) >= 0) return { key: 'body', name: '身体', color: '#8f3b32', second: '剩下的，时间先替你记在了身体上。' };
    if (['single', 'single-near'].indexOf(id) >= 0) return { key: 'single', name: '单身', color: '#566273', second: '剩下的，时间替你留给了自己。' };
    return { key: 'normal', name: '普通', color: '#7a6a55', second: '剩下的，时间替你慢慢放好了。' };
  }

  function cardQuote() {
    var second = '剩下的，时间替你做了。';
    try {
      var p = lifePath();
      var fam = endingFamily(p.id);
      var arr = ENDING_QUOTES[fam.key] || [];
      if (arr.length) {
        var seed = (state.amount || 0);
        for (var i = 0; i < p.id.length; i++) seed += p.id.charCodeAt(i);
        second = arr[seed % arr.length];
      } else second = fam.second;
    } catch (e) {}
    return '你当年只是把 ' + state.amount + ' 块换了个地方放。\n' + second;
  }

  function downloadReport() {
    if (!reportCanvas) return;
    reportCanvas.toBlob(function (blob) {
      if (!blob) return;
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = '我的一种人生.png';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    }, 'image/png');
  }

  /** v103：下载 9:16 手机竖版。 */
  function downloadStoryReport() {
    if (!reportStoryCanvas) return;
    reportStoryCanvas.toBlob(function (blob) {
      if (!blob) return;
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = '我的一种人生_竖版.png';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    }, 'image/png');
  }

  /* ---------- 回顾视频：端内真实生成（Canvas 逐帧 + MediaRecorder） ---------- */

  var VIDEO_W = 720;
  var VIDEO_H = 1280;
  var VIDEO_FPS = 30;
  var videoUrl = null;
  var videoCache = null;

  var V = {
    bg: '#f6efe2', bg2: '#f0e6d2',
    ink: '#241f1b', soft: '#6b5f54', dim: '#8b7c68',
    gold: '#b08d2f', warm: '#bf5a2c', jade: '#2f5d50', line: '#dccbb2'
  };

  function vFont(ctx, size, weight, serif) {
    ctx.font = (weight || 400) + ' ' + size + 'px ' +
      (serif ? '"Songti SC", "STSong", "SimSun", serif' : '"PingFang SC", "Microsoft YaHei", sans-serif');
  }

  function vText(ctx, text, x, y, opts) {
    opts = opts || {};
    ctx.save();
    ctx.fillStyle = opts.color || V.ink;
    vFont(ctx, opts.size || 28, opts.weight || 400, opts.serif);
    ctx.textAlign = opts.align || 'left';
    if (opts.alpha != null) ctx.globalAlpha = opts.alpha;
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function vLine(ctx, x1, y1, x2, y2, color, w, alpha) {
    ctx.save();
    ctx.strokeStyle = color || V.line;
    ctx.lineWidth = w || 1;
    if (alpha != null) ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  function vBackground(ctx, alpha) {
    var g = ctx.createLinearGradient(0, 0, 0, VIDEO_H);
    g.addColorStop(0, V.bg2);
    g.addColorStop(0.55, V.bg);
    g.addColorStop(1, '#e9dec8');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIDEO_W, VIDEO_H);
    // 暗角
    var rg = ctx.createRadialGradient(VIDEO_W / 2, VIDEO_H * 0.34, 120, VIDEO_W / 2, VIDEO_H * 0.42, VIDEO_H * 0.78);
    rg.addColorStop(0, 'rgba(0,0,0,0)');
    rg.addColorStop(1, 'rgba(36,31,27,.10)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, VIDEO_W, VIDEO_H);
    if (alpha) { ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = V.bg; ctx.fillRect(0, 0, VIDEO_W, VIDEO_H); ctx.restore(); }
  }

  /** 从这一局的记录里挑出三个"值得回看"的画面。 */
  function videoPicks() {
    var n = state.near;
    var names = ['扬州', '黄山', '青岛', '西安', '成都', '三亚'];
    var photoByPlace = { '扬州': 'yangzhou', '黄山': 'huangshan', '青岛': 'qingdao', '西安': 'xian', '成都': 'chengdu', '三亚': 'sanya' };
    var picks = [];
    (n.events || []).forEach(function (e) {
      var t = String(e.t || '');
      if (!e.accident && t.indexOf('去了') === 0) {
        var place = t.slice(2);
        for (var i = 0; i < names.length; i++) {
          if (place.indexOf(names[i]) >= 0) {
            picks.push({ photo: photoByPlace[names[i]], label: t, kind: 'travel', y: e.y, m: e.m });
            break;
          }
        }
      }
    });
    // 演唱会
    var gig = (n.events || []).filter(function (e) { return /看了/.test(String(e.t || '')); })[0];
    if (gig) picks.push({ photo: 'concert', label: gig.t, kind: 'gig', y: gig.y, m: gig.m });
    // 意外
    var acc = (n.events || []).filter(function (e) { return e.accident; })[0];
    if (acc) picks.push({ photo: null, label: acc.t, kind: 'accident', y: acc.y, m: acc.m });
    // 兜底：保证两到三个镜头
    if (!picks.length) picks.push({ photo: 'campus', label: '开学那天', kind: 'campus', y: 1, m: 9 });
    if (picks.length < 2) picks.push({ photo: 'library', label: '期末的图书馆', kind: 'study', y: 2, m: 6 });
    return picks.slice(0, 3);
  }

  function loadVideoImages(picks) {
    var jobs = picks.filter(function (x) { return x.photo; }).map(function (x) {
      return new Promise(function (resolve) {
        var img = new Image();
        img.onload = function () { x.img = img; resolve(true); };
        img.onerror = function () { resolve(false); };
        img.src = 'img/' + x.photo + '.jpg';
      });
    });
    return Promise.all(jobs);
  }

  /** 12 个镜头的时间轴（毫秒）。 */
  function videoShots() {
    var n = state.near || {};
    var s = n.stats || blankStats();
    var path = lifePath();
    var picks = videoPicks();
    var total = nearPocketTotal();
    var manual = paceStats().manual;
    var auto = paceStats().auto;
    var ideal = farLineIdeal(), actual = farLineActual();

    var shots = [];
    var t = 0;
    function add(dur, draw) { shots.push({ start: t, dur: dur, draw: draw }); t += dur; }

    add(900, function (ctx, p) {
      vBackground(ctx);
      var cy = VIDEO_H * 0.42;
      ctx.save();
      ctx.globalAlpha = Math.min(1, p * 2);
      ctx.strokeStyle = V.gold; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(VIDEO_W / 2, cy, 120, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 0.35;
      ctx.beginPath(); ctx.arc(VIDEO_W / 2, cy, 150, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      vText(ctx, '¥1', VIDEO_W / 2, cy + 30, { size: 84, serif: true, align: 'center', alpha: Math.min(1, p * 2) });
      vText(ctx, '一块钱的两万种人生', VIDEO_W / 2, cy + 210, { size: 30, align: 'center', color: V.soft, alpha: Math.min(1, Math.max(0, p - 0.25) * 2) });
    });

    add(800, function (ctx, p) {
      vBackground(ctx);
      vText(ctx, '你的身份', 64, 380, { size: 26, color: V.warm, alpha: Math.min(1, p * 2) });
      var majorLabel = { stem: '理工', econ: '经管', human: '文史', med: '医药', art: '艺术', other: '其他' }[state.major] || '经管';
      var gradeLabel = GRADES[state.grade] ? GRADES[state.grade].label : '大一';
      var lines = [
        SCHOOLS[state.school] ? SCHOOLS[state.school].label : '东南大学',
        gradeLabel + ' · ' + majorLabel,
        '月生活费 ' + fmtMoney(state.budget)
      ];
      lines.forEach(function (ln, i) {
        var a = Math.min(1, Math.max(0, (p - i * 0.12) * 3));
        vText(ctx, ln, 64, 470 + i * 74, { size: i === 0 ? 46 : 30, serif: i === 0, color: i === 0 ? V.ink : V.soft, alpha: a });
      });
    });

    add(1400, function (ctx, p) {
      vBackground(ctx);
      vText(ctx, '84 个月', 64, 360, { size: 26, color: V.warm });
      vText(ctx, String(Math.round(p * 84)), 64, 470, { size: 96, serif: true, color: V.gold });
      vText(ctx, '次决定', 64, 520, { size: 26, color: V.soft });
      var cols = 12, rows = 7, cw = 44, ch = 14, gx = 6, gy = 10;
      var total2 = cols * rows;
      for (var i = 0; i < total2; i++) {
        var cx = 64 + (i % cols) * (cw + gx);
        var cy = 640 + Math.floor(i / cols) * (ch + gy);
        var on = i / total2 < p;
        ctx.fillStyle = on ? V.gold : 'rgba(36,31,27,.12)';
        ctx.globalAlpha = on ? 0.85 : 1;
        ctx.fillRect(cx, cy, cw, ch);
        ctx.globalAlpha = 1;
      }
    });

    add(1400, function (ctx, p) {
      vBackground(ctx);
      vText(ctx, '五口袋', 64, 340, { size: 26, color: V.warm });
      vText(ctx, fmtMoney(total * Math.min(1, p * 1.15)), 64, 440, { size: 84, serif: true, color: V.ink });
      var pockets = [
        ['存', n.money || 0, V.gold],
        ['学', n.skill || 0, '#5b6f8c'],
        ['历', n.memory || 0, V.warm],
        ['人', n.relation || 0, V.jade],
        ['备', n.freedom || 0, '#b9a58a']
      ];
      var maxV = Math.max.apply(null, pockets.map(function (x) { return x[1]; }).concat([1]));
      pockets.forEach(function (pk, i) {
        var y = 760 + i * 76;
        vText(ctx, pk[0], 64, y + 22, { size: 22, color: V.dim });
        var w = (VIDEO_W - 220) * (pk[1] / maxV) * Math.min(1, Math.max(0, (p - 0.15) * 1.6));
        ctx.fillStyle = 'rgba(36,31,27,.10)';
        ctx.fillRect(120, y, VIDEO_W - 220, 16);
        ctx.fillStyle = pk[2];
        ctx.fillRect(120, y, Math.max(0, w), 16);
        vText(ctx, fmtMoney(pk[1]), VIDEO_W - 64, y + 20, { size: 20, color: V.soft, align: 'right' });
      });
    });

    picks.forEach(function (pick, idx) {
      add(1000, function (ctx, p) {
        vBackground(ctx);
        if (pick.img) {
          // 图片缓慢放大 + 暗角
          var scale = 1 + p * 0.06;
          var iw = VIDEO_W * scale, ih = iw * (pick.img.height / pick.img.width);
          var ix = (VIDEO_W - iw) / 2, iy = (VIDEO_H * 0.5 - ih / 2);
          ctx.save();
          ctx.globalAlpha = 0.9;
          ctx.drawImage(pick.img, ix, iy, iw, ih);
          ctx.restore();
          var cov = ctx.createLinearGradient(0, VIDEO_H * 0.2, 0, VIDEO_H);
          cov.addColorStop(0, 'rgba(246,239,226,.18)');
          cov.addColorStop(0.55, 'rgba(246,239,226,.72)');
          cov.addColorStop(1, 'rgba(246,239,226,.96)');
          ctx.fillStyle = cov;
          ctx.fillRect(0, 0, VIDEO_W, VIDEO_H);
        }
        var a = Math.min(1, Math.max(0, (p - 0.1) * 2.5));
        vText(ctx, '第 ' + (pick.y || 1) + ' 年 · ' + (pick.m || 9) + ' 月', 64, VIDEO_H * 0.66, { size: 24, color: V.warm, alpha: a });
        vText(ctx, pick.label, 64, VIDEO_H * 0.72, { size: 46, serif: true, alpha: a });
      });
    });

    add(1300, function (ctx, p) {
      vBackground(ctx);
      vText(ctx, '三十年之后', 64, 380, { size: 26, color: V.warm });
      var rows = [
        ['实际', fmtMoney(actual), V.warm],
        ['理想', fmtMoney(ideal), V.jade],
        ['从未省', fmtMoney(farLineZero()), V.dim]
      ];
      rows.forEach(function (r, i) {
        var a = Math.min(1, Math.max(0, (p - i * 0.15) * 2.5));
        var y = 500 + i * 130;
        vText(ctx, r[0], 64, y, { size: 26, color: V.soft, alpha: a });
        vText(ctx, r[1], 64, y + 62, { size: 62, serif: true, color: r[2], alpha: a });
        vLine(ctx, 64, y + 92, VIDEO_W - 64, y + 92, V.line, 1, a);
      });
    });

    add(1100, function (ctx, p) {
      vBackground(ctx);
      vText(ctx, '人性税', 64, 420, { size: 26, color: V.warm });
      vText(ctx, fmtMoney(ideal - actual), 64, 540, { size: 80, serif: true, color: V.warm });
      var a = Math.min(1, Math.max(0, (p - 0.3) * 2));
      vText(ctx, '理想与实际之间，是你中途松手的日子', 64, 640, { size: 26, color: V.soft, alpha: a });
      vText(ctx, '亲手决定 ' + manual + ' 个月 · 按方案自动走 ' + auto + ' 个月', 64, 730, { size: 24, color: V.dim, alpha: a });
    });

    add(1300, function (ctx, p) {
      vBackground(ctx);
      var a = Math.min(1, p * 2);
      vText(ctx, path.tag, 64, 430, { size: 24, color: V.gold, alpha: a });
      vText(ctx, path.title, 64, 520, { size: 42, serif: true, alpha: a });
      vText(ctx, '学业 ' + s.study.toFixed(1) + ' · 社交 ' + s.social.toFixed(1) +
        ' · 经历 ' + s.exp.toFixed(1) + ' · 身体 ' + s.body.toFixed(1),
        64, 610, { size: 22, color: V.dim, alpha: a });
      vText(ctx, '一块钱的两万种人生', VIDEO_W / 2, VIDEO_H - 140, { size: 24, color: V.soft, align: 'center', alpha: a });
    });

    return shots;
  }

  function drawShotsFrame(ctx, shots, elapsed) {
    for (var i = 0; i < shots.length; i++) {
      var s = shots[i];
      if (elapsed >= s.start && elapsed < s.start + s.dur) {
        var p = (elapsed - s.start) / s.dur;
        ctx.clearRect(0, 0, VIDEO_W, VIDEO_H);
        s.draw(ctx, p);
        return;
      }
    }
    // 结束：停在最后一镜
    ctx.clearRect(0, 0, VIDEO_W, VIDEO_H);
    shots[shots.length - 1].draw(ctx, 1);
  }

  function videoDuration(shots) {
    var last = shots[shots.length - 1];
    return last.start + last.dur;
  }

  function pickVideoMime() {
    if (typeof MediaRecorder === 'undefined') return '';
    var list = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'];
    for (var i = 0; i < list.length; i++) {
      try { if (MediaRecorder.isTypeSupported(list[i])) return list[i]; } catch (e) { }
    }
    return '';
  }

  function mountVideoElement(src, posterUrl) {
    var existing = $('#reviewVideo');
    if (existing) existing.remove();
    var wrap = document.createElement('div');
    wrap.className = 'review-video';
    var video = document.createElement('video');
    video.id = 'reviewVideo';
    video.controls = true;
    video.playsInline = true;
    video.preload = 'metadata';
    if (posterUrl) video.poster = posterUrl;
    if (src) video.src = src;
    wrap.appendChild(video);
    var actions = $('.actions');
    if (actions && actions.parentNode) actions.parentNode.insertBefore(wrap, actions);
    return video;
  }

  function videoFallbackCanvas(shots, posterUrl) {
    // 不支持录制时：把动画放到页面上播一遍
    var wrap = document.createElement('div');
    wrap.className = 'review-video';
    var canvas = document.createElement('canvas');
    canvas.width = VIDEO_W;
    canvas.height = VIDEO_H;
    canvas.style.width = '100%';
    canvas.style.borderRadius = '10px';
    wrap.appendChild(canvas);
    var note = document.createElement('p');
    note.className = 'fineprint';
    note.textContent = '当前浏览器不支持录制视频，这里直接播放同一段回顾动画。';
    wrap.appendChild(note);
    var actions = $('.actions');
    if (actions && actions.parentNode) actions.parentNode.insertBefore(wrap, actions);

    var ctx = canvas.getContext('2d');
    var t0 = performance.now();
    var dur = videoDuration(shots);
    (function loop() {
      var e = performance.now() - t0;
      drawShotsFrame(ctx, shots, e);
      if (e < dur) requestAnimationFrame(loop);
      else note.textContent = '回顾动画播放完毕。导出视频需要 Chrome / Edge 等支持的浏览器。';
    })();
  }

  function generateVideo() {
    var btn = $('#videoBtn');
    if (!btn || btn.disabled) return;
    var original = '生成回顾视频';
    btn.disabled = true;

    // 已有缓存：直接播放
    if (videoUrl) {
      mountVideoElement(videoUrl, videoCache);
      btn.disabled = false;
      btn.textContent = '再看一次回顾视频';
      return;
    }

    var shots = videoShots();
    var posterUrl = reportCanvas ? reportCanvas.toDataURL('image/png') : '';

    btn.textContent = '正在回顾你的人生…';

    loadVideoImages(videoPicks()).then(function () {
      var mime = pickVideoMime();
      var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      var canRecord = mime && !reduceMotion && typeof HTMLCanvasElement.prototype.captureStream === 'function';

      if (!canRecord) {
        videoFallbackCanvas(shots, posterUrl);
        btn.disabled = false;
        btn.textContent = original + '（当前浏览器只能播放动画）';
        return;
      }

      var canvas = document.createElement('canvas');
      canvas.width = VIDEO_W;
      canvas.height = VIDEO_H;
      var ctx = canvas.getContext('2d');
      var stream = canvas.captureStream(VIDEO_FPS);

      var chunks = [];
      var rec;
      try {
        rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4000000 });
      } catch (err) {
        videoFallbackCanvas(shots, posterUrl);
        btn.disabled = false;
        btn.textContent = original + '（当前浏览器只能播放动画）';
        return;
      }

      rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = function () {
        if (finished) return;
        finished = true;
        clearTimeout(watchdog);
        try {
          var blob = new Blob(chunks, { type: mime });
          if (blob.size < 8000) {
            videoFallbackCanvas(shots, posterUrl);
            btn.textContent = original + '（录制失败，已改为播放动画）';
            btn.disabled = false;
            return;
          }
          videoUrl = URL.createObjectURL(blob);
          videoCache = posterUrl;
          var video = mountVideoElement(videoUrl, posterUrl);
          // 附上下载按钮
          var dl = document.createElement('a');
          dl.className = 'btn btn-ghost';
          dl.textContent = '下载这段回顾（' + (blob.size / 1024 / 1024).toFixed(1) + ' MB）';
          dl.href = videoUrl;
          dl.download = 'one-yuan-lives-recap.webm';
          dl.style.marginTop = '10px';
          dl.style.display = 'inline-block';
          if (video.parentNode) video.parentNode.appendChild(dl);
          btn.textContent = '再看一次回顾视频';
        } catch (e2) {
          videoFallbackCanvas(shots, posterUrl);
          btn.textContent = original;
        }
        btn.disabled = false;
      };

      var dur = videoDuration(shots);
      var t0 = performance.now();
      var finished = false;
      var watchdog = setTimeout(function () {
        if (finished) return;
        finished = true;
        try { rec.stop(); } catch (e) { }
        try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) { }
        videoFallbackCanvas(shots, posterUrl);
        btn.disabled = false;
        btn.textContent = original;
      }, dur + 5000);
      rec.start(200);

      (function frame() {
        var e = performance.now() - t0;
        drawShotsFrame(ctx, shots, e);
        if (e < dur) {
          requestAnimationFrame(frame);
        } else {
          setTimeout(function () {
            try { rec.stop(); } catch (e3) { btn.disabled = false; btn.textContent = original; }
            stream.getTracks().forEach(function (t) { t.stop(); });
          }, 120);
        }
      })();
    });
  
    try {
      state.near.flags.videoDone = true;
      checkAchievements();
    } catch (e) { }
  }

  function restart() {
    progress.games = (progress.games || 0) + 1;
    saveProgress();
    state.grade = null; state.school = null; state.major = null; state.birthday = null; state.profile = null;
    state.gender = 'none'; state.partnerGender = 'any'; state.romanceIntent = 'open';
    state.budget = 1800; state.amount = 15; state.habit = 5; state.challenge = null;
    state.pace = 'monthly'; state.timelineMode = 'near'; state.slider = 0;
    state.rate = 0.08; state.inflation = false;
    state.fast = null;
    document.body.classList.remove('fast-mode');
    document.body.classList.remove('fast-modal-open');
    var __fm0 = $('#fastModal'); if (__fm0) __fm0.hidden = true;
    state.near = { money: 0, skill: 0, memory: 0, relation: 0, freedom: 0, cash: 0, events: [], decisions: {}, plans: {}, eventCache: {}, relations: {}, flags: {}, stats: { study: 3, social: 3, exp: 3, body: 5 }, statsAtMonth: [], memories: [], romance: null, romanceLog: [], gearSet: {}, baseline: null, monthLog: [], done84: false };
    state.far = { actual: 0, ideal: 0, zero: 0, years: 0, series: { actual: [], ideal: [], zero: [] } };
    $('#inflationToggle').checked = false;
    $$('.chip').forEach(function (c) { c.classList.remove('is-on'); });
    paintPartnerGender();
    paintRomanceIntent();
    $$('.card').forEach(function (c) { c.classList.remove('is-picked'); });
    $('#identityNext').disabled = true;
    var v = $('#reviewVideo');
    if (v) v.remove();
    go('cover');
  }

/* ==========================================================================
   v105 · 快速体验版（约 4 分钟）：同一本 84 个月的账，只停约 8 个关键节点
   - 其余月份按「倾向」自动决定；结局、海报、9:16、17 结局判定与完整版一致
   - 测试直达：全自动跑完 84 个月，直接到结局（约 20 秒）
   ========================================================================== */

var FAST_LABEL = { balanced: '均衡', study: '学业优先', love: '恋爱优先', exp: '体验优先', save: '省钱优先' };

/* 关键节点：月份 + 该月应出现的事件 key（不符则自动跳过，避免停到无关月份） */
var FAST_NODES = [
  { m: 0, keys: ['newterm', 'newterm2'], label: '开学采购' },
  { m: 1, keys: ['focus'], label: '这学期，你更常去哪' },
  { m: 13, keys: ['big-phone'], label: '手机不太行了' },
  { m: 18, keys: ['meet', 'pursued', 'slow'], label: '遇见' },
  { m: 19, keys: ['crush-confess'], label: '要不要说开' },
  { m: 20, keys: ['big-phone'], label: '手机不太行了' },
  { m: 30, keys: ['big-pc'], label: '电脑跑不动了' },
  { m: 32, keys: ['win-intern'], label: '实习提前批截止' },
  { m: 45, keys: ['callback-path', 'love-graduation'], label: '毕业前的岔路' },
  { m: 46, keys: ['after-grad'], label: '毕业去向' },
  { m: 47, keys: ['after-grad'], label: '毕业去向' },
  { m: 72, keys: ['pursued', 'meet'], label: '有人先开口了' },
  { m: 74, keys: ['crush-confess', 'pursued'], label: '要不要说开' }
];

/* 自动安排时各口袋的比例 */
var FAST_PLAN_WEIGHT = {
  balanced: { money: .55, skill: .15, memory: .15, relation: .10, freedom: .05 },
  study: { money: .45, skill: .40, memory: .05, relation: .05, freedom: .05 },
  love: { money: .48, skill: .10, memory: .27, relation: .10, freedom: .05 },
  exp: { money: .38, skill: .10, memory: .37, relation: .10, freedom: .05 },
  save: { money: .80, skill: .10, memory: .05, relation: 0, freedom: .05 }
};

/* 意外卡自动选择：避开延期/病根，尽量用可承受的方案 */
var FAST_ACC = {
  balanced: { phone: 'used', fraud: 'report', fail: 'retake', illness: 'clinic' },
  study: { phone: 'used', fraud: 'report', fail: 'retake', illness: 'clinic' },
  love: { phone: 'used', fraud: 'report', fail: 'retake', illness: 'clinic' },
  exp: { phone: 'used', fraud: 'report', fail: 'retake', illness: 'clinic' },
  save: { phone: 'used', fraud: 'stop', fail: 'self', illness: 'clinic' }
};

function fastStrategyLabel(s) { return FAST_LABEL[s] || '均衡'; }

function fastMonthLabel(m) {
  var p = monthParts(m);
  return '第 ' + p.year + ' 年 ' + p.month + ' 月';
}

/** 按倾向给事件选项打分（自动月份用；关键节点由玩家自己选）。 */
function fastPickOption(ev, strategy) {
  if (!ev || !ev.options || !ev.options.length) return null;
  if (ev.key === 'concert') {
    var sk = ev.options.filter(function (o) { return o.key === 'skip'; })[0];
    return sk || ev.options[0];
  }
  function score(o) {
    var cost = o.cost || 0;
    var st = o.st || {};
    var s = 0;
    var __ln = 0;
    if (o.love) {
      if (typeof o.love.n === 'number') __ln = o.love.n;
      else if (o.love.op === 'start' || o.love.op === 'crush') __ln = 2;
    }
    if (o.flag === 'delay' || o.flag === 'weak' || o.flag === 'noRomance') s -= 30;
    if (o.win === false) s -= 8;
    if (o.missed) s -= 1.5;
    if (__ln > 0 && (strategy === 'study' || strategy === 'save')) s -= 7;
    if (__ln < 0 && (strategy === 'study' || strategy === 'save')) s += 1.0;
    if (o.flag === 'noRomance' && strategy !== 'save' && strategy !== 'study') s -= 30;
    if (strategy === 'save') {
      s += -cost * 2.2 + (st.body || 0) * 0.8 + (st.study || 0) * 0.45;
      if (/^(skip|pass|notalk|never|no|self|later|keep|fix|min|used|go-home|sleep|simple|forget|signup|all-save|wish|job|work|cheap)$/.test(o.key)) s += 1.6;
      if (__ln > 0) s -= 0.5;
    } else if (strategy === 'study') {
      s += (st.study || 0) * 4.2 + (st.exp || 0) * 0.2 + (st.body || 0) * 0.6 - cost * 0.0025;
      if (/^(library|full|take|apply|join|postgrad|grad|submit|all-save|help|explain|used|listen|part)$/.test(o.key)) s += 2.2;
      if (st.social > 0 && !(st.study > 0)) s -= 1.2;
    } else if (strategy === 'love') {
      s += (__ln * 1.6) + (st.social || 0) * 0.9 + (st.exp || 0) * 0.2 + (st.body || 0) * 0.6 - cost * 0.0012;
      if (/^(talk|contact|talka|talkb|contacta|contactb|confess|yes|friend|work|with|together|date|cheap|meal|gift|treat|go|join|party|club|slow|stay|cook|help|apologize|explain|share)$/.test(o.key)) s += 2.2;
      if (/^(skip|pass|notalk|never|no)$/.test(o.key) && !o.love) s -= 1.2;
      if (cost > 800) s -= (cost - 800) * 0.002;
    } else if (strategy === 'exp') {
      s += (st.exp || 0) * 4.0 + (st.social || 0) * 1.2 + (st.body || 0) * 0.8 - cost * 0.0016;
      if (/^(travel|go|go-suzhou|go-yangzhou|go-huangshan|go-xiamen|go-home|trip|join|party|club|hike|concert|museum|contact|talk|talka|talkb|contacta|contactb|friend|date|cheap|slow|submit|treat|meal|apply|go-home)$/.test(o.key)) s += 1.8;
      if (__ln > 0) s -= 0.8; else if (__ln < 0) s += 0.8;
      if (cost > 1600) s -= (cost - 1600) * 0.002;
    } else {
      s += (st.study || 0) * 2.0 + (st.social || 0) * 1.0 + (st.exp || 0) * 1.0 + (st.body || 0) * 0.8 + (__ln * 0.5) - cost * 0.0016;
      if (/^(used|full|take|apply|join|library|all-save|talk|contact|talka|talkb|contacta|contactb|confess|yes|friend|with|date|cheap|meal|gift|treat|submit|postgrad|grad|together|stay|follow|go|club|half|save|help|cook)$/.test(o.key)) s += 0.8;
      if (cost > 1600) s -= (cost - 1600) * 0.0014;
    }
    if ((st.body || 0) < 0) s += (st.body || 0) * 2.2;
    return s;
  }
  if (ev.key === 'crisis') {
    var __cut = ev.options.filter(function (o) { return o.key === 'cut'; })[0];
    if (__cut) return __cut;
  }
  if (ev.key === 'money-rent') {
    var __ld = ev.options.filter(function (o) { return o.key === 'longdist'; })[0];
    if (__ld) return __ld;
  }
  var arr = ev.options.slice();
  arr.sort(function (a, b) { return score(b) - score(a); });
  return arr[0] || ev.options[0];
}

function fastPickAccident(acc, strategy) {
  if (!acc || !acc.options || !acc.options.length) return null;
  var map = FAST_ACC[strategy] || FAST_ACC.balanced;
  var want = map[acc.key];
  var hit = acc.options.filter(function (o) { return o.key === want; })[0];
  if (hit) return hit;
  if (acc.key === 'phone') return acc.options.filter(function (o) { return o.key === 'used'; })[0] || acc.options[0];
  if (acc.key === 'fraud') return acc.options.filter(function (o) { return o.key === 'report'; })[0] || acc.options[0];
  if (acc.key === 'fail') return acc.options.filter(function (o) { return o.key === 'retake'; })[0] || acc.options[0];
  if (acc.key === 'illness') return acc.options.filter(function (o) { return o.key === 'clinic'; })[0] || acc.options[0];
  return acc.options[0];
}

function fastPlan(free, strategy) {
  var w = FAST_PLAN_WEIGHT[strategy] || FAST_PLAN_WEIGHT.balanced;
  var out = {}, used = 0;
  POCKETS.forEach(function (k) {
    var v = Math.floor(free * (w[k] || 0) / 10) * 10;
    if (v > 0) { out[k] = v; used += v; }
  });
  if (free - used > 0) out.money = (out.money || 0) + (free - used);
  if (!out.money && !out.skill && !out.memory && !out.relation && !out.freedom) out.money = Math.max(0, Math.floor(free / 10) * 10);
  return out;
}

/** 自动处理一个月（事件 / 意外 / 自动分配）。 */
function fastAutoMonth(m, strategy) {
  state.slider = m;
  runNearTo(m);
  var ev = eventFor(m);
  var d = state.near.decisions[m] || {};
  if (ev && ev.options && ev.options.length && !d.eventChoice) {
    var opt = fastPickOption(ev, strategy);
    if (opt) decideEvent(opt.key, { companion: 'solo', autoBorrow: 'family' });
  }
  var d2 = state.near.decisions[m] || {};
  var acc = accidentFor(m);
  if (acc && acc.options && acc.options.length && !d2.accidentChoice) {
    var aopt = fastPickAccident(acc, strategy);
    if (aopt) decideAccident(aopt.key);
  }
  var d3 = state.near.decisions[m] || {};
  var free = monthFreeMoney(m);
  if (free > 0 && !d3.plan) {
    state.slider = m;
    decidePlan(fastPlan(free, strategy));
  }
  state.slider = m;
}

function fastAutoRange(from, to, strategy) {
  for (var m = from; m <= to; m++) fastAutoMonth(m, strategy);
}

/** 快速版：首个关键节点用完整分配器，其余节点自动按倾向分配。 */
function fastAfterChoice() {
  if (!state.fast || !state.fast.on || state.fast.direct) return;
  if (state.timelineMode !== 'near') return;
  var m = state.slider;
  if (m === 0 && state.fast.manualFirst !== false) return;
  var d = state.near.decisions[m] || {};
  var ev = eventFor(m);
  if (eventResolved(ev, d) && accidentResolved(m) && !d.plan) {
    var free = monthFreeMoney(m);
    if (free > 0) decidePlan(fastPlan(free, state.fast.strategy));
  }
}

function fastUpdateBar() {
  var bar = $('#fastBar');
  if (!state.fast || !state.fast.on) { if (bar) bar.hidden = true; return; }
  if (bar) bar.hidden = false;
  var pr = $('#fastProgress'), st = $('#fastStrategy');
  if (st) st.textContent = '倾向 · ' + fastStrategyLabel(state.fast.strategy);
  if (!pr) return;
  if (state.timelineMode === 'far') {
    pr.textContent = '长线 · 三十年三线';
  } else {
    pr.textContent = '关键节点 ' + (state.fast.nodeNo || 1) + ' · ' + fastMonthLabel(state.slider);
  }
}

function fastSyncNextBtn() {
  if (!state.fast || !state.fast.on || state.timelineMode !== 'near') return;
  var b = $('#nextMonthBtn');
  if (!b) return;
  var m = state.slider;
  var ev = eventFor(m);
  var d = state.near.decisions[m] || {};
  var pendEv = !!(ev && ev.options && ev.options.length && !eventResolved(ev, d));
  var pendAcc = !accidentResolved(m);
  var free = monthFreeMoney(m);
  var pendPlan = free > 0 && !d.plan;
  var ok = !pendEv && !pendAcc && !pendPlan;
  b.disabled = !ok;
  if (!ok) {
    b.textContent = pendEv ? '先完成这个月的选择' : (pendAcc ? '先处理这张意外卡' : '先把这笔闲钱分好');
  } else {
    b.textContent = '继续 →';
  }
}

function fastScrollTo(sel) {
  var el = document.querySelector(sel);
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function fastEnterNode(node) {
  var f = state.fast;
  state.slider = node.m;
  runNearTo(node.m);
  if (f) {
    f.cindex = node.cindex;
    f.nodeNo = (f.nodeNo || 0) + 1;
    f.nodesSeen = f.nodeNo;
  }
  state.timelineMode = 'near';
  renderNear();
  fastUpdateBar();
  window.scrollTo(0, 0);
}

function fastAutoToNext(fromM) {
  var f = state.fast;
  var cur = fromM;
  for (var i = 0; i < FAST_NODES.length; i++) {
    var c = FAST_NODES[i];
    if (c.m <= fromM) continue;
    if (cur + 1 <= c.m - 1) fastAutoRange(cur + 1, c.m - 1, f.strategy);
    state.slider = c.m;
    runNearTo(c.m);
    var ev = eventFor(c.m);
    if (ev && ev.options && ev.options.length && c.keys.indexOf(ev.key) >= 0) {
      return { m: c.m, cindex: i, label: c.label };
    }
    fastAutoMonth(c.m, f.strategy);
    cur = c.m;
  }
  return null;
}

function fastEnterFar() {
  state.timelineMode = 'far';
  state.slider = 0;
  state.near.done84 = true;
  go('machine');
  var b = $('#nextMonthBtn');
  if (b) b.textContent = '看结局 →';
  fastUpdateBar();
  window.scrollTo(0, 0);
}

function fastContinue() {
  var f = state.fast;
  if (!f || !f.on) return;
  if (state.timelineMode === 'far') { go('reveal'); return; }
  var m = state.slider;
  var ev = eventFor(m);
  var d = state.near.decisions[m] || {};
  if (ev && ev.options && ev.options.length && !eventResolved(ev, d)) { fastScrollTo('#specialCard'); return; }
  if (!accidentResolved(m)) { fastScrollTo('#accidentCard'); return; }
  var free = monthFreeMoney(m);
  if (free > 0 && !d.plan) { fastScrollTo('#decideGrid'); return; }
  if (f.advancing) return;
  f.advancing = true;
  var btn = $('#nextMonthBtn');
  if (btn) { btn.disabled = true; btn.textContent = '正在安排余下月份…'; }
  setTimeout(function () {
    try {
      var next = fastAutoToNext(m);
      if (next) {
        fastEnterNode(next);
      } else {
        fastAutoRange(m + 1, NEAR_MONTHS - 1, f.strategy);
        state.slider = NEAR_MONTHS - 1;
        runNearTo(state.slider);
        state.near.done84 = true;
        fastEnterFar();
      }
    } catch (e) {
      try { console.error('fast advance', e); } catch (e2) {}
    }
    f.advancing = false;
    fastSyncNextBtn();
    fastUpdateBar();
  }, 40);
}

/** 默认档案：东南大学 · 经管 · 大一 · 女生 · 11 月 · 1,800 · 三餐 4/12/10 · 交通 0 · 社交 50 */
function fastApplyDefaults() {
  state.gender = 'female';
  state.partnerGender = 'any';
  state.grade = 'freshman';
  state.school = 'seu';
  state.major = 'econ';
  state.birthday = 11;
  state.budget = 2500;
  state.amount = 10;
  state.habit = 3;
  state.profile = { breakfast: 5, lunch: 12, dinner: 10, transport: 0, social: 50 };
  state.challenge = null;
  state.romanceIntent = 'open';
  state.pace = 'monthly';
  state.timelineMode = 'near';
  state.slider = 0;
}

function fastStart(strategy) {
  strategy = FAST_LABEL[strategy] ? strategy : 'balanced';
  restart();
  state.fast = { on: true, strategy: strategy, nodeNo: 0, cindex: -1, nodesSeen: 0, direct: false, manualFirst: true, advancing: false };
  document.body.classList.add('fast-mode');
  toastQueue.length = 0; toastBusy = false;
  var __ah0 = $('#achHost'); if (__ah0) __ah0.innerHTML = '';
  fastApplyDefaults();
  go('machine');
  fastEnterNode({ m: 0, cindex: 0, label: '开学采购' });
}

function fastDirect(strategy) {
  strategy = FAST_LABEL[strategy] ? strategy : 'balanced';
  restart();
  state.fast = { on: true, strategy: strategy, nodeNo: 0, cindex: -1, nodesSeen: 0, direct: true, manualFirst: false, advancing: false };
  document.body.classList.add('fast-mode');
  fastApplyDefaults();
  fastAutoRange(0, NEAR_MONTHS - 1, strategy);
  state.slider = NEAR_MONTHS - 1;
  runNearTo(state.slider);
  state.near.done84 = true;
  go('ending');
}

function fastExit() {
  closeFastModal();
  if (state.fast) {
    restart();
  }
}

function fastSelectedStrategy() {
  var chips = $$('#fastStrategyChips [data-fast-strategy]');
  var on = chips.filter(function (c) { return c.classList.contains('is-on'); })[0];
  return on ? on.getAttribute('data-fast-strategy') : 'balanced';
}

function fastSetStrategyChip(s) {
  if (!FAST_LABEL[s]) s = 'balanced';
  $$('#fastStrategyChips [data-fast-strategy]').forEach(function (c) {
    c.classList.toggle('is-on', c.getAttribute('data-fast-strategy') === s);
  });
}

function openFastModal(preset) {
  var modal = $('#fastModal');
  if (!modal) return;
  fastSetStrategyChip(preset || 'balanced');
  modal.hidden = false;
  document.body.classList.add('fast-modal-open');
  var goBtn = $('#fastGo');
  if (goBtn) { try { goBtn.focus(); } catch (e) {} }
}

function closeFastModal() {
  var modal = $('#fastModal');
  if (!modal) return;
  var wasOpen = !modal.hidden;
  modal.hidden = true;
  document.body.classList.remove('fast-modal-open');
  if (wasOpen) {
    var btn = $('#fastBtn');
    if (btn) { try { btn.focus(); } catch (e) {} }
  }
}

function bindFast() {
  var openBtn = $('#fastBtn');
  if (openBtn) openBtn.addEventListener('click', function () { openFastModal(fastSelectedStrategy()); });
  var closeBtn = $('#fastClose');
  if (closeBtn) closeBtn.addEventListener('click', closeFastModal);
  var modal = $('#fastModal');
  if (modal) modal.addEventListener('click', function (e) { if (e.target === modal) closeFastModal(); });
  var chips = $('#fastStrategyChips');
  if (chips) chips.addEventListener('click', function (e) {
    var c = e.target.closest('[data-fast-strategy]');
    if (!c) return;
    fastSetStrategyChip(c.getAttribute('data-fast-strategy'));
  });
  var goBtn = $('#fastGo');
  if (goBtn) goBtn.addEventListener('click', function () {
    var s = fastSelectedStrategy();
    closeFastModal();
    fastStart(s);
  });
  var directBtn = $('#fastDirect');
  if (directBtn) directBtn.addEventListener('click', function () {
    var s = fastSelectedStrategy();
    closeFastModal();
    fastDirect(s);
  });
  var fullBtn = $('#fastFull');
  if (fullBtn) fullBtn.addEventListener('click', function () {
    closeFastModal();
    go('identity');
  });
  var exitBtn = $('#fastExit');
  if (exitBtn) exitBtn.addEventListener('click', fastExit);
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var m = $('#fastModal');
    if (m && !m.hidden) {
      e.preventDefault();
      e.stopPropagation();
      closeFastModal();
    }
  }, true);
}

  /* ---------- 绑定 ---------- */

  function bind() {
    document.addEventListener('click', function (event) {
      var node = event.target;
      if (!node || typeof node.closest !== 'function') return;

      // 学年方案：四选一
      var planBtn = node.closest('[data-plan]');
      if (planBtn) {
        choosePlan(planBtn.getAttribute('data-plan'));
        return;
      }

      // 本月分配：五选一
      var decide = node.closest('[data-decide]');
      if (decide) {
        decidePocket(decide.getAttribute('data-decide'));
        return;
      }

      // 同行者选择（旅行）
      var comp = node.closest('[data-comp]');
      if (comp) {
        setCompanion(comp.getAttribute('data-comp'));
        return;
      }

      // 换挡
      var gear = node.closest('[data-gear]');
      if (gear) {
        answerGear(gear.getAttribute('data-gear'));
        return;
      }

      // 意外卡（第二幕）
      var accBtn = node.closest('[data-acc]');
      if (accBtn) {
        decideAccident(accBtn.getAttribute('data-acc'));
        return;
      }

      // 事件选项
      var evBtn = node.closest('[data-ev]');
      if (evBtn) {
        var ev = eventFor(state.slider);
        var extra = { companion: travelCompanion };
        if (evBtn.getAttribute('data-base')) extra.basePrice = Number(evBtn.getAttribute('data-base'));
      var evKey = evBtn.getAttribute('data-ev');
      var evOpt = ((ev && ev.options) || []).filter(function (o) { return o.key === evKey; })[0];
      var evCost = eventCostFor(state.slider, { eventChoice: evKey, companion: extra.companion, basePrice: extra.basePrice });
      if (!evCost && evOpt && evOpt.cost) evCost = evOpt.cost;
      if (evCost > 0) {
        var planNow = planSpend(evCost, evOpt ? evOpt.pocket : null);
        if (planNow.freedom > 0) {
          askPayConfirm(planNow, function () { decideEvent(evKey, extra); });
          return;
        }
        var __prefer = evOpt ? evOpt.pocket : null;
        var __other = Object.keys(planNow.pockets).filter(function (k) { return k !== __prefer && k !== 'money'; });
        if (planNow.short > 0) {
          askConfirmText('现金和口袋都不够了，还差 <b>' + fmtMoney(planNow.short) + '</b>。<br><span class="pc-detail">只能借钱：家里 → 朋友 → 网贷，各有上限（3,600 / 2,000 / 1,000）；网贷每月 2% 利息，若当月现金 &lt; 200 再加收 5% 逾期（合计约 7%/月）。</span>', function () { decideEvent(evKey, extra); });
          return;
        }
        if (__other.length) {
          askConfirmText('现金不够，需要动用<b>' + __other.map(function (k) { return '「' + (POCKET_LABEL[k] || k) + '」'; }).join('') + '</b>里的钱。', function () { decideEvent(evKey, extra); });
          return;
        }
      }
      decideEvent(evKey, extra);
        return;
      }

      var nav = node.closest('[data-go]');
      if (nav) {
        go(nav.getAttribute('data-go'));
        return;
      }
    });

    $('#amount').addEventListener('input', function () { readInputs(false); });
    $('#amount').addEventListener('blur', function () { readInputs(true); });

    // 暂停 / 账本抽屉 / 收入明细
    $('#recapSkip').addEventListener('click', skipRecap);

    $('#pauseBtn').addEventListener('click', function () {
      state.autoPaused = !state.autoPaused;
      if (state.autoPaused) cancelAdvance(); else maybeAdvance();
      renderNear();
    });

    $('#ledgerToggle').addEventListener('click', function () {
      var drawer = $('#ledgerDrawer');
      drawer.hidden = !drawer.hidden;
      this.classList.toggle('is-on', drawer.hidden === false);
      this.setAttribute('aria-expanded', String(drawer.hidden === false));
    });

    $('#incomeSummary').addEventListener('click', function () {
      var detail = $('#incomeDetail');
      var card = $('#monthCard');
      var open = detail.hidden;
      detail.hidden = !open;
      if (card) card.classList.toggle('is-open', open);
      this.classList.toggle('is-open', open);
      this.setAttribute('aria-expanded', String(open));
    });

    $('#nextMonthBtn').addEventListener('click', function () {
      cancelAdvance();
      if (state.fast && state.fast.on && state.timelineMode === 'near') { fastContinue(); return; }
      if (state.timelineMode === 'far') { go('reveal'); return; }

      if (state.pace === 'yearly') {
        var y = yearIndex(state.slider);
        var plan = state.near.plans[y];
        var ev2 = eventFor(state.slider);
        var d = state.near.decisions[state.slider];
        if (!plan) {
          $('#planCard').scrollIntoView({ behavior: 'smooth', block: 'center' });
          return;
        }
        if (isMajorEvent(ev2) && !(d && d.eventChoice)) {
          $('#specialCard').scrollIntoView({ behavior: 'smooth', block: 'center' });
          return;
        }
        if ((state.slider % 12) === 11) {
          // 学年末
          if (state.slider >= NEAR_MONTHS - 1) { go('replay'); return; }
          nextYear();
          return;
        }
        autoRunYear();
        return;
      }

      // 逐月模式
      if (!monthDecided(state.slider) && monthFreeMoney(state.slider) > 0) {
        $('#decideTitle').textContent = '先决定这个月这笔钱怎么放，再往下走。';
        $('#decideGrid').scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      nextMonth();
    });

    // 节奏切换
    $('#paceSeg').addEventListener('click', function (event) {
      var item = event.target.closest('.pace-item');
      if (!item) return;
      state.pace = item.getAttribute('data-pace');
      renderNear();
    });

    $('#resetMonthBtn').addEventListener('click', resetMonth);

    $('#timeSlider').addEventListener('input', function () {
      if (playRaf) { cancelAnimationFrame(playRaf); playRaf = 0; setPlayLabel(false); }
      state.slider = parseFloat(this.value) || 0;
      sync();
    });

    $('#playBtn').addEventListener('click', togglePlay);
    $('#rollBtn').addEventListener('click', rerollAccident);

    $('#rateSeg').addEventListener('click', function (event) {
      var button = event.target.closest('.seg-item');
      if (!button) return;
      state.rate = parseFloat(button.getAttribute('data-rate'));
      $$('.seg-item', this).forEach(function (b) { b.classList.toggle('is-on', b === button); });
      sync();
    });

    $('#inflationToggle').addEventListener('change', function () {
      state.inflation = this.checked;
      sync();
    });

    // 双模式切换
    $('.mode-seg').addEventListener('click', function (event) {
      var item = event.target.closest('.mode-item');
      if (!item) return;
      state.timelineMode = item.getAttribute('data-mode');
      $$('.mode-item', this).forEach(function (b) { b.classList.toggle('is-on', b === item); });
      prepareMachine();
    });

    $('#downloadBtn').addEventListener('click', downloadReport);
  if ($('#downloadStoryBtn')) $('#downloadStoryBtn').addEventListener('click', downloadStoryReport);
    $('#videoBtn').addEventListener('click', generateVideo);
    $('#restartBtn').addEventListener('click', restart);
    $('#shareRunBtn').addEventListener('click', function () {
      __shareCount = (__shareCount || 0) + 1;
      var out = $('#shareOut');
      var url = shareUrl();
      checkAchievements();
      if (out) {
        out.hidden = false;
        out.innerHTML = '<p>把链接发给朋友，点开就能看到你这一局的人生：</p><p><a href="' + url + '" target="_blank" rel="noopener">' + url + '</a></p><p><button type="button" class="btn" id="copyShareBtn">复制链接</button></p>';
        var cp = $('#copyShareBtn');
        if (cp) cp.addEventListener('click', function () {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(url).then(function () { cp.textContent = '已复制'; }, function () { cp.textContent = '请手动复制链接'; });
          } else { cp.textContent = '请手动复制链接'; }
        });
      } else {
        window.prompt('复制分享链接', url);
      }
    });

    var resizeTimer = 0;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        if ($('.screen[data-screen="reveal"]').classList.contains('is-active')) {
          starCache = null;
          drawStars();
        }
        if ($('.screen[data-screen="machine"]').classList.contains('is-active')) {
          drawCurve();
        }
      }, 220);
    });
  }


  /* ================= 分享链接（M3c）：设置 + 决策编码进 ?share= ================= */
  function b64urlEncode(str) {
    return btoa(unescape(encodeURIComponent(str))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function b64urlDecode(s) {
    var b = s.replace(/-/g, '+').replace(/_/g, '/');
    while (b.length % 4) b += '=';
    return decodeURIComponent(escape(atob(b)));
  }
  function buildShareCode() {
    var payload = {
      v: 1,
      s: {
        grade: state.grade, school: state.school, major: state.major, budget: state.budget,
        amount: state.amount, habit: state.habit, birthday: state.birthday, gender: state.gender,
        partnerGender: state.partnerGender, romanceIntent: state.romanceIntent,
        profile: state.profile, challenge: state.challenge, pace: state.pace
      },
      d: (function () { var o = {}; Object.keys(state.near.decisions || {}).forEach(function (k) { var v = state.near.decisions[k]; if (v && Object.keys(v).length && Number(k) < NEAR_MONTHS) o[k] = v; }); return o; })(),
      p: state.near.plans || {}
    };
    return b64urlEncode(JSON.stringify(payload));
  }
  function shareUrl() {
    var base = location.href.split('#')[0].split('?')[0];
    return base + '?share=' + buildShareCode();
  }
  /** 读取 ?share= 并恢复整局，直接进结局页。 */
  function loadShared() {
    var code = null;
    try { code = new URLSearchParams(location.search).get('share'); } catch (e) {}
    if (!code) return false;
    var payload;
    try { payload = JSON.parse(b64urlDecode(code)); } catch (e) { return false; }
    if (!payload || payload.v !== 1 || !payload.s) return false;
    try {
      var s = payload.s;
      state.grade = s.grade || 'freshman';
      state.school = s.school || 'other';
      state.major = s.major || 'econ';
      state.budget = Number(s.budget) || 1800;
      state.amount = Number(s.amount) || 15;
      state.habit = Number(s.habit) || 5;
      state.birthday = s.birthday || null;
      state.gender = s.gender || 'none';
      state.partnerGender = ['male', 'female', 'any', 'none'].indexOf(s.partnerGender) >= 0 ? s.partnerGender : 'any';
      state.romanceIntent = s.romanceIntent === 'none' ? 'none' : 'open';
      state.profile = s.profile || null;
      state.challenge = s.challenge || null;
      state.pace = (s.pace === 'yearly') ? 'yearly' : 'monthly';
      state.timelineMode = 'near';
      state.near.decisions = payload.d || {};
      state.near.plans = payload.p || {};
      state.slider = NEAR_MONTHS - 1;
      runNearTo(NEAR_MONTHS - 1);
      state.near.done84 = true;
      go('ending');
      return true;
    } catch (e) { return false; }
  }

  /* 直达某一屏（演示用） */
  function deepLink() {
    var hash = location.hash.replace(/^#/, '');
    if (SCREENS.indexOf(hash) <= 0) return false;
    var params = new URLSearchParams(location.search);
    var mode = params.get('mode');
    if (mode === 'near' || mode === 'far') state.timelineMode = mode;
    var pace = params.get('pace');
    if (pace === 'monthly' || pace === 'yearly') state.pace = pace;
    if (hash === 'setup') { go(hash); return true; }
    // 长期模式依赖近期账本做种子：直达 far 屏时先补跑七年
    if (state.timelineMode === 'far' && (hash === 'machine' || hash === 'ending' || hash === 'report')) {
      if (!state.near.done84) {
        runNearTo(NEAR_MONTHS - 1);
        state.near.done84 = true;
      }
    }
    // y 按模式解释：near 是月份 0..84，far 是年份 0..30
    var rawY = parseFloat(params.get('y'));
    if (isFinite(rawY)) {
      pendingSlider = state.timelineMode === 'far'
        ? Math.min(FAR_YEARS, Math.max(0, rawY))
        : Math.min(NEAR_MONTHS, Math.max(0, rawY));
    } else {
      pendingSlider = null;
    }
    go(hash);
    return true;
  }

  /* ---------- 无障碍：选中状态与键盘焦点 ---------- */

  /** 把视觉上的选中态同步成 aria-pressed，读屏才读得出"已选"。 */
  function syncAriaState() {
    $$('.chip, .seg-item, .pace-item, .mode-item, .arch-opt, .comp-chip, .plan-item, .decide-item').forEach(function (el) {
      el.setAttribute('aria-pressed', el.classList.contains('is-on') ? 'true' : 'false');
    });
  }

  function bindA11y() {
    // 任何点击后同步一次（等业务逻辑改完 class）
    document.addEventListener('click', function () { setTimeout(syncAriaState, 0); }, true);
    // 键盘操作同样触发 click，因此上面已经覆盖；再兜一次 Enter/Space
    document.addEventListener('keyup', function (e) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') setTimeout(syncAriaState, 0);
    });
    syncAriaState();
  }
  bindIdentity();
  bindArchive();
  bindHabit();
  bindA11y();
  bindCodex();
  bindSfx();
  bindGender();
  bindPartnerGender();
  bindRomanceIntent();
  readInputs(true);
  bind();
  bindFast();
  /* 测试钩子：直接跑 N 个月，返回资金表（不依赖 UI） */
  if ((location.search || '').indexOf('debug') >= 0) window.__sim = function (months, strategy) {
    var spendy = strategy === 'spend' || strategy === 'poor';
    var noSave = strategy === 'nosave' || strategy === 'poor';
    var rows = [];
    go('machine');
    var n = months || 84;
    for (var i = 0; i < n; i++) {
      var m = state.slider;
      var d = state.near.decisions[m] || (state.near.decisions[m] = {});
      var ev = eventFor(m);
      if (ev && ev.options && ev.options.length && !d.eventChoice) {
        var cheapest = ev.options.slice().sort(function (a, b) { return spendy ? (b.cost || 0) - (a.cost || 0) : (a.cost || 0) - (b.cost || 0); })[0];
        if (cheapest) d.eventChoice = cheapest.key;
        d.companion = 'solo';
      }
      var acc = accidentFor(m);
      if (acc && acc.options && acc.options.length && !d.accidentChoice) {
        var aopt = acc.options.slice().sort(function (a, b) { return spendy ? (b.cost || 0) - (a.cost || 0) : (a.cost || 0) - (b.cost || 0); })[0];
        if (aopt) d.accidentChoice = aopt.key;
      }
      runNearTo(m);
      var free = monthFreeMoney(m);
      if (free > 0 && !noSave) { d.plan = spendy ? { freedom: free } : { money: free }; runNearTo(m); }
      if (m % 12 === 0) rows.push({ m: m, cash: Math.round(state.near.cash), total: Math.round(nearPocketTotal()), debt: Math.round(debtTotal()), money: Math.round(state.near.money), freedom: Math.round(state.near.freedom) });
      if (m >= n - 1) break;
      nextMonth();
    }
    return rows;
  };
  /* 调试钩子 */
  if ((location.search || '').indexOf('debug') >= 0) {
    window.__oyl = {
      event: function (m) { try { var e = eventFor(m); return e ? { key: e.key, title: e.title, text: e.text } : null; } catch (err) { return { error: String(err) }; } },
      build: function (m) { try { var e = buildEvent(m); return e ? e.key : 'NULL'; } catch (err) { return 'ERR:' + err.message; } },
    share: function () { return shareUrl(); },
    score: function () { try { return challengeScore(); } catch (e) { return null; } },
    path: function () { try { var p = lifePathBase(); return { id: p.id, tag: p.tag, title: p.title }; } catch (e) { return null; } },
    probe: function (m) { try { var e = buildEvent(m); return e ? { key: e.key, title: e.title, opts: (e.options || []).map(function (o) { return o.key; }) } : null; } catch (err) { return { err: String(err) }; } },
    debugSet: function (o) { Object.assign(state.near, o); return true; },
    debugSetTop: function (o) { Object.assign(state, o); return true; },
    setSnap: function (m, o) { state.near.statsAtMonth = state.near.statsAtMonth || []; state.near.statsAtMonth[m] = Object.assign({}, state.near.statsAtMonth[m] || {}, o); return state.near.statsAtMonth[m]; },
    setStats: function (o) { state.near.stats = Object.assign({}, state.near.stats || {}, o); return state.near.stats; },
    prepRomance: function (stage, since, love) { var r = curRomance() || { name: '小张', charId: 'xz', gender: 'any', flags: {}, gapBonus: 0 }; r.stage = stage; r.since = since; r.love = love; state.near.romance = r; state.near.romanceSnap = []; state.near.flags = state.near.flags || {}; delete state.near.flags.gradChoice; return true; },
    inject: function (m, d) { state.near.decisions[m] = Object.assign({}, state.near.decisions[m] || {}, d); return true; },
    goto: function (m) { state.slider = m; runNearTo(m); if (typeof renderNear === 'function') { try { renderNear(); } catch (e) {} } return true; },
    testReceivable: function (amount, after) { state.near.receivables = state.near.receivables || []; state.near.receivables.push({ name: '测试朋友', amount: amount, due: state.slider + (after || 1), text: '测试' }); return state.near.receivables.length; },
    clearRomance: function () { state.near.romance = null; state.near.flags = state.near.flags || {}; delete state.near.flags.gradChoice; return true; },
    pathFor: function (ag) { var old = state.near.afterGrad; state.near.afterGrad = ag; var p = null; try { p = lifePathBase(); } catch (e) {} state.near.afterGrad = old; return p ? { id: p.id, tag: p.tag, title: p.title } : null; },
    ach: function () { return Object.keys(progress.achievements); },
    checkAch: function () { try { return checkAchievements(); } catch (err) { return 'ERR:' + err.message; } },
    pickPhoto: function (family, body, social) {
      try {
        var st = state.near.stats || (state.near.stats = {});
        var ob = st.body, os = st.social;
        if (typeof body === 'number') st.body = body;
        if (typeof social === 'number') st.social = social;
        var r = pickPhotoVariant(family, 'test');
        st.body = ob; st.social = os;
        return r;
      } catch (err) { return 'ERR:' + err.message; }
    },
    photo: function (m) {
      try { var e = eventFor(m); var p = photoFor(e, state.near.decisions[m]); return p ? p.src : null; } catch (err) { return 'ERR:' + err.message; }
    },
    ending: function () { go('ending'); },
      state: function () {
        var r = curRomance();
        return {
          romance: r ? { name: r.name, charId: r.charId, gender: r.gender, stage: r.stage, flags: r.flags, gapBonus: r.gapBonus, since: r.since } : null,
          focus: state.near.focus, focusSlots: state.near.focusSlots, moneyView: state.near.moneyView,
          gap: loveGap(), romanceIntent: state.romanceIntent, slowId: state.near.slowId, noRomance: !!(state.near.flags && state.near.flags.noRomance), month: state.slider, partnerGender: state.partnerGender, afterGrad: state.near.afterGrad, stats: state.near.stats, receivables: state.near.receivables || [], repaid: state.near.repaidByMonth || {}, recurring: state.near.recurring, joint: state.near.joint, installments: state.near.installments, debt: state.near.debt, overdue: !!(state.near.flags && state.near.flags.debtOverdue), income: monthlyAllowance(state.slider), cash: state.near.cash, debtSum: debtTotal(), friends: state.near.friends, favors: state.near.favors, friendLog: state.near.friendLog, missed: state.near.missed, loveSpent: state.near.loveSpent, lastAutoSave: state.near.lastAutoSave, lastChallengeSave: state.near.lastChallengeSave, decChoice: (state.near.decisions[state.slider] || {}).eventChoice || null, decBorrow: (state.near.decisions[state.slider] || {}).borrow || null, slider: state.slider, money: state.near.money, skill: state.near.skill, memory: state.near.memory, relation: state.near.relation, freedom: state.near.freedom, decCount: Object.keys(state.near.decisions || {}).length, curPlan: (state.near.decisions[state.slider] || {}).plan || null, dec0: state.near.decisions[0] || null, ev0Key: (function () { try { var e = eventFor(0); return e ? e.key : null; } catch (e) { return 'ERR'; } })()
    
        };
      },
    decide: function (m, key) { state.slider = m; decideEvent(key, { companion: 'solo' }); },
    next: function () { nextMonth(); },
    /** 程序化跑 N 个月：优先选恋爱/关系选项，其余选第一个。返回每月事件日志。 */
    auto: function (months, prefOverride) {
      var log = [];
      var pref = prefOverride || ['inst', 'talk', 'confess', 'with', 'yes', 'go', 'pen', 'cook', 'help', 'adjust', 'apologize', 'explain', 'stay', 'library', 'club', 'half', 'normal', 'rest', 'cheap', 'cut'];
      for (var m = 0; m < months; m++) {
        state.slider = m;
        var ev = eventFor(m);
        if (ev && ev.options && ev.options.length && !(state.near.decisions[m] && state.near.decisions[m].eventChoice)) {
          var picked = null;
          for (var pi = 0; pi < pref.length && !picked; pi++) {
            picked = ev.options.filter(function (o) { return o.key === pref[pi]; })[0] || null;
          }
          if (!picked) picked = ev.options[0];
          decideEvent(picked.key, { companion: 'solo', autoBorrow: 'family' });
          log.push({ m: m, key: ev.key, title: ev.title, chose: picked.key });
        }
        var d = state.near.decisions[m];
        if (d && !d.plan) { var f = monthFreeMoney(m); if (f > 0) { d.plan = { money: f }; runNearTo(m); } }
        if (m < months - 1) nextMonth();
      }
      return { log: log, romance: state.near.romance, log2: state.near.romanceLog, mv: playerMoneyView(), gap: loveGap() };
    },
    fastStart: function (s) { try { fastStart(s || 'balanced'); return true; } catch (e) { return String(e); } },
    fastDirect: function (s) { try { fastDirect(s || 'balanced'); return true; } catch (e) { return String(e); } },
    snapshot: function () {
      try {
        var n = state.near;
        return { month: state.slider, cash: Math.round(n.cash), money: Math.round(n.money), total: nearPocketTotal(), debt: JSON.parse(JSON.stringify(n.debt || {})), installments: JSON.parse(JSON.stringify(n.installments || [])), events: (n.events || []).slice(-8), decisions: JSON.parse(JSON.stringify(n.decisions || {})), plans: JSON.parse(JSON.stringify(n.plans || {})), afterGrad: n.afterGrad || null, flags: JSON.parse(JSON.stringify(n.flags || {})), recurring: JSON.parse(JSON.stringify(n.recurring || [])), romance: JSON.parse(JSON.stringify(n.romance || null)), romanceLog: JSON.parse(JSON.stringify(n.romanceLog || [])), romanceMet: JSON.parse(JSON.stringify(n.romanceMet || {})), slowId: n.slowId || null };
      } catch (e) { return { error: String(e) }; }
    },
    fastInfo: function () {
      try {
        var f = state.fast || {};
        var p = lifePathBase();
        var sc = document.querySelector('.screen.is-active');
        return { strategy: f.strategy || null, direct: !!f.direct, nodes: f.nodesSeen || 0, nodeNo: f.nodeNo || 0, screen: sc && sc.dataset ? sc.dataset.screen : '', path: { id: p.id, tag: p.tag, title: p.title }, stats: state.near.stats, flags: state.near.flags, afterGrad: state.near.afterGrad || null, romance: state.near.romance ? { stage: state.near.romance.stage, love: state.near.romance.love, name: state.near.romance.name } : null, money: Math.round(state.near.money), cash: Math.round(state.near.cash), debt: Math.round(debtTotal()), total: nearPocketTotal(), slider: state.slider, budget: state.budget, amount: state.amount, habit: state.habit, free: monthFreeMoney(state.slider) };
      } catch (e) { return { error: String(e) }; }
    },
    };
  }
  if (!loadShared() && !deepLink()) {
    go('cover');
    try {
      var __fq = new URLSearchParams(location.search);
      var __fmode = __fq.get('fast');
      var __fs = __fq.get('s') || 'balanced';
      if (__fmode === '1') { fastSetStrategyChip(__fs); openFastModal(__fs); }
      else if (__fmode === 'direct') { fastDirect(__fs); }
    } catch (e) {}
  }
})();
