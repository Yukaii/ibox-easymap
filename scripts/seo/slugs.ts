/**
 * Stable ASCII slugs for the static pages' URLs (scripts/prerender.ts): `/<county>/` and
 * `/<county>/<district>/`. Built once from Chunghwa Post's official romanisation
 * (scripts/i18n/post-tables.json: 臺北市大安區 → "Da’an Dist., Taipei City" → `taipei/da-an`) and
 * checked in, so a URL never changes when the data or the table does. Every district in the table is
 * here, so a new box in a district that had none still builds; a name missing from this map fails
 * the build. Never change an existing slug (it would break indexed links); only add new ones.
 */
export const COUNTY_SLUGS: Readonly<Record<string, string>> = {
  臺北市: 'taipei',
  新北市: 'new-taipei',
  基隆市: 'keelung',
  桃園市: 'taoyuan',
  新竹市: 'hsinchu-city',
  新竹縣: 'hsinchu-county',
  苗栗縣: 'miaoli',
  臺中市: 'taichung',
  彰化縣: 'changhua',
  南投縣: 'nantou',
  雲林縣: 'yunlin',
  嘉義市: 'chiayi-city',
  嘉義縣: 'chiayi-county',
  臺南市: 'tainan',
  高雄市: 'kaohsiung',
  屏東縣: 'pingtung',
  宜蘭縣: 'yilan',
  花蓮縣: 'hualien',
  臺東縣: 'taitung',
  澎湖縣: 'penghu',
  金門縣: 'kinmen',
  連江縣: 'lienchiang',
};

export const DISTRICT_SLUGS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  臺北市: {
    中正區: 'zhongzheng', 大同區: 'datong', 中山區: 'zhongshan', 松山區: 'songshan', 大安區: 'da-an', 萬華區: 'wanhua',
    信義區: 'xinyi', 士林區: 'shilin', 北投區: 'beitou', 內湖區: 'neihu', 南港區: 'nangang', 文山區: 'wenshan',
  },
  新北市: {
    萬里區: 'wanli', 金山區: 'jinshan', 板橋區: 'banqiao', 汐止區: 'xizhi', 深坑區: 'shenkeng', 石碇區: 'shiding',
    瑞芳區: 'ruifang', 平溪區: 'pingxi', 雙溪區: 'shuangxi', 貢寮區: 'gongliao', 新店區: 'xindian', 坪林區: 'pinglin',
    烏來區: 'wulai', 永和區: 'yonghe', 中和區: 'zhonghe', 土城區: 'tucheng', 三峽區: 'sanxia', 樹林區: 'shulin',
    鶯歌區: 'yingge', 三重區: 'sanchong', 新莊區: 'xinzhuang', 泰山區: 'taishan', 林口區: 'linkou', 蘆洲區: 'luzhou',
    五股區: 'wugu', 八里區: 'bali', 淡水區: 'tamsui', 三芝區: 'sanzhi', 石門區: 'shimen',
  },
  基隆市: {
    仁愛區: 'ren-ai', 信義區: 'xinyi', 中正區: 'zhongzheng', 中山區: 'zhongshan', 安樂區: 'anle', 暖暖區: 'nuannuan',
    七堵區: 'qidu',
  },
  桃園市: {
    中壢區: 'zhongli', 平鎮區: 'pingzhen', 龍潭區: 'longtan', 楊梅區: 'yangmei', 新屋區: 'xinwu', 觀音區: 'guanyin',
    桃園區: 'taoyuan', 龜山區: 'guishan', 八德區: 'bade', 大溪區: 'daxi', 復興區: 'fuxing', 大園區: 'dayuan',
    蘆竹區: 'luzhu',
  },
  新竹市: {
    東區: 'east', 北區: 'north', 香山區: 'xiangshan',
  },
  新竹縣: {
    竹北市: 'zhubei', 湖口鄉: 'hukou', 新豐鄉: 'xinfeng', 新埔鎮: 'xinpu', 關西鎮: 'guanxi', 芎林鄉: 'qionglin',
    寶山鄉: 'baoshan', 竹東鎮: 'zhudong', 五峰鄉: 'wufeng', 橫山鄉: 'hengshan', 尖石鄉: 'jianshi', 北埔鄉: 'beipu',
    峨眉鄉: 'emei',
  },
  苗栗縣: {
    竹南鎮: 'zhunan', 頭份市: 'toufen', 三灣鄉: 'sanwan', 南庄鄉: 'nanzhuang', 獅潭鄉: 'shitan', 後龍鎮: 'houlong',
    通霄鎮: 'tongxiao', 苑裡鎮: 'yuanli', 苗栗市: 'miaoli', 造橋鄉: 'zaoqiao', 頭屋鄉: 'touwu', 公館鄉: 'gongguan',
    大湖鄉: 'dahu', 泰安鄉: 'tai-an', 銅鑼鄉: 'tongluo', 三義鄉: 'sanyi', 西湖鄉: 'xihu', 卓蘭鎮: 'zhuolan',
  },
  臺中市: {
    中區: 'central', 東區: 'east', 南區: 'south', 西區: 'west', 北區: 'north', 北屯區: 'beitun', 西屯區: 'xitun',
    南屯區: 'nantun', 太平區: 'taiping', 大里區: 'dali', 霧峰區: 'wufeng', 烏日區: 'wuri', 豐原區: 'fengyuan',
    后里區: 'houli', 石岡區: 'shigang', 東勢區: 'dongshi', 和平區: 'heping', 新社區: 'xinshe', 潭子區: 'tanzi',
    大雅區: 'daya', 神岡區: 'shengang', 大肚區: 'dadu', 沙鹿區: 'shalu', 龍井區: 'longjing', 梧棲區: 'wuqi',
    清水區: 'qingshui', 大甲區: 'dajia', 外埔區: 'waipu', 大安區: 'da-an',
  },
  彰化縣: {
    彰化市: 'changhua', 芬園鄉: 'fenyuan', 花壇鄉: 'huatan', 秀水鄉: 'xiushui', 鹿港鎮: 'lukang', 福興鄉: 'fuxing',
    線西鄉: 'xianxi', 和美鎮: 'hemei', 伸港鄉: 'shengang', 員林市: 'yuanlin', 社頭鄉: 'shetou', 永靖鄉: 'yongjing',
    埔心鄉: 'puxin', 溪湖鎮: 'xihu', 大村鄉: 'dacun', 埔鹽鄉: 'puyan', 田中鎮: 'tianzhong', 北斗鎮: 'beidou',
    田尾鄉: 'tianwei', 埤頭鄉: 'pitou', 溪州鄉: 'xizhou', 竹塘鄉: 'zhutang', 二林鎮: 'erlin', 大城鄉: 'dacheng',
    芳苑鄉: 'fangyuan', 二水鄉: 'ershui',
  },
  南投縣: {
    南投市: 'nantou', 中寮鄉: 'zhongliao', 草屯鎮: 'caotun', 國姓鄉: 'guoxing', 埔里鎮: 'puli', 仁愛鄉: 'ren-ai',
    名間鄉: 'mingjian', 集集鎮: 'jiji', 水里鄉: 'shuili', 魚池鄉: 'yuchi', 信義鄉: 'xinyi', 竹山鎮: 'zhushan',
    鹿谷鄉: 'lugu',
  },
  雲林縣: {
    斗南鎮: 'dounan', 大埤鄉: 'dapi', 虎尾鎮: 'huwei', 土庫鎮: 'tuku', 褒忠鄉: 'baozhong', 東勢鄉: 'dongshi',
    臺西鄉: 'taixi', 崙背鄉: 'lunbei', 麥寮鄉: 'mailiao', 斗六市: 'douliu', 林內鄉: 'linnei', 古坑鄉: 'gukeng',
    莿桐鄉: 'citong', 西螺鎮: 'xiluo', 二崙鄉: 'erlun', 北港鎮: 'beigang', 水林鄉: 'shuilin', 口湖鄉: 'kouhu',
    四湖鄉: 'sihu', 元長鄉: 'yuanzhang',
  },
  嘉義市: {
    東區: 'east', 西區: 'west',
  },
  嘉義縣: {
    番路鄉: 'fanlu', 梅山鄉: 'meishan', 竹崎鄉: 'zhuqi', 阿里山鄉: 'alishan', 中埔鄉: 'zhongpu', 大埔鄉: 'dapu',
    水上鄉: 'shuishang', 鹿草鄉: 'lucao', 太保市: 'taibao', 朴子市: 'puzi', 東石鄉: 'dongshi', 六腳鄉: 'liujiao',
    新港鄉: 'xingang', 民雄鄉: 'minxiong', 大林鎮: 'dalin', 溪口鄉: 'xikou', 義竹鄉: 'yizhu', 布袋鎮: 'budai',
  },
  臺南市: {
    中西區: 'west-central', 東區: 'east', 南區: 'south', 北區: 'north', 安平區: 'anping', 安南區: 'annan',
    永康區: 'yongkang', 歸仁區: 'guiren', 新化區: 'xinhua', 左鎮區: 'zuozhen', 玉井區: 'yujing', 楠西區: 'nanxi',
    南化區: 'nanhua', 仁德區: 'rende', 關廟區: 'guanmiao', 龍崎區: 'longqi', 官田區: 'guantian', 麻豆區: 'madou',
    佳里區: 'jiali', 西港區: 'xigang', 七股區: 'qigu', 將軍區: 'jiangjun', 學甲區: 'xuejia', 北門區: 'beimen',
    新營區: 'xinying', 後壁區: 'houbi', 白河區: 'baihe', 東山區: 'dongshan', 六甲區: 'liujia', 下營區: 'xiaying',
    柳營區: 'liuying', 鹽水區: 'yanshui', 善化區: 'shanhua', 大內區: 'danei', 山上區: 'shanshang', 新市區: 'xinshi',
    安定區: 'anding',
  },
  高雄市: {
    新興區: 'xinxing', 前金區: 'qianjin', 苓雅區: 'lingya', 鹽埕區: 'yancheng', 鼓山區: 'gushan', 旗津區: 'qijin',
    前鎮區: 'qianzhen', 三民區: 'sanmin', 楠梓區: 'nanzi', 小港區: 'xiaogang', 左營區: 'zuoying', 仁武區: 'renwu',
    大社區: 'dashe', 岡山區: 'gangshan', 路竹區: 'luzhu', 阿蓮區: 'alian', 田寮區: 'tianliao', 燕巢區: 'yanchao',
    橋頭區: 'qiaotou', 梓官區: 'ziguan', 彌陀區: 'mituo', 永安區: 'yong-an', 湖內區: 'hunei', 鳳山區: 'fengshan',
    大寮區: 'daliao', 林園區: 'linyuan', 鳥松區: 'niaosong', 大樹區: 'dashu', 旗山區: 'qishan', 美濃區: 'meinong',
    六龜區: 'liugui', 內門區: 'neimen', 杉林區: 'shanlin', 甲仙區: 'jiaxian', 桃源區: 'taoyuan', 那瑪夏區: 'namaxia',
    茂林區: 'maolin', 茄萣區: 'qieding',
  },
  屏東縣: {
    屏東市: 'pingtung', 三地門鄉: 'sandimen', 霧臺鄉: 'wutai', 瑪家鄉: 'majia', 九如鄉: 'jiuru', 里港鄉: 'ligang',
    高樹鄉: 'gaoshu', 鹽埔鄉: 'yanpu', 長治鄉: 'changzhi', 麟洛鄉: 'linluo', 竹田鄉: 'zhutian', 內埔鄉: 'neipu',
    萬丹鄉: 'wandan', 潮州鎮: 'chaozhou', 泰武鄉: 'taiwu', 來義鄉: 'laiyi', 萬巒鄉: 'wanluan', 崁頂鄉: 'kanding',
    新埤鄉: 'xinpi', 南州鄉: 'nanzhou', 林邊鄉: 'linbian', 東港鎮: 'donggang', 琉球鄉: 'liuqiu', 佳冬鄉: 'jiadong',
    新園鄉: 'xinyuan', 枋寮鄉: 'fangliao', 枋山鄉: 'fangshan', 春日鄉: 'chunri', 獅子鄉: 'shizi', 車城鄉: 'checheng',
    牡丹鄉: 'mudan', 恆春鎮: 'hengchun', 滿州鄉: 'manzhou',
  },
  宜蘭縣: {
    宜蘭市: 'yilan', 頭城鎮: 'toucheng', 礁溪鄉: 'jiaoxi', 壯圍鄉: 'zhuangwei', 員山鄉: 'yuanshan', 羅東鎮: 'luodong',
    三星鄉: 'sanxing', 大同鄉: 'datong', 五結鄉: 'wujie', 冬山鄉: 'dongshan', 蘇澳鎮: 'su-ao', 南澳鄉: 'nan-ao',
  },
  花蓮縣: {
    花蓮市: 'hualien', 新城鄉: 'xincheng', 秀林鄉: 'xiulin', 吉安鄉: 'ji-an', 壽豐鄉: 'shoufeng', 鳳林鎮: 'fenglin',
    光復鄉: 'guangfu', 豐濱鄉: 'fengbin', 瑞穗鄉: 'ruisui', 萬榮鄉: 'wanrong', 玉里鎮: 'yuli', 卓溪鄉: 'zhuoxi',
    富里鄉: 'fuli',
  },
  臺東縣: {
    臺東市: 'taitung', 綠島鄉: 'ludao', 蘭嶼鄉: 'lanyu', 延平鄉: 'yanping', 卑南鄉: 'beinan', 鹿野鄉: 'luye',
    關山鎮: 'guanshan', 海端鄉: 'haiduan', 池上鄉: 'chishang', 東河鄉: 'donghe', 成功鎮: 'chenggong',
    長濱鄉: 'changbin', 太麻里鄉: 'taimali', 金峰鄉: 'jinfeng', 大武鄉: 'dawu', 達仁鄉: 'daren',
  },
  澎湖縣: {
    馬公市: 'magong', 西嶼鄉: 'xiyu', 望安鄉: 'wang-an', 七美鄉: 'qimei', 白沙鄉: 'baisha', 湖西鄉: 'huxi',
  },
  金門縣: {
    金沙鎮: 'jinsha', 金湖鎮: 'jinhu', 金寧鄉: 'jinning', 金城鎮: 'jincheng', 烈嶼鄉: 'lieyu', 烏坵鄉: 'wuqiu',
  },
  連江縣: {
    南竿鄉: 'nangan', 北竿鄉: 'beigan', 莒光鄉: 'juguang', 東引鄉: 'dongyin',
  },
};
