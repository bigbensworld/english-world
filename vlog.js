// 英语世界 - 慢速生活频道引擎（Slow Vlog）
// 竖向刷卡 + 慢速朗读逐词高亮 + 动作收集链 + 听音选图 Quiz
// 词汇与场景对话共享 state.collected 收集系统

// ---------- Vlog 状态 ----------
const vlogState = {
  currentVlog: null,
  seenCards: {},      // vlogId:cardIdx -> true（看过的卡）
  quizPassed: {},     // vlogId -> true（通过听音 Quiz）
};

function vlogSave() {
  const d = JSON.parse(localStorage.getItem("englishWorldV2") || "{}");
  d.vlogSeen = vlogState.seenCards;
  d.vlogQuiz = vlogState.quizPassed;
  localStorage.setItem("englishWorldV2", JSON.stringify(d));
}
function vlogLoad() {
  try {
    const d = JSON.parse(localStorage.getItem("englishWorldV2"));
    if (d) {
      vlogState.seenCards = d.vlogSeen || {};
      vlogState.quizPassed = d.vlogQuiz || {};
    }
  } catch (e) { /* fresh */ }
}

// ---------- 内置轻量词典（vlog 高频词释义） ----------
const VLOG_DICT = {
  "alarm": "n. 闹钟；警报",
  "clock": "n. 钟，时钟",
  "morning": "n. 早晨，上午",
  "wake": "v. 醒来（wake up 起床）",
  "time": "n. 时间",
  "curtains": "n. 窗帘（curtain 的复数）",
  "open": "v. 打开 adj. 开着的",
  "sun": "n. 太阳",
  "coming": "v. come 的现在分词，来临",
  "beautiful": "adj. 美丽的",
  "brush": "v. 刷 n. 刷子（brush my teeth 刷牙）",
  "teeth": "n. 牙齿（tooth 的复数）",
  "squeeze": "v. 挤，捏",
  "toothpaste": "n. 牙膏",
  "onto": "prep. 到……上面",
  "breakfast": "n. 早餐",
  "slices": "n. 薄片（slice 的复数）",
  "bread": "n. 面包",
  "toaster": "n. 烤面包机",
  "pour": "v. 倒，倾倒",
  "myself": "pron. 我自己",
  "cup": "n. 杯子",
  "coffee": "n. 咖啡",
  "smell": "n./v. 气味；闻",
  "better": "adv./adj. 更好（good/well 的比较级）",
  "than": "conj. 比",
  "jacket": "n. 外套，夹克",
  "grab": "v. 抓起，拿走（口语）",
  "keys": "n. 钥匙（key 的复数）",
  "almost": "adv. 几乎，差不多",
  "ready": "adj. 准备好的",
  "shoes": "n. 鞋子",
  "step": "v./n. 迈步；台阶（step outside 走出门）",
  "outside": "n. 外面",
  "great": "adj. 极好的",
  "day": "n. 一天",
  "grumpy": "adj. 脾气坏的",
  "wrong": "adj. 错误的",
  "side": "n. 一侧，边",
  "bed": "n. 床",
  "crack": "v. 打裂，敲开（crack eggs 打蛋）",
  "eggs": "n. 鸡蛋",
  "bowl": "n. 碗",
  "careful": "adj. 小心的",
  "shells": "n. 壳（shell 的复数）",
  "stir": "v. 搅拌",
  "fork": "n. 叉子",
  "round": "n./adv. 圈（round and round 一圈又一圈）",
  "until": "conj. 直到",
  "they're": "they are 的缩写",
  "yellow": "adj. 黄色的",
  "heat": "v./n. 加热（heat up 热起来）",
  "pan": "n. 平底锅",
  "add": "v. 加入",
  "butter": "n. 黄油",
  "listen": "v. 听",
  "sizzles": "v. 滋滋作响",
  "watch": "v. 观看",
  "turn": "v. 变成；转动",
  "liquid": "n. 液体",
  "solid": "n. 固体",
  "magic": "n. 魔法",
  "flip": "v. 翻转（flip the omelette 翻蛋）",
  "omelette": "n. 煎蛋卷",
  "chef": "n. 厨师",
  "okay": "adj./adv. 好的",
  "bacon": "n. 培根",
  "frying": "v. fry 的现在分词，煎炸",
  "gets": "v. 变得（get 的第三人称单数）",
  "crispy": "adj. 酥脆的",
  "whole": "adj. 整个的",
  "kitchen": "n. 厨房",
  "amazing": "adj. 令人惊叹的",
  "everything": "pron. 一切",
  "plate": "v. 装盘 n. 盘子",
  "served": "v. serve 的过去分词，上菜",
  "chefs": "n. 厨师（复数）",
  "say": "v. 说",
  "phrase": "n. 短语",
  "means": "v. 意味着（mean 的三单）",
  "place": "n. 地方",
  "start": "v. 开始",
  "cooking": "n./v. 烹饪",
  "beans": "n. 豆子（coffee beans 咖啡豆）",
  "grind": "v. 磨（过去式 ground）",
  "powder": "n. 粉末",
  "fresh": "adj. 新鲜的",
  "best": "adj. 最好的",
  "part": "n. 部分",
  "while": "conj. 当……的时候",
  "boil": "v. 煮沸",
  "water": "n. 水",
  "hot": "adj. 热的",
  "just": "adv. 只是；正好",
  "below": "prep./adv. 低于",
  "paper": "n. 纸",
  "filter": "n. 滤纸；过滤器",
  "dripper": "n. 滤杯",
  "rinse": "v. 冲洗，润湿",
  "fun": "adj. 有趣的",
  "slow": "adj. 慢的",
  "circles": "n. 圆圈（in circles 绕圈）",
  "over": "prep. 在……上方",
  "wait": "v. 等待",
  "drips": "v. 滴落",
  "slowly": "adv. 慢慢地",
  "drop": "n. 滴（drop by drop 一滴一滴）",
  "things": "n. 东西（thing 的复数）",
  "take": "v. 花费（时间）",
  "mmm": "int. 嗯（品尝声）",
  "nutty": "adj. 坚果香的",
  "little": "adv. 稍微",
  "sweet": "adj. 甜的",
  "going": "v. go 的现在分词",
  "good": "adj. 好的",
  "finally": "adv. 最后",
  "sip": "n./v. 一小口；啜饮",
  "warm": "adj. 温暖的",
  "smooth": "adj. 顺滑的",
  "perfect": "adj. 完美的",
  "people": "n. 人们",
  "balance": "n. 平衡",
  "bitter": "adj. 苦的",
  "sour": "adj. 酸的",
  "right": "adv./adj. 正好；对的",
  "shopping": "n. 购物（shopping list 购物清单）",
  "list": "n. 清单",
  "milk": "n. 牛奶",
  "egg": "n. 鸡蛋",
  "so": "conj. 所以",
  "don't": "do not 的缩写",
  "forget": "v. 忘记",
  "wheels": "n. 轮子（wheel 的复数）",
  "squeak": "v. 吱吱作响",
  "still": "adv. 仍然",
  "works": "v. 能用，起作用（work 的三单）",
  "fruit": "n. 水果",
  "section": "n. 区域",
  "red": "adj. 红色的",
  "apples": "n. 苹果（apple 的复数）",
  "each": "det. 每一个",
  "give": "v. 给",
  "next": "adj. 下一个的",
  "dairy": "n. 乳制品",
  "aisle": "n. 货架通道",
  "carton": "n. 纸盒/盒装",
  "check": "v. 检查",
  "date": "n. 日期",
  "pick": "v. 挑（pick out 挑选出）",
  "vegetables": "n. 蔬菜（vegetable 的复数）",
  "quick": "adj. 快的",
  "let": "v. 让",
  "sale": "n. 特价（on sale 打折）",
  "thirty": "num. 三十",
  "percent": "n. 百分之",
  "off": "adv. 减掉（30% off 七折）",
  "what": "det. 多么（感叹）",
  "goes": "v. go 的三单",
  "stand": "v. 站（stand in line 排队）",
  "line": "n. 队伍",
  "belt": "n. 传送带；腰带",
  "pay": "v. 付款",
  "card": "n. 卡片；银行卡",
  "trip": "n. 一趟，出行",
  "buy": "v. 买",
  "few": "det. 几个",
  "called": "v. 称为（call 的过去分词）",
  "laundry": "n. 要洗/刚洗好的衣服",
  "carry": "v. 搬，提",
  "clothes": "n. 衣服",
  "machine": "n. 机器",
  "sort": "v. 分类",
  "pile": "n. 一堆",
  "color": "n. 颜色",
  "another": "det. 另一个",
  "detergent": "n. 洗衣液，洗涤剂",
  "enough": "adj. 足够的",
  "much": "adv. 多",
  "press": "v. 按，压",
  "button": "n. 按钮",
  "bubbles": "n. 泡泡（bubble 的复数）",
  "spins": "v. 旋转（spin 的三单）",
  "cycle": "n. 一轮（洗衣机程序）",
  "forty": "num. 四十",
  "minutes": "n. 分钟（minute 的复数）",
  "towels": "n. 毛巾（towel 的复数）",
  "towel": "n. 毛巾",
  "dryer": "n. 烘干机",
  "tumbles": "v. 翻滚（tumble 的三单）",
  "air": "n. 空气",
  "clean": "adj. 干净的",
  "neatly": "adv. 整齐地",
  "fold": "v. 叠（衣服）",
  "away": "adv. 收起来（put away 收好）",
  "done": "adj. 完成的",
  "americans": "n. 美国人",
  "british": "adj. 英国的",
  "often": "adv. 经常",
  "washing": "n. 洗（do the washing 洗衣服）",
  "house": "n. 房子",
  "broom": "n. 扫把",
  "sweep": "v. 扫",
  "floor": "n. 地板",
  "corner": "n. 角落",
  "wipe": "v. 擦",
  "table": "n. 桌子",
  "wet": "adj. 湿的",
  "sponge": "n. 海绵",
  "crumbs": "n. 面包屑（crumb 的复数）",
  "gone": "v. go 的过去分词，没了",
  "sink": "n. 水槽",
  "full": "adj. 满的",
  "dishes": "n. 碗碟（dish 的复数）",
  "soap": "n. 肥皂（dish soap 洗洁精）",
  "bucket": "n. 桶",
  "fill": "v. 装满，注入",
  "warmer": "adj. 温暖的（warm 的比较级）",
  "mop": "n./v. 拖把；拖地",
  "forth": "adv. 向前（back and forth 来回）",
  "first": "adv. 首先",
  "flood": "v. 淹，灌满水",
  "trash": "n. 垃圾",
  "tie": "v. 系（tie up 系紧）",
  "bag": "n. 袋子",
  "bin": "n. 垃圾桶",
  "vacuum": "v./n. 吸尘",
  "sofa": "n. 沙发",
  "pillows": "n. 抱枕，枕头（pillow 的复数）",
  "brand": "n. 品牌（brand new 崭新的）",
  "new": "adj. 新的",
  "deep": "adj. 深的",
  "spring": "n. 春天",
  "autumn": "n. 秋天",
  "even": "adv. 即使，哪怕",
  "this": "det. 这，这个",
  "seven": "num. 七",
  "look": "v. 看",
  "then": "adv. 然后",
  "last": "adj. 上一个的",
  "have": "v. 有",
  "fact": "n. 事实（fun fact 冷知识）",
  "someone": "pron. 某人",
  "with": "prep. 用；和……一起",
  "them": "pron. 他们（宾格）",
  "from": "prep. 从",
  "like": "prep. 像",
  "that": "conj. 那么",
  "before": "prep./conj. 在……之前",
  "these": "det. 这些",
  "some": "det. 一些",
  "write": "v. 写",
  "anything": "pron. 任何东西",
  "cart": "n. 购物车",
  "entrance": "n. 入口",
  "frozen": "adj. 冷冻的",
  "freezer": "n. 冰柜",
  "melt": "v. 融化",
  "deal": "n. 划算交易（口语）",
  "english": "n. 英语",
  "grocery": "n. 食品杂货",
  "basket": "n. 篮子",
  "dirty": "adj. 脏的",
  "whites": "n. 白色衣物（洗衣用语）",
  "dark": "adj. 深色的",
  "wash": "v. 洗（wash up/wash the dishes 洗碗）",
  "dish": "n. 碗碟",
  "cleaner": "n. 清洁剂",
  "fluff": "v. 拍松 n. 绒毛",
  "spring cleaning": "春季大扫除",
  "those": "det. 那些",
  "french": "adj. 法国的，法语的",
  "commute": "n./v. 通勤（the morning commute 早晨通勤）",
  "leave": "v. 离开",
  "eight": "num. 八",
  "begins": "v. 开始（begin 的三单）",
  "subway": "n. 地铁（美式）",
  "power-walk": "v. 疾走（口语）",
  "taps": "v. 轻刷（tap 的三单）",
  "opens": "v. 打开（open 的三单）",
  "train": "n. 列车",
  "behind": "prep. 在……后面",
  "lucky": "adj. 幸运的",
  "lap": "n. 腿上（on my lap 在我腿上）",
  "old": "adj. 年老的",
  "lady": "n. 女士",
  "her": "pron. 她（宾格/她的）",
  "she": "pron. 她",
  "smiles": "v. 微笑（smile 的三单）",
  "thanks": "n. 感谢",
  "ticket": "n. 车票",
  "regular": "adj. 固定的，常来的",
  "travelers": "n. 旅客（traveler 的复数）",
  "monthly": "adj. 每月的",
  "pass": "n. 通行卡，月票",
  "knows": "v. 知道（know 的三单）",
  "word": "n. 单词",
  "moment": "n. 时刻（the moment 一……就）",
  "picks": "v. 拿起（pick 的三单）",
  "starts": "v. 开始（start 的三单）",
  "girl": "n. 姑娘（对宠物的爱称）",
  "stairs": "n. 楼梯",
  "favorite": "adj. 最爱的",
  "tree": "n. 树",
  "reading": "v. 读（read 的现在分词）",
  "news": "n. 新闻",
  "business": "n. 方便（do one's business 宠物如厕，委婉）",
  "poop": "n. 便便（口语）",
  "always": "adv. 总是",
  "squirrel": "n. 松鼠",
  "barks": "v. 吠叫（bark 的三单）",
  "hard": "adv. 用力地",
  "hold": "v. 握紧",
  "tight": "adv. 紧紧地",
  "park": "n. 公园",
  "other": "adj. 其他的",
  "drinks": "v. 喝（drink 的三单）",
  "head": "v. 朝……去（head home 回家）",
  "tired": "adj. 疲倦的",
  "happy": "adj. 开心的",
  "after": "prep. 在……之后",
  "walkies": "n. 遛弯（英式俚语，对狗说）",
  "slang": "n. 俚语",
  "makes": "v. 使得（make 的三单）",
  "go": "v. 变得（go crazy 发疯）",
  "crazy": "adj. 疯狂的",
  "every": "det. 每一个",
  "saturday": "n. 周六",
  "errand": "n. （出门办的）小事，差事",
  "errands": "n. 差事（run errands 跑腿办事）",
  "lunch": "n. 午餐",
  "shirts": "n. 衬衫（shirt 的复数）",
  "pays": "v. 支付（pay 的三单）",
  "takes": "v. 花费（take 的三单）",
  "tells": "v. 告诉（tell 的三单）",
  "food": "n. 食物",
  "halfway": "adv./adj. 半途的",
  "break": "n. 休息（take a break 休息一下）",
  "try": "v. 尝试",
  "order": "v. 点单",
  "today": "adv. 今天",
  "mailing": "v. 邮寄（mail 的现在分词）",
  "birthday": "n. 生日",
  "office": "n. 办公室；办事处",
  "small": "adj. 小的",
  "doing": "v. 做（do 的现在分词）",
  "many": "det. 许多",
  "task": "n. 任务",
  "is": "v. 是（be 的三单）",
  "my": "det. 我的",
  "it's": "it is 的缩写",
  "in": "prep. 在……里",
  "the": "art. 这，那（定冠词）",
  "to": "prep. 到，向",
  "up": "adv. 向上",
  "i": "pron. 我",
  "a": "art. 一个",
  "now": "adv. 现在",
  "for": "prep. 为了",
  "of": "prep. ……的",
  "into": "prep. 进入",
  "me": "pron. 我（宾格）",
  "on": "prep. 在……上面",
  "and": "conj. 和",
  "you": "pron. 你",
  "can": "v. 能，会",
  "they": "pron. 他们",
  "get": "v. 得到；变得",
  "any": "det. 任何",
  "all": "det. 全部",
  "it": "pron. 它",
  "too": "adv. 也；太",
  "are": "v. 是（be 的复数）",
  "not": "adv. 不",
  "by": "prep. 通过；被",
  "be": "v. 是",
  "has": "v. 有（have 的三单）",
  "at": "prep. 在（点）",
  "but": "conj. 但是",
  "out": "adv. 外面",
  "back": "adv. 回",
  "big": "adj. 大的",
  "do": "v. 做",
  "no": "det. 没有",
  "very": "adv. 非常",
  "when": "conj. 当……时候",
  "there's": "there is 的缩写",
  "i'm": "i am 的缩写",
  "she's": "she is 的缩写",
  "we": "pron. 我们",
  "an": "art. 一个（元音前）",
  "seat": "n. 座位",
  "old lady": "老奶奶",
  "put": "v. 放",
  "two": "num. 二",
  "if": "conj. 如果",
  "one": "num. 一",
  "cap": "n. 盖子（一盖的量）",
  "dry": "adj. 干的 v. 弄干",
  "home": "n./adv. 家；在家",
  "catch": "v. 赶上；抓住",
  "walk": "v./n. 走；遛",
  "fast": "adj./adv. 快的（地）",
  "station": "n. 车站",
  "run": "v./n. 跑；跑一趟",
  "crowd": "n. 人群",
  "gate": "n. 闸机；大门",
  "tap": "v. 轻刷，轻拍 n. 水龙头",
  "beep": "n./v. 哔声；哔哔响",
  "door": "n. 门",
  "through": "adv./prep. 通过",
  "pulls": "v. 拉（pull 的三单）",
  "pull": "v. 拉",
  "empty": "adj. 空的",
  "sit": "v. 坐",
  "down": "adv. 向下",
  "offer": "v. 提供；让给",
  "stop": "n./v. 车站；停止",
  "comes": "v. 来（come 的三单）",
  "dog": "n. 狗",
  "leash": "n. 牵引绳",
  "spin": "v./n. 旋转",
  "sniffs": "v. 闻（sniff 的三单）",
  "sniff": "v. 闻，嗅",
  "carefully": "adv. 认真地",
  "does": "v. 做（do 的三单）",
  "uh-oh": "int. 哎呀（口语）",
  "zoom": "v. 疾驰（口语）",
  "around": "adv. 到处；周围",
  "dogs": "n. 狗（复数）",
  "running": "n./v. 跑步（run 的现在分词）",
  "lot": "n. 许多（a lot 很多）",
  "make": "v. 做；使得",
  "bank": "n. 银行",
  "pharmacy": "n. 药店",
  "exact": "adj. 正好的（exact change 正好的零钱）",
  "change": "n. 零钱；改变",
  "deposit": "v./n. 存款",
  "counter": "n. 柜台",
  "only": "adv. 仅仅",
  "refill": "v. 续配（处方）",
  "prescription": "n. 处方",
  "pharmacist": "n. 药剂师",
  "short": "adj. 短的；短暂的",
  "bench": "n. 长椅",
  "noodle": "n. 面条（常复数 noodles）",
  "eat": "v. 吃",
  "post": "v. 邮寄（英式）n. 邮政",
  "room": "n. 房间；空间",
  "o'clock": "adv. ……点钟（of the clock 缩写）",
  "cook": "v. 烹饪",
  "chop": "v. 切（chop, chop, chop 拟声重复）",
  "onion": "n. 洋葱",
  "olive": "n. 橄榄（olive oil 橄榄油）",
  "oil": "n. 油",
  "carrots": "n. 胡萝卜（carrot 的复数）",
  "chicken": "n. 鸡肉",
  "season": "v. 调味（区别于 n. 季节）",
  "salt": "n. 盐",
  "pepper": "n. 胡椒",
  "broccoli": "n. 西兰花",
  "veggies": "n. 蔬菜（vegetable 的口语复数）",
  "scoop": "v. 盛，舀",
  "rice": "n. 米饭",
  "plates": "n. 盘子（plate 的复数）",
  "delicious": "adj. 美味的",
  "nothing": "pron. 没有什么",
  "beats": "v. 打败（beat 的三单，nothing beats 没什么比得上）",
  "home-cooked": "adj. 家常做的（home-cooked meal 家常菜）",
  "noise": "n. 声音，噪音",
  "copy": "v. 模仿",
  "sounds": "n. 声音（sound 的复数）",
  "onomatopoeia": "n. 拟声词（/ˌɒnəˌmætəˈpiːə/）",
  "imitate": "v. 模仿",
  "afternoon": "n. 下午",
  "gardening": "n. 园艺（garden 的动名词）",
  "weeds": "n. 杂草（weed 的复数）",
  "steal": "v. 偷",
  "hole": "n. 洞，坑",
  "tulip": "n. 郁金香",
  "bloom": "v. 开花",
  "flower": "n. 花",
  "plants": "n. 植物（plant 的复数）；v. 种植（plant 的三单）",
  "drink": "n. 一饮（give a good drink 好好喝一顿）",
  "bee": "n. 蜜蜂",
  "pollen": "n. 花粉",
  "plant-to-plant": "adv. 从一株到另一株",
  "ripe": "adj. 熟的",
  "salad": "n. 沙拉",
  "shed": "n. 棚屋，工具房",
  "worth": "adj. 值得的（worth it 值得）",
  "thumb": "n. 拇指（green thumb 种植天赋）",
  "die": "v. 死（植物养死）",
  "might": "v. 可能（may 的过去式/委婉）",
  "jokingly": "adv. 开玩笑地",
  "gym": "n. 健身房",
  "light": "adj. 轻度的",
  "stretching": "n. 拉伸（stretch 的动名词）",
  "stretch": "v. 拉伸",
  "squats": "n. 深蹲（squat 的复数）",
  "feet": "n. 双脚（foot 的复数）",
  "twenty": "num. 二十",
  "push-ups": "n. 俯卧撑",
  "lower": "v. 放低",
  "arms": "n. 手臂（arm 的复数）",
  "shake": "v. 发抖",
  "plank": "n. 平板支撑；木板",
  "body": "n. 身体",
  "minute": "n. 分钟",
  "feels": "v. 感觉（feel 的三单）",
  "hour": "n. 小时",
  "sweating": "v. 流汗（sweat 的现在分词）",
  "bottle": "n. 瓶子",
  "video": "n. 视频",
  "jumping": "v. 跳（jump 的现在分词）",
  "jacks": "n. 千斤顶（jumping jacks 开合跳）",
  "jump": "v. 跳",
  "clap": "v. 拍手",
  "cool": "adj. 凉的（cool down 降温放松）",
  "again": "adv. 再一次",
  "pain": "n. 疼痛",
  "gain": "n. 收获",
  "classic": "adj. 经典的",
  "saying": "n. 格言，说法",
  "require": "v. 需要",
  "effort": "n. 努力",
  "trainers": "n. 教练（trainer 的复数）",
  "builds": "v. 建造；增强（build 的三单）",
  "muscle": "n. 肌肉",
  "sharp": "adj. 尖锐的（sharp pain 刺痛）",
  "dinner": "n. 晚餐",
  "six": "num. 六",
  "medium": "adj. 中等的（medium heat 中火）",
  "together": "adv. 一起",
  "meal": "n. 一餐，饭菜",
  "healthy": "adj. 健康的",
  "top": "n. 顶部（on top 在上面）",
  "bite": "n. 一口（take a bite 咬一口）",
  "sunny": "adj. 晴朗的",
  "gloves": "n. 手套（glove 的复数）",
  "tools": "n. 工具（tool 的复数）",
  "dig": "v. 挖",
  "plant": "v. 种植",
  "bulb": "n. 球茎",
  "will": "v. 将要（表将来）",
  "need": "v. 需要",
  "lands": "v. 落下（land 的三单）",
  "our": "pron. 我们的",
  "helpers": "n. 帮手（helper 的复数）",
  "tomatoes": "n. 西红柿（tomato 的复数）",
  "tonight": "n./adv. 今晚",
  "hands": "n. 手（hand 的复数）",
  "work": "v. 起作用；n. 工作",
  "growing": "v. 生长（grow 的现在分词）",
  "your": "pron. 你的",
  "workout": "n. 锻炼，训练",
  "apart": "adv. 分开（feet apart 双脚分开）",
  "straight": "adj. 直的（back straight 背挺直）",
  "push": "v. 推",
  "keep": "v. 保持（keep going 坚持下去）",
  "board": "n. 木板",
  "set": "n. 一组（last set 最后一组）",
  "follow": "v. 跟随",
  "complete": "adj. 完成的；v. 完成",
  "results": "n. 成果（result 的复数）",
  "real": "adj. 真正的",
  "prep": "n. 准备（meal prep 备餐）",
  "five": "num. 五",
  "lunches": "n. 午饭（lunch 复数）",
  "paprika": "n. 红椒粉",
  "oven": "n. 烤箱",
  "tray": "n. 烤盘",
  "degree": "n. 度（400 degrees 华氏度）",
  "container": "n. 餐盒，容器",
  "carbs": "n. 主食碳水（carbohydrate 口语）",
  "stack": "v. 码放，摞起来",
  "fridge": "n. 冰箱（refrigerator 的口语）",
  "lay": "v. 放置（lay out 摆开；lay-laid-laid）",
  "batch": "n. 一批，一大份",
  "bite-size": "adj. 一口大小的",
  "potato": "n. 土豆",
  "potatoes": "n. 土豆（复数）",
  "shampoo": "n. 洗涤剂（car shampoo 洗车液）",
  "hose": "n. 水管，软管",
  "dirt": "n. 尘土，脏东西",
  "loose": "adj. 松散的（loose dirt 浮尘）",
  "foam": "n. 泡沫",
  "roof": "n. 车顶，屋顶",
  "wheel": "n. 车轮",
  "scrub": "v. 用力刷洗",
  "brake": "n. 刹车（brake dust 刹车粉尘）",
  "stubborn": "adj. 顽固的，难除的",
  "slide": "v. 滑落",
  "shine": "v. 闪光，发亮",
  "microfiber": "n. 超细纤维",
  "spot": "n. 斑点（water spot 水渍）",
  "crumb": "n. 碎屑",
  "mat": "n. 脚垫，垫子",
  "driveway": "n. （私家）车道",
  "suburban": "adj. 郊区的",
  "knocks": "v. 敲；碰掉（knock off 碰掉；三单）",
  "second": "num. 第二的（a second tray 第二个盘）",
  "already": "adv. 已经",
  "lines": "n. 直线（in straight lines 走直线）",
  "under": "prep. 在……下面（under the seats 座椅下）",
  "colors": "n. 颜色（color 复数）",
  "rainbow": "n. 彩虹",
  "huge": "adj. 巨大的，超流行的",
  "hiking": "n. 徒步（hike 的动名词）",
  "lace": "v. 系（鞋带）（lace up 系紧）",
  "snacks": "n. 零食（snack 复数）",
  "trail": "n. 步道，小径",
  "gentle": "adj. 平缓的",
  "path": "n. 小路",
  "steep": "adj. 陡的",
  "forward": "adv. 向前（lean forward 前倾）",
  "slightly": "adv. 轻微地",
  "burn": "n. 酸痛感（feel the burn 感到酸爽）",
  "breath": "n. 呼吸",
  "ridge": "n. 山脊",
  "breathtaking": "adj. 美到窒息的",
  "view": "n. 景色",
  "summit": "n. 山顶",
  "knee": "n. 膝盖",
  "footing": "n. 立足点（watch your footing 注意脚下）",
  "outdoors": "n. 户外",
  "weekend": "n. 周末",
  "mountains": "n. 山（mountain 复数）",
  "everywhere": "adv. 到处",
  "harder": "adj. 更难的（hard 的比较级）",
  "trace": "n. 痕迹（leave no trace 不留痕迹）",
  "whatever": "pron. 无论什么",
  "mountain": "n. 山",
  "sunday": "n. 周日",
  "photos": "n. 照片（photo 复数）",
  "course": "n. 当然（of course）",
  "tastes": "v. 尝起来（taste 的三单）",
  "never": "adv. 从不",
  "steps": "n. 步子（step 复数；small steps 小步走）",
  "let's": "让我们（let us 缩写）",
  "plan": "n. 计划",
  "week": "n. 周",
  "cutting": "n. 切割（cut 的动名词）",
  "once": "adv. 一次（at once 同时）",
  "sprinkle": "v. 撒",
  "piece": "n. 块，片（pieces 复数）",
  "four": "num. 四",
  "hundred": "num. 百",
  "pack": "v. 装进，打包",
  "protein": "n. 蛋白质",
  "idea": "n. 主意，点子",
  "america": "n. 美国",
  "their": "pron. 他们的",
  "car": "n. 汽车",
  "window": "n. 窗（windows 复数）",
  "dirtiest": "adj. 最脏的（dirty 最高级）",
  "separate": "adj. 单独的",
  "dust": "n. 灰尘",
  "inside": "n./adv. 内部，在里面",
  "tradition": "n. 传统",
  "boot": "n. 靴子（boots 复数）",
  "backpack": "n. 背包",
  "sunscreen": "n. 防晒霜",
  "easy": "adj. 容易的",
  "bird": "n. 鸟（birds 复数）",
  "lean": "v. 倚，倾斜",
  "leg": "n. 腿（legs 复数）",
  "feel": "v. 感觉",
  "rock": "n. 岩石",
  "made": "v. 制作（make 的过去式）",
  "sandwich": "n. 三明治",
  "hiker": "n. 徒步者（Hikers 复数）",
};;;

// 查词：返回释义（未命中返回 null）
function lookupWord(raw) {
  const w = raw.toLowerCase().replace(/[^a-z'-]/g, "");
  if (!w) return null;
  if (VLOG_DICT[w]) return VLOG_DICT[w];
  // 简单词形还原
  const tries = [
    w.replace(/'s$/, ""), w.replace(/'re$/, ""),
    w.replace(/s$/, ""), w.replace(/es$/, ""), w.replace(/ing$/, ""), w.replace(/ed$/, ""),
    w.replace(/d$/, ""), w.replace(/ies$/, "y"),
  ];
  for (const t of tries) {
    if (t && t.length > 2 && VLOG_DICT[t]) return VLOG_DICT[t] + "（原形 " + t + "）";
  }
  return null;
}

// 单词点击：发音 + 弹出解释卡
function onVlogWordClick(evt) {
  const span = evt.target.closest(".v-word");
  if (!span || !span.classList.contains("v-word")) return;
  const raw = span.textContent;
  const clean = raw.toLowerCase().replace(/[^a-z'-]/g, "");
  if (!clean) return;
  // 先停整句预生成 mp3（否则单词发音被整句朗读掩盖，用户听不见）
  pgStopAudio();
  speakSlow(clean, 0.6);
  const def = lookupWord(raw);
  const card = $("wordCard");
  card.innerHTML = `
    <div class="word-emoji">🔤</div>
    <div class="word-en">${raw}</div>
    <div class="word-zh" style="margin-top:10px">${def ? def : "📖 暂无内置释义<br><span style='font-size:13px;font-weight:400'>这个词还没收录进小词典，先听发音跟读吧</span>"}</div>
    <div class="word-actions">
      <button class="btn btn-big btn-primary" id="wcSpeak">🔊 再听一次</button>
      <button class="btn btn-big" id="wcClose">关闭</button>
    </div>
  `;
  $("wordOverlay").classList.remove("hidden");
  $("wcSpeak").onclick = () => { pgStopAudio(); speakSlow(clean, 0.6); };
  $("wcClose").onclick = () => $("wordOverlay").classList.add("hidden");
}

// ---------- 慢速朗读（带逐词高亮） ----------
let speakSlowTimer = null;
function speakSlow(text, rate, onWord, onEnd) {
  if (!("speechSynthesis" in window)) { if (onEnd) onEnd(); return; }
  speechSynthesis.cancel();
  try { speechSynthesis.resume(); } catch (e) { /* ignore */ }

  const utter = () => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    u.rate = rate || 0.55; // 慢 vlog 语速
    u.pitch = 1;
    u.volume = 1;
    try {
      const vs = speechSynthesis.getVoices() || [];
      if (vs.length) {
        const en = vs.find((v) => /^en-US/i.test(v.lang)) || vs.find((v) => /^en/i.test(v.lang));
        if (en) u.voice = en;
      }
    } catch (e) {}
    if (onWord) {
      u.onboundary = (e) => {
        if (e.name === "word" || e.charIndex !== undefined) onWord(e.charIndex);
      };
    }
    if (onEnd) {
      u.onend = onEnd;
      u.onerror = onEnd;
    }
    speechSynthesis.speak(u);
  };

  // Chrome 已知 bug：cancel() 后立即 speak() 会被一起吞掉 → 延迟 150ms。
  // 但 iOS/WebKit 要求 TTS 在用户手势的同步栈内，延迟会导致静默丢弃 → 走同步。
  const ua = navigator.userAgent;
  const isApple = /iPhone|iPad|iPod/.test(ua) ||
    (/Macintosh/.test(ua) && !/Chrome|Chromium|Edg\//.test(ua));
  clearTimeout(speakSlowTimer);
  if (isApple) {
    utter();
  } else {
    speakSlowTimer = setTimeout(utter, 150);
  }
}

// ---------- Phase 2: 预生成音频（mp3 + 词级时间戳，三端统一逐词高亮） ----------
// 音频索引懒加载；索引或 mp3 缺失时降级回 speechSynthesis（原 speakSlow 路径不变）
let PG_AUDIO = null;           // { key: { vlog, card, dur, words: [{w,s,e}] } }
let pgLoading = null;
function pgLoadIndex() {
  if (PG_AUDIO || pgLoading) return pgLoading || Promise.resolve(PG_AUDIO);
  pgLoading = fetch("audio/vlog/index.json")
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => { PG_AUDIO = d || {}; pgLoading = null; return PG_AUDIO; })
    .catch(() => { PG_AUDIO = {}; pgLoading = null; return PG_AUDIO; });
  return pgLoading;
}
// 播放一条预生成句子；返回 false 表示无预生成（调用方降级）
// 与 highlightWordByChar 协作：预生成音频用词序高亮（onWordIndex），旧 TTS 用 charIndex
let pgAudioEl = null;
// 停掉预生成音频（点单词/再听一次前调用，防整句朗读掩盖单词发音）
function pgStopAudio() {
  if (pgAudioEl) { try { pgAudioEl.pause(); pgAudioEl.currentTime = 0; } catch (e) { /* ignore */ } pgAudioEl = null; }
}
function pgPlay(key, onWordIndex, onEnd) {
  if (!PG_AUDIO || !PG_AUDIO[key]) return false;
  const entry = PG_AUDIO[key];
  const src = "audio/vlog/" + key + ".mp3";
  if (pgAudioEl) { try { pgAudioEl.pause(); } catch (e) {} }
  if (window.__ttsFallback) { try { speechSynthesis.cancel(); } catch (e) {} }
  pgAudioEl = new Audio(src);
  pgAudioEl.preload = "auto";
  pgAudioEl.play().catch(() => { if (onEnd) onEnd(); return; });
  let raf = null;
  const tick = () => {
    const t = pgAudioEl.currentTime;
    // 找当前时间落在哪个词（词序，供高亮）
    let cur = -1;
    for (let i = 0; i < entry.words.length; i++) {
      if (t >= entry.words[i].s - 0.02) cur = i; else break;
    }
    if (onWordIndex) onWordIndex(cur);
    if (!pgAudioEl.ended && !pgAudioEl.paused) raf = requestAnimationFrame(tick);
  };
  pgAudioEl.addEventListener("play", () => { if (raf) cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); });
  pgAudioEl.addEventListener("ended", () => { if (raf) cancelAnimationFrame(raf); if (onEnd) onEnd(); });
  return true;
}
// 统一入口：优先预生成音频（词序高亮），否则 Web Speech（字符高亮）
function vlogSpeak(vlogId, cardIdx, text, rate, onWordIndexByChar) {
  const key = vlogId + "_" + cardIdx;
  if (PG_AUDIO && PG_AUDIO[key]) {
    // onWordIndexByChar 兼容两种：预生成传词序，降级传 charIndex（旧回调签名）
    const spans = () => document.querySelectorAll("#vlogEn .v-word");
    return pgPlay(key, (wi) => {
      // 词序 → 旧 charIndex 高亮：直接按词序 toggle active
      const els = spans();
      els.forEach((el, i) => el.classList.toggle("active", i === wi));
    }, null);
  }
  window.__ttsFallback = true;
  speakSlow(text, rate, onWordIndexByChar);
  return false;
}

// 高亮当前朗读到的词：根据 charIndex 找到第几个词
function highlightWordByChar(container, charIndex) {
  const spans = container.querySelectorAll(".v-word");
  let acc = 0;
  spans.forEach((s) => {
    const start = Number(s.dataset.start);
    const end = start + s.textContent.length;
    s.classList.toggle("active", charIndex >= start && charIndex < end);
  });
}

// ---------- 频道入口（首页 Tab + 场景页内频道列表） ----------
// 渲染 vlog 集列表到指定容器（首页 tab 或场景页内均可）
function renderVlogSetsInto(container) {
  container.innerHTML = "";
  VLOGS.forEach((v, i) => {
    const passed = vlogState.quizPassed[v.id];
    const seenCount = Object.keys(vlogState.seenCards).filter((k) => k.startsWith(v.id + ":")).length;
    const seenAll = seenCount >= v.cards.filter((c) => !c.type).length;
    const el = document.createElement("button");
    el.type = "button";
    el.className = "vlog-set" + (passed ? " passed" : "");
    el.style.animationDelay = (i * 0.06) + "s";
    el.innerHTML = `
      <div class="vlog-set-emoji">${v.emoji}</div>
      <div class="vlog-set-info">
        <div class="vlog-set-title">${v.title} · ${v.titleZh}</div>
        <div class="vlog-set-desc">${v.desc}</div>
        <div class="vlog-set-progress">${passed ? "🎓 已毕业 · 可重刷" : seenAll ? "✅ 已刷完 · 去闯 Quiz！" : seenCount > 0 ? "📖 刷到 " + seenCount + "/" + v.cards.length + " 张" : "▶ " + v.cards.length + " 张卡片"}</div>
      </div>
      ${passed ? '<div class="done-badge">✓</div>' : ""}
    `;
    el.onclick = () => openVlog(v.id);
    container.appendChild(el);
  });
}

// 首页 Tab 逻辑
function initHomeTabs() {
  const tabs = $("homeTabs");
  if (!tabs) return;
  // 恢复上次选择的 tab（新访客默认「商务英语」：目标用户是外贸/跨境从业者）
  let active = "biz";
  try { active = sessionStorage.getItem("ewHomeTab") || "biz"; } catch (e) {}
  if (!["biz", "vlog", "scenes", "practice"].includes(active)) active = "biz";
  window.switchHomeTab = switchTo;
  function switchTo(tab) {
    active = tab;
    try { sessionStorage.setItem("ewHomeTab", tab); } catch (e) {}
    tabs.querySelectorAll(".home-tab").forEach((b) => {
      b.classList.toggle("active", b.dataset.tab === tab);
    });
    const paneB = $("paneBiz");
    if (paneB) {
      paneB.classList.toggle("hidden", tab !== "biz");
      if (tab === "biz" && typeof renderBizEntry === "function") renderBizEntry();
    }
    $("paneVlog").classList.toggle("hidden", tab !== "vlog");
    $("paneScenes").classList.toggle("hidden", tab !== "scenes");
    const paneG = $("paneGrammar");
    if (paneG) {
      paneG.classList.toggle("hidden", tab !== "practice");
      if (tab === "practice" && typeof renderGrammarEntry === "function") renderGrammarEntry();
    }
    if (tab === "vlog") renderVlogSetsInto($("homeVlogSets"));
  }
  tabs.querySelectorAll(".home-tab").forEach((b) => {
    b.onclick = () => switchTo(b.dataset.tab);
  });
  // vlog 面板底部 CTA：引导进入场景冒险（输出练习）
  const gotoScenes = $("gotoScenes");
  if (gotoScenes) gotoScenes.onclick = () => switchTo("scenes");
  switchTo(active);
}

// 场景页内的频道列表页（从 vlog 播放器返回时用）
function openVlogChannel() {
  const stage = $("stage");
  $("sceneTitle").textContent = "📺 慢速生活频道 · Slow Vlog";
  stage.innerHTML = "";
  stage.className = "stage stage-wide theme-vlog";
  setMascotState("idle");
  state.currentScene = null;
  state.currentVisit = null;
  vlogState.currentVlog = null;

  const box = document.createElement("div");
  box.className = "adventure-box vlog-list";
  box.innerHTML = `
    <div class="adv-head">
      <div class="adv-title">📺 慢速生活频道</div>
    </div>
    <div class="adv-intro">像刷短视频一样学英语：拿起一样东西，做一个动作，慢速讲解。刷完一集，通过听音小测验即可毕业。</div>
    <div class="vlog-sets" id="vlogSets"></div>
    <button class="btn btn-big" id="vlogBack">⬅ 返回地图</button>
  `;
  stage.appendChild(box);
  renderVlogSetsInto($("vlogSets"));
  $("vlogBack").onclick = backToMap;

  $("mapView").classList.add("hidden");
  $("sceneView").classList.remove("hidden");
}

// ---------- 刷卡模式 ----------
function openVlog(id) {
  const v = VLOGS.find((x) => x.id === id);
  if (!v) return;
  vlogState.currentVlog = v;
  const stage = $("stage");
  stage.innerHTML = "";
  stage.className = "stage stage-wide theme-vlog";
  setMascotState("happy", 1200);

  const normalCards = v.cards.filter((c) => !c.type);
  const box = document.createElement("div");
  box.className = "adventure-box vlog-player";
  box.innerHTML = `
    <div class="adv-head">
      <div class="adv-title">${v.emoji} ${v.title} · ${v.titleZh}</div>
      <button class="btn btn-ghost" id="vlogExit">✕ 退出</button>
    </div>
    <div class="vlog-cardstage vlog-enter" id="vlogStage"></div>
    <div class="vlog-nav" id="vlogNav"></div>
  `;
  stage.appendChild(box);
  $("vlogExit").onclick = openVlogChannel;
  // 预生成音频索引懒加载（失败静默降级 Web Speech）
  pgLoadIndex();

  let idx = 0;
  const seen = (i) => {
    vlogState.seenCards[v.id + ":" + i] = true;
    vlogSave();
  };

  function renderCard() {
    const card = v.cards[idx];
    const s = $("vlogStage");
    const isFact = card.type === "fun-fact";
    const wordsHtml = card.en.split(/(\s+)/).map((w) => {
      return /^\s+$/.test(w) ? w : `<span class="v-word" data-start="${card.en.indexOf(w, 0)}">${w}</span>`;
    }).join("");
    // 精确计算每个词的 start（indexOf 会重复，改为累积法）
    let pos = 0;
    const wordSpans = [];
    card.en.split(/(\s+)/).forEach((w) => {
      if (/^\s+$/.test(w)) { pos += w.length; return; }
      wordSpans.push(`<span class="v-word" data-start="${pos}">${w}</span>`);
      pos += w.length;
    });

    s.innerHTML = `
      <div class="vlog-card ${isFact ? "fact-card" : ""}">
        <div class="vlog-count">${idx + 1} / ${v.cards.length}</div>
        <div class="vlog-anim ${isFact ? "" : "anim-" + (card.anim || "idle")}">
          <span class="vlog-emoji">${card.emoji}</span>
          ${!isFact && card.anim === "pour" ? '<span class="vlog-liquid"></span>' : ""}
          ${!isFact && card.anim === "toast" ? '<span class="vlog-fire">🔥</span>' : ""}
          ${!isFact && card.anim === "boil" ? '<span class="vlog-steam">💨</span>' : ""}
          ${!isFact && card.anim === "curtain" ? '<span class="vlog-sun">☀️</span>' : ""}
          ${isFact ? '<div class="fact-tag">💡 冷知识</div>' : ""}
        </div>
        <div class="vlog-en vlog-tappable" id="vlogEn" title="点击任意单词：听发音 + 看释义">${wordSpans.join(" ")}</div>
        <details class="vlog-zh"><summary>🇨🇳 中文</summary>${card.zh}</details>
        <div class="vlog-words">${(card.words || []).map((w) => `<span class="vlog-word-chip">🔑 ${w}</span>`).join("")}</div>
        <div class="vlog-actions">
          <button class="btn btn-big btn-primary" id="vlogPlay">🔊 慢速播放</button>
          <button class="btn btn-big" id="vlogNormal">🏃 常速</button>
        </div>
      </div>
    `;
    $("vlogPlay").onclick = () => {
      vlogSpeak(v.id, idx, card.en, 0.55, (ci) => highlightWordByChar($("vlogEn"), ci));
    };
    $("vlogNormal").onclick = () => {
      // 预生成音频为固定慢速；常速回退 Web Speech
      if (PG_AUDIO && PG_AUDIO[v.id + "_" + idx]) { speakSlow(card.en, 0.85, (ci) => highlightWordByChar($("vlogEn"), ci)); }
      else speakSlow(card.en, 0.85, (ci) => highlightWordByChar($("vlogEn"), ci));
    };
    // 单词点击学习：发音 + 释义卡
    $("vlogEn").onclick = onVlogWordClick;
    seen(idx);

    // 导航
    const nav = $("vlogNav");
    const isLast = idx >= v.cards.length - 1;
    nav.innerHTML = `
      ${idx > 0 ? '<button class="btn" id="vlogPrev">← 上一张</button>' : ""}
      ${!isLast
        ? '<button class="btn btn-primary" id="vlogNext">下一张 →</button>'
        : '<button class="btn btn-big btn-primary" id="vlogQuiz">🎬 去闯 Quiz！</button>'}
    `;
    if ($("vlogPrev")) $("vlogPrev").onclick = () => { idx--; renderCard(); };
    if ($("vlogNext")) $("vlogNext").onclick = () => { idx++; renderCard(); };
    if ($("vlogQuiz")) $("vlogQuiz").onclick = () => startVlogQuiz(v);

    // 每张卡自动慢速朗读：进入/切换卡片即播（预生成音频优先，150ms 防吞音在降级路径内）
    if (vlogState.currentVlog === v) {
      const hint = document.createElement("div");
      hint.className = "auto-play-hint";
      hint.textContent = "🔊 自动慢速播放中…（点击单词可查释义）";
      $("vlogStage").appendChild(hint);
      vlogSpeak(v.id, idx, card.en, 0.55, (ci) => highlightWordByChar($("vlogEn"), ci));
      setTimeout(() => hint.remove(), 4000);
    }
  }
  renderCard();

  // 正确切换视图（修复地图未隐藏的 bug）
  $("mapView").classList.add("hidden");
  $("sceneView").classList.remove("hidden");
}

// ---------- 听音选图 Quiz ----------
function startVlogQuiz(v) {
  const normalCards = v.cards.filter((c) => !c.type);
  // 随机抽 3 张（不足则全抽）
  const pool = normalCards.slice().sort(() => Math.random() - 0.5);
  const quizCards = pool.slice(0, Math.min(3, pool.length));
  let qIdx = 0, correct = 0;
  const total = quizCards.length;

  function renderQuiz() {
    if (qIdx >= total) return finishQuiz();
    const target = quizCards[qIdx];
    // 干扰项：从其他卡随机取 2 张
    const others = normalCards.filter((c) => c !== target).sort(() => Math.random() - 0.5).slice(0, 2);
    const opts = [target, ...others].sort(() => Math.random() - 0.5);

    const s = $("vlogStage");
    s.innerHTML = `
      <div class="vlog-card quiz-card">
        <div class="quiz-head">🎬 QUIZ TIME · ${qIdx + 1}/${total}</div>
        <div class="quiz-question">🔊 听声音——刚才是哪个动作？</div>
        <button class="btn btn-big btn-primary" id="quizPlay">🔊 再听一次</button>
        <div class="quiz-opts" id="quizOpts"></div>
        <div class="quiz-result" id="quizResult"></div>
      </div>
    `;
    const playQuiz = () => {
      // Quiz 的 target 是原卡数组里的对象，需找回其索引（预生成 key 依赖索引）
      const cardIdx = v.cards.indexOf(target);
      if (!vlogSpeak(v.id, cardIdx, target.en, 0.55)) { /* 降级已处理 */ }
    };
    $("quizPlay").onclick = playQuiz;
    playQuiz();

    const optsBox = $("quizOpts");
    let answered = false;
    opts.forEach((c) => {
      const el = document.createElement("button");
      el.type = "button";
      el.className = "quiz-opt";
      el.innerHTML = `<span class="quiz-emoji">${c.emoji}</span><span class="quiz-label">${c.words ? c.words[0] : ""}</span>`;
      el.onclick = () => {
        if (answered) return;
        answered = true;
        const ok = c === target;
        if (ok) {
          correct++;
          el.classList.add("right");
          $("quizResult").innerHTML = "✅ Right! " + (target.words ? "「" + target.words[0] + "」" : "");
          setMascotState("happy", 800);
        } else {
          el.classList.add("wrong");
          // 高亮正确项
          [...optsBox.children].forEach((b, i) => { if (opts[i] === target) b.classList.add("reveal"); });
          $("quizResult").innerHTML = "❌ It was " + (target.words ? "「" + target.words[0] + "」" : target.emoji) + "——回炉重听这张卡吧";
        }
        setTimeout(() => { qIdx++; renderQuiz(); }, ok ? 1000 : 1600);
      };
      optsBox.appendChild(el);
    });
  }

  function finishQuiz() {
    const passed = correct >= total;
    if (passed) {
      vlogState.quizPassed[v.id] = true;
      vlogSave();
      // 收集本集全部词汇进词汇册（共享收集系统）
      let collected = 0;
      v.cards.forEach((c) => {
        (c.words || []).forEach((w) => {
          const key = "vlog:" + v.id + ":" + w;
          if (!state.collected[key]) { state.collected[key] = { en: w, zh: "", vlog: v.titleZh }; collected++; }
        });
      });
      save(); renderHUD();
    }
    const s = $("vlogStage");
    s.innerHTML = `
      <div class="vlog-card quiz-card">
        <div class="finish-big">${passed ? "🎓" : "💪"}</div>
        <h3>${passed ? "本集毕业！" : "差一点点！"}</h3>
        <p>${passed ? "答对 " + correct + "/" + total + "，本集词汇已全部收进词汇册！" : "答对 " + correct + "/" + total + "，再刷一遍卡片，回来复仇！"}</p>
        <div class="finish-btns">
          ${passed ? "" : '<button class="btn btn-big btn-primary" id="quizRetry">🔄 再刷卡片</button>'}
          <button class="btn btn-big" id="quizBack">📺 返回频道</button>
        </div>
      </div>
    `;
    if ($("quizRetry")) $("quizRetry").onclick = () => openVlog(v.id);
    $("quizBack").onclick = openVlogChannel;
    if (passed) toast("🎓 " + v.titleZh + " 毕业！");
  }

  const nav = $("vlogNav");
  nav.innerHTML = "";
  renderQuiz();
}

// ---------- 初始化（vlog.js 在 game.js 之后加载，在此挂载入口） ----------
vlogLoad();
initHomeTabs();
