# 商务英语转向 · 调研与方案

> 2026-11-26 · 基于 english-world 现状（25 场景 / 132 轮 / 877 步 / 817 词条）

## 一、结论摘要

1. **你要的不是「商务英语」，是「非母语者之间的英语会议」**——ELF（English as a Lingua Franca）。这和「去美国开会」是两种能力模型，难点完全不同。
2. 现有 25 个场景全是**海外生活消费场景**（咖啡店/超市/理发店/宠物医院），对目标用户几乎零价值，但**引擎 100% 可复用**。
3. **最大机会点：口音听力训练**。现有产品练的是「听懂母语者慢速英语」，而你的真实痛点是「听懂尼日利亚/俄语腔/东南亚腔的同事」。这个能力市面上几乎没人专门训练，且**本机技术已验证可做**。
4. 别人的课程**不能直接抄**（版权），但有三条合法路径：CC 许可可改编、知识点清单可参考、开源语料可直接用。

## 二、项目现状盘点

### 内容资产

| 模块 | 现状 | 对商务目标的可用度 |
|---|---|---|
| 场景冒险 | 25 场景 / 132 轮 / 877 步 / 817 词条 | 结构可复用，**内容全部作废** |
| 慢速生活 vlog | 15 集 / 120 句预生成音频 | 形式可复用，主题作废 |
| 语法闯关 | 20 关三题型 + 错题池 | ✅ **直接复用**（商务同样需要） |
| 发音辨音 | 8 组最小对立对 | ✅ 直接复用，可扩商务高频词 |
| 每日复习 | 错题优先智能推荐 | ✅ 直接复用 |
| 词汇册 | 词条 + 音标 + 例句 | ✅ 直接复用 |

### 技术资产

| 能力 | 状态 |
|---|---|
| 纯静态前端（vanilla JS + Taro 双端） | ✅ 无后端、离线可用 |
| 场景对话引擎（多轮光顾 + 台词防重 + 打字动画 + 答错教学） | ✅ 可套任意场景 |
| 预生成音频管线（say → ffmpeg → mlx-whisper 词级对齐） | ✅ 已验证 |
| **多口音 TTS（edge-tts）** | ✅ **本次新验证，见第五节** |
| 线上部署 english-world.pages.dev | ✅ 200 正常 |

> ⚠️ 工作区有 10 个文件未提交（audio/scene/ 未纳入 git），端口与音频任务可能仍在跑。
## 三、核心洞察：ELF ≠ 母语者英语

你的场景不是「去纽约出差」，而是「中国团队 × 非洲/俄罗斯/东南亚客户」开会。这是 ELF 场景，有三条硬规律：

**1. 双方都不是母语者 → 说清楚比说地道重要**
- 你的英语目标不是像美国人，是**让对方一次听懂**
- 反过来说，你也要**听懂不规范英语**——这是你真实的痛

**2. 口音是可训练的，且市面空白**
- 尼日利亚英语：音节计时语言背景，重音位置偏移、/θ/→/t/、词尾辅音弱化
- 俄罗斯英语：无冠词习惯、清辅音不送气、/w/→/v/、句末降调平直
- 东南亚（越/泰/印尼）：词尾辅音脱落、/r/与/l/混、声调语言带来的平调
- 这些**都能做成听力训练**，而且是别人没做的差异化

**3. 商务场景的真实痛点排序（不是课本顺序）**

| 优先级 | 场景 | 为什么 |
|---|---|---|
| P0 | 视频会议开场/听不清要求重复/确认理解 | 每天都在发生，说错代价低但频率极高 |
| P0 | 报价与还价（砍价、让步、守底线） | 直接对应钱 |
| P0 | 交期延误的解释与承诺 | 最易起冲突、最需要软话术 |
| P1 | 询盘回复与需求澄清 | 邮件为主，可套模板 |
| P1 | 质量问题/索赔谈判 | 高压，需要「强硬但不撕破脸」 |
| P1 | 验厂/样品/规格确认 | 跨境电商高频 |
| P2 | 展会与陌生客户破冰 | 低频但高价值 |
| P2 | 平台运营术语（listing/广告/差评） | 电商特有，词表型 |

## 四、资料来源评估（能不能抄）

### ❌ 不能直接抄的

| 来源 | 原因 |
|---|---|
| 各大平台付费课、B 站/抖音课程 | 版权明确，逐字搬运有法律风险 |
| 阿里巴巴国际站「外贸英语实战训练营」 | 平台自有版权内容，且需卖家账号 |
| Coursera / Udemy 商务英语课 | 付费墙 + 版权，只能学结构不能搬内容 |
| 《Business English for Success》 | CC **BY-NC-SA** —— 带 NC（禁商用），你的产品不能直接用；SA 还要求衍生作品同协议开放 |

### ✅ 能合法用的

| 来源 | 许可 | 怎么用 |
|---|---|---|
| **Wikibooks Business English** | 自由分发（明确写明可自由打印分发） | 结构参考 + 部分内容可改编，需署名 |
| **Business English Resources**（businessenglishresources.com） | 站点声明 CC 许可、可自由复制分发 | 教案结构、常见错误清单、商务习语表 —— **信息密度最高** |
| **Saylor「Business Communication for Success」** | CC BY-NC-SA | 仅作知识框架参考，不搬文本 |
| **OpenSLR SLR70 尼日利亚英语语料** | **CC BY-SA 4.0** | ✅ **真实尼日利亚口音音频，可商用**（署名 + 同协议） |
| **SautiDB-Naija**（Zenodo） | Creative Commons | 尼日利亚 L2 英语 919 条录音 |
| **NCHLT English / African Speech Tech**（SADiLaR） | CC BY 3.0 / 2.5 | 南非英语真实录音 |
| 外贸高频句型（各类中文站整理） | 句型本身无版权（事实性表达） | ✅ **句型可自由使用**，但不能抄人家的讲解文案和编排 |

> **关键法律区分**：**「句型/术语」本身不受版权保护**（idea/functional expression），受保护的是**具体讲解文字、课程编排、录音**。所以「把别人的 50 条高频句型提炼成自己的训练关卡 + 自己写讲解 + 自己录音」完全合法。这是最实际的路径。

## 五、技术验证：多口音听力可做（本次实测）

用 edge-tts 7.3.1 实测（`/Users/alice/Movies/work/venv`）：

| 口音 | 音色 | 结果 |
|---|---|---|
| 尼日利亚 | en-NG-AbeoNeural / EzinneNeural | ✅ 生成成功 |
| 肯尼亚 | en-KE-ChilembaNeural / AsiliaNeural | ✅ 生成成功 |
| 坦桑尼亚 | en-TZ-ElimuNeural / ImaniNeural | ✅ 可用 |
| 南非 | en-ZA-LukeNeural / LeahNeural | ✅ 可用 |
| 新加坡 | en-SG-WayneNeural / LunaNeural | ✅ 生成成功 |
| 菲律宾 | en-PH-JamesNeural / RosaNeural | ✅ 可用 |
| 印度 | en-IN-PrabhatNeural / NeerjaNeural | ✅ 可用 |
| 香港 | en-HK-SamNeural / YanNeural | ✅ 可用 |
| **俄罗斯腔** | ru-RU-SvetlanaNeural | ✅ 可用（俄语音色读英文，即真实俄腔） |
| 俄罗斯腔（男） | ru-RU-DmitryNeural | ⚠️ 该音色读英文报错，换女声或换方案 |

**这意味着「多口音听力训练」不用买任何语料，可直接量产音频。**

⚠️ 一个必须诚实说明的点：edge-tts 是微软在线服务，`say` 是本地 TTS。两者用于**商业产品分发**的条款都需在上线前确认。原型和自用完全没问题。

## 六、建议方案

### 定位调整

> 从「英语世界 · 生活场景」→ **「Business English for Real Meetings · 实战商务英语」**
> 一句话：**不是教你像美国人说话，是让你在跟非洲、俄罗斯、东南亚客户开会时一次说清、一次听懂。**

### 内容架构（复用现有引擎）

| 模块 | 复用度 | 做法 |
|---|---|---|
| **会议室（新主模块）** | 引擎 100% 复用 | 把「咖啡店点单」换成「视频会议」。每场景多轮：开场→听不清重复→报价→砍价→交期→收尾 |
| **口音听力（新，差异化）** | 新引擎，轻 | 同一句话，5 种口音播放，选「他说的是什么」。素材用 edge-tts 现成生成 |
| **邮件模板库** | 词汇册改造 | 询盘回复/催款/道歉/索赔，填空式 |
| **术语速查** | 词汇册直接复用 | 电商（listing/MOQ/FOB/CIF/chargeback）+ 互联网（sprint/deploy/roadmap…） |
| **语法闯关** | ✅ 100% 复用 | 扩商务高频错误（冠词缺失、时态、单复数） |
| **发音辨音** | ✅ 复用 | 换商务高频词 |

### 优先级建议

**P0（先做，验证价值）**
1. 会议室模块 3 个场景（视频会议开场、报价砍价、交期延误）
2. 口音听力 1 组（同一句 × 5 口音）—— 这是**最容易被传播的钩子**

**P1**
3. 邮件模板库 10 篇
4. 术语速查 200 词

**P2**
5. 扩展会议室到 10 场景
6. 口音扩到 3 组 × 5 口音

### 需要你拍板的三个点

1. **品牌怎么处理**：新建站 / 现有站加模块 / 彻底改造成商务英语站？（现有生活场景内容作废成本高，但保留会稀释定位）
2. **中文还是中英双语**：目标用户是中国外贸/跨境从业者，讲解用中文还是全英文？
3. **做真产品还是先做原型**：先证明「多口音听力」有效，还是一步到位做完整站？

---

## 七、附录：可直接引用的高频句型（事实性表达，无版权风险）

### 视频会议开场
- Can everyone hear me clearly?
- You're breaking up a little — could you repeat that?
- Sorry, I didn't catch the last part.
- Let me make sure I understand: you're saying that...?
- Just to confirm, we're agreed on...?

### 报价与还价
- Our best price for 5,000 units is USD 12 per piece, FOB Shenzhen.
- This quote is valid for 15 days.
- I'm afraid that's below our cost.
- If you can increase the order to 10,000, we can offer 5% off.
- Let's meet in the middle.

### 交期与延误
- We're running about a week behind schedule.
- The delay was caused by a shortage of raw materials.
- We'll do everything we can to catch up.
- To make up for it, we can upgrade the shipping at our cost.

### 澄清与确认（ELF 必备）
- Sorry, my English is not perfect — do you mean...?
- Could you put that in writing?
- Let me repeat that back to you to make sure I got it right.

> 这些句型是行业通用表达，属于事实性内容，可自由使用；**但讲解文字、练习题编排、录音需自己产出**。
