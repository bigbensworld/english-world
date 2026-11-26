// 商务英语 · 口音听力数据 accent-data.js
// 核心设计：同一句商务英语 × 5 种真实口音，回答同一个理解问题。
// 训练目标：听懂「非母语者的英语」——这是真实会议里的最大痛点，市面几乎空白。
// 音频：audio/accent/{itemId}_{accentId}.mp3，由 scripts/build_accent_audio.py 预生成。

// 五种口音（voice 为 edge-tts 音色，实测可用）
const ACCENTS = [
  { id: "ng",  name: "尼日利亚",  region: "西非",   flag: "🇳🇬", voice: "en-NG-AbeoNeural",
    note: "音节计时语言背景，重音位置常后移；/θ/ 读成 /t/；词尾辅音弱" },
  { id: "ke",  name: "肯尼亚",    region: "东非",   flag: "🇰🇪", voice: "en-KE-ChilembaNeural",
    note: "语速偏快且平；元音拉长；/r/ 明显；疑问句常不升调" },
  { id: "ru",  name: "俄罗斯",    region: "东欧",   flag: "🇷🇺", voice: "ru-RU-SvetlanaNeural",
    note: "冠词常省略；清辅音不送气；句末降调平直，听起来像陈述" },
  { id: "sg",  name: "新加坡",    region: "东南亚", flag: "🇸🇬", voice: "en-SG-WayneNeural",
    note: "音节节奏均匀；词尾辅音易脱落；语调平；语速快" },
  { id: "in",  name: "印度",      region: "南亚",   flag: "🇮🇳", voice: "en-IN-PrabhatNeural",
    note: "卷舌音重；/v/ 与 /w/ 混；重音节奏强；语速快" },
];

// 训练题：一句话 + 一个理解问题。每句话 5 个口音各一份音频。
// options 里 ok:true 是正确答案；wrongs 里的 tip 讲「为什么会听错」。
const ACCENT_ITEMS = [
  {
    id: "qty1",
    scene: "确认订单数量",
    en: "We need fifteen thousand pieces for the first order, not five thousand.",
    zh: "我们第一单要一万五千件，不是五千件。",
    q: "客户第一单要多少件？",
    options: [
      { text: "5,000 件",  ok: false, tip: "听错点：fifteen 的重音在第二个音节，非洲/东南亚口音里 -teen 常被弱化成轻声，很容易听成 five。" },
      { text: "15,000 件", ok: true,  tip: "对了。fifteen /fɪfˈtiːn/ 重音在 -teen；fifty /ˈfɪfti/ 重音在前。听到句末上扬的重音就是 -teen。" },
      { text: "50,000 件", ok: false, tip: "fifty 才是 50。这里客户说的是 fifteen thousand，注意 -teen 和 -ty 的差别。" },
    ],
  },
  {
    id: "price1",
    scene: "讨价还价",
    en: "Your price is eleven twenty, but my target is ten fifty.",
    zh: "你的价格是 11.2，但我的目标是 10.5。",
    q: "客户的目标价是多少？",
    options: [
      { text: "USD 11.20", ok: false, tip: "这是你的报价，不是他的目标价。注意 but my target is 后面的数字。" },
      { text: "USD 10.50", ok: true,  tip: "对了。ten fifty = 10.50。英语里价格常把小数点读成 fifty，不读 point five zero。" },
      { text: "USD 10.15", ok: false, tip: "ten fifteen 才是 10.15。这里说的是 ten fifty。价格的小数部分常按「整数读法」念。" },
    ],
  },
  {
    id: "date1",
    scene: "交期确认",
    en: "The shipment will leave the port on the thirteenth of March.",
    zh: "货将在 3 月 13 日离港。",
    q: "货什么时候离港？",
    options: [
      { text: "3 月 30 日", ok: false, tip: "thirtieth 才是 30 号。thirteenth 结尾是 -th 但有明显 /n/ 音，注意区分。" },
      { text: "3 月 13 日", ok: true,  tip: "对了。thirteenth /ˌθɜːˈtiːnθ/。俄语口音常把 /θ/ 读成 /t/ 或 /s/，听到「tirteen」也是 13。" },
      { text: "3 月 3 日",  ok: false, tip: "third 是 3 号。thirteenth 中间有明显的 -teen 音节。" },
    ],
  },
  {
    id: "moq1",
    scene: "谈起订量",
    en: "Our MOQ is five hundred cartons, but we can start with two hundred for you.",
    zh: "我们的起订量是 500 箱，但可以给你从 200 箱开始。",
    q: "对方愿意让你从多少箱开始？",
    options: [
      { text: "500 箱", ok: false, tip: "500 是标准 MOQ，但他后面说了 but we can start with...，那是给你的特殊条件。" },
      { text: "200 箱", ok: true,  tip: "对了。but 后面才是给你的实际条件。听商务英语要特别留意 but / however 后面的让步。" },
      { text: "250 箱", ok: false, tip: "two hundred 是 200。东南亚口音里 hundred 常读得很轻，但 two 很清楚。" },
    ],
  },
  {
    id: "problem1",
    scene: "质量问题",
    en: "About three percent of the pieces arrived damaged, and we cannot sell them.",
    zh: "大约 3% 的货到货时已损坏，我们卖不出去。",
    q: "有多少比例的产品损坏了？",
    options: [
      { text: "3%",  ok: true,  tip: "对了。three percent。percent 在快速口语里常被压成 p'cent，但数字 three 是关键。" },
      { text: "13%", ok: false, tip: "这里是 three percent，没有 -teen。数字前面没有 fifteen/thirteen 这类词。" },
      { text: "30%", ok: false, tip: "thirty 才是 30。three percent 的 three 是短音。" },
    ],
  },
  {
    id: "pay1",
    scene: "付款方式",
    en: "We can accept thirty percent deposit, and the balance after you see the B/L copy.",
    zh: "我们可以接受 30% 定金，余款见提单副本后付。",
    q: "定金比例是多少？",
    options: [
      { text: "13%", ok: false, tip: "thirteen 才是 13。thirty /ˈθɜːti/ 重音在前，结尾是 -ty。" },
      { text: "30%", ok: true,  tip: "对了。thirty percent。注意 -ty 结尾是短促的 /ti/，-teen 结尾是清晰的 /tiːn/。" },
      { text: "50%", ok: false, tip: "这是常见的定金比例，但客户这次说的是 thirty percent。" },
    ],
  },
  {
    id: "lead1",
    scene: "生产周期",
    en: "Production takes forty-five days, plus about two weeks for shipping.",
    zh: "生产需要 45 天，再加约两周海运。",
    q: "生产周期是多久？",
    options: [
      { text: "45 天", ok: true,  tip: "对了。forty-five days。forty 没有 -teen，结尾是 -ty。" },
      { text: "14 天", ok: false, tip: "那是后面的 two weeks 海运时间，不是生产周期。" },
      { text: "40 天", ok: false, tip: "是 forty-five，中间有 -five。印度口音里 five 常读成 /faiv/ 很清楚。" },
    ],
  },
  {
    id: "discount1",
    scene: "要折扣",
    en: "If you double the quantity, I can give you a seven percent discount.",
    zh: "如果你把数量翻倍，我可以给你 7% 的折扣。",
    q: "对方能给的折扣是多少？",
    options: [
      { text: "7%",  ok: true,  tip: "对了。seven percent。注意 seven 和 eleven 在快速口语里容易混，seven 是两音节 /ˈsevn/。" },
      { text: "11%", ok: false, tip: "eleven 才是 11。seven 开头是 /s/，不是 /ɪ/。" },
      { text: "17%", ok: false, tip: "seventeen 才是 17。这里没有 -teen 的尾音。" },
    ],
  },
];