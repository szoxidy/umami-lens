import type { MetricType } from '../types'

export const metricLabels: Record<MetricType, string> = {
  entry: '入口页',
  exit: '退出页',
  channel: '渠道',
  path: '热门页面',
  referrer: '来访来源',
  country: '国家',
  region: '省份 / 州',
  device: '设备',
  browser: '浏览器',
  os: '操作系统',
  event: '行为事件',
}

const knownLabels: Record<string, string> = {
  copy_script: '复制代码',
  copy: '复制',
  signup: '注册',
  download: '下载',
  newsletter: '邮件订阅',
  organicSearch: '自然搜索',
  organicSocial: '社交媒体',
  organicVideo: '视频平台',
  organicShopping: '购物平台',
  paidSearch: '付费搜索',
  paidSocial: '付费社交',
  paidVideo: '视频广告',
  paidShopping: '购物广告',
  affiliate: '联盟推广',
  sms: '短信',
  llm: 'AI 助手',
  referral: '链接引荐',
  email: '电子邮件',
  paidAds: '付费广告',
  desktop: '桌面端',
  mobile: '移动端',
  tablet: '平板',
  laptop: '笔记本',
  direct: '直接访问',
  '(direct)': '直接访问',
  '(none)': '直接访问',
  search: '搜索引擎',
  reading_depth: '阅读深度',
  effective_stay: '有效停留',
  outbound: '外链点击',
  cross_site: '跨站访问',
  anomaly: '异常行为',
}

const browserLabels: Record<string, string> = {
  chrome: 'Chrome',
  crios: 'Chrome (iOS)',
  'chromium-webview': 'Android WebView',
  chromium: 'Chromium',
  edge: 'Edge',
  'edge-chromium': 'Edge',
  'edge-ios': 'Edge (iOS)',
  edg: 'Edge',
  safari: 'Safari',
  ios: 'Safari (iOS)',
  'ios-webview': 'iOS WebView',
  firefox: 'Firefox',
  fxios: 'Firefox (iOS)',
  opera: 'Opera',
  'opera-mini': 'Opera Mini',
  miui: '小米浏览器',
  samsung: 'Samsung Internet',
  brave: 'Brave',
  arc: 'Arc',
  vivaldi: 'Vivaldi',
  yandexbrowser: 'Yandex',
  wechat: '微信内置',
  micromessenger: '微信内置',
  qq: 'QQ 浏览器',
  qqbrowser: 'QQ 浏览器',
  uc: 'UC 浏览器',
  ucbrowser: 'UC 浏览器',
  quark: '夸克',
  baidu: '百度 App',
  baiduboxapp: '百度 App',
  duckduckgo: 'DuckDuckGo',
  facebook: 'Facebook 内置',
  instagram: 'Instagram 内置',
  silk: 'Amazon Silk',
}

const osLabels: Record<string, string> = {
  'mac os': 'macOS',
  macos: 'macOS',
  'os x': 'macOS',
  'android os': 'Android',
  android: 'Android',
  ios: 'iOS',
  linux: 'Linux',
  'chrome os': 'Chrome OS',
  chromeos: 'Chrome OS',
  harmonyos: 'HarmonyOS',
  openharmony: 'HarmonyOS',
  windows: 'Windows',
}

export const cnProvinceNames: Record<string, string> = {
  'CN-BJ': '北京', 'CN-TJ': '天津', 'CN-HE': '河北', 'CN-SX': '山西', 'CN-NM': '内蒙古',
  'CN-LN': '辽宁', 'CN-JL': '吉林', 'CN-HL': '黑龙江', 'CN-SH': '上海', 'CN-JS': '江苏',
  'CN-ZJ': '浙江', 'CN-AH': '安徽', 'CN-FJ': '福建', 'CN-JX': '江西', 'CN-SD': '山东',
  'CN-HA': '河南', 'CN-HB': '湖北', 'CN-HN': '湖南', 'CN-GD': '广东', 'CN-GX': '广西',
  'CN-HI': '海南', 'CN-CQ': '重庆', 'CN-SC': '四川', 'CN-GZ': '贵州', 'CN-YN': '云南',
  'CN-XZ': '西藏', 'CN-SN': '陕西', 'CN-GS': '甘肃', 'CN-QH': '青海', 'CN-NX': '宁夏',
  'CN-XJ': '新疆', 'CN-HK': '中国香港', 'CN-MO': '中国澳门', 'CN-TW': '中国台湾',
}

const cnProvinceEnglish: Record<string, string> = {
  Guangdong: '广东', Beijing: '北京', Shanghai: '上海', Zhejiang: '浙江', Jiangsu: '江苏',
  Sichuan: '四川', Fujian: '福建', Hubei: '湖北', Shandong: '山东', Henan: '河南',
  Hunan: '湖南', Anhui: '安徽', Hebei: '河北', Liaoning: '辽宁', Tianjin: '天津',
  Chongqing: '重庆', Guangxi: '广西', Guizhou: '贵州', Jiangxi: '江西', Shanxi: '山西',
  Shaanxi: '陕西', Jilin: '吉林', Gansu: '甘肃', Heilongjiang: '黑龙江', Yunnan: '云南',
  Hainan: '海南', Xinjiang: '新疆', Qinghai: '青海', Ningxia: '宁夏', Xizang: '西藏',
  Tibet: '西藏', 'Inner Mongolia': '内蒙古', 'Hong Kong': '中国香港', Macao: '中国澳门',
  Taiwan: '中国台湾',
}

const usStateNames: Record<string, string> = {
  'US-AL': '阿拉巴马', 'US-AK': '阿拉斯加', 'US-AZ': '亚利桑那', 'US-AR': '阿肯色',
  'US-CA': '加利福尼亚', 'US-CO': '科罗拉多', 'US-CT': '康涅狄格', 'US-DE': '特拉华',
  'US-DC': '华盛顿特区', 'US-FL': '佛罗里达', 'US-GA': '佐治亚', 'US-HI': '夏威夷',
  'US-ID': '爱达荷', 'US-IL': '伊利诺伊', 'US-IN': '印第安纳', 'US-IA': '艾奥瓦',
  'US-KS': '堪萨斯', 'US-KY': '肯塔基', 'US-LA': '路易斯安那', 'US-ME': '缅因',
  'US-MD': '马里兰', 'US-MA': '马萨诸塞', 'US-MI': '密歇根', 'US-MN': '明尼苏达',
  'US-MS': '密西西比', 'US-MO': '密苏里', 'US-MT': '蒙大拿', 'US-NE': '内布拉斯加',
  'US-NV': '内华达', 'US-NH': '新罕布什尔', 'US-NJ': '新泽西', 'US-NM': '新墨西哥',
  'US-NY': '纽约州', 'US-NC': '北卡罗来纳', 'US-ND': '北达科他', 'US-OH': '俄亥俄',
  'US-OK': '俄克拉荷马', 'US-OR': '俄勒冈', 'US-PA': '宾夕法尼亚', 'US-RI': '罗德岛',
  'US-SC': '南卡罗来纳', 'US-SD': '南达科他', 'US-TN': '田纳西', 'US-TX': '得克萨斯',
  'US-UT': '犹他', 'US-VT': '佛蒙特', 'US-VA': '弗吉尼亚', 'US-WA': '华盛顿州',
  'US-WV': '西弗吉尼亚', 'US-WI': '威斯康星', 'US-WY': '怀俄明',
}

const globalRegionNames: Record<string, string> = {
  'JP-01': '北海道', 'JP-11': '埼玉', 'JP-12': '千叶', 'JP-13': '东京', 'JP-14': '神奈川',
  'JP-23': '爱知', 'JP-26': '京都', 'JP-27': '大阪', 'JP-28': '兵库', 'JP-40': '福冈',
  'GB-ENG': '英格兰', 'GB-SCT': '苏格兰', 'GB-WLS': '威尔士', 'GB-NIR': '北爱尔兰',
  'GB-LND': '伦敦',
  'DE-BE': '柏林', 'DE-BY': '巴伐利亚', 'DE-HE': '黑森', 'DE-NW': '北莱茵-威斯特法伦',
  'DE-BW': '巴登-符腾堡', 'DE-HH': '汉堡',
  'FR-IDF': '法兰西岛', 'FR-ARA': '奥弗涅-罗讷-阿尔卑斯', 'FR-PAC': '普罗旺斯',
  'NL-NH': '北荷兰', 'NL-ZH': '南荷兰', 'NL-GR': '格罗宁根', 'NL-UT': '乌得勒支',
  'CA-ON': '安大略', 'CA-BC': '不列颠哥伦比亚', 'CA-QC': '魁北克', 'CA-AB': '艾伯塔',
  'AU-NSW': '新南威尔士', 'AU-VIC': '维多利亚', 'AU-QLD': '昆士兰', 'AU-WA': '西澳大利亚',
  'KR-11': '首尔', 'KR-41': '京畿道', 'KR-26': '釜山',
  'SG-01': '新加坡中区', 'SG-02': '新加坡东北', 'SG-03': '新加坡西北', 'SG-04': '新加坡东南', 'SG-05': '新加坡西南',
  'MX-CMX': '墨西哥城', 'MX-JAL': '哈利斯科', 'MX-NLE': '新莱昂',
  'VN-SG': '胡志明市', 'VN-HN': '河内',
  'ID-JK': '雅加达', 'ID-JB': '西爪哇',
  'PK-SD': '信德省', 'PK-PB': '旁遮普省', 'PK-IS': '伊斯兰堡',
  'TH-10': '曼谷', 'MY-14': '吉隆坡', 'MY-10': '雪兰莪',
  'IN-MH': '马哈拉施特拉', 'IN-KA': '卡纳塔克', 'IN-DL': '德里',
  'BR-SP': '圣保罗', 'BR-RJ': '里约热内卢',
  'RU-MOW': '莫斯科', 'RU-SPE': '圣彼得堡',
  'HK-HCW': '香港中西区', 'HK-YTM': '香港油尖旺', 'TW-TPE': '台北', 'TW-NWT': '新北',
}

export const regionNames: Record<string, string> = {
  ...cnProvinceNames,
  ...cnProvinceEnglish,
  ...usStateNames,
  ...globalRegionNames,
}

export function regionCountry(region: string): string | undefined {
  if (!region) return undefined
  if (Object.hasOwn(cnProvinceEnglish, region)) return 'CN'
  const match = /^([A-Za-z]{2})-/.exec(region.trim())
  return match?.[1].toUpperCase()
}

const countries: Record<string, string> = {
  CN: '中国', US: '美国', JP: '日本', GB: '英国', DE: '德国', SG: '新加坡',
  KR: '韩国', CA: '加拿大', AU: '澳大利亚', HK: '中国香港', TW: '中国台湾',
  FR: '法国', NL: '荷兰', BR: '巴西', IN: '印度', RU: '俄罗斯', SE: '瑞典',
  CH: '瑞士', MX: '墨西哥', VN: '越南', ID: '印度尼西亚', PK: '巴基斯坦',
  TH: '泰国', MY: '马来西亚', PH: '菲律宾', IT: '意大利', ES: '西班牙',
  PL: '波兰', TR: '土耳其', AE: '阿联酋', NZ: '新西兰', IE: '爱尔兰',
  NO: '挪威', FI: '芬兰', DK: '丹麦', AT: '奥地利', BE: '比利时', MO: '中国澳门',
}

const countryNames = new Intl.DisplayNames('zh-CN', { type: 'region' })

export function localizeCountry(code: string): string {
  const upper = code.toUpperCase()
  return countries[upper] ?? countryNames.of(upper) ?? upper
}

export function localizeMetric(type: MetricType, value: string): string {
  const trimmed = value.trim()
  if (type === 'country' && /^[A-Za-z]{2}$/.test(trimmed)) {
    return localizeCountry(trimmed)
  }
  if (type === 'referrer' && !trimmed) return '直接访问'
  if (type === 'browser') {
    const key = trimmed.toLowerCase()
    if (Object.hasOwn(browserLabels, key)) return browserLabels[key]
  }
  if (type === 'os') {
    const key = trimmed.toLowerCase()
    if (Object.hasOwn(osLabels, key)) return osLabels[key]
  }
  if (type === 'region') {
    const upper = trimmed.toUpperCase()
    if (Object.hasOwn(regionNames, trimmed)) return regionNames[trimmed]
    if (Object.hasOwn(regionNames, upper)) return regionNames[upper]
    const cc = regionCountry(upper)
    if (cc) return `${localizeCountry(cc)} (${upper.slice(3)})`
  }
  return knownLabels[trimmed] ?? trimmed
}
