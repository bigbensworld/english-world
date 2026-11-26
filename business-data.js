// 商务英语模块数据 · business-data.js
// 定位：为非母语者之间的真实商务沟通训练（ELF, English as a Lingua Franca）
// 与 data.js 的 SCENES 同构，直接复用 game.js 剧情引擎。
// 内容原则：客户都是非英语母语者（非洲/俄罗斯/东南亚），台词真实、不完美但清楚。

const BIZ_SCENES = [
  {
    id: "meeting",
    name: "视频会议",
    nameEn: "Video Meeting",
    emoji: "🎥",
    iconId: "videocall",
    cover: "🎥🖥️📞",
    theme: "meeting",
    accent: "#2f6f9f",
    accentSoft: "#e2eef7",
    deco: "📶",
    deco2: "💬",
    intro: "客户 Emeka 从拉各斯打来视频会议。你们从未见过面，网络也不太稳。先把会开起来。",
    orderLabel: "🎯 本次会议目标",
    items: [
      { id: "camera", en: "camera", zh: "摄像头", phon: "/ˈkæmərə/", emoji: "📷", sent: "Can you turn on your camera?" },
      { id: "microphone", en: "microphone", zh: "麦克风", phon: "/ˈmaɪkrəfəʊn/", emoji: "🎤", sent: "Your microphone is muted." },
      { id: "screen", en: "screen share", zh: "屏幕共享", phon: "/skriːn ʃeə/", emoji: "🖥️", sent: "Let me share my screen." },
      { id: "agenda", en: "agenda", zh: "议程", phon: "/əˈdʒendə/", emoji: "📋", sent: "Here is the agenda for today." },
      { id: "headset", en: "headset", zh: "耳机", phon: "/ˈhedset/", emoji: "🎧", sent: "Please use a headset to reduce noise." },
      { id: "network", en: "network", zh: "网络", phon: "/ˈnetwɜːk/", emoji: "📶", sent: "The network is not stable today." },
      { id: "minutes", en: "meeting minutes", zh: "会议纪要", phon: "/ˈmɪnɪts/", emoji: "📝", sent: "I'll send the minutes after the call." },
      { id: "action", en: "action item", zh: "待办事项", phon: "/ˈækʃn ˈaɪtəm/", emoji: "✅", sent: "Let's list the action items." },
      { id: "mute", en: "mute", zh: "静音", phon: "/mjuːt/", emoji: "🔇", sent: "You are on mute." },
      { id: "connection", en: "connection", zh: "通话连接", phon: "/kəˈnekʃn/", emoji: "🔗", sent: "The connection is breaking up." },
      { id: "purchase", en: "purchase manager", zh: "采购经理", phon: "/ˈpɜːtʃəs/", emoji: "🧑‍💼", sent: "Emeka is our purchase manager." },
      { id: "requirement", en: "requirement", zh: "需求", phon: "/rɪˈkwaɪəmənt/", emoji: "📌", sent: "Let me confirm your requirements." },
    ],
    visits: [
      {
        id: "v1",
        title: "第 1 次会议 · 开局",
        titleEn: "First Contact",
        emoji: "🎥",
        desc: "第一次见面。声音断断续续，先确认能听见、再自我介绍、最后定下议程。",
        reward: { en: "meeting", zh: "你开完了一场跨时区的第一次会议！" },
        steps: [
          {
            npcLines: [
              "Hello? Hello? Can you hear me? Please, I am Emeka from Lagos. Can you hear me well?",
              "Hi, good morning. This is Emeka speaking. Sorry — my connection is not too good today. You hear me?",
              "Hello my friend! Emeka here, from Lagos office. Please, tell me if my voice is clear.",
            ],
            npcZh: "喂？喂？能听见吗？我是拉各斯的 Emeka。你听得清吗？",
            task: "先回应对方，确认双方都能听清",
            options: [
              { text: "Yes, I can hear you clearly. How about me?", ok: true, tip: "最标准的开场回应：确认自己听得见 + 反问对方。跨国会议第一句就该这么说。" },
              { text: "Hello. Yes.", ok: false, tip: "太短了，对方不知道你这边情况如何。补一句 How about me?" },
              { text: "I can hear you very clearly and perfectly without any problem.", ok: false, tip: "啰嗦了。跨国会议双方网络都不稳，简短确认即可，别堆副词。" },
            ],
            phrase: { en: "I can hear you clearly. How about me?", zh: "我听得清，你那边呢？", note: "会议开场万能句：确认 + 反问。对方网络差时这句最省时间" },
          },
          {
            npcLines: [
              "Okay, good. I hear you, but your voice is breaking a little. Maybe your network? Can you check?",
              "Yes I hear you — but it is cutting. Sorry, is it my side or your side?",
              "I hear you but not very clear. Some words are missing. Please, can you say again?",
            ],
            npcZh: "好。我能听见你，但你的声音有点断。可能是网络？你能看一下吗？",
            task: "承认声音断续，说明你会怎么处理",
            options: [
              { text: "Sorry about that. Let me turn off my video to save bandwidth.", ok: true, tip: "bandwidth 带宽。关视频省带宽是跨国会议最有效的自救动作，说出来显得很专业。" },
              { text: "My network is very good. It is your problem.", ok: false, tip: "推责任会毁掉会议气氛。先说自己这边能做什么。" },
              { text: "I will buy a new computer.", ok: false, tip: "夸张了。先做关视频、换耳机这类低成本的调整。" },
            ],
            phrase: { en: "Let me turn off my video to save bandwidth.", zh: "我关掉视频省点带宽。", note: "bandwidth = 带宽。网络差时最实用的动作 + 话术" },
          },
          {
            npcLines: [
              "Ah, that is better! Now I hear you fine. So — this is our first meeting, yes? Please, introduce yourself small.",
              "Much better, thank you. Okay, so we start. Please tell me about yourself and your company.",
              "Yes, now it is clear. Good. So please, who are you and what is your company doing?",
            ],
            npcZh: "啊，好多了！现在听得清。这是我们第一次会议吧？请简单介绍一下你自己。",
            task: "自我介绍：姓名 + 职位 + 公司做什么",
            options: [
              { text: "Sure. I'm Wei, export manager at Ningbo Hualin. We make kitchen tools for the European market.", ok: true, tip: "三段式自我介绍：名字+职位、公司+城市、做什么+卖给谁。信息密度刚好。" },
              { text: "I am Wei. I am a manager. My company is very big and very good.", ok: false, tip: "太笼统。对方想知道你负责什么、公司做什么，说具体一点。" },
              { text: "Please read my email signature for all details.", ok: false, tip: "第一次见面别把对方推去查资料，会上介绍 20 秒就够。" },
            ],
            phrase: { en: "I'm ___, ___ manager at ___. We make ___ for the ___ market.", zh: "我是___，___公司的___经理。我们做___，供应___市场。", note: "自我介绍三件套：who / what / for whom。填空即可复用" },
          },
          {
            npcLines: [
              "Good, good. Hualin — I saw your products on Alibaba, that is why I write to you. So today we have maybe thirty minutes. What is your plan?",
              "Nice to meet you Wei. Okay, I have thirty minutes for you. Please, how do you want to use the time?",
              "Thank you Wei. So, thirty minutes today. Maybe you have an agenda for us?",
            ],
            npcZh: "好。Hualin——我在阿里巴巴上看到你们的产品，所以才联系你。今天我们有大概三十分钟。你打算怎么安排？",
            task: "提出会议议程（三条），并确认时间够不够",
            options: [
              { text: "I suggest three points: your requirements, our product options, and next steps. Does that work for you?", ok: true, tip: "三段议程 + Does that work for you? 征求意见。既显专业又不强势。" },
              { text: "I will talk and you listen, then you ask questions at the end.", ok: false, tip: "单向输出效率低。商务会议要对方参与，先给议程再征求同意。" },
              { text: "Whatever you want. You decide everything.", ok: false, tip: "过度谦让会让你显得没准备。你方应该主动给议程。" },
            ],
            phrase: { en: "I suggest three points: ___, ___, and ___. Does that work for you?", zh: "我建议讲三点：___、___、___。这样安排可以吗？", note: "会议议程万能句式。三点最好记，也显得有条理" },
          },
          {
            npcLines: [
              "That is perfect. Very clear. Okay, let us start with the requirements. I will tell you what we need.",
              "Yes, that works. Good. So let us begin — I explain our requirement first.",
              "Perfect plan. Okay, first point. I tell you our requirement, then you tell me your price.",
            ],
            npcZh: "很好，很清楚。好，我们从需求开始。我来讲我们需要什么。",
            task: "确认进入第一项，并表明你在记录",
            options: [
              { text: "Great, please go ahead. I'm taking notes.", ok: true, tip: "go ahead 请继续；taking notes 我在记。让对方知道你在认真听，且后面可以复述确认。" },
              { text: "Wait, I need to find a pen.", ok: false, tip: "让对方等这种小事会显得不专业。说 I'm taking notes 就够了。" },
              { text: "Yes yes yes go go go.", ok: false, tip: "太随意。用 Please go ahead 更稳。" },
            ],
            phrase: { en: "Please go ahead. I'm taking notes.", zh: "请讲，我在记录。", note: "go ahead = 请继续。加一句在记录，对方会更愿意讲细节" },
          },
        ],
      },
      {
        id: "v2",
        title: "第 2 次会议 · 听不清怎么办",
        titleEn: "Say That Again",
        emoji: "🔇",
        desc: "客户口音重、网络还断。这一轮专练：听不清时怎么请对方重复，而不显得笨、也不让对方烦。",
        reward: { en: "clarify", zh: "你学会了在高压力下请人重复而不尴尬！" },
        steps: [
          {
            npcLines: [
              "Okay so, we need about five thousand pieces, but the packing must be... [voice cuts out] ...you understand?",
              "Alright, the quantity is five thousand for the first order, and the packing... sorry, the line is bad... you get me?",
              "So we take five thousand to start, and for packing we want... [crackle] ... okay? You follow?",
            ],
            npcZh: "我们要大概五千件，但是包装必须……[声音断了]……你明白吗？",
            task: "包装那句没听清，礼貌地请对方重复",
            options: [
              { text: "Sorry, you broke up right at the packing part. Could you repeat just that?", ok: true, tip: "精确指出哪里没听清（the packing part），比笼统说再说一遍高效得多。" },
              { text: "What?", ok: false, tip: "What? 在跨文化沟通里显得生硬甚至不耐烦。换成 Sorry, could you repeat that?" },
              { text: "I don't understand anything you say.", ok: false, tip: "会让对方很有挫败感。只说没听清某一部分，别否定整段。" },
            ],
            phrase: { en: "Sorry, you broke up right at ___. Could you repeat just that?", zh: "抱歉，___那部分断了。能只说那一段吗？", note: "broke up = 声音断了。精确定位比笼统重说高效 3 倍" },
          },
          {
            npcLines: [
              "Sorry sorry. The packing — we need each piece in its own polybag, then fifty pieces in one carton. Okay?",
              "Ah, sorry. So, packing: one piece, one polybag. Then fifty in a carton. Clear?",
              "Okay I say again — polybag for each piece, fifty in one carton. Is that okay for you?",
            ],
            npcZh: "抱歉抱歉。包装——每件单独一个塑料袋，然后五十件一箱。可以吗？",
            task: "复述确认你听到的内容",
            options: [
              { text: "Let me repeat that back: one polybag per piece, fifty pieces per carton. Right?", ok: true, tip: "repeat back 复述确认。这是跨文化会议最关键的技巧——把理解变成对方可验证的东西。" },
              { text: "OK OK, no problem, I understand, next.", ok: false, tip: "嘴上说懂了但没复述，后面很容易做错。复述只需要 5 秒。" },
              { text: "polybag? carton? I never hear these words.", ok: false, tip: "如实说不懂词也可以，但更好的是先复述你听到的，再问不懂的部分。" },
            ],
            phrase: { en: "Let me repeat that back: ___. Right?", zh: "我复述一下：___。对吗？", note: "repeat back 是 ELF 场景第一神技。听不懂不要紧，复述一遍就能对齐" },
          },
          {
            npcLines: [
              "Yes! Exactly right. Very good. So you understand. Now, the label also — we need our logo on the carton, not yours.",
              "Correct, correct. That is it. Oh, and one more — the carton must show our logo, not your company name.",
              "Yes, perfect. And also, please, our logo on the box. Your logo, no. Our logo, yes.",
            ],
            npcZh: "对！完全正确。很好，你明白了。还有标签——我们要在箱子上印我们的 logo，不是你们的。",
            task: "确认理解，并问清是印在哪一面",
            options: [
              { text: "Got it — your logo only, no ours. Which side of the carton should it go on?", ok: true, tip: "先确认理解（your logo only）+ 再问一个具体细节（哪一面）。这就是专业采购沟通的节奏。" },
              { text: "Yes, logo. Fine. Anything else?", ok: false, tip: "含糊答应最容易埋雷。细节（位置/尺寸）不问清，后面一定返工。" },
              { text: "We cannot print your logo, it is impossible.", ok: false, tip: "别急着拒绝。先问清具体要求，很多'不可能'其实只是加价项。" },
            ],
            phrase: { en: "Got it — ___. Which ___ exactly?", zh: "明白——___。具体是哪一个___？", note: "确认 + 追问细节。采购沟通的两个动作，别只做第一个" },
          },
          {
            npcLines: [
              "On the two long sides, and also on the top. Big enough that people can read it from far. Can you do that?",
              "Two long sides and the top. And make it big — people must see it from distance. Possible?",
              "Long sides and top, please. Not small. Big. From far you can read. You can do?",
            ],
            npcZh: "两个长面和顶部。要够大，远处也能看清。你们能做吗？",
            task: "回答能做，但需要客户提供 logo 文件",
            options: [
              { text: "Yes, we can do that. Please send your logo file in AI or PDF, and we'll confirm the size.", ok: true, tip: "答应 + 明确要什么格式（AI/PDF 矢量图）。这一句能省掉三轮邮件来回。" },
              { text: "Yes yes, OK, we will print something.", ok: false, tip: "没有文件就只能瞎印。一定要指定格式，否则 logo 会模糊。" },
              { text: "Send me the logo and I will see.", ok: false, tip: "太被动。直接说清需要 AI 或 PDF 矢量格式，显得你懂行。" },
            ],
            phrase: { en: "Please send your logo in AI or PDF — we'll confirm the size.", zh: "请把 logo 发 AI 或 PDF 格式，我们来确认尺寸。", note: "矢量格式 AI/PDF 才能放大不糊。指定格式 = 专业" },
          },
          {
            npcLines: [
              "Okay, I will send it today. So now — the price. Please give me your best price, and please, do not give me a high price and then reduce later. I don't like that game.",
              "Fine, I send the file. Now let us talk money. Best price, direct price. Not the price you give everyone and then discount. Please.",
              "I will send. Good. Now, price. Give me your real price. I am busy man, I don't like to bargain for one week.",
            ],
            npcZh: "好，我今天发。现在说价格。请给我最好的价格，别先报高价再慢慢降，我不喜欢这一套。",
            task: "回应对方对「先高后降」的反感，并说明你的报价方式",
            options: [
              { text: "I understand. Our price is based on quantity, so I'll give you two options: 5,000 and 10,000 pieces.", ok: true, tip: "先共情（I understand），再把'不给虚价'变成可验证的做法（按量给两档）。这是化解不信任的高级动作。" },
              { text: "Of course, we would never do that. Our price is the lowest in China.", ok: false, tip: "空口保证 + 最低价口号，反而更像套路。用具体做法证明。" },
              { text: "Everyone bargains in China, that is normal.", ok: false, tip: "别把对方的不适正当化。他要的是确定性，你就给他确定性。" },
            ],
            phrase: { en: "Our price is based on quantity, so I'll give you two options.", zh: "我们的价格跟数量挂钩，所以我给你两个方案。", note: "把'砍价'转成'选方案'。定价权回到你手里，对方也不会觉得被宰" },
          },
        ],
      },
      {
        id: "v3",
        title: "第 3 次会议 · 报价与还价",
        titleEn: "Price Talk",
        emoji: "💰",
        desc: "客户开始砍价，还要加条件。这一轮练：守住底线、给让步、但不撕破脸。",
        reward: { en: "price", zh: "你在价格谈判里守住了底线！" },
        steps: [
          {
            npcLines: [
              "Okay Wei, I look at your price. USD 12 per piece for five thousand. Honestly, my friend, this is too high. Your competitor gives me 9.50.",
              "So, twelve dollars. Hmm. Too high, too high. I have another supplier, he says nine fifty. Can you match?",
              "Twelve. No no no. That is not possible for me. Other company, nine point five. Same product. Why you so expensive?",
            ],
            npcZh: "好，Wei，我看了你的价格。五千件每件 12 美元。说实话，朋友，太高了。你的竞争对手给我 9.5。",
            task: "不急着降价，先问清对方在比什么",
            options: [
              { text: "That's a big gap. Can I ask — is their 9.50 for the same material and the same packing?", ok: true, tip: "先探清对标物。90% 的低价其实是不同规格。问清材质和包装，比直接降价值钱得多。" },
              { text: "OK, I can do 9.50.", ok: false, tip: "第一句话就投降，后面没有空间了。永远先问清再让。" },
              { text: "Our quality is much better than theirs, believe me.", ok: false, tip: "空喊质量没有说服力。用具体差异（材质/包装/认证）说话。" },
            ],
            phrase: { en: "Can I ask — is that for the same material and packing?", zh: "我能问一下——那是同样的材质和包装吗？", note: "面对低价，第一动作是探清对标条件，不是降价" },
          },
          {
            npcLines: [
              "Hmm. Maybe not the same packing. They use simple bag. But price is price, my friend. Customer only looks at price.",
              "Packing maybe different, I agree. But my customer, he only wants cheap. He does not ask about packing.",
              "Okay, maybe their packing is simple. But still — twelve is too much. My market cannot take twelve.",
            ],
            npcZh: "嗯，包装可能不一样。他们用简单袋子。但价格就是价格，朋友。客户只看价格。",
            task: "承认价格敏感，但把话题拉回到「总成本」",
            options: [
              { text: "I hear you. But cheap packing means more damaged pieces — that cost is yours, not theirs.", ok: true, tip: "把单件价格换算成总成本（破损/退货/返工）。这是把价格战打成价值战的关键一击。" },
              { text: "Then buy from them.", ok: false, tip: "硬碰硬会直接终止谈判。除非你真有不可替代性，否则别赌气。" },
              { text: "Our packing is very good quality, very strong, very safe.", ok: false, tip: "只说好，没说'好在哪里值多少钱'，对方感受不到差别。" },
            ],
            phrase: { en: "Cheap packing means more damaged pieces — that cost is yours.", zh: "包装便宜意味着破损更多——那个成本是你的。", note: "把单价之争转成总成本之争，是价格谈判的核心反转" },
          },
          {
            npcLines: [
              "Hmm, that is true. Last shipment from them, we lost maybe three percent. Okay, you have a point.",
              "Ah... okay. Actually yes. Last time, three percent was broken. I forgot that.",
              "You know, you are right. Their box is weak. We lost some pieces. But still, I need better price.",
            ],
            npcZh: "嗯，这倒是真的。上次他们的货，我们大概损失了百分之三。好吧，你说得有理。",
            task: "对方松口了，现在给一个有条件的让步",
            options: [
              { text: "So here's what I can do: 11.20 if you take 10,000 pieces. Same packing.", ok: true, tip: "有条件让步：降价换数量（if you take...）。每次让步都必须换回东西，否则对方会一直要。" },
              { text: "OK, 11.20 for 5,000 pieces, no other condition.", ok: false, tip: "无条件降价 = 教会对方'再压一下还能降'。让步一定要挂条件。" },
              { text: "10.50, final, take it or leave it.", ok: false, tip: "一次让到底又没有条件，既丢了利润也没换来承诺。" },
            ],
            phrase: { en: "Here's what I can do: ___ if you ___.", zh: "我能做到的是：如果___，就___。", note: "让步公式：价格换数量/付款方式/交期。无条件让步是谈判里最贵的错误" },
          },
          {
            npcLines: [
              "Ten thousand... hmm. That is more than I plan. But okay, maybe possible. What about payment? I want thirty days after delivery.",
              "Ten thousand is a lot for me. Maybe okay. But payment — I need thirty days credit. After I receive goods.",
              "Hmm, ten thousand. My boss must agree. But payment terms — can I pay thirty days after delivery?",
            ],
            npcZh: "一万件……嗯，比我计划的多。但也许可以。付款呢？我想要货到后 30 天付款。",
            task: "不接受 30 天账期，但给出替代方案",
            options: [
              { text: "Thirty days is hard for a first order. How about 30% deposit, and the balance against the B/L copy?", ok: true, tip: "拒绝 + 给替代（定金 + 见提单副本付尾款）。永远别说 no 就结束，要给一条能走的路。" },
              { text: "No. We only accept 100% in advance.", ok: false, tip: "太硬，第一次合作就要求全款，对方大概率跑掉。给出阶梯方案。" },
              { text: "OK, thirty days is fine, no problem.", ok: false, tip: "首次订单给 30 天账期，风险全在你身上。至少要有定金。" },
            ],
            phrase: { en: "How about 30% deposit, balance against the B/L copy?", zh: "30% 定金，尾款见提单副本付，如何？", note: "B/L = 提单。这是外贸最常用的折中付款方式，风险对半" },
          },
          {
            npcLines: [
              "Thirty percent deposit... okay, that I can accept. So we agree? Ten thousand pieces, 11.20, thirty percent deposit.",
              "Okay, thirty percent is acceptable for me. So, we have a deal? Ten thousand, eleven twenty.",
              "Fine, thirty percent. Good. So — deal? I will tell my boss we agree.",
            ],
            npcZh: "30% 定金……好，这个我能接受。那我们说定了？一万件，11.2，30% 定金。",
            task: "确认成交，并把关键条款复述一遍留下书面记录",
            options: [
              { text: "Deal. Let me confirm in writing: 10,000 pcs at USD 11.20, 30% deposit, your logo on carton. I'll send the PI today.", ok: true, tip: "成交三件事：复述条款 + 承诺书面确认（PI）+ 当天发出。口头协议一定要落到纸面。" },
              { text: "Deal! Thank you very much, goodbye!", ok: false, tip: "没复述条款就挂电话，后面容易出现'我以为'的纠纷。花 15 秒确认。" },
              { text: "Maybe deal. I need to ask my boss first.", ok: false, tip: "如果真要请示，就别先说 deal。可以说 I'll confirm by email within 24 hours。" },
            ],
            phrase: { en: "Let me confirm in writing: ___. I'll send the PI today.", zh: "我书面确认一下：___。今天发形式发票给你。", note: "PI = Proforma Invoice 形式发票。口头成交必须当天落书面" },
          },
        ],
      },
      // __VISIT_INSERT__
    ],
  },
  // __SCENE_INSERT__
];