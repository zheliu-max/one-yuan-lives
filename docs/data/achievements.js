/* 成就与结局图鉴数据（纯数据 + 判定函数，无副作用）
 * 判定上下文 ctx 由 app.js 组装：
 *   ctx.stats / pockets / total / cash / relations / relTotal / relMax
 *   ctx.romance / romanceLog / flags / decisions / events / counters
 *   ctx.endingId / unlockedEndings / games / budget
 *   ctx.chosen(eventKey, choiceKey) / hasEvent(name) / nearCount()
 */
(function () {
  'use strict';

  var A = window.ACHIEVEMENTS = [];

  function add(o) { A.push(o); }
  function n(c) { return c || {}; }
  function stat(c, k) { return (c.stats && c.stats[k]) || 0; }
  function pocket(c, k) { return (c.pockets && c.pockets[k]) || 0; }
  function ctr(c, k) { return (c.counters && c.counters[k]) || 0; }
  function logHas(c, kind) { return (c.romanceLog || []).some(function (x) { return x.kind === kind; }); }
  function logText(c, re) { return (c.romanceLog || []).some(function (x) { return re.test(x.text || ''); }); }
  function ends(c) { return Object.keys(c.unlockedEndings || {}).length; }

  /* ============================ 财务（14） ============================ */
  add({ id: 'money-first', cat: '财务', rarity: 1, name: '第一笔巨款', desc: '第一次存下钱', check: function (c) { return c.total > 0; } });
  add({ id: 'money-1k', cat: '财务', rarity: 1, name: '四位数达成', desc: '五口袋合计突破 1,000 元', check: function (c) { return c.total >= 1000; } });
  add({ id: 'money-10k', cat: '财务', rarity: 2, name: '万元户（复古款）', desc: '五口袋合计突破 10,000 元', check: function (c) { return c.total >= 10000; } });
  add({ id: 'money-50k', cat: '财务', rarity: 3, name: '五万，稳了', desc: '五口袋合计突破 50,000 元', check: function (c) { return c.total >= 50000; } });
  add({
    id: 'money-all', cat: '财务', rarity: 2, name: '我全都要', desc: '五个口袋各留 1,000 元以上',
    check: function (c) { return ['money', 'skill', 'memory', 'relation', 'freedom'].every(function (k) { return pocket(c, k) >= 1000; }); }
  });
  add({ id: 'money-hamster', cat: '财务', rarity: 2, name: '仓鼠型选手', desc: '钱袋里存到 30,000 元', check: function (c) { return pocket(c, 'money') >= 30000; } });
  add({ id: 'money-moon', cat: '财务', rarity: 1, name: '月光族本王', desc: '连续 12 个月月底手头不足 100 元', check: function (c) { return ctr(c, 'brokeMax') >= 12; } });
  add({ id: 'money-assassin', cat: '财务', rarity: 1, name: '钱包刺客', desc: '现金跌破 −1,000 元', check: function (c) { return c.cash <= -1000; } });
  add({ id: 'money-stock', cat: '财务', rarity: 2, name: '囤货的快乐', desc: '双十一囤货 4 次', check: function (c) { return ctr(c, 'stockpile') >= 4; } });
  add({
    id: 'money-truth', cat: '财务', rarity: 2, name: '真香', desc: '前三年从不囤货，第四年开始囤',
    check: function (c) { return ctr(c, 'stockLate') >= 1; }
  });
  add({ id: 'money-detox', cat: '财务', rarity: 2, name: '断舍离', desc: '连续 6 个月没有任何非必要支出', check: function (c) { return ctr(c, 'noBuyMax') >= 6; } });
  add({ id: 'money-revenge', cat: '财务', rarity: 2, name: '报复性消费', desc: '某个月一次性花掉 2,000 元以上', check: function (c) { return ctr(c, 'maxMonthSpend') > 2000; } });
  
  add({ id: 'money-redpacket', cat: '财务', rarity: 1, name: '压岁钱保卫战', desc: '压岁钱一分没花', check: function (c) { return c.chosen('newyear', 'save'); } });

  /* ============================ 学业（11） ============================ */
  add({ id: 'study-early', cat: '学业', rarity: 1, name: '早八人', desc: '连续 6 个月学业上涨', check: function (c) { return ctr(c, 'studyUpMax') >= 6; } });
  
  add({ id: 'study-fail', cat: '学业', rarity: 1, name: '挂科警告', desc: '第一次挂科', check: function (c) { return ctr(c, 'fails') >= 1; } });
  add({ id: 'study-fail3', cat: '学业', rarity: 2, name: '重修重开', desc: '挂了三次课', check: function (c) { return ctr(c, 'fails') >= 3; } });
  add({ id: 'study-scholar', cat: '学业', rarity: 2, name: '奖学金到账', desc: '拿到一次奖学金', check: function (c) { return c.chosen('scholar-apply', 'full'); } });
  add({ id: 'study-max', cat: '学业', rarity: 3, name: '卷王', desc: '学业达到 10.0', check: function (c) { return stat(c, 'study') >= 10; } });
  add({ id: 'study-baoyan', cat: '学业', rarity: 3, name: '保研上岸', desc: '走出"保研"结局', check: function (c) { return c.endingId === 'baoyan' || c.endingId === 'baoyan-rel'; } });
  add({ id: 'study-kaoyan', cat: '学业', rarity: 2, name: '考研人的自我修养', desc: '走出"考研上岸"结局', check: function (c) { return c.endingId === 'kaoyan'; } });
  add({ id: 'study-delay', cat: '学业', rarity: 1, name: '延毕，再读一年', desc: '走出"延期毕业"结局', check: function (c) { return c.endingId === 'delay'; } });
  add({ id: 'study-contest', cat: '学业', rarity: 1, name: '竞赛选手', desc: '参加一次学科竞赛', check: function (c) { return c.chosen('contest', 'join'); } });
  add({ id: 'study-lead', cat: '学业', rarity: 2, name: '组会战神', desc: '三次小组作业当牵头人', check: function (c) { return ctr(c, 'ledGroups') >= 3; } });

  /* ============================ 社交（10） ============================ */
  add({ id: 'social-i', cat: '社交', rarity: 1, name: 'i 人', desc: '社交降到 1.0 以下', check: function (c) { return stat(c, 'social') <= 1; } });
  add({ id: 'social-e', cat: '社交', rarity: 2, name: 'e 人', desc: '社交达到 8.0', check: function (c) { return stat(c, 'social') >= 8; } });
  add({ id: 'social-max', cat: '社交', rarity: 3, name: '社牛天花板', desc: '社交达到 10.0', check: function (c) { return stat(c, 'social') >= 10; } });
  add({ id: 'social-best', cat: '社交', rarity: 2, name: '铁子', desc: '有个朋友的关系值达到 6', check: function (c) { return c.relMax >= 6; } });
  add({ id: 'social-debt', cat: '社交', rarity: 1, name: '人情债最难还', desc: '借给室友 800 元', check: function (c) { return c.chosen('roommate-borrow', 'lend'); } });
  
  add({ id: 'social-shine', cat: '社交', rarity: 2, name: '显眼包', desc: '上台做一次经验分享', check: function (c) { return c.chosen('th-exp-high', 'talk'); } });
  add({
    id: 'social-out', cat: '社交', rarity: 1, name: '班级编外人员', desc: '所有朋友的关系值加起来不到 1',
    check: function (c) { return Object.keys(c.relations || {}).length >= 2 && c.relTotal <= 1; }
  });
  add({ id: 'social-groomsman', cat: '社交', rarity: 2, name: '婚礼上的那个人', desc: '去给朋友当一次伴郎或伴娘', check: function (c) { return c.chosen('th-social-high', 'groom'); } });
  add({ id: 'social-value', cat: '社交', rarity: 2, name: '情绪价值提供商', desc: '所有朋友的关系值总和达到 15', check: function (c) { return c.relTotal >= 15; } });

  /* ============================ 经历（10） ============================ */
  add({ id: 'exp-first', cat: '经历', rarity: 1, name: '第一次出远门', desc: '完成第一次旅行', check: function (c) { return ctr(c, 'trips') >= 1; } });
  add({ id: 'exp-special', cat: '经历', rarity: 2, name: '特种兵旅行', desc: '同一年里出门两次以上', check: function (c) { return c.tripsMaxInYear >= 2; } });
  add({ id: 'exp-spur', cat: '经历', rarity: 1, name: '说走就走', desc: '临时补一趟短途旅行', check: function (c) { return c.chosen('th-exp-low', 'go'); } });
  add({ id: 'exp-4', cat: '经历', rarity: 2, name: '走遍四方', desc: '去过 4 个不同的目的地', check: function (c) { return c.places >= 4; } });
  add({ id: 'exp-concert', cat: '经历', rarity: 1, name: '演唱会现场', desc: '看一场演唱会', check: function (c) { return c.concerts >= 1; } });
  add({ id: 'exp-inner', cat: '经历', rarity: 2, name: '内场显眼包', desc: '抢到一次内场票', check: function (c) { return c.innerTier >= 1; } });
  add({ id: 'exp-fake', cat: '经历', rarity: 1, name: '假票惊魂', desc: '从黄牛手里买到假票', check: function (c) { return c.fakeTicket >= 1; } });
  add({ id: 'exp-max', cat: '经历', rarity: 3, name: '一直在路上', desc: '经历达到 10.0', check: function (c) { return stat(c, 'exp') >= 10; } });
  add({ id: 'exp-home', cat: '经历', rarity: 1, name: '家里蹲', desc: '经历降到 1.0 以下', check: function (c) { return stat(c, 'exp') <= 1; } });
  add({ id: 'exp-nanjing', cat: '经历', rarity: 1, name: '南京人不逛南京', desc: '四年过去，一次都没出过南京', check: function (c) { return (c.counters.months || 0) >= 48 && ctr(c, 'trips') === 0; } });

  /* ============================ 身体（8） ============================ */
  add({ id: 'body-max', cat: '身体', rarity: 3, name: '铁人（不是三项）', desc: '身体达到 10.0', check: function (c) { return stat(c, 'body') >= 10; } });
  add({ id: 'body-down', cat: '身体', rarity: 1, name: '早睡是不可能早睡的', desc: '连续 6 个月身体下降', check: function (c) { return ctr(c, 'bodyDownMax') >= 6; } });
  add({ id: 'body-endure', cat: '身体', rarity: 1, name: '硬扛选手', desc: '生病硬扛三次', check: function (c) { return ctr(c, 'endure') >= 3; } });
  add({
    id: 'body-gym', cat: '身体', rarity: 1, name: '健身房年卡受害者', desc: '办了卡，身体还是没上去',
    check: function (c) { return c.chosen('gym-card', 'buy') && stat(c, 'body') < 7; }
  });
  add({ id: 'body-fittest', cat: '身体', rarity: 1, name: '体测生死线', desc: '体测全优被选进校队', check: function (c) { return c.chosen('th-body-high', 'team'); } });
  add({ id: 'body-sick', cat: '身体', rarity: 1, name: '病号', desc: '身体降到 1.0 以下', check: function (c) { return stat(c, 'body') <= 1; } });
  add({ id: 'body-sick3', cat: '身体', rarity: 1, name: '碳水快乐', desc: '生病三次以上', check: function (c) { return c.illness >= 3; } });
  add({ id: 'body-reboot', cat: '身体', rarity: 2, name: '重启计划', desc: '身体从 2 以下回到 6 以上', check: function (c) { return ctr(c, 'bodyMin') <= 2 && stat(c, 'body') >= 6; } });

  /* ============================ 恋爱（10） ============================ */
  add({ id: 'love-first', cat: '恋爱', rarity: 1, name: '初恋这件小事', desc: '第一次和一个人在一起', check: function (c) { return logHas(c, 'start'); } });
  add({ id: 'love-max', cat: '恋爱', rarity: 3, name: '白月光', desc: '好感度达到 10', check: function (c) { return !!(c.romance && c.romance.love >= 10); } });
  add({ id: 'love-split', cat: '恋爱', rarity: 1, name: '好聚好散', desc: '经历一次分手', check: function (c) { return logHas(c, 'end'); } });
  add({ id: 'love-same-city', cat: '恋爱', rarity: 2, name: '同城恋', desc: '毕业时选择去同一个城市', check: function (c) { return c.chosen('love-graduation', 'together'); } });
  add({ id: 'love-longdist', cat: '恋爱', rarity: 1, name: '异地恋存活报告', desc: '毕业时选择先异地', check: function (c) { return c.chosen('love-graduation', 'apart'); } });
  add({ id: 'love-solo', cat: '恋爱', rarity: 1, name: 'solo 一整局', desc: '七年里没有进入恋爱关系', check: function (c) { return (c.counters.months || 0) >= 84 && logHas(c, 'start') === false; } });
  add({ id: 'love-near', cat: '恋爱', rarity: 1, name: '差点爱上', desc: '记录三次"差点"', check: function (c) { return c.nearCount() >= 3; } });
  add({ id: 'love-brain', cat: '恋爱', rarity: 1, name: '全情投入', desc: '恋爱期间学业掉了 2 点以上', check: function (c) { return ctr(c, 'loveStudyDrop') >= 2; } });
  add({ id: 'love-mature', cat: '恋爱', rarity: 2, name: '成熟的恋爱', desc: '恋爱期间学业没有退步', check: function (c) { return logHas(c, 'start') && ctr(c, 'loveStudyDrop') === 0 && (c.counters.months || 0) >= 24; } });
  add({ id: 'love-both', cat: '恋爱', rarity: 3, name: '双向奔赴', desc: '好感 8 以上且毕业去同一个城市', check: function (c) { return !!(c.romance && c.romance.love >= 8) && c.chosen('love-graduation', 'together'); } });

  /* ============================ 意外与换挡（8） ============================ */
  add({ id: 'acc-phone', cat: '意外', rarity: 1, name: '大意了，没有闪', desc: '手机被偷一次', check: function (c) { return c.phone >= 1; } });
  add({ id: 'acc-fraud', cat: '意外', rarity: 1, name: '反诈 APP 代言人', desc: '被诈骗但及时止损', check: function (c) { return c.chosen('accident', 'stop') || c.chosen('fraud', 'stop'); } });
  add({ id: 'acc-zero', cat: '意外', rarity: 3, name: '零事故玩家', desc: '七年一次意外都没碰到', check: function (c) { return (c.counters.months || 0) >= 84 && c.accidents === 0; } });
  add({ id: 'gear-master', cat: '换挡', rarity: 2, name: '时间管理大师', desc: '降档三次，且每次都按时回调', check: function (c) { return c.gearCount === 3 && !c.flags.delay; } });
  add({ id: 'gear-perm', cat: '换挡', rarity: 1, name: '由奢入俭难', desc: '累计降档超过 3 次，从此不再回调', check: function (c) { return c.gearCount > 3; } });
  add({ id: 'gear-break', cat: '换挡', rarity: 1, name: '破防了', desc: '连续两个月选择降档', check: function (c) { return ctr(c, 'gearBackToBack') >= 1; } });
  add({ id: 'gear-calm', cat: '换挡', rarity: 2, name: '心态真好', desc: '降档当月身体和社交都没掉', check: function (c) { return ctr(c, 'gearCalm') >= 1; } });
  add({ id: 'acc-lucky', cat: '意外', rarity: 3, name: '天选之子', desc: '同一年里碰到两次意外', check: function (c) { return c.accidentsInYear >= 2; } });

  /* ============================ 元游戏（4，含隐藏） ============================ */
  add({ id: 'meta-video', cat: '元游戏', rarity: 1, name: '导演', desc: '生成一次回顾视频', check: function (c) { return c.flags.videoDone === true; } });
  add({ id: 'meta-end5', cat: '元游戏', rarity: 2, name: '收藏家', desc: '解锁 5 个结局', check: function (c) { return ends(c) >= 5; } });
  add({ id: 'meta-end16', cat: '元游戏', rarity: 3, name: '人生图鉴', desc: '解锁全部 17 个结局', check: function (c) { return ends(c) >= 17; } });
  add({ id: 'meta-manual', cat: '元游戏', rarity: 3, name: '慢生活', desc: '84 个月全部亲手决定，不快进、不用学年模式', check: function (c) { return ctr(c, 'manual') >= 84 && ctr(c, 'auto') === 0; } });

  /* ============================ 隐藏成就（3） ============================ */
  add({
    id: 'hidden-sky', cat: '隐藏', rarity: 3, hidden: true, name: '天机不可泄露',
    desc: '在某个奇怪的组合下活成了自己', check: function (c) { return stat(c, 'study') >= 8 && stat(c, 'social') <= 2; }
  });
  add({
    id: 'hidden-reverse', cat: '隐藏', rarity: 3, hidden: true, name: '反向人生',
    desc: '五个口袋都不到 100，但顺利毕业', check: function (c) { return c.endingId === 'normal' && c.total <= 500; }
  });
  add({
    id: 'hidden-true', cat: '隐藏', rarity: 2, hidden: true, name: '过于真实',
    desc: '连续 12 个月都选了最省的那个选项', check: function (c) { return ctr(c, 'frugalMax') >= 12; }
  });

/* ============================ 朋友（4，M2） ============================ */
add({ id: 'friend-first', cat: '朋友', rarity: 1, name: '多条朋友多条路', desc: '第一次听进朋友的话，或收下一份人情', check: function (c) { return (c.n.friendLog || []).length >= 1 || (c.favors || []).length >= 1; } });
add({ id: 'friend-trust', cat: '朋友', rarity: 2, name: '能托付', desc: '有一位朋友对你的信任达到 4', check: function (c) { return Object.keys(c.friends).some(function (k) { return (c.friends[k].trust || 0) >= 4; }); } });
add({ id: 'friend-favor', cat: '朋友', rarity: 2, name: '人情两清', desc: '还清三次以上的人情', check: function (c) { return (c.favors || []).filter(function (x) { return x.owed === false; }).length >= 3; } });
add({ id: 'friend-fade', cat: '朋友', rarity: 2, name: '躺在通讯录里的人', desc: '结局时，有位朋友已经四个月没联系', check: function (c) { return !!c.endingId && Object.keys(c.friends).some(function (k) { var f = c.friends[k]; return f.lastAt > 0 && (c.slider - f.lastAt) >= 4; }); } });

/* ============================ 挑战（3，M3） ============================ */
add({ id: 'ch-first', cat: '挑战', rarity: 1, name: '挑战者', desc: '完成任意一局挑战模式', check: function (c) { return !!c.endingId && !!c.challenge; } });
add({ id: 'ch-survive', cat: '挑战', rarity: 2, name: '1200 也能活', desc: '用 1200 生存挑战走到结局', check: function (c) { return !!c.endingId && c.challenge === 'survive'; } });
add({ id: 'ch-80', cat: '挑战', rarity: 3, name: '高分选手', desc: '挑战得分达到 80 分以上', check: function (c) { return !!c.endingId && !!c.challenge && c.challengeScore >= 80; } });

/* ============================ 钱系统（2，M1） ============================ */
add({ id: 'inst-clear', cat: '财务', rarity: 2, name: '分期还清了', desc: '用过分期，结局时已经全部还完', check: function (c) { return !!c.endingId && !!c.flags.instEver && (c.installments || []).length === 0; } });
add({ id: 'debt-free', cat: '财务', rarity: 2, name: '无债毕业', desc: '借过钱，结局时负债为零', check: function (c) { return !!c.endingId && !!c.flags.debtEver && !((c.debt.family || 0) + (c.debt.friend || 0) + (c.debt.online || 0)); } });

/* ============================ 恋爱（1，M4） ============================ */
add({ id: 'love-cost', cat: '恋爱', rarity: 2, name: '为爱买单', desc: '七年里为恋爱花掉一万元以上', check: function (c) { return (c.loveSpent || 0) >= 10000; } });

/* ============================ 元游戏 / 隐藏（3，M3–M4） ============================ */
add({ id: 'share-one', cat: '元游戏', rarity: 1, name: '传下去', desc: '把这一局分享出去', check: function (c) { return (c.shareCount || 0) >= 1; } });
add({ id: 'crisis-survive', cat: '隐藏', rarity: 2, name: '撑过来了', desc: '触发并处理过一次超支危机', check: function (c) { return typeof c.flags.crisisAt === 'number'; } });
add({ id: 'missed-two', cat: '隐藏', rarity: 2, name: '过了这村', desc: '错过两次限时窗口', check: function (c) { return (c.missed || []).length >= 2; } });

  /* ============================ 结局图鉴（16） ============================ */
  window.ENDINGS_CATALOG = [
    { id: 'delay', name: '延期毕业', hint: '有一门课一直没修完' },
    { id: 'body-red', name: '身体先亮红灯', hint: '把身体用到极限' },
    { id: 'both-up', name: '两个人一起往上走', hint: '学业和感情同时在线' },
    { id: 'baoyan-rel', name: '保研（带着人脉）', hint: '成绩好，人缘也好' },
    { id: 'baoyan', name: '保研', hint: '学业极高，且六级过关' },
    { id: 'cet-block', name: '六级这一关', hint: '成绩够保研，只差一条 425 的线' },
    { id: 'kaoyan', name: '考研上岸', hint: '学业较高' },
    { id: 'together', name: '两个人一起走', hint: '毕业时仍在一起' },
    { id: 'longdist', name: '先异地试试', hint: '没分手，只是先分开' },
    { id: 'ended', name: '谈过，但没走到最后', hint: '爱过，然后分开' },
    { id: 'ontheroad', name: '一直在路上', hint: '经历极高' },
    { id: 'work', name: '直接工作', hint: '经历较高' },
    { id: 'firstpot', name: '带着第一桶金', hint: '攒下一笔钱毕业' },
    { id: 'network', name: '人脉很厚', hint: '社交极高' },
    { id: 'single-near', name: '一个人也很好', hint: '有几次差点，但都没走那一步' },
    { id: 'single', name: '独行的四年', hint: '没恋爱，但七年没白过' },
    { id: 'normal', name: '普通地毕业', hint: '和大多数人一样' }
  ];
})();
