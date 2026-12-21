// Projected onto the same 960x460 upright Miller Cylindrical coordinate space as worldMap.ts.
const LAT_MIN = -56
const LAT_MAX = 78
const millerY = (latDeg: number) =>
  1.25 * Math.log(Math.tan(Math.PI / 4 + (0.4 * Math.max(LAT_MIN, Math.min(LAT_MAX, latDeg)) * Math.PI) / 180))
const MY_MAX = millerY(LAT_MAX)
const MY_MIN = millerY(LAT_MIN)

export function projectLonLat(lonDeg: number, latDeg: number): [number, number] {
  const x = ((lonDeg + 180) / 360) * 960
  const y = 14 + ((MY_MAX - millerY(latDeg)) / (MY_MAX - MY_MIN)) * 432
  return [+x.toFixed(1), +y.toFixed(1)]
}

const rawLonLat: Record<string, [number, number]> = {
  // China (34 provincial divisions)
  'CN-BJ': [116.4, 39.9], 'CN-TJ': [117.2, 39.1], 'CN-HE': [114.5, 38.0], 'CN-SX': [112.5, 37.9],
  'CN-NM': [111.7, 41.8], 'CN-LN': [123.4, 41.8], 'CN-JL': [125.3, 43.9], 'CN-HL': [126.6, 46.8],
  'CN-SH': [121.5, 31.2], 'CN-JS': [119.5, 32.9], 'CN-ZJ': [120.2, 29.2], 'CN-AH': [117.3, 31.9],
  'CN-FJ': [118.3, 26.1], 'CN-JX': [115.9, 27.6], 'CN-SD': [118.0, 36.4], 'CN-HA': [113.6, 34.0],
  'CN-HB': [112.3, 31.0], 'CN-HN': [111.7, 27.6], 'CN-GD': [113.3, 23.1], 'CN-GX': [108.4, 23.8],
  'CN-HI': [109.8, 19.2], 'CN-CQ': [106.5, 29.6], 'CN-SC': [102.7, 30.6], 'CN-GZ': [106.7, 26.8],
  'CN-YN': [101.5, 25.0], 'CN-XZ': [89.1, 31.5], 'CN-SN': [108.9, 34.3], 'CN-GS': [103.8, 36.1],
  'CN-QH': [96.0, 35.7], 'CN-NX': [106.2, 37.5], 'CN-XJ': [85.2, 41.2],
  'CN-HK': [114.2, 22.3], 'CN-MO': [113.5, 22.2], 'CN-TW': [121.0, 23.7],

  // United States (50 states + DC)
  'US-AL': [-86.9, 32.8], 'US-AK': [-152.4, 64.2], 'US-AZ': [-111.7, 34.3], 'US-AR': [-92.4, 34.9],
  'US-CA': [-119.4, 36.8], 'US-CO': [-105.5, 39.0], 'US-CT': [-72.7, 41.6], 'US-DE': [-75.5, 39.0],
  'US-DC': [-77.0, 38.9], 'US-FL': [-81.5, 27.8], 'US-GA': [-83.4, 32.7], 'US-HI': [-155.5, 19.9],
  'US-ID': [-114.5, 44.2], 'US-IL': [-89.4, 40.0], 'US-IN': [-86.1, 39.8], 'US-IA': [-93.5, 42.0],
  'US-KS': [-98.4, 38.5], 'US-KY': [-84.9, 37.5], 'US-LA': [-91.9, 31.0], 'US-ME': [-69.2, 45.3],
  'US-MD': [-76.6, 39.0], 'US-MA': [-71.8, 42.3], 'US-MI': [-84.5, 44.3], 'US-MN': [-94.3, 46.3],
  'US-MS': [-89.7, 32.7], 'US-MO': [-92.5, 38.4], 'US-MT': [-109.6, 46.9], 'US-NE': [-99.8, 41.5],
  'US-NV': [-116.6, 39.3], 'US-NH': [-71.6, 43.7], 'US-NJ': [-74.5, 40.1], 'US-NM': [-106.0, 34.4],
  'US-NY': [-75.5, 42.9], 'US-NC': [-79.4, 35.5], 'US-ND': [-100.5, 47.5], 'US-OH': [-82.8, 40.4],
  'US-OK': [-97.5, 35.6], 'US-OR': [-120.6, 44.0], 'US-PA': [-77.8, 40.9], 'US-RI': [-71.5, 41.7],
  'US-SC': [-80.9, 33.9], 'US-SD': [-100.2, 44.4], 'US-TN': [-86.3, 35.8], 'US-TX': [-99.3, 31.5],
  'US-UT': [-111.7, 39.3], 'US-VT': [-72.6, 44.0], 'US-VA': [-78.8, 37.5], 'US-WA': [-120.5, 47.4],
  'US-WV': [-80.6, 38.6], 'US-WI': [-89.8, 44.6], 'US-WY': [-107.6, 43.0],

  // Major international regions
  'JP-01': [142.8, 43.4], 'JP-11': [139.4, 36.0], 'JP-12': [140.2, 35.5], 'JP-13': [139.7, 35.7],
  'JP-14': [139.4, 35.4], 'JP-23': [137.1, 35.1], 'JP-26': [135.7, 35.1], 'JP-27': [135.5, 34.7],
  'JP-28': [134.8, 35.0], 'JP-40': [130.4, 33.6],
  'GB-ENG': [-1.5, 52.4], 'GB-SCT': [-4.2, 56.8], 'GB-WLS': [-3.8, 52.3], 'GB-NIR': [-6.5, 54.6], 'GB-LND': [-0.1, 51.5],
  'DE-BE': [13.4, 52.5], 'DE-BY': [11.5, 48.8], 'DE-HE': [8.7, 50.6], 'DE-NW': [7.4, 51.4], 'DE-BW': [9.1, 48.6], 'DE-HH': [10.0, 53.6],
  'FR-IDF': [2.3, 48.8], 'FR-ARA': [4.8, 45.7], 'FR-PAC': [5.9, 43.9],
  'NL-NH': [4.9, 52.5], 'NL-ZH': [4.5, 52.0], 'NL-GR': [6.6, 53.2], 'NL-UT': [5.1, 52.1],
  'CA-ON': [-80.0, 44.5], 'CA-BC': [-123.1, 49.3], 'CA-QC': [-72.5, 46.8], 'CA-AB': [-114.1, 52.0],
  'AU-NSW': [147.0, -33.0], 'AU-VIC': [144.9, -37.0], 'AU-QLD': [145.0, -23.0], 'AU-WA': [121.0, -26.0],
  'KR-11': [127.0, 37.6], 'KR-41': [127.2, 37.3], 'KR-26': [129.1, 35.2],
  'SG-01': [103.82, 1.35], 'SG-02': [103.88, 1.38], 'SG-03': [103.75, 1.40], 'SG-04': [103.93, 1.34], 'SG-05': [103.72, 1.33],
  'MX-CMX': [-99.1, 19.4], 'MX-JAL': [-103.4, 20.7], 'MX-NLE': [-100.3, 25.7],
  'VN-SG': [106.7, 10.8], 'VN-HN': [105.8, 21.0],
  'ID-JK': [106.8, -6.2], 'ID-JB': [107.6, -6.9],
  'PK-SD': [67.0, 24.9], 'PK-PB': [73.1, 31.1], 'PK-IS': [73.0, 33.7],
  'TH-10': [100.5, 13.8], 'MY-14': [101.7, 3.1], 'MY-10': [101.5, 3.1],
  'IN-MH': [75.7, 19.7], 'IN-KA': [75.7, 15.3], 'IN-DL': [77.2, 28.6],
  'BR-SP': [-46.6, -23.5], 'BR-RJ': [-43.2, -22.9],
  'RU-MOW': [37.6, 55.8], 'RU-SPE': [30.3, 59.9],
  'HK-HCW': [114.16, 22.28], 'HK-YTM': [114.17, 22.31], 'TW-TPE': [121.56, 25.03], 'TW-NWT': [121.46, 25.01],
}

const englishAliases: Record<string, string> = {
  Guangdong: 'CN-GD', Beijing: 'CN-BJ', Shanghai: 'CN-SH', Zhejiang: 'CN-ZJ', Jiangsu: 'CN-JS',
  Sichuan: 'CN-SC', Fujian: 'CN-FJ', Hubei: 'CN-HB', Shandong: 'CN-SD', Henan: 'CN-HA',
  Hunan: 'CN-HN', Anhui: 'CN-AH', Hebei: 'CN-HE', Liaoning: 'CN-LN', Tianjin: 'CN-TJ',
  Chongqing: 'CN-CQ', Guangxi: 'CN-GX', Guizhou: 'CN-GZ', Jiangxi: 'CN-JX', Shanxi: 'CN-SX',
  Shaanxi: 'CN-SN', Jilin: 'CN-JL', Gansu: 'CN-GS', Heilongjiang: 'CN-HL', Yunnan: 'CN-YN',
  Hainan: 'CN-HI', Xinjiang: 'CN-XJ', Qinghai: 'CN-QH', Ningxia: 'CN-NX', Xizang: 'CN-XZ',
  Tibet: 'CN-XZ', 'Inner Mongolia': 'CN-NM', 'Hong Kong': 'CN-HK', Macao: 'CN-MO', Taiwan: 'CN-TW',
}

export function getRegionPoint(regionCode: string): [number, number] | undefined {
  const trimmed = regionCode.trim()
  const key = englishAliases[trimmed] ?? trimmed.toUpperCase()
  const coord = rawLonLat[key]
  return coord ? projectLonLat(coord[0], coord[1]) : undefined
}

export interface MapViewportPreset {
  id: string
  label: string
  cx: number
  cy: number
  zoom: number
}

export const MAP_PRESETS: Record<string, MapViewportPreset> = {
  WORLD: { id: 'WORLD', label: '全球', cx: 480, cy: 230, zoom: 1 },
  CN: { id: 'CN', label: '中国', cx: 760, cy: 178, zoom: 3.3 },
  US: { id: 'US', label: '美国', cx: 224, cy: 174, zoom: 3.0 },
  EU: { id: 'EU', label: '欧洲', cx: 506, cy: 132, zoom: 3.4 },
  JP: { id: 'JP', label: '日本', cx: 846, cy: 173, zoom: 4.5 },
}

export function countryFocusPreset(code?: string): MapViewportPreset | undefined {
  if (!code) return undefined
  const upper = code.toUpperCase()
  if (upper === 'CN' || upper === 'HK' || upper === 'TW' || upper === 'MO') return MAP_PRESETS.CN
  if (upper === 'US') return MAP_PRESETS.US
  if (upper === 'JP') return MAP_PRESETS.JP
  if (['GB', 'DE', 'FR', 'NL', 'IT', 'ES', 'PL', 'SE', 'CH', 'AT', 'BE', 'NO', 'FI', 'DK', 'IE'].includes(upper)) {
    return MAP_PRESETS.EU
  }
  return undefined
}
