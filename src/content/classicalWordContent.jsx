// 階段 11a — 文言文選讀「文言字詞」練習題庫（第一批 44 題 + 階段 11b 第二批 14 題 + 階段 11c 21 題，共 79 題；11c 的 passageId 指向 classicalWordPassages.jsx 的兩篇全文）。
// 題目、選項、答案、解釋由 Charles 撰寫並逐題核對，程式不會改動、也不會另外生成錯誤選項；選項全部由本檔決定。
// 欄位：
//   id         唯一編號（wyc-01 …）
//   passageId  對應 classicalProseContent.jsx 的篇章 id；題目的程度（level）跟隨該篇章，題目本身沒有 level
//   type       tongjia 通假字 | duoyi 一字多義 | huoyong 詞類活用 | gujin 古今異義
//   word       要練習的字詞，必須出現在 sentence 內
//   sentence   原句，必須是該篇章 lines 合併後的子字串
//   prompt     題目
//   options    4 個選項（次序只是原稿次序，出題時每次重新打亂）
//   answerIndex  正確選項在 options 內的位置（0–3）
//   explanation  答完後顯示的解釋（不得提及選項次序）
window.App = window.App || {};
window.App.Content = window.App.Content || {};

(function () {
  const CLASSICAL_WORD_ITEMS = [
    { id: "wyc-01", passageId: "lun-si-duan", type: "tongjia", word: "內", sentence: "非所以內交於孺子之父母也", prompt: "下列句子中，「內」通哪一個字？", options: ["入", "納", "訥", "衲"], answerIndex: 1, explanation: "「內」通「納」，是結交、接納的意思；「內交」即「納交」，與孺子的父母結交。" },
    { id: "wyc-02", passageId: "lun-si-duan", type: "tongjia", word: "然", sentence: "若火之始然，泉之始達", prompt: "下列句子中，「然」通哪一個字？", options: ["染", "熱", "燃", "熾"], answerIndex: 2, explanation: "「然」通「燃」，指燃燒；「始然」即剛開始燃燒。" },
    { id: "wyc-03", passageId: "yu-gong-yi-shan", type: "tongjia", word: "反", sentence: "始一反焉", prompt: "下列句子中，「反」通哪一個字？", options: ["叛", "販", "凡", "返"], answerIndex: 3, explanation: "「反」通「返」，意思是往返、回來；「始一反焉」是說一年才往返一次。" },
    { id: "wyc-04", passageId: "yu-gong-yi-shan", type: "tongjia", word: "惠", sentence: "甚矣，汝之不惠", prompt: "下列句子中，「惠」通哪一個字？", options: ["慧", "蕙", "彗", "穗"], answerIndex: 0, explanation: "「惠」通「慧」，指聰明；「不惠」即不聰明。" },
    { id: "wyc-05", passageId: "yu-gong-yi-shan", type: "tongjia", word: "亡", sentence: "河曲智叟亡以應", prompt: "下列句子中，「亡」通哪一個字？", options: ["忘", "無", "王", "望"], answerIndex: 1, explanation: "「亡」通「無」，「亡以應」即「無以應」，沒有話可以回應。" },
    { id: "wyc-06", passageId: "shang-zhong-yong", type: "tongjia", word: "材", sentence: "賢於材人遠矣", prompt: "下列句子中，「材」通哪一個字？", options: ["財", "裁", "才", "栽"], answerIndex: 2, explanation: "「材」通「才」，「材人」即有才能的人。" },
    { id: "wyc-07", passageId: "shang-zhong-yong", type: "tongjia", word: "邪", sentence: "得為眾人而已邪", prompt: "下列句子中，「邪」通哪一個字？", options: ["斜", "爺", "協", "耶"], answerIndex: 3, explanation: "「邪」通「耶」，是句末的疑問語氣詞。" },
    { id: "wyc-08", passageId: "mai-gan-zhe-yan", type: "tongjia", word: "賈", sentence: "置於市，賈十倍", prompt: "下列句子中，「賈」通哪一個字？", options: ["價", "假", "嫁", "架"], answerIndex: 0, explanation: "「賈」通「價」，指價錢、價值；「賈十倍」是價錢高出十倍。" },
    { id: "wyc-09", passageId: "mai-gan-zhe-yan", type: "tongjia", word: "御", sentence: "盜起而不知御", prompt: "下列句子中，「御」通哪一個字？", options: ["預", "禦", "遇", "喻"], answerIndex: 1, explanation: "「御」通「禦」，指抵禦；「不知御」是不知道抵抗。" },
    { id: "wyc-10", passageId: "mai-gan-zhe-yan", type: "tongjia", word: "食", sentence: "吾賴是以食吾軀", prompt: "下列句子中，「食」通哪一個字？", options: ["嗣", "飾", "飼", "祠"], answerIndex: 2, explanation: "「食」通「飼」，指養活；「以食吾軀」是用來養活自己。" },
    { id: "wyc-11", passageId: "xi-guan-shuo", type: "tongjia", word: "弗", sentence: "思而弗得", prompt: "下列句子中，「弗」通哪一個字？", options: ["佛", "拂", "沸", "不"], answerIndex: 3, explanation: "「弗」通「不」，「弗得」即「不得」，想不出來。" },
    { id: "wyc-12", passageId: "xi-guan-shuo", type: "tongjia", word: "至", sentence: "至使久而即乎其故", prompt: "下列句子中，「至」通哪一個字？", options: ["致", "志", "製", "緻"], answerIndex: 0, explanation: "「至」通「致」，意思是招致、導致；「至使」即「致使」。" },
    { id: "wyc-13", passageId: "yu-gong-yi-shan", type: "duoyi", word: "且", sentence: "北山愚公者，年且九十", prompt: "下列句子中，「且」的意思是甚麼？", options: ["而且", "將近", "暫且", "打算"], answerIndex: 1, explanation: "「年且九十」的「且」是「將近」，年紀快要九十歲。" },
    { id: "wyc-14", passageId: "yu-gong-yi-shan", type: "duoyi", word: "且", sentence: "且焉置土石", prompt: "下列句子中，「且」的意思是甚麼？", options: ["將近", "暫且", "而且", "打算"], answerIndex: 2, explanation: "這裏的「且」是「而且」，表示進一層：再說，土石放到哪裏去？" },
    { id: "wyc-15", passageId: "yu-gong-yi-shan", type: "duoyi", word: "曾", sentence: "曾不能損魁父之丘", prompt: "下列句子中，「曾」的意思是甚麼？", options: ["曾經", "從前", "幾乎", "還、乃"], answerIndex: 3, explanation: "這個「曾」是「還、乃」，不是「曾經」；「曾不能損魁父之丘」是說連一座小丘也不能損。" },
    { id: "wyc-16", passageId: "shang-zhong-yong", type: "duoyi", word: "賢", sentence: "賢於材人遠矣", prompt: "下列句子中，「賢」的意思是甚麼？", options: ["勝過、超過", "賢良", "才能", "聰明"], answerIndex: 0, explanation: "「賢於材人」是「勝過有才能的人」，這裏的「賢」是勝過、超過。" },
    { id: "wyc-17", passageId: "shang-zhong-yong", type: "duoyi", word: "賢", sentence: "如此其賢也", prompt: "下列句子中，「賢」的意思是甚麼？", options: ["勝過、超過", "才能", "賢人", "品德"], answerIndex: 1, explanation: "「如此其賢也」的「賢」是才能，指仲永天賦的才能。" },
    { id: "wyc-18", passageId: "yang-xiu-zhi-si", type: "duoyi", word: "將", sentence: "以今夜號令，便知魏王不日將退兵歸也", prompt: "下列句子中，「將」的意思是甚麼？", options: ["將領", "把", "將會", "率領"], answerIndex: 2, explanation: "「不日將退兵」的「將」是將會，表示不久後就會發生。" },
    { id: "wyc-19", passageId: "yang-xiu-zhi-si", type: "duoyi", word: "將", sentence: "於是寨中諸將，無不準備歸計", prompt: "下列句子中，「將」的意思是甚麼？", options: ["將會", "把", "打算", "將領"], answerIndex: 3, explanation: "「寨中諸將」的「將」讀作「醬」，指將領。" },
    { id: "wyc-20", passageId: "yang-xiu-zhi-si", type: "duoyi", word: "將", sentence: "喝刀斧手推出斬之，將首級號令於轅門外", prompt: "下列句子中，「將」的意思是甚麼？", options: ["把", "將會", "將領", "率領"], answerIndex: 0, explanation: "「將首級號令」的「將」是介詞，意思是「把」。" },
    { id: "wyc-21", passageId: "yang-xiu-zhi-si", type: "duoyi", word: "當", sentence: "當夜曹操心亂，不能穩睡", prompt: "下列句子中，「當」的意思是甚麼？", options: ["擋住", "處於某個時候", "妥當", "應當"], answerIndex: 1, explanation: "「當夜」的「當」是處於某個時候，即「那天夜裏」。" },
    { id: "wyc-22", passageId: "yue-fei-zhi-shao-nian-shi-dai", type: "duoyi", word: "及", sentence: "及岸，得不死", prompt: "下列句子中，「及」的意思是甚麼？", options: ["和", "趕上", "到達", "比得上"], answerIndex: 2, explanation: "「及岸」的「及」是到達，指到了岸邊。" },
    { id: "wyc-23", passageId: "yue-fei-zhi-shao-nian-shi-dai", type: "duoyi", word: "及", sentence: "尤好《左氏春秋》及孫吳兵法", prompt: "下列句子中，「及」的意思是甚麼？", options: ["到達", "趕上", "比得上", "和"], answerIndex: 3, explanation: "「《左氏春秋》及孫吳兵法」的「及」是連詞，意思是「和」。" },
    { id: "wyc-24", passageId: "yue-fei-zhi-shao-nian-shi-dai", type: "duoyi", word: "為", sentence: "家貧，拾薪為燭", prompt: "下列句子中，「為」的意思是甚麼？", options: ["當作", "做", "為了", "擔任"], answerIndex: 0, explanation: "「拾薪為燭」的「為」是當作，把柴枝當作燭火。" },
    { id: "wyc-25", passageId: "yue-fei-zhi-shao-nian-shi-dai", type: "duoyi", word: "為", sentence: "何事不可為", prompt: "下列句子中，「為」的意思是甚麼？", options: ["當作", "做", "為了", "因為"], answerIndex: 1, explanation: "「何事不可為」的「為」是做，沒有甚麼事情不能做。" },
    { id: "wyc-26", passageId: "zou-ji-feng-qi-wang-na-jian", type: "duoyi", word: "朝", sentence: "於是入朝見威王", prompt: "下列句子中，「朝」的意思是甚麼？", options: ["早上", "朝代", "朝廷", "朝向"], answerIndex: 2, explanation: "「入朝」的「朝」指朝廷，是君王處理政事的地方。「朝」還有早上、朝見等意思，要看句子才知道。" },
    { id: "wyc-27", passageId: "lun-si-duan", type: "duoyi", word: "惡", sentence: "非惡其聲而然也", prompt: "下列句子中，「惡」的意思是甚麼？", options: ["兇惡", "醜惡", "罪惡", "厭惡"], answerIndex: 3, explanation: "「惡其聲」的「惡」是動詞，意思是厭惡，讀作「污」。" },
    { id: "wyc-28", passageId: "lun-si-duan", type: "duoyi", word: "惡", sentence: "無羞惡之心", prompt: "下列句子中，「惡」的意思是甚麼？", options: ["名詞，指厭惡不善的心", "動詞，厭惡", "形容詞，兇惡", "名詞，罪惡"], answerIndex: 0, explanation: "「羞惡之心」的「惡」是名詞，指厭惡不善的心。" },
    { id: "wyc-29", passageId: "shang-zhong-yong", type: "huoyong", word: "書", sentence: "即書詩四句，並自為其名", prompt: "下列句子中，「書」是活用的詞，意思是甚麼？", options: ["書本", "書寫", "閱讀", "書信"], answerIndex: 1, explanation: "「書」本來是名詞（書本），這裏用作動詞，意思是書寫。" },
    { id: "wyc-30", passageId: "shang-zhong-yong", type: "huoyong", word: "名", sentence: "即書詩四句，並自為其名", prompt: "下列句子中，「名」是活用的詞，意思是甚麼？", options: ["名字", "出名", "命名", "有名"], answerIndex: 2, explanation: "「名」本來是名詞，這裏用作動詞，意思是命名、題上名字。" },
    { id: "wyc-31", passageId: "shang-zhong-yong", type: "huoyong", word: "奇", sentence: "邑人奇之", prompt: "下列句子中，「奇」是活用的詞，意思是甚麼？", options: ["奇特", "奇怪的人", "奇妙", "感到驚奇"], answerIndex: 3, explanation: "「奇」本來是形容詞，這裏用作動詞，意思是感到驚奇、認為奇特。" },
    { id: "wyc-32", passageId: "shang-zhong-yong", type: "huoyong", word: "賓客", sentence: "稍稍賓客其父", prompt: "下列句子中，「賓客」是活用的詞，意思是甚麼？", options: ["以賓客之禮相待", "向他們作客", "把客人趕走", "派人迎接賓客"], answerIndex: 0, explanation: "「賓客」本來是名詞，這裏用作動詞，意思是用招待賓客的禮節對待。" },
    { id: "wyc-33", passageId: "shang-zhong-yong", type: "huoyong", word: "利", sentence: "父利其然也", prompt: "下列句子中，「利」是活用的詞，意思是甚麼？", options: ["鋒利", "從中獲得利益", "利息", "順利"], answerIndex: 1, explanation: "「利」本來是名詞或形容詞，這裏用作動詞，意思是從中獲得利益。" },
    { id: "wyc-34", passageId: "mai-gan-zhe-yan", type: "huoyong", word: "市", sentence: "若所市於人者", prompt: "下列句子中，「市」是活用的詞，意思是甚麼？", options: ["市場", "買入", "售賣", "城市"], answerIndex: 2, explanation: "「市」本來是名詞（市場），這裏用作動詞，意思是售賣。" },
    { id: "wyc-35", passageId: "mai-gan-zhe-yan", type: "huoyong", word: "業", sentence: "吾業是有年矣", prompt: "下列句子中，「業」是活用的詞，意思是甚麼？", options: ["事業", "學業", "結業", "以……為業"], answerIndex: 3, explanation: "「業」本來是名詞，這裏用作動詞，意思是以……為職業，即做這一行。" },
    { id: "wyc-36", passageId: "mai-gan-zhe-yan", type: "huoyong", word: "峨", sentence: "峨大冠、拖長紳者", prompt: "下列句子中，「峨」是活用的詞，意思是甚麼？", options: ["高高地戴着", "高大的山", "高聳", "戴得歪斜"], answerIndex: 0, explanation: "「峨」本來是形容詞（高），這裏用作動詞，意思是高高地戴着。" },
    { id: "wyc-37", passageId: "mao-bu-que", type: "huoyong", word: "殘", sentence: "殘民以自肥者", prompt: "下列句子中，「殘」是活用的詞，意思是甚麼？", options: ["殘餘", "殘害", "殘缺", "殘忍"], answerIndex: 1, explanation: "「殘」本來是形容詞，這裏用作動詞，意思是殘害；「殘民」即殘害百姓。" },
    { id: "wyc-38", passageId: "mao-bu-que", type: "huoyong", word: "肥", sentence: "殘民以自肥者", prompt: "下列句子中，「肥」是活用的詞，意思是甚麼？", options: ["肥胖", "肥沃", "得到利益", "使變肥"], answerIndex: 2, explanation: "「肥」本來是形容詞（肥胖），這裏用作動詞，意思是得到利益；「自肥」即使自己得到好處。" },
    { id: "wyc-39", passageId: "xi-guan-shuo", type: "huoyong", word: "履", sentence: "每履之，足苦躓焉", prompt: "下列句子中，「履」是活用的詞，意思是甚麼？", options: ["鞋子", "履行", "經歷", "踐踏、踩"], answerIndex: 3, explanation: "「履」本來是名詞（鞋子），這裏用作動詞，意思是踐踏、踩。" },
    { id: "wyc-40", passageId: "xi-guan-shuo", type: "huoyong", word: "安", sentence: "既久而遂安之", prompt: "下列句子中，「安」是活用的詞，意思是甚麼？", options: ["熟習、習慣", "安全", "安定", "安置"], answerIndex: 0, explanation: "「安」本來是形容詞，這裏用作動詞，意思是熟習、習慣了。" },
    { id: "wyc-41", passageId: "wei-xue-yi-shou-shi-zi-zhi", type: "huoyong", word: "語", sentence: "貧者語於富者曰", prompt: "下列句子中，「語」是活用的詞，意思是甚麼？", options: ["語言", "告訴", "學語", "爭論"], answerIndex: 1, explanation: "「語」本來是名詞（語言），這裏用作動詞，意思是告訴，讀作「預」。" },
    { id: "wyc-42", passageId: "yue-fei-zhi-shao-nian-shi-dai", type: "huoyong", word: "義", sentence: "父知而義之", prompt: "下列句子中，「義」是活用的詞，意思是甚麼？", options: ["道義", "義務", "認為做得正確", "結為兄弟"], answerIndex: 2, explanation: "「義」本來是名詞，這裏用作動詞，意思是認為（他的做法）是正確的。" },
    { id: "wyc-43", passageId: "yue-fei-zhi-shao-nian-shi-dai", type: "huoyong", word: "死", sentence: "其殉國死義乎", prompt: "下列句子中，「死」是活用的詞，意思是甚麼？", options: ["死亡", "殺死", "拚死", "為……而死"], answerIndex: 3, explanation: "「死義」的「死」是為動用法，意思是為正義而死。" },
    { id: "wyc-44", passageId: "zou-ji-feng-qi-wang-na-jian", type: "huoyong", word: "私", sentence: "臣之妻私臣", prompt: "下列句子中，「私」是活用的詞，意思是甚麼？", options: ["偏愛、偏袒", "私人", "私下", "自私"], answerIndex: 0, explanation: "「私」本來是形容詞或名詞，這裏用作動詞，意思是偏愛、偏袒。" },
    { id: "wyc-45", passageId: "da-tong-yu-xiao-kang", type: "tongjia", word: "與", sentence: "選賢與能", prompt: "下列句子中，「與」通哪一個字？", options: ["予","舉","預","譽"], answerIndex: 1, explanation: "「與」通「舉」，意思是推舉；「選賢與能」即選舉有德行和有才能的人。" },
    { id: "wyc-46", passageId: "da-tong-yu-xiao-kang", type: "tongjia", word: "知", sentence: "以賢勇知", prompt: "下列句子中，「知」通哪一個字？", options: ["製","置","智","治"], answerIndex: 2, explanation: "「知」通「智」，指智謀；「以賢勇知」是推重勇敢和智謀。" },
    { id: "wyc-47", passageId: "da-tong-yu-xiao-kang", type: "tongjia", word: "刑", sentence: "刑仁講讓", prompt: "下列句子中，「刑」通哪一個字？", options: ["形","行","興","型"], answerIndex: 3, explanation: "「刑」通「型」，意思是典範、榜樣；「刑仁講讓」是以仁愛和謙讓為典範。" },
    { id: "wyc-48", passageId: "da-tong-yu-xiao-kang", type: "tongjia", word: "埶", sentence: "在埶者去", prompt: "下列句子中，「埶」通哪一個字？", options: ["勢","藝","熱","設"], answerIndex: 0, explanation: "「埶」通「勢」，指權勢、高位；「在埶者」即掌握權勢的人。" },
    { id: "wyc-49", passageId: "da-tong-yu-xiao-kang", type: "gujin", word: "孤", sentence: "矜、寡、孤、獨、廢、疾者皆有所養", prompt: "下列句子中，「孤」的古義是甚麼？", options: ["孤單、單獨","年幼而沒有父親","年幼而沒有母親","沒有兄弟姊妹"], answerIndex: 1, explanation: "「孤」的古義是年幼而沒有父親；今天一般解作孤單、孤獨，意思不同了。" },
    { id: "wyc-50", passageId: "da-tong-yu-xiao-kang", type: "gujin", word: "獨", sentence: "矜、寡、孤、獨、廢、疾者皆有所養", prompt: "下列句子中，「獨」的古義是甚麼？", options: ["獨自、單獨","只有、僅僅","年老而沒有子女","獨特、與眾不同"], answerIndex: 2, explanation: "「獨」的古義是年老而沒有子女；今天一般解作單獨、獨自，意思不同了。" },
    { id: "wyc-51", passageId: "da-tong-yu-xiao-kang", type: "huoyong", word: "正", sentence: "以正君臣", prompt: "下列句子中，「正」是活用的詞，意思是甚麼？", options: ["正直","改正","正面","使之符合名實"], answerIndex: 3, explanation: "「正」這裏用作動詞，意思是使之符合名實；「以正君臣」是使君臣的名分相稱。" },
    { id: "wyc-52", passageId: "da-tong-yu-xiao-kang", type: "huoyong", word: "篤", sentence: "以篤父子", prompt: "下列句子中，「篤」是活用的詞，意思是甚麼？", options: ["使之親厚","篤實","專心","病重"], answerIndex: 0, explanation: "「篤」這裏用作動詞，意思是使之親厚；「以篤父子」是使父子關係親厚。" },
    { id: "wyc-53", passageId: "da-tong-yu-xiao-kang", type: "huoyong", word: "和", sentence: "以和夫婦", prompt: "下列句子中，「和」是活用的詞，意思是甚麼？", options: ["和平","使之和諧","與、跟","溫和"], answerIndex: 1, explanation: "「和」這裏用作動詞，意思是使之和諧；「以和夫婦」是使夫婦和諧。" },
    { id: "wyc-54", passageId: "da-tong-yu-xiao-kang", type: "huoyong", word: "賢", sentence: "以賢勇知", prompt: "下列句子中，「賢」是活用的詞，意思是甚麼？", options: ["賢良","賢人","推重","勝過"], answerIndex: 2, explanation: "「賢」這裏用作動詞，意思是推重；「以賢勇知」是推重勇敢和智謀。" },
    { id: "wyc-55", passageId: "da-tong-yu-xiao-kang", type: "huoyong", word: "功", sentence: "以功為己", prompt: "下列句子中，「功」是活用的詞，意思是甚麼？", options: ["功勞","功效","功夫","立功"], answerIndex: 3, explanation: "「功」這裏用作動詞，意思是立功。" },
    { id: "wyc-56", passageId: "da-tong-yu-xiao-kang", type: "huoyong", word: "刑", sentence: "刑仁講讓", prompt: "下列句子中，「刑」是活用的詞，意思是甚麼？", options: ["以……為典範","刑罰","懲罰","刑事"], answerIndex: 0, explanation: "「刑」（通「型」）這裏用作動詞，意思是以……為典範；「刑仁」即以仁愛為榜樣。" },
    { id: "wyc-57", passageId: "ai-lian-shuo", type: "huoyong", word: "蔓", sentence: "中通外直，不蔓不枝", prompt: "下列句子中，「蔓」是活用的詞，意思是甚麼？", options: ["藤蔓","生出藤蔓","彎曲","低垂"], answerIndex: 1, explanation: "「蔓」這裏用作動詞，意思是蔓生，即生出藤蔓；「不蔓」是不生藤蔓。" },
    { id: "wyc-58", passageId: "ai-lian-shuo", type: "huoyong", word: "枝", sentence: "中通外直，不蔓不枝", prompt: "下列句子中，「枝」是活用的詞，意思是甚麼？", options: ["樹枝","支撐","生長分枝","枯萎"], answerIndex: 2, explanation: "「枝」這裏用作動詞，意思是生長分枝；「不枝」是不生旁枝。" },
    { id: "wyc-59", passageId: "wyc-tao-hua-yuan-ji", type: "duoyi", word: "尋", sentence: "尋向所誌", prompt: "下列句子中，「尋」的意思是甚麼？", options: ["不久", "詢問", "追隨", "尋找"], answerIndex: 3, explanation: "「尋向所誌」的「尋」是尋找，即去找以前做的記號。「尋病終」的「尋」則是不久。" },
    { id: "wyc-60", passageId: "wyc-tao-hua-yuan-ji", type: "duoyi", word: "尋", sentence: "未果，尋病終", prompt: "下列句子中，「尋」的意思是甚麼？", options: ["不久", "尋找", "平常", "追求"], answerIndex: 0, explanation: "「尋病終」的「尋」是不久，即不久之後就病死了。「尋向所誌」的「尋」則是尋找。" },
    { id: "wyc-61", passageId: "wyc-tao-hua-yuan-ji", type: "duoyi", word: "向", sentence: "便扶向路", prompt: "下列句子中，「向」的意思是甚麼？", options: ["方向", "舊有的", "朝着", "嚮往"], answerIndex: 1, explanation: "「向路」的「向」是舊有的，即以前走過的路。「尋向所誌」的「向」是之前。" },
    { id: "wyc-62", passageId: "wyc-tao-hua-yuan-ji", type: "duoyi", word: "向", sentence: "尋向所誌", prompt: "下列句子中，「向」的意思是甚麼？", options: ["方向", "朝着", "之前", "嚮往"], answerIndex: 2, explanation: "「尋向所誌」的「向」是之前，指從前、先前。「便扶向路」的「向」是舊有的。" },
    { id: "wyc-63", passageId: "wyc-tao-hua-yuan-ji", type: "duoyi", word: "得", sentence: "林盡水源，便得一山", prompt: "下列句子中，「得」的意思是甚麼？", options: ["尋獲", "能夠", "適合", "見到"], answerIndex: 3, explanation: "「便得一山」的「得」是見到。「得其船」的「得」則是尋獲。" },
    { id: "wyc-64", passageId: "wyc-tao-hua-yuan-ji", type: "duoyi", word: "得", sentence: "既出，得其船", prompt: "下列句子中，「得」的意思是甚麼？", options: ["尋獲", "見到", "能夠", "適合"], answerIndex: 0, explanation: "「得其船」的「得」是尋獲，即找回自己的船。「便得一山」的「得」則是見到。" },
    { id: "wyc-65", passageId: "wyc-tao-hua-yuan-ji", type: "tongjia", word: "舍", sentence: "便舍船，從口入", prompt: "下列句子中，「舍」通哪一個字？", options: ["設", "捨", "社", "赦"], answerIndex: 1, explanation: "「舍」通「捨」，意思是捨棄；「便舍船」是於是丟下船。" },
    { id: "wyc-66", passageId: "wyc-tao-hua-yuan-ji", type: "tongjia", word: "具", sentence: "具答之", prompt: "下列句子中，「具」通哪一個字？", options: ["懼", "據", "俱", "巨"], answerIndex: 2, explanation: "「具」通「俱」，意思是全部；「具答之」是把一切都回答了他。" },
    { id: "wyc-67", passageId: "wyc-tao-hua-yuan-ji", type: "tongjia", word: "具", sentence: "此人一一為具言所聞", prompt: "下列句子中，「具」通哪一個字？", options: ["懼", "據", "巨", "俱"], answerIndex: 3, explanation: "「具」通「俱」，意思是全部；「具言所聞」是把所聽聞的事全部說出來。" },
    { id: "wyc-68", passageId: "wyc-tao-hua-yuan-ji", type: "tongjia", word: "要", sentence: "便要還家", prompt: "下列句子中，「要」通哪一個字？", options: ["邀", "腰", "妖", "遙"], answerIndex: 0, explanation: "「要」通「邀」，意思是邀請；「便要還家」是於是邀請他到自己家裏去。" },
    { id: "wyc-69", passageId: "wyc-tao-hua-yuan-ji", type: "gujin", word: "豁然開朗", sentence: "復行數十步，豁然開朗", prompt: "下列句子中，「豁然開朗」的古義是甚麼？", options: ["突然明白了道理", "地勢寬敞開闊", "天氣突然放晴", "光線突然明亮"], answerIndex: 1, explanation: "「豁然開朗」的古義是地勢寬敞開闊；今天多用來形容心情或思路忽然開通，意思不同了。" },
    { id: "wyc-70", passageId: "wyc-tao-hua-yuan-ji", type: "gujin", word: "交通", sentence: "阡陌交通", prompt: "下列句子中，「交通」的古義是甚麼？", options: ["道路上車輛往來", "傳遞消息", "交錯相通、四通八達", "互相交換"], answerIndex: 2, explanation: "「交通」的古義是交錯相通、四通八達；今天一般指車輛、船隻等的運輸往來，意思不同了。" },
    { id: "wyc-71", passageId: "wyc-tao-hua-yuan-ji", type: "gujin", word: "妻子", sentence: "率妻子邑人來此絕境", prompt: "下列句子中，「妻子」的古義是甚麼？", options: ["丈夫的配偶", "妻子的親人", "兒子和女兒的母親", "妻子和子女"], answerIndex: 3, explanation: "「妻子」的古義是兩個詞：妻指妻子，子指子女；今天只指丈夫的配偶，意思不同了。" },
    { id: "wyc-72", passageId: "wyc-tao-hua-yuan-ji", type: "gujin", word: "絕境", sentence: "率妻子邑人來此絕境", prompt: "下列句子中，「絕境」的古義是甚麼？", options: ["與世人隔絕的地方", "沒有出路的困境", "危險的地方", "偏僻的荒地"], answerIndex: 0, explanation: "「絕境」的古義是與世人隔絕的地方；今天多指沒有出路的困境，意思不同了。" },
    { id: "wyc-73", passageId: "wyc-tao-hua-yuan-ji", type: "gujin", word: "無論", sentence: "乃不知有漢，無論魏、晉", prompt: "下列句子中，「無論」的古義是甚麼？", options: ["不管怎樣", "更不必說", "不要談論", "沒有意見"], answerIndex: 1, explanation: "「無論」的古義是更不必說；今天多作連詞，表示不管怎樣，意思不同了。" },
    { id: "wyc-74", passageId: "wyc-tao-hua-yuan-ji", type: "huoyong", word: "異", sentence: "漁人甚異之", prompt: "下列句子中，「異」是活用的詞，意思是甚麼？", options: ["不同", "差異", "感到奇異", "特別的人"], answerIndex: 2, explanation: "「異」本來指不同，這裏用作動詞，意思是感到奇異；「甚異之」是對這件事感到非常奇怪。" },
    { id: "wyc-75", passageId: "wyc-tao-hua-yuan-ji", type: "huoyong", word: "窮", sentence: "欲窮其林", prompt: "下列句子中，「窮」是活用的詞，意思是甚麼？", options: ["貧窮", "窘迫", "研究", "窮盡"], answerIndex: 3, explanation: "「窮」這裏用作動詞，意思是窮盡，即走到盡頭；「欲窮其林」是想走到桃花林的盡頭。" },
    { id: "wyc-76", passageId: "wyc-tao-hua-yuan-ji", type: "huoyong", word: "盡", sentence: "林盡水源", prompt: "下列句子中，「盡」是活用的詞，意思是甚麼？", options: ["盡於，到了盡頭", "全部", "竭盡全力", "消失不見"], answerIndex: 0, explanation: "「盡」這裏用作動詞，意思是盡於，即到了……的盡頭；「林盡水源」是桃花林到溪水的源頭就沒有了。" },
    { id: "wyc-77", passageId: "wyc-tao-hua-yuan-ji", type: "huoyong", word: "語", sentence: "此中人語云", prompt: "下列句子中，「語」是活用的詞，意思是甚麼？", options: ["語言", "告訴", "談論", "爭辯"], answerIndex: 1, explanation: "「語」這裏用作動詞，意思是告訴，讀作「預」；「此中人語云」是那裏的人告訴他說。" },
    { id: "wyc-78", passageId: "wyc-mai-you-weng", type: "huoyong", word: "輕", sentence: "爾安敢輕吾射", prompt: "下列句子中，「輕」是活用的詞，意思是甚麼？", options: ["輕巧", "減輕", "輕視", "輕易"], answerIndex: 2, explanation: "「輕」本來指分量小，這裏用作動詞，意思是輕視；「安敢輕吾射」是怎麼敢輕視我的箭術。" },
    { id: "wyc-79", passageId: "wyc-mai-you-weng", type: "huoyong", word: "射", sentence: "爾安敢輕吾射", prompt: "下列句子中，「射」是活用的詞，意思是甚麼？", options: ["發射", "射手", "射中", "射箭的本領"], answerIndex: 3, explanation: "「射」本來是動詞，這裏用作名詞，意思是射箭的本領。" },
  ];

  window.App.Content.CLASSICAL_WORD_ITEMS = CLASSICAL_WORD_ITEMS;
})();
