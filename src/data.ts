export type ZoneId = 'heavy' | 'container' | 'warehouse' | 'record' | 'plaza'

export interface Zone {
  id: ZoneId
  name: string
  english: string
  genre: string
  description: string
  color: string
  position: [x: number, z: number]
  size: [width: number, depth: number]
  markerHeight: number
}

export const zones: Zone[] = [
  { id: 'heavy', name: '重音碼頭', english: 'Heavy Dock', genre: '金屬・龐克', description: '跟著海風走進舞台鐵架，從蒙古呼麥一路聽到港邊的重拍。', color: '#ff9c5e', position: [-9.7, -6], size: [10.5, 8.3], markerHeight: 5.8 },
  { id: 'container', name: '貨櫃音場', english: 'Container Stage', genre: '獨立・另類搖滾', description: '沿著彩色貨櫃尋找直白的吉他、青春的躁動和迷幻律動。', color: '#76d8c2', position: [-9.4, 5.9], size: [10.3, 8.8], markerHeight: 4.25 },
  { id: 'warehouse', name: '海風倉庫', english: 'Seaside Warehouse', genre: '流行・跨界合作', description: '紅磚倉庫裡，熟悉的歌聲與不同世代的樂團在港邊相遇。', color: '#ed9784', position: [8.8, -6.5], size: [11.5, 8.9], markerHeight: 5.5 },
  { id: 'record', name: '大港唱片行', english: 'Record Store', genre: '獨立選聽', description: '到港邊的唱盤旁翻翻唱片，試聽幾組風格各異的演出者。', color: '#f8d48e', position: [9.6, 6.5], size: [10.1, 8], markerHeight: 3.6 },
  { id: 'plaza', name: '中央廣場', english: 'Central Plaza', genre: '活動資訊・收藏', description: '在旗幟下歇腳，看看活動資訊，再整理你想聽的名單。', color: '#b7cafb', position: [0, 0.9], size: [7.1, 7.8], markerHeight: 3.7 },
]

export interface Artist {
  id: string
  name: string
  country: '臺灣' | '日本' | '蒙古'
  zone: Exclude<ZoneId, 'plaza'>
  genre: string
  description: string
}

export const artists: Artist[] = [
  { id: 'the-hu', name: 'The HU', country: '蒙古', zone: 'heavy', genre: '蒙古民謠金屬', description: '把呼麥、馬頭琴與失真吉他揉進厚重節拍，讓蒙古傳統聲響站在金屬樂的正中央。' },
  { id: 'sim', name: 'SiM', country: '日本', zone: 'heavy', genre: '雷鬼龐克・重型搖滾', description: '在重型吉他底下埋進雷鬼的反拍，歌曲在鬆弛律動和猛烈爆發之間切換。' },
  { id: 'obsess', name: 'OBSESS', country: '臺灣', zone: 'heavy', genre: '後硬核', description: '以緊湊的吉他、嘶吼與旋律交替推進，把情緒寫進強烈的節奏轉折。' },
  { id: 'oral-cigarettes', name: 'THE ORAL CIGARETTES', country: '日本', zone: 'container', genre: '日本另類搖滾', description: '鋒利的貝斯線伴著戲劇化的歌聲，俐落的節奏通往讓人想跟唱的副歌。' },
  { id: 'hump-back', name: 'Hump Back', country: '日本', zone: 'container', genre: '日本吉他搖滾', description: '來自大阪的三人樂團，用直接的吉他和歌詞寫下青春、日常與迷惘。' },
  { id: 'tempalay', name: 'Tempalay', country: '日本', zone: 'container', genre: '迷幻・實驗搖滾', description: '復古的音色、扭曲的吉他與鬆動的鼓點，拼出難以預測的迷幻聲響。' },
  { id: 'nonhuman', name: '非人物種', country: '臺灣', zone: 'container', genre: '臺灣獨立搖滾', description: '從吉他和節奏的摩擦感出發，讓粗礪的聲響與旋律留在同一個空間。' },
  { id: 'gongguan', name: '公館青少年', country: '臺灣', zone: 'container', genre: '臺灣獨立搖滾', description: '把年輕時的混亂與不甘心寫成節拍明快、帶著龐克衝勁的歌。' },
  { id: 'hung', name: '洪榮宏', country: '臺灣', zone: 'warehouse', genre: '台語流行', description: '溫厚而一開口就能認出的聲線，用台語唱出跨世代的情歌記憶。' },
  { id: 'amazing-show-wang', name: '美秀集團 × 王識賢', country: '臺灣', zone: 'warehouse', genre: '獨立搖滾・台語流行', description: '美秀集團的台式搖滾遇上王識賢的台語歌聲，兩種熟悉的聲音在同一場演出交會。' },
  { id: 'cosmospeople-su', name: '宇宙人 × 蘇慧倫', country: '臺灣', zone: 'warehouse', genre: '放克流行・華語流行', description: '宇宙人的輕快律動遇上蘇慧倫清亮的歌聲，讓不同年代的流行旋律併肩出現。' },
  { id: 'i-m-wan-fang', name: '我是機車少女 × 萬芳', country: '臺灣', zone: 'warehouse', genre: '獨立流行・跨界合作', description: '我是機車少女的細碎節拍與合成器音色，遇上萬芳擅長說故事的歌聲。' },
  { id: 'icyball', name: 'icyball 冰球樂團', country: '臺灣', zone: 'record', genre: '復古流行・靈魂', description: '從復古鍵盤、放克貝斯到甜中帶澀的副歌，把曖昧的心情放進可以跳舞的節奏。' },
  { id: 'crow', name: '昏鴉', country: '臺灣', zone: 'record', genre: '獨立搖滾', description: '陰鬱的旋律與細膩的編曲，適合在熱鬧的港口找個安靜角落慢慢聽。' },
  { id: 'fish-stick', name: '魚條', country: '臺灣', zone: 'record', genre: '臺灣獨立搖滾', description: '吉他聲裡留著旋律和空氣感，適合當作翻開臺灣獨立樂團歌單的下一首。' },
]

export const event = {
  dates: '2027.03.20–21',
  venue: '高雄駁二藝術特區',
  cutoff: '2026-12-04',
  news: 'https://megaportfest.com/news/',
}
