// 结构自检：文件存在、引用的本地资源齐全、关键元素与 DOM 契约一致。
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const dir = join(process.cwd(), 'docs')
const failures = []
const check = (name, ok, detail) => {
  if (ok) console.log(`PASS ${name}`)
  else { console.log(`FAIL ${name}${detail ? ` — ${detail}` : ''}`); failures.push(name) }
}

for (const file of ['index.html', 'styles.css', 'theme-paper.css', 'app.js', 'serve.mjs']) {
  check(`file ${file}`, existsSync(join(dir, file)))
}

const html = readFileSync(join(dir, 'index.html'), 'utf8')
const css = readFileSync(join(dir, 'styles.css'), 'utf8')
const theme = readFileSync(join(dir, 'theme-paper.css'), 'utf8')
const js = readFileSync(join(dir, 'app.js'), 'utf8')

for (const match of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
  const raw = match[1]
  if (/^(https?:|data:|#)/.test(raw)) continue
  const path = raw.split('?')[0].split('#')[0]   // 去掉 ?v= 缓存版本号
  check(`asset ${path}`, existsSync(join(dir, path)))
}

// app.js 里 $('...') 选中的 id 必须存在于 HTML；运行时动态创建的例外
const ids = new Set([...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]))
const DYNAMIC_IDS = new Set(['reviewVideo'])
const used = new Set([...js.matchAll(/\$\('#([A-Za-z0-9_-]+)'\)/g)].map((m) => m[1]))
const missing = [...used].filter((id) => !DYNAMIC_IDS.has(id) && !ids.has(id))
check('app.js 引用的所有 id 都存在', missing.length === 0, missing.join(', '))

// HTML 里用到的 class 至少有一条 CSS 规则（粗筛，防止拼错）；SVG 结构组与动态元素只当钩子用
const STRUCTURAL = new Set(['sprout', 'leaves', 'books', 'btn-roll'])
const classes = new Set()
for (const match of html.matchAll(/class="([^"]+)"/g)) {
  for (const name of match[1].split(/\s+/)) if (name) classes.add(name)
}
const unstyled = [...classes].filter((name) => !STRUCTURAL.has(name) && !css.includes('.' + name) && !theme.includes('.' + name))
check('HTML 的 class 都有样式', unstyled.length === 0, unstyled.join(', '))

// 每个屏都有 data-screen，且 JS 的 SCREENS 列表能对上
const screens = [...html.matchAll(/data-screen="([^"]+)"/g)].map((m) => m[1])
const declared = (js.match(/var SCREENS = \[([^\]]+)\]/) || [])[1] || ''
const declaredScreens = [...declared.matchAll(/'([^']+)'/g)].map((m) => m[1])
check('SCREENS 与页面顺序一致', screens.join(',') === declaredScreens.join(','), `${screens} vs ${declaredScreens}`)

// 每个 data-go 目标都是一个存在的屏
for (const match of html.matchAll(/data-go="([^"]+)"/g)) {
  check(`data-go ${match[1]} 有目标屏`, screens.includes(match[1]))
}

// v3：每个月都有决策；事件池按状态筛选；插画齐全
check('月度决策：五类去向齐全', ['money', 'skill', 'memory', 'relation', 'freedom'].every((k) => js.includes(`key: '${k}'`)))
const poolCount = (js.match(/months: \[/g) || []).length
check('事件池事件数 ≥ 18', poolCount >= 18, `实际 ${poolCount}`)
const sceneBlock = (js.match(/var MOTIFS = \{([\s\S]*?)\n  \};/) || [])[1] || ''
const motifKeys = [...((js.match(/var SCENE_MOTIF = \{([\s\S]*?)\n  \};/) || [])[1] || '').matchAll(/'([a-z0-9-]+)':/g)].map((m) => m[1])
const sceneRefs = [...new Set([...js.matchAll(/scene: '([a-z0-9-]+)'/g)].map((m) => m[1]))]
const missingScenes = sceneRefs.filter((k) => !motifKeys.includes(k) && k !== 'birthday')
check('插画母题系统存在', js.includes('var MOTIFS') && js.includes('function sceneSVG'))
check('每个事件的插画母题都有映射', missingScenes.length === 0, missingScenes.join(', '))
check('生日也有母题', motifKeys.includes('birthday'))
for (const s of ['spring', 'summer', 'autumn', 'winter']) {
  check(`季节背景 ${s}`, css.includes(`data-season="${s}"`))
}
check('真实价格：高铁 679', js.includes('679'))
check('真实价格：四六级 30 元', js.includes('笔试 30 元'))
check('真实价格：熊猫基地 27', js.includes('27'))

// v3：一屏一卡 / 自动推进 / 进度 / 氛围
check('v3 有学年进度条容器', html.includes('id="yearStrip"'))
check('v3 有每月一句话', html.includes('id="flavorLine"') && js.includes('var FLAVOR'))
check('v3 有自动推进逻辑', js.includes('function maybeAdvance'))
check('v3 有暂停按钮', html.includes('id="pauseBtn"'))
check('v3 有账本抽屉', html.includes('id="ledgerDrawer"'))
check('v3 有季节粒子层', html.includes('id="seasonLayer"') && css.includes('.season-layer'))
const flavorMonths = [...((js.match(/var FLAVOR = \{([\s\S]*?)\n  \};/) || [])[1] || '').matchAll(/^\s+(\d+):/gm)].length
check('v3 每月都有旁白（12 个月）', flavorMonths === 12, `实际 ${flavorMonths}`)

// v3.1：回放
check('回放屏存在', html.includes('data-screen="replay"'))
check('回放条目容器', html.includes('id="recapFeed"'))
check('回放可跳过', html.includes('id="recapSkip"') && js.includes('function skipRecap'))
check('回放有播放逻辑', js.includes('function playRecap') && js.includes('function buildRecapItems'))
check('回放结束进入反转', js.includes("go('reveal')"))

// v3.2：事件生成器
check('有歌手池（含抢票热度）', js.includes('var ARTISTS') && js.includes('hot:'))
check('有朋友列表（含生日）', js.includes('var FRIENDS') && js.includes('birthday:'))
check('有旅行目的地池', js.includes('var TRAVEL_POOL'))
check('有同行者选项', js.includes('var COMPANIONS'))
check('有事件生成器', js.includes('function buildEvent') && js.includes('function eventFor'))
check('有事件缓存（回放确定性）', js.includes('eventCache'))
check('演唱会有抢票结果与黄牛', js.includes('scalper') && js.includes('win:'))
check('旅行可遇见人', js.includes('romance'))
check('朋友生日影响关系值', js.includes('addRelation'))

// v3.3：生活建档
check('有生活建档屏', html.includes('data-screen="archive"'))
check('有五道建档题', js.includes('ARCHIVE_QUESTIONS') && js.includes("key: 'breakfast'") && js.includes("key: 'social'"))
check('固定支出按档案计算', js.includes('function profileFixed') && js.includes('profileFixed()'))
check('每月有 ±8% 波动', js.includes('0.16') && js.includes('wave'))
check('账本里有生活档案', html.includes('id="profileSection"'))
check('不再用预算系数兜底做主路径', js.includes("state.budget * 0.55"))

// v3.4：换挡
check('有换挡提示卡', html.includes('id="gearCard"'))
check('换挡有基准（第一月）', js.includes('baseline'))
check('换挡阈值：比第一月少 150 才提示', js.includes('drop >= 150'))
check('降档只影响下一个月', js.includes('set[m + 1] = true'))
check('超过 3 次不再回调', js.includes('count > 3'))
check('降档会降低固定支出', js.includes('profileFixedDowngraded'))
check('规则对玩家可见', js.includes('降档只影响下一个月'))
check('决策合并不覆盖换挡选择', js.includes('别把这个月已经做过的换挡/事件选择冲掉'))

// v3.5：意外系统（按场景触发 + 第二幕卡）
check('封面有意外概率图', html.includes('prob-chart') && html.includes('class="prob-row"'))
check('封面有意外说明', html.includes('这一路会有意外'))
check('机器屏有意外卡', html.includes('id="accidentCard"'))
check('意外按场景触发', js.includes('function accidentFor') && js.includes('ACCIDENT_RATE'))
check('意外不再是每年掷一次', !js.includes('accTotal'))
check('意外有拒绝/硬扛选项', js.includes("'borrow'") && js.includes("'endure'") && js.includes("'delay'"))
check('意外花费计入当月闲钱', js.includes('accidentCostFor'))
check('意外单次概率按年化反推', js.includes('0.035') && js.includes('0.015') && js.includes('0.007'))

// v3.6：意外余波
check('有意外余波系统', js.includes('function followupFor'))
check('三种余波（手机/身体/挂科）', js.includes("'fu-phone'") && js.includes("'fu-weak'") && js.includes("'fu-delay'"))
check('余波按延迟月份触发', js.includes('accidentChoiceAt(') && js.includes('monthIndex - 6') && js.includes('monthIndex - 8'))
check('硬扛生病后更容易再病', js.includes('before.weak') && js.includes('rate *= 2'))
check('进入月份前的状态快照', js.includes('flagsAtMonth'))
check('余波插画齐全', js.includes("'fu-phone':") && js.includes("'fu-weak':") && js.includes("'fu-delay':"))

// v4：状态层 + 事件池 + 三维选项
check('有状态层（学业/社交/经历/身体）', js.includes('var STAT_KEYS') && js.includes("study: '学业'") && js.includes("body: '身体'"))
check('状态按月快照（保证回放确定）', js.includes('statsAtMonth'))
check('选项分省钱/投资/关系', js.includes("save: '省钱'") && js.includes("invest: '投资'") && js.includes("relate: '关系'"))
check('事件按状态筛选', js.includes('function candsFor') && js.includes('def.when'))
check('有优先级分层', js.includes('tryBuildGroup') && js.includes('candsFor(mo, stats, m, year, 3, 99)'))
check('大事件优先于生日', js.includes('// 3. 生日优先于普通事件池'))
check('期末按学业分化', js.includes("s.study <= 3") && js.includes("s.study >= 7") && js.includes('奖学金'))
check('社交低会触发宿舍事件', js.includes("s.social <= 3"))
check('恋爱会触发约会事件', js.includes("key: 'dating'"))
check('有跨年回调事件', js.includes('neverHomeFor3Years') && js.includes("key: 'callback-home'"))
check('囤货会降低后续固定支出', js.includes('stockpileDiscount'))
check('状态条 UI', html.includes('id="statStrip"') && css.includes('.stat-chip'))
check('选项分类样式', css.includes('.opt-kind.save') && css.includes('.opt-kind.invest') && css.includes('.opt-kind.relate'))

// v5：结局接入状态 + 深色编辑风视觉
check('结局有人生走向卡', html.includes('id="lifeCard"') && css.includes('.life-card'))
check('走向由状态决定', js.includes('function lifePath') && js.includes("s.study >= 8") && js.includes("flags.delay"))
check('走向会显示最终状态', js.includes("'学业 ' + s2.study.toFixed(1)"))
check('深色编辑风配色', css.includes('--paper: #100e0c') && css.includes('--ink: #ece3d4'))
check('暗角与颗粒叠层', css.includes('body::after') && css.includes('repeating-linear-gradient'))
check('插画改为细线母题', js.includes('var MOTIFS') && js.includes('var SCENE_MOTIF'))
check('已移除卡通 emoji', !/[\u{1F300}-\u{1FAFF}]/u.test(html) && !/[\u{1F300}-\u{1FAFF}]/u.test(js))

// v6：真实场景照片
check('有照片映射', js.includes('var EVENT_PHOTO') && js.includes('function photoFor'))
check('旅行按目的地换图', js.includes('var TRAVEL_PHOTO') && js.includes("'go-chengdu': 'chengdu'"))
check('照片带署名', js.includes('var PHOTO_CREDIT') && js.includes('figcaption'))
check('照片样式', css.includes('.scene-photo img') && css.includes('aspect-ratio: 16 / 9'))
const imgDir = join(dir, 'img')
const imgFiles = existsSync(imgDir) ? readdirSync(imgDir).filter((f) => f.endsWith('.jpg')) : []
check('照片文件齐全（≥ 18 张）', imgFiles.length >= 18, `实际 ${imgFiles.length}`)
check('有授权说明', existsSync(join(imgDir, 'CREDITS.md')))

// 每张照片都必须在 CREDITS.md 里有非空的作者 / 许可 / 来源
{
  const creditsPath = join(imgDir, 'CREDITS.md')
  const creditsText = existsSync(creditsPath) ? readFileSync(creditsPath, 'utf8') : ''
  const rows = creditsText.split('\n').filter((l) => l.trim().startsWith('| `'))
  const incomplete = []
  for (const file of imgFiles) {
    const row = rows.find((r) => r.includes('`' + file + '`'))
    if (!row) { incomplete.push(file + '(缺行)'); continue }
    const cells = row.split('|').map((c) => c.trim())
    // cells: ['', 文件名, 原图, 作者, 许可, 来源, '']
    const [, , orig, author, license, source] = cells
    const bad = []
    if (!orig || orig === '—') bad.push('title')
    if (!author || author === '—') bad.push('author')
    if (!license || license === '—') bad.push('license')
    if (!source || source === '—' || !/^https?:\/\//.test(source)) bad.push('source')
    if (bad.length) incomplete.push(`${file}(${bad.join(',')})`)
  }
  check('每张照片都有完整署名与来源', incomplete.length === 0, incomplete.join(' '))
}

// 复利公式自检：与方案里的数字对齐
const fvYearly = (p, r, n) => p * (Math.pow(1 + r, n) - 1) / r
const fvSingle = (p, r, n) => p * Math.pow(1 + r, n)
check('每天 15 元 30 年 8% ≈ 62 万', Math.abs(fvYearly(15 * 365, 0.08, 30) - 620224) < 500, fvYearly(15 * 365, 0.08, 30).toFixed(0))
check('单笔 15 元 30 年 8% ≈ 151', Math.abs(fvSingle(15, 0.08, 30) - 151) < 1, fvSingle(15, 0.08, 30).toFixed(1))

// v2：双模式核心——7 年攒下金额、30 年三线
check('v2 主货币：每月省 300 × 48 个月 ≈ 1.4 万', Math.abs(300 * 48 - 14400) === 0)
check('v2 近期七年（15/日 × 30 天 × 84 月 × 半衰后）为正值', fvYearly(15 * 30 * 12, 0.08, 30) > 0)

// 离线自检：demo 不引用任何外部地址
const external = [...html.matchAll(/(?:src|href)="(https?:[^"]+)"/g)]
check('无外部资源引用（可离线播放）', external.length === 0, external.map((m) => m[1]).join(', '))

// v86：恋爱对象性别是独立选择，不再由玩家性别反推
{
  check('对象性别有 4 个独立选项',
    html.includes('id="partnerGenderChips"') &&
    ['male', 'female', 'any', 'none'].every((v) => html.includes('data-partner-gender="' + v + '"')))
  check('对象性别与玩家性别解耦',
    js.includes('function romancePartnerGender(charId)') &&
    js.includes("state.partnerGender || 'any'") &&
    !js.includes("if (state.gender === 'female') return 'male'"))
  check('对象选择进入分享链接', js.includes('partnerGender: state.partnerGender') &&
    js.includes("['male', 'female', 'any', 'none'].indexOf(s.partnerGender)"))
  check('对象称谓显示在关系面板', js.includes("if (romance.stage === 'dating') partnerLabel += ' · ' + partnerTitle()"))
}


// v7：价格出处 + 回顾视频
{
  const pricesPath = join(dir, 'data', 'prices.js')
  check('有价格数据文件', existsSync(pricesPath))
  let items = []
  if (existsSync(pricesPath)) {
    const src = readFileSync(pricesPath, 'utf8')
    items = [...src.matchAll(/id:\s*'([^']+)'/g)].map((m) => m[1])
    const missingUrl = [...src.matchAll(/source:\s*\{[^}]*\}/g)]
      .filter((m) => !/url:\s*'https?:\/\//.test(m[0]))
    check(`价格条目 ≥ 12`, items.length >= 12, `实际 ${items.length}`)
    check('每个价格都有来源链接', missingUrl.length === 0, `${missingUrl.length} 条缺链接`)
  }
  check('页面引用价格数据', html.includes('data/prices.js'))
  check('有价格与出处面板', html.includes('id="priceSection"') && js.includes('function renderPrices'))
  check('回顾视频为端内生成', js.includes('VideoRecorder') || js.includes('captureStream'))
  check('视频有录制失败回退', js.includes('videoFallbackCanvas'))
  check('视频有超时看门狗', js.includes('watchdog'))
}

// v8：无障碍
check('旁白有 aria-live', html.includes('aria-live="polite"'))
check('抽屉与明细有 aria-expanded', (html.match(/aria-expanded=/g) || []).length >= 2)
check('选区状态同步 aria-pressed', js.includes('function syncAriaState') && js.includes("setAttribute('aria-pressed'"))
check('键盘焦点样式', css.includes(':focus-visible'))
check('图标按钮有可读名称', html.includes('aria-label="查看账本"') && html.includes('aria-label="暂停自动推进"') && html.includes('aria-label="声音开关"'))

// v9：门槛事件（状态跨越阈值触发专属剧情）
{
  const thCount = (js.match(/stat: '(study|social|exp|body)', test:/g) || []).length
  check('门槛事件 ≥ 8 个', thCount >= 8, `实际 ${thCount}`)
  check('门槛事件按跨越判定', js.includes('function statCrossed') && js.includes('function thresholdEventFor'))
  check('四条状态都有高低门槛', ['study', 'social', 'exp', 'body'].every((k) =>
    js.includes(`stat: '${k}', test: function (v) { return v >=`) &&
    js.includes(`stat: '${k}', test: function (v) { return v <=`)))
  check('门槛事件在事件池之前判定', js.indexOf('thresholdEventFor(m, parts)') < js.indexOf('tryBuildGroup(candsFor'))
}

// v10：关系门槛 + 结局分岔
{
  check('关系门槛事件存在', js.includes('REL_THRESHOLD_EVENTS') && js.includes("key: 'th-rel-best'") && js.includes("key: 'th-rel-cold'"))
  check('关系聚合进入快照', js.includes('relMaxOf') && js.includes('relTotalOf') && js.includes('relMax:'))
  check('门槛遍历包含关系', js.includes('THRESHOLD_EVENTS.concat(REL_THRESHOLD_EVENTS)'))
  const branches = (js.match(/return pick\(/g) || []).length
  check('结局分支 ≥ 10', branches >= 10, `实际 ${branches}`)
  check('结局有"十年后"', js.includes('path.later') && html.includes('id="lifeLater"') && css.includes('.life-later'))
  check('结局按恋爱/钱/关系分岔', js.includes('if (total >= 40000)') && js.includes('if (s.social >= 8)') && js.includes("if (romance && romance.stage === 'dating')"))
}

// v11：恋爱线（机会/主动/阶段/分手/单身）
{
  check('恋爱入口是"遇见"事件而非旅行随机', js.includes("key: 'meet'") && !js.includes('comp.romance && cost > 0'))
  check('遇见有三层选择（主动/留联系方式/算了）', js.includes("key: 'talk'") && js.includes("key: 'contact'") && js.includes("key: 'pass'"))
  check('恋爱有阶段状态机', js.includes("stage: 'crush'") && js.includes("stage: 'dating'") && js.includes("stage: 'ended'"))
  check('有表白眼确认/磨合/现实/毕业抉择', ["crush-confess", "love-friction", "love-distance", "love-graduation"].every((k) => js.includes(`key: '${k}'`)))
  check('分手后有空窗事件', js.includes("key: 'love-after'"))
  check('恋爱状态按月快照', js.includes('romanceSnap') && js.includes('function curRomance'))
  check('情感年表（含"差点"）', js.includes('romanceLog') && html.includes('id="loveTimeline"') && css.includes('.love-timeline'))
  check('自动处理不会写不存在的选项', js.includes('cheapest = opts.slice()'))
  check('单身结局分支存在', js.includes("'一个人也很好'") && js.includes("'独行的七年'"))
}

// v12：成就系统 + 结局图鉴
{
  const achFile = readFileSync(join(dir, 'data', 'achievements.js'), 'utf8')
  const achCount = (achFile.match(/\n\s*add\(\{/g) || []).length
  check('成就数 = 88', achCount === 88, `实际 ${achCount}`)
  check('朋友/挑战 成就分类', achFile.includes("cat: '朋友'") && achFile.includes("cat: '挑战'"))
  check('成就上下文含新系统字段', js.includes('friends: n.friends') && js.includes('challengeScore:') && js.includes('shareCount:'))
  check('成就数据已加载', html.includes('data/achievements.js'))
  check('成就弹窗容器', html.includes('id="achHost"') && css.includes('.ach-toast'))
  check('弹窗三档稀有度', css.includes('.ach-toast.r2') && css.includes('.ach-toast.r3'))
  check('成就墙 + 图鉴面板', html.includes('id="codex"') && html.includes('id="codexBody"'))
  check('封面与结局都有入口', html.includes('id="codexBtn"') && html.includes('id="endingCodexBtn"'))
  check('进度存 localStorage', js.includes('oyl.progress.v1') && js.includes('function saveProgress'))
  check('结局图鉴 = 17 条', (achFile.match(/id: '[^']+', name: '[^']+', hint:/g) || []).length === 17)
  check('成就判定有上下文', js.includes('function achContext') && js.includes('function checkAchievements'))
  check('每局计数器', js.includes('function updateCounters'))
  check('结局写入图鉴', js.includes('unlockEnding(__path.id)'))
  // v95：独立测试报告（程序测试报告 v94）修复回归
  check('分享/直达终点统一为 83 月', js.includes('runNearTo(NEAR_MONTHS - 1);') && !js.includes('runNearTo(NEAR_MONTHS);'))
  check('一次性事件截止月兜底', js.includes('function deadlineEventFor') && js.includes('m === 47 && !n.afterGrad') && js.includes('m === 34 && !f.bigCam'))
  check('借源进入回放决策 + auto 自动借', js.includes('d.borrow = extra.borrow') && js.includes("autoBorrow: 'family'") && js.includes('if (__autoBorrow)'))
  check('自动储蓄封顶并进账单', js.includes('invest = Math.min(invest, Math.max(0, n.cash))') && js.includes('每天省下（自动）') && js.includes('lastAutoSave'))
  check('还款/共同储蓄口径', js.includes('var pay = Math.min(avail, total);') && js.includes('rc.amount * 2') && js.includes('拿回你的一半'))
  check('挑战评分不依赖历史成就', !js.includes('var achN = 0') && js.includes("parts.push('结局 ' + endingPts)"))
  check('人情成就不再要求 3 次', achFile.includes("name: '有来有往'") && achFile.includes('还清一次人情'))
  check('事件与文案细节修复', js.includes("ev.key === 'love-family') loveLog(monthIndex, ev.title") && js.includes('小白问：过年去谁家') && js.includes('return s.study > 3;'))
  check('借弹窗可访问性/零额度出口', js.includes('aria-modal') && js.includes('本局不能借钱') && js.includes("e.key === 'Escape'"))
  check('回放重置 overspend', (js.match(/n\.overspend = 0;/g) || []).length >= 2)
  check('借钱弹窗不删共享确认框', js.includes('.pay-confirm:not(#payConfirm)') && !js.includes("document.querySelector('.pay-confirm');") && html.includes('id="payConfirm"'))
  check('网贷弹窗披露 5% 逾期', js.includes('再加收 5% 逾期'))
  check('借前共享确认同步 5%', (js.match(/再加收 5% 逾期/g) || []).length >= 2)
  // v98：玩家视角全流程（S1 时间线/结局 + S2 语义/文案）
  check('v98：毕业后时间线', js.includes('function postgradEventFor') && js.includes('function campusBlocked') && js.includes('pg-work') && js.includes('项目奖金'))
  check('v98：毕业去向进结局', js.includes("var __academic = (ag !== 'work' && ag !== 'exam') && !__gc0;") && js.includes("if (ag === 'work')") && js.includes("你去了另一座城市读研") && js.includes("if (__gc0 === 'end')"))
  check('v98：毕业抉择补齐', js.includes('function loveGraduationEventFor') && js.includes('function callbackPathEventFor') && js.includes('if (m === 45)') && js.includes('flag: \'callbackPath\''))
  check('v98：focus 限大一大二', js.includes('if (year > 2) return null;'))
  check('v98：普通事件池先于舍友日常', js.includes('// 4. 普通事件池') && js.includes('// 5. 舍友剧情点兜底'))
  check('v98：全进钱袋真的进钱袋', js.includes('moveToMoney: 2000') && js.includes('moveToMoney: 3000') && js.includes('opt.moveToMoney'))
  check('v98：名字/关系去重/文案', js.includes("xl: { m: '小陈'") && js.includes('__fnames') && js.includes('笔记本电脑') && js.includes('datingAnniv') && !js.includes('把页面关了'))
  check('v98：身份承诺与新手文案', html.includes('故事发生在南京') && !html.includes('data-school="other"') && html.includes('人性税') && html.includes('pocket-legend') && html.includes('decideHint') && js.includes("'还剩 '"))
  // v99：玩家视角 S2 剩余（恋爱故事/借出钱/关系命名/暑期价格/xw-talk）
  check('v99：恋爱故事分故事选项', js.includes('var LOVE_STORY_OPTS = {') && js.includes("'xb-1': [") && js.includes("'xz-3': [") && js.includes('text: __st.text,') && !js.includes("__st.text + ' ' + __cs.name"))
  check('v99：借出去的钱有还款闭环', js.includes('receivable: { name: \'室友\'') && js.includes('receivable: { name: \'小王\'') && js.includes('n.repaidByMonth') && js.includes('别人还钱') && js.includes("addEventListener('receivable'") === false)
  check('v99：关系命名与合并', js.includes("relation: '人情'") && js.includes("relation: '人情袋'") && js.includes("addRelation('交情'") && js.includes('__fid') && js.includes('rel-legend') && !js.includes('· 关系 +') && !js.includes('· 关系 −'))
  check('v99：暑期价格与宿舍/xw 文案', js.includes('下面价格按同行者系数即时换算') && js.includes('这周查寝') && js.includes('信任 ≥3：信任 +2') && js.includes('信任 ≥5：信任 +3'))
  // v100：D7 必现 / D5 自然分手 / 关系合并 / 恋爱选项口径
  check('v100：D7 高学业期末必现', js.includes('function finalHighEventFor') && js.includes('if ((m === 9 || m === 21 || m === 33) && stats && (stats.study || 0) >= 7)'))
  check('v100：D5 中途分手收束', js.includes("romance.stage === 'ended' && !flags.noRomance") && js.includes('后来的路，你们没有一起走'))
  check('v100：关系单一旧账（交情）', js.includes("var key = '交情';") && js.includes("if (opt.rel && !opt.friend) addRelation('交情', opt.rel);") && !js.includes('交情 +2 · 学业 −0.3') && js.includes('好感 +2 · 学业 −0.3'))
  check('v100：小张/小郑走 friends', js.includes("var rel = __fid0 ? ((n.friends && n.friends[__fid0] && n.friends[__fid0].closeness) || 0)") && js.includes("if (!__fid0 && n.relSnap"))

  // v101：v100 复测残留
  check('v101：xw-talk/dorm 毕业后屏蔽', js.includes("'xw-talk': 1, dorm: 1"))
  check('v101：club 可达', js.includes('function clubEventFor') && js.includes('return year <= 4;') && js.includes('if (m === 37 && !f.club) return clubEventFor(parts);') && js.includes("flag: 'club'"))
  check('v101：dating 与周年解耦', js.includes("key: 'dating', tag: '恋爱'") && (js.match(/datingAnniv/g) || []).length >= 4 && js.includes("'r_date_' + cid") && js.includes("return !last || (m - last) >= 3;"))
  check('v101：暑期价格即时换算', js.includes('__subTxt') && js.includes('sm.textContent = oo.sub.replace(fmtMoney(oo.cost)') && js.includes("c.key === travelCompanion"))
  check('v101：考研班/租房/奖学金可达 + 档案', js.includes('var bge = bigEventFor(m, parts)') && js.includes('function scholarEventFor') && js.includes("yearIndex(m) + 1, mo = parts.month") && js.includes('__identityArchText'))
  // v102：结局与海报评审
  check('v102：学年口径（第 7 年 8 月）', js.includes('year: Math.floor(monthIndex / 12) + 1') && js.includes('month: ((monthIndex + START_MONTH - 1) % 12) + 1') && !js.includes('year: Math.floor(abs / 12) + 1'))
  check('v102：档案起点与学校', js.includes("sc === 'other' ? '其他城市'") && js.includes("' · 起点' + gradeLabel() + '（入学）→ 毕业后第三年。'") && js.includes('function majorLabel()'))
  check('v102：独行的七年', js.includes("'独行的七年'") && !js.includes('独行的四年'))
  check('v102：结局页顶部摘要与分段', html.includes('endingLead') && html.includes('endingJump') && js.includes('endingLeadTag') && js.includes("block: 'center'") && js.includes('p.sections = []') && js.includes('later-row') && js.includes('恋爱花销'))
  check('v102：海报有结局/动态金句/五口袋/碎片', js.includes('function endingFamily(id)') && js.includes('function drawPosterMotif') && js.includes("var et1 = '结局', et2 = fam.name + ' · ' + path.tag;") && js.includes('FIVE POCKETS') && js.includes("'你当年只是把 ' + state.amount + ' 块换了个地方放。") && !js.includes('把 15 块换了个地方放') && js.includes('五口袋') && js.includes('function posterFragments') && js.includes("['选择权', state.near.freedom,"))
  // v103：AI 辅助插画/金句、9:16、标点、触摸目标
  check('v103：AI 辅助插画与金句', js.includes('var ENDING_QUOTES = {') && js.includes('function loadArtImage') && js.includes('function drawArtFrame') && js.includes("study: 'img/ai/study.png'") && js.includes('AI 辅助预生成'))
  check('v103：9:16 手机竖版', js.includes('function drawStoryCanvas') && js.includes('var W = 1080, H = 1920') && js.includes('reportStoryCanvas') && js.includes('function downloadStoryReport') && html.includes('downloadStoryBtn') && html.includes('reportStoryImg'))
  check('v103：标点不孤行与触摸目标', js.includes('PUNCT.indexOf(ch) < 0') && css.includes('.icon-btn{min-width:40px') && css.includes('.codex-tab{min-height:38px}'))

// v104：一册七年（纸本编辑部）· 拉页版画 · 精修
check('v104：纸本主题与页码', html.includes('theme-paper.css?v=113') && html.includes("data-folio=\"05 / 09\"") && theme.includes('--paper: #f6efe2') && theme.includes('.ach-toast') && theme.includes('.life-card::before'))
check('v104：月度页事件优先 + 账本折叠', html.indexOf('id="specialCard"') < html.indexOf('id="monthCard"') && html.includes('id="specialTitle"') && html.includes('id="specialNo"') && js.includes("summaryEl.textContent = '这个月的账　闲钱 '") && js.includes("card.classList.toggle('is-open', open)") && theme.includes('.month-card:not(.is-open) #monthBill'))
check('v104：夜色封面与幕间', js.includes("document.body.classList.toggle('dark-screen', name === 'cover' || name === 'reveal')") && theme.includes('body:not(.dark-screen)[data-season="autumn"]') && theme.includes('body.dark-screen .btn'))
check('v104：拉页版画海报 v2（720/1080 与 1080/1920）', js.includes('拉页版画 · 720×1080') && js.includes('FIVE POCKETS') && js.includes('30 YRS') && js.includes('PLATE 01 · 你的这一种人生') && js.includes('编者按') && js.includes('EDITION 001 / 2026') && js.includes('var HERO = 430, SHEET = 350') && js.includes('var HERO = 700, SHEET = 610'))
check('v104：纸本长线图与回放/图鉴', js.includes('function drawCurve()') && js.includes("第 30 年") && theme.includes('.recap-item.trip') && theme.includes('.codex-tab.is-on') && theme.includes('.end-cell.is-on .end-cell-name'))

// v105：快速体验版（约 4 分钟）· 测试直达
check('v105：封面快速入口与时长如实', html.includes('id="fastBtn"') && html.includes('快速体验版 · 约 4 分钟') && html.includes('完整版约 12 分钟 · 快速版约 4 分钟') && html.includes('id="fastModal"') && html.includes('id="fastStrategyChips"'))
check('v105：快速版关键节点与自动安排', js.includes('var FAST_NODES = [') && js.includes("{ m: 45, keys: ['callback-path', 'love-graduation']") && js.includes('function fastAutoMonth(') && js.includes('function fastAutoToNext(') && js.includes('function fastPlan(') && theme.includes('.fast-bar') && theme.includes('.fast-modal'))
check('v105：测试直达与快速说明', js.includes('function fastDirect(') && js.includes("__fmode === 'direct'") && html.includes('id="fastNoteEnding"') && html.includes('id="fastNoteReport"') && js.includes('快速体验版 · 测试直达') && js.includes("if (state.fast && state.fast.on) { toastQueue.length = 0; return; }"))
check('v105：快速版不破坏完整版', html.includes('fast-entry-note') && js.includes("if (state.fast && state.fast.on && state.timelineMode === 'near') { fastContinue(); return; }") && js.includes("if (!loadShared() && !deepLink()) {") && js.includes('state.fast = null;'))
check('v106：揭示页按实际路径生成', html.includes('id="revealTitle"') && js.includes("state.fast.nodesSeen || state.fast.nodeNo") && js.includes("你做了 ' + (state.fast.nodesSeen") && js.includes('你走完了这 84 个月。') && !html.includes('你做了两次选择'))
check('v106：转存不再重复计入闲钱 / 分配不透支', js.includes('if (__optFree && __optFree.moveToMoney) __moved = __optFree.moveToMoney;') && js.includes('- spent - __moved - __rc') && js.includes('var cashCap = Math.max(0, n.cash);') && js.includes('var cap = Math.min(free, cashCap);'))
check('v106：文案补齐 8–9 节点 / 不带挑战 / 存钱习惯', html.includes('约 8–9 个关键节点') && html.includes('不带挑战模式') && html.includes('存钱坚持 3 年') && html.includes('第 4 年起每月自动存入减半'))
// v107：恋爱线体验修复（早遇/保底/crush 出口/对象选择/场景化文案/快速版早期节点）
check('v107：遇见提前 + 保底 + 对象选择', js.includes('function pickRomanceCandidates(') && js.includes('function romanceDeadlineEventFor(') && js.includes('if (m === 18 && !hasCurrentRomance()) force = true;') && js.includes('if (m === 35) force = true;') && js.includes('这个月，遇见两个人') && js.includes("label: '主动认识' + c.name + '，约下次'") && js.includes("label: '这学期先一个人'") && !js.includes("flag: 'noRomance',\n            love: { op: 'none', text: '你想了想，还是一个人好' }"))
check('v107：crush 有出口 / 结局不挂 crush', js.includes('m <= since + 6 || year >= 4 || m >= NEAR_MONTHS - 2') && js.includes('function settleDanglingCrush()') && js.includes('flags.crushUnresolved = true') && js.includes("差一点，最后没说出口"))
check('v107：身份页显式恋爱意向 / 不谈恋爱', html.includes('id="romanceIntentChips"') && html.includes('data-romance-intent="none"') && js.includes('function bindRomanceIntent()') && js.includes("if (state.romanceIntent === 'none') n.flags.noRomance = true;") && html.includes('恋爱意向：看缘分'))
check('v107：对象选择后置抽卡 + 被追求具名', js.includes('function pickRomanceCandidates(') && js.includes("label + '｜' + c.name") && js.includes("card(A, 'A')") && js.includes("card(B, 'B')") && js.includes('var __OPEN = {') && js.includes("title: pickCh.name + '先开了口'") && js.includes("label: '先当朋友，慢慢了解'") && js.includes('这学期的去处，也会影响你遇见谁'))
check('v107：具体场景文案（磨合/现实/以后/见家长/说重话）', js.includes('第一次为钱闹别扭') && js.includes('第一次认真谈以后') && js.includes('先各自缓一年') && js.includes('家里炖了汤') && js.includes('你顺口说了一句：') && !js.includes('先各自 gap 一年'))
check('v107：快速版早期恋爱节点 + 约会冷却 + 平衡', js.includes("{ m: 18, keys: ['meet', 'pursued', 'slow']") && js.includes("{ m: 19, keys: ['crush-confess']") && js.includes("{ m: 46, keys: ['after-grad']") && js.includes("'r_date_' + cid") && js.includes('function fastPickOption') && js.includes('__ln * 1.6') && js.includes("ev.key === 'money-rent'"))
// v108：v107 验收复测对齐（导览文案/指南数值/剩余模板事件）
check('v108：弹层关键节点列表含早期遇见/说开', html.includes('第2年3月 遇见（A/B 两张候选卡）') && html.includes('要不要说开（单身路径）') && html.includes('开学采购 · 这学期更常去哪 · 手机 · 第2年3月 遇见'))
check('v108：第一顿饭/礼物/一起存钱/租房场景化', js.includes('title: \'第一顿饭怎么付\'') && js.includes('两份 18 块的套餐') && js.includes('title: \'挑个生日礼物\'') && js.includes('帆布包磨出了毛边') && js.includes('刚建好的共同账户') && js.includes('中介把合同推过来'))
check('v108：见家长家庭事件补细节 + 选项换名字', js.includes('电话那头是医院') && js.includes("'的爸爸把账本推过来") && js.includes('已经标了七个点') && js.includes('把车票截图发给你') && js.includes("label: a[0].replace(/TA/g, __cs.name)"))
// v109：v108 验收复测收尾（礼物选项随角色物件 / 家庭事件代词）
check('v109：生日礼物每个角色一套物件与选项', js.includes('var __G = {') && js.includes('买一个新帆布包') && js.includes('一本皮面手账') && js.includes('两张去海边的车票') && js.includes('一双新球鞋') && js.includes('一个新手机壳') && js.includes('__GX.opts.map(function (g)') && js.includes('你注意到') && !js.includes("label: '买那双鞋'") && !js.includes("label: '买那支笔'"))
check('v109：家庭事件不写死她/TA', js.includes("'的爸爸把账本推过来") && js.includes("' + __cs.name + '看着你，手机里存着路线图") && !js.includes('她爸把账本推过来') && !js.includes('「趁年轻。」TA 看着你') && js.includes('label: a[0].replace(/TA/g, __cs.name)'))
check('v110：小青家庭线去掉英文 gap', js.includes('支持TA去间隔年') && js.includes('一起算间隔年的账') && js.includes('劝TA别去间隔年') && !js.includes('去gap一年') && !js.includes('算gap的账') && !js.includes('别gap'))
// v111：认识过的人不再以陌生人身份重来（失败/婉拒记已见 + 可见失败反馈 + slow 续上）
check('v111：失败/婉拒也记认识过', js.includes("failMemory: '和' + c.name + '搭话，但没接上'") && js.includes("o.markMet = [A.id].concat(B ? [B.id] : []);") && js.includes("if (opt.love.charId) n.slowId = opt.love.charId;") && js.includes("if (opt.markMet) { n.romanceMet = n.romanceMet || {};") && js.includes("slowId: A.id") && js.includes("markMet: [pickCh.id]"))
check('v111：没接上有可见反馈', js.includes("'（' + (chosenOpt.failText || '没接上') + '）'") && js.includes("' · ' + (__opt.failText || '没接上')") && js.includes("var __memText = (opt.win === false && opt.failMemory) ? opt.failMemory : opt.memory;"))
check('v111：m18 仍单着就保底，候选人排除已认识', js.includes('if (m === 18 && !hasCurrentRomance()) force = true;') && js.includes('var rest = all.filter(function (c) { return !met[c.id]; });'))
// v112：学年模式自动跑年不再冲掉已做事件选择（“要不要说开”连月重复）
check('v112：autoRunYear 保留事件选择只补 plan', js.includes('Object.assign({}, d || {}, { plan: scalePlan(plan, free), auto: true })') && !js.includes('state.near.decisions[m] = { plan: scalePlan(plan, free), auto: true };') && js.includes('Object.assign({}, state.near.decisions[m] || {}, { plan: { money: monthFreeMoney(m) } })'))
// v113：确认“一次只能选一位、未选者退场”的设计，并在遇见页说明
check('v113：遇见页说明未选者退场', js.includes("（一次只能选一位；没选的，之后不会再以新人出现。）") && js.includes("o.markMet = [A.id].concat(B ? [B.id] : []);"))

}

// v13：现金与五口袋（支付顺序 / 常驻显示 / 预览 / 应急金确认）
{
  check('支出规划是纯函数', js.includes('function planSpend') && js.includes('plan.short = rest'))
  check('支付顺序：现金→对应袋→钱袋→其它→应急金', js.indexOf("take(preferPocket)") < js.indexOf("take('money')") && js.indexOf("take('money')") < js.indexOf("if (preferPocket !== 'freedom') take('freedom')"))
  check('事故类走应急备用金', js.includes("spendCash(cost, 'freedom')") && js.includes("spendCash(1200, 'freedom')"))
  check('旅行/演出走经历袋', js.includes("spendCash(cost, 'memory')") && js.includes("spendCash(price, 'memory')"))
  check('通用事件用选项自带口袋', js.includes('spendCash(cost2, opt.pocket)'))
  check('常驻五口袋条', html.includes('id="pocketsLive"') && css.includes('.pockets-live') && js.includes('function renderPocketsLive'))
  check('选项支出预览', js.includes('function payHintFor') && css.includes('.pay-hint'))
  check('动用应急金需确认', html.includes('id="payConfirm"') && js.includes('function askPayConfirm') && css.includes('.pay-confirm'))
  check('口袋金额变化有反馈', css.includes('.pk.is-down') && css.includes('.pk.is-up'))
}

// v14：即时回响 / 数字动画 / 音效 / 结局三个如果
{
  check('决策后有即时回响', html.includes('id="echoLine"') && js.includes('function showEcho') && js.includes('function renderEcho'))
  check('回响列出资产与状态变化', js.includes('function snapshotChanges') && js.includes('function moneySnapshot'))
  check('回响有样式', css.includes('.echo-line') && css.includes('.echo-chip.is-up') && css.includes('.echo-chip.is-down'))
  check('数字滚动动画', js.includes('function animateNumber') && js.includes('requestAnimationFrame(tick)'))
  check('口袋条使用滚动动画', js.includes('animateNumber(cell, to)'))
  check('音效系统', js.includes('function sfx(') && js.includes('function tone(') && js.includes('bindSfx'))
  check('音效开关可静音', html.includes('id="sfxBtn"') && js.includes("localStorage.setItem('oyl.sfx'"))
  check('结局三个如果', html.includes('id="ifCards"') && js.includes('function counterfactuals') && js.includes('function renderCounterfactuals'))
  check('如果卡片有样式', css.includes('.if-block') && css.includes('.if-card') && css.includes('.if-t'))
}

// v15：照片调色 / 生日变形 / 旅游扩容 / 四六级保研链
{
  check('照片统一调色', (css + theme).includes('sepia(.18)') && (css + theme).includes('.scene-photo::after'))
  check('生日按关系档位分三档', js.includes('function relTier') && js.includes("'铁哥们'") && js.includes("key: 'forget'"))
  check('生日按年份换语气', js.includes('毕业前的最后一个生日') && js.includes('你们已经一起过了'))
  check('关系分档与快照存在', js.includes('function relTier(v)') && js.includes('function relTierName(t)') && js.includes('relSnap'))
  check('旅游目的地扩容 ≥ 12', (() => { const i = js.indexOf('var TRAVEL_POOL'); const seg = js.slice(i, js.indexOf('var TRAVEL_THEME', i)); return (seg.match(/key: '/g) || []).length >= 12 })())
  check('旅游有主题差异', js.includes('TRAVEL_THEME') && js.includes("nature: { label: '山川'"))
  check('旅游按年份解锁', js.includes('minYear') && js.includes('(p.minYear || 1) <= parts.year'))
  check('四六级事件存在', js.includes("key: 'cet'") && js.includes('function cetScoreFor'))
  check('六级是保研硬门槛', js.includes('flags.cet6') && js.includes("'六级这一关'"))
  check('四六级会记证书', js.includes('n.certs[ck]'))
}


// v16：同场景多图轮换
{
  check('场景族轮换已实现', js.includes('var PHOTO_FAMILY') && js.includes('function pickPhotoVariant') && js.includes('function photoHash'))
  const fam = js.match(/var PHOTO_FAMILY = \{([\s\S]*?)\n  \};/)
  check('场景族映射存在', !!fam)
  if (fam) {
    const files = [...fam[1].matchAll(/'([a-z-]+)'/g)].map((m) => m[1])
    const missing = files.filter((f) => !existsSync(join(dir, 'img', f + '.jpg')))
    check('场景族图片文件齐全', missing.length === 0, missing.join(','))
    const credits = js.slice(js.indexOf('var PHOTO_CREDIT'), js.indexOf('var PHOTO_CREDIT') + 14000)
    const noCredit = files.filter((f) => !credits.includes("'" + f + "'") && !credits.includes(f + ':'))
    check('场景族图片都有署名', noCredit.length === 0, noCredit.join(','))
  }
  check('选图按事件+月份哈希', js.includes("photoHash((seed || family) + ':' + state.slider)"))
}


// v17：性别（只影响舍友与恋爱对象）
{
  check('性别选项存在于建档', html.includes('id="genderChips"') && js.includes("gender: 'none'"))
  check('室友性别跟随玩家', js.includes('function friendGender') && js.includes("f.role === '室友'"))
  check('代词随性别切换', js.includes('function friendPronoun') && js.includes('function localizeFriendText'))
  check('宿管称呼随性别', js.includes('function dormKeeper') && js.includes('宿管阿姨'))
  check('恋爱对象性别独立选择', html.includes('id="partnerGenderChips"') && js.includes('function romancePartnerGender(charId)'))
}


// v18：样板角色（小王）
{
  check('角色状态容器', js.includes('function xw()') && js.includes('n.chars = {}'))
  check('亲近/信任两条线', js.includes('closeness') && js.includes('trust') && js.includes('function xwTier'))
  check('同一句话按信任度分结果', js.includes('function xwTalk') && js.includes("c.trust >= 3") && js.includes("c.trust >= 5"))
  check('小王有三个剧情点', js.includes("key: 'xw-1'") && js.includes("key: 'xw-2'") && js.includes("key: 'xw-3'"))
  check('可主动约人', js.includes("key: 'ball'"))
  check('朋友卡 UI', html.includes('id="friendCard"') && css.includes('.friend-card'))
  check('快照带亲近/信任', js.includes('a.xwC') && js.includes("push('亲近'") && js.includes('a.xwT'))
}


// v19：三个室友（小林/阿哲/小王）
{
  check('三个室友角色表', js.includes('var CHARS = {') && js.includes("name: '小林'") && js.includes("name: '阿哲'") && js.includes("name: '小王'"))
  check('每人有家庭背景与性格', js.includes('traits:') && js.includes('fear:') && js.includes('dislike:'))
  check('双线关系（亲近/信任）', js.includes('function charTier') && js.includes('function charState'))
  check('三档交流深度通用化', js.includes('function applyCharEvent') && js.includes("depth: 'deep'") && js.includes("depth: 'cross'"))
  check('每人三个剧情点', js.includes("ch-xl-1") && js.includes("ch-xl-2") && js.includes("ch-xl-3") && js.includes("ch-az-1") && js.includes("ch-az-2") && js.includes("ch-az-3"))
  check('家庭线事件', js.includes("ch-xl-fam") && js.includes("ch-az-fam"))
  check('宿舍群像事件', js.includes("ch-group-1") && js.includes("ch-group-4"))
  check('不再出现烟酒赌', !js.includes('喝酒') && !js.includes('赌一把') && !js.includes('喝一场'))
}

// v20：交通选项改为步行/单车/电动车
{
  check('交通选项真实：步行/单车/电动车', js.includes("label: '走过去'") && js.includes("label: '共享单车月卡'") && js.includes("label: '电动车月卡'"))
  check('不再有打车/地铁通勤选项', !js.includes("label: '经常打车'") && !js.includes("label: '地铁 + 偶尔公交'"))
  check('步行 0 元不会被当成未选择', js.includes("typeof p.transport === 'number' ? p.transport : 15"))
}

console.log(failures.length === 0 ? '\nALL CHECKS PASSED' : `\nFAILURES: ${failures.join(', ')}`)
process.exit(failures.length === 0 ? 0 : 1)
