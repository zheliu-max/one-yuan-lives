/* 恋爱对象池：五个性别中性的角色
 * 名字本身不分男女，性别在运行时由玩家「吸引对象」决定。
 * moneyView：0–10，越低越省，越高越能花。
 */
window.ROMANCE_CHARS = [
  {
    id: 'xb',
    name: '小白',
    moneyView: 2,
    scene: '图书馆',
    tags: ["study","library"],
    look: '穿得很干净，但不新。',
    traits: ['安静', '克制', '话少'],
    minefield: '被说抠门、被同情',
    family: '父母在外打工，从小学会算账',
    intro: '四楼，你要找的那本书只剩一本。一只手先伸了过去。',
    lines: ['「你先看。」', '「我也不是非要今天看。」'],
    stories: [
      { key: 'xb-1', title: '闭馆', text: '图书馆闭馆，TA把外套递过来，自己穿着单衣走回去。' },
      { key: 'xb-2', title: '便利店', text: '你发现TA周末在便利店兼职，一小时 18 块。TA看见你，先把工牌翻了过去。' },
      { key: 'xb-3', title: '那支笔', text: 'TA送你一支 200 块的笔。后来你才知道，TA攒了三个月。' }
    ]
  },
  {
    id: 'xq',
    name: '小青',
    moneyView: 7,
    scene: '旅行 / 看展 / 演出',
    tags: ["travel","exp"],
    look: '背包里总有一本没看完的书。',
    traits: ['文艺', '感性', '想体验生活'],
    minefield: '被说幼稚、被限制自由',
    family: '父母做小生意，支持TA多见世面',
    intro: '展馆出口，TA在台阶上坐着，票根折成了书签。',
    lines: ['「这个展值回票价了。」', '「下次有好的还叫你。」'],
    stories: [
      { key: 'xq-1', title: '说走就走', text: '周五下课，TA说买了两张去黄山的票，第二天走。' },
      { key: 'xq-2', title: '那台相机', text: 'TA在柜台前站了二十分钟。5,000。TA说：「这是投资自己。」' },
      { key: 'xq-3', title: '毕业以后', text: 'TA说想 gap 一年，去西北。「趁年轻。」你家里可能不这么想。' }
    ]
  },
  {
    id: 'xj',
    name: '小金',
    moneyView: 6,
    scene: '同班 / 考研自习室',
    tags: ["study","exam"],
    look: '书包侧袋永远插着一支笔和一张写满数字的纸。',
    traits: ['务实', '目标明确', '爱记账'],
    minefield: '被说算计、被否定计划',
    family: '家里做小生意，从小看账本',
    intro: '考研自习室，TA把一张打印的复习表贴在桌角，边角对齐得很齐。',
    lines: ['「你来这个位置？这儿光线好。」', '「我先占着，你随便坐。」'],
    stories: [
      { key: 'xj-1', title: '记账表', text: 'TA把手机递过来。表格里连一瓶水都记。「这样心里有底。」' },
      { key: 'xj-2', title: '那个班', text: 'TA想报 8,000 的考研班，问你值不值。你的回答会暴露自己的钱观。' },
      { key: 'xj-3', title: '一起存', text: 'TA说：「我们每月各存 500 试试？」' }
    ]
  },
  {
    id: 'xl',
    name: '小蓝',
    moneyView: 8,
    scene: '社团',
    tags: ["social","club"],
    look: '永远是最先到、最后走的那一个。',
    traits: ['外向', '爱热闹', '朋友多'],
    minefield: '被扫兴、被管钱',
    family: '家境一般，父母惯着，从小没缺过零花',
    intro: '社团散会，TA拎着一袋没吃完的橘子，一路分给认识的人。',
    lines: ['「走啊，一起吃。」', '「你那份我请了，下次你请。」'],
    stories: [
      { key: 'xl-1', title: '第三次', text: '社团聚餐，TA抢着买单，说「下次你请」。你算了一下，这个月已经三次。' },
      { key: 'xl-2', title: '账单', text: 'TA的花呗账单被你不小心看到。TA笑着说：「下个月就还。」' },
      { key: 'xl-3', title: '花掉', text: 'TA说：「钱花了才是自己的，攒着干嘛。」' }
    ]
  },
  {
    id: 'xz',
    name: '小紫',
    moneyView: 4,
    scene: '勤工助学 / 兼职',
    tags: ["parttime","budget"],
    look: '手腕上有道洗不掉的墨，像是长期写字留下的。',
    traits: ['要强', '独立', '有点执拗'],
    minefield: '被同情、被替TA付钱',
    family: '单亲，母亲身体不好，从不主动提',
    intro: '勤工助学的排班表上，TA的名字出现得最多。',
    lines: ['「我排了，不用换。」', '「各付各的。」'],
    stories: [
      { key: 'xz-1', title: '各付各的', text: '你请TA吃饭，TA坚持各付各的。钱放在桌上，谁也没先动。' },
      { key: 'xz-2', title: '退回来', text: '你送TA的礼物被退了回来。TA说：「我不需要。」' },
      { key: 'xz-3', title: '住院', text: 'TA母亲住院，TA一个字都没说。你不问，TA不说；你问了，TA可能生气。' }
    ]
  }
];
