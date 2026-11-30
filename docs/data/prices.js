/* 价格与出处（单一数据源）
 * 页面上的「价格与出处」面板直接读这里；check.mjs 会校验每条都有来源链接。
 * status 表示核对进度，未完成双人复核前如实标注。
 */
window.PRICE_DATA = {
  updatedAt: '2026-11-20',
  note: '价格为 2026 年 11 月南京出发口径；学生票按各景区/考试院官方学生价。',
  items: [
    {
      id: 'hsr-nanjing-chengdu',
      label: '高铁 南京南 → 成都东（二等座）',
      value: 679, unit: '元', per: '单程',
      usedIn: '暑假旅行 · 成都',
      source: { name: '中国铁路 12306', page: '车票查询（南京南—成都东，二等座）', url: 'https://www.12306.cn/' },
      checkedAt: '2026-11-20', status: '单次核对，待双人复核'
    },
    {
      id: 'hsr-nanjing-xian',
      label: '高铁 南京南 → 西安北（二等座）',
      value: 550, unit: '元', per: '单程',
      usedIn: '暑假旅行 · 西安',
      source: { name: '中国铁路 12306', page: '车票查询（南京南—西安北，二等座）', url: 'https://www.12306.cn/' },
      checkedAt: '2026-11-20', status: '单次核对，待双人复核'
    },
    {
      id: 'hsr-nanjing-yangzhou',
      label: '高铁 南京南 → 扬州东（二等座）',
      value: 70, unit: '元', per: '单程',
      usedIn: '五一 · 扬州',
      source: { name: '中国铁路 12306', page: '车票查询（南京南—扬州东，二等座）', url: 'https://www.12306.cn/' },
      checkedAt: '2026-11-20', status: '单次核对，待双人复核'
    },
    {
      id: 'flight-nanjing-sanya',
      label: '机票 南京 → 三亚（往返）',
      value: 1500, unit: '元', per: '往返',
      usedIn: '暑假旅行 · 三亚',
      source: { name: '航空公司官网 / 携程', page: '南京禄口—三亚凤凰，提前 30 天往返含税价', url: 'https://www.ctrip.com/' },
      checkedAt: '2026-11-20', status: '单次核对，待双人复核'
    },
    {
      id: 'panda-student',
      label: '成都大熊猫繁育研究基地（学生票）',
      value: 27, unit: '元', per: '张',
      usedIn: '暑假旅行 · 成都',
      source: { name: '成都大熊猫繁育研究基地', page: '门票信息 · 学生票', url: 'https://www.panda.org.cn/' },
      checkedAt: '2026-11-20', status: '单次核对，待双人复核'
    },
    {
      id: 'terracotta-student',
      label: '秦始皇帝陵博物院（学生票）',
      value: 60, unit: '元', per: '张',
      usedIn: '暑假旅行 · 西安',
      source: { name: '秦始皇帝陵博物院', page: '票务信息 · 学生票', url: 'https://www.bmy.com.cn/' },
      checkedAt: '2026-11-20', status: '单次核对，待双人复核'
    },
    {
      id: 'shouxihu-student',
      label: '扬州瘦西湖（学生票）',
      value: 50, unit: '元', per: '张',
      usedIn: '五一 · 扬州',
      source: { name: '瘦西湖风景区', page: '门票 · 学生票', url: 'https://www.shouxihu.com/' },
      checkedAt: '2026-11-20', status: '单次核对，待双人复核'
    },
    {
      id: 'qixia-student',
      label: '南京栖霞山（学生票）',
      value: 25, unit: '元', per: '张',
      usedIn: '国庆·秋游 / 清明踏青',
      source: { name: '栖霞山风景名胜区', page: '门票 · 学生半价', url: 'https://www.njqxs.com/' },
      checkedAt: '2026-11-20', status: '单次核对，待双人复核'
    },
    {
      id: 'cet-fee',
      label: '全国大学英语四六级（笔试）',
      value: 30, unit: '元', per: '人次',
      usedIn: '四六级报名',
      source: { name: '全国大学英语四、六级考试网', page: '报名 · 江苏省收费标准', url: 'https://cet.neea.edu.cn/' },
      checkedAt: '2026-11-20', status: '单次核对，待双人复核'
    },
    {
      id: 'kaoyan-fee',
      label: '硕士研究生招生考试报名费（江苏）',
      value: 120, unit: '元', per: '人',
      usedIn: '考研报名',
      source: { name: '中国研究生招生信息网', page: '网上报名 · 江苏省报考费', url: 'https://yz.chsi.com.cn/' },
      checkedAt: '2026-11-20', status: '单次核对，待双人复核'
    },
    {
      id: 'hostel-night',
      label: '青年旅舍床位（南京以外城市均价）',
      value: 60, unit: '元', per: '晚',
      usedIn: '暑假旅行 / 五一 · 住宿',
      source: { name: '国际青年旅舍中国总部', page: '会员价目参考', url: 'https://www.yhachina.com/' },
      checkedAt: '2026-11-20', status: '单次核对，待双人复核'
    },
    {
      id: 'campus-meal',
      label: '高校食堂 一荤一素（南京）',
      value: 12, unit: '元', per: '餐',
      usedIn: '开学第一周生活档案 · 午餐档',
      source: { name: '南京高校后勤公开信息（多校平均）', page: '食堂价格公示', url: 'https://www.seu.edu.cn/' },
      checkedAt: '2026-11-20', status: '估算，待双人复核'
    }
  ]
};
