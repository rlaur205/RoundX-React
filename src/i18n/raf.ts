import type { SupportedLocale } from './languages';

type RafLabels = readonly [
  organization: string, wrestling: string, athletes: string, champions: string, divisions: string,
  titles: string, search: string, points: string, period: string, techFall: string,
  fall: string, criteria: string, forfeit: string, close: string,
];

export const rafCatalogs = {
  en: ['Organization', 'Freestyle wrestling', 'Athletes', 'Champions', 'Divisions', 'Titles', 'Search athlete', 'Points', 'Period', 'Technical fall', 'Fall', 'Decision on criteria', 'Forfeit', 'Close'],
  es: ['Organización', 'Lucha libre', 'Atletas', 'Campeones', 'Divisiones', 'Títulos', 'Buscar atleta', 'Puntos', 'Periodo', 'Superioridad técnica', 'Toque de espaldas', 'Decisión por criterio', 'Incomparecencia', 'Cerrar'],
  pt: ['Organização', 'Luta livre olímpica', 'Atletas', 'Campeões', 'Divisões', 'Títulos', 'Buscar atleta', 'Pontos', 'Período', 'Superioridade técnica', 'Encostamento', 'Decisão por critério', 'Não comparecimento', 'Fechar'],
  fr: ['Organisation', 'Lutte libre', 'Athlètes', 'Champions', 'Catégories', 'Titres', 'Rechercher un athlète', 'Points', 'Période', 'Supériorité technique', 'Tombé', 'Décision au critère', 'Forfait', 'Fermer'],
  it: ['Organizzazione', 'Lotta libera', 'Atleti', 'Campioni', 'Categorie', 'Titoli', 'Cerca atleta', 'Punti', 'Periodo', 'Superiorità tecnica', 'Schienamento', 'Decisione per criterio', 'Forfait', 'Chiudi'],
  de: ['Organisation', 'Freistilringen', 'Athleten', 'Champions', 'Gewichtsklassen', 'Titel', 'Athleten suchen', 'Punkte', 'Abschnitt', 'Technische Überlegenheit', 'Schultersieg', 'Entscheidung nach Kriterium', 'Aufgabe', 'Schließen'],
  ru: ['Организация', 'Вольная борьба', 'Спортсмены', 'Чемпионы', 'Весовые категории', 'Титулы', 'Найти спортсмена', 'Баллы', 'Период', 'Техническое превосходство', 'Туше', 'Решение по критерию', 'Неявка', 'Закрыть'],
  ar: ['المنظمة', 'المصارعة الحرة', 'الرياضيون', 'الأبطال', 'فئات الوزن', 'الألقاب', 'ابحث عن رياضي', 'النقاط', 'الفترة', 'التفوق الفني', 'التثبيت', 'الفوز بالمعايير', 'عدم الحضور', 'إغلاق'],
  ja: ['団体', 'フリースタイルレスリング', '選手', '王者', '階級', 'タイトル', '選手を検索', '得点', 'ピリオド', 'テクニカルフォール', 'フォール', '判定基準による決着', '不戦勝', '閉じる'],
  ko: ['단체', '자유형 레슬링', '선수', '챔피언', '체급', '타이틀', '선수 검색', '점수', '피리어드', '테크니컬 폴', '폴', '판정 기준 승리', '기권', '닫기'],
  'zh-Hans': ['赛事组织', '自由式摔跤', '运动员', '冠军', '重量级别', '头衔', '搜索运动员', '得分', '局', '技术优势胜', '双肩着地胜', '按规则判胜', '弃权', '关闭'],
  'zh-Hant': ['賽事組織', '自由式角力', '運動員', '冠軍', '量級', '頭銜', '搜尋運動員', '得分', '局', '技術優勢勝', '雙肩著地勝', '依規則判勝', '棄權', '關閉'],
  tr: ['Organizasyon', 'Serbest güreş', 'Sporcular', 'Şampiyonlar', 'Sıkletler', 'Unvanlar', 'Sporcu ara', 'Puan', 'Devre', 'Teknik üstünlük', 'Tuş', 'Kritere göre galibiyet', 'Hükmen', 'Kapat'],
  id: ['Organisasi', 'Gulat gaya bebas', 'Atlet', 'Juara', 'Kelas berat', 'Gelar', 'Cari atlet', 'Poin', 'Periode', 'Keunggulan teknis', 'Jatuhan', 'Menang berdasarkan kriteria', 'Tidak hadir', 'Tutup'],
  hi: ['संगठन', 'फ्रीस्टाइल कुश्ती', 'खिलाड़ी', 'चैंपियन', 'भार वर्ग', 'खिताब', 'खिलाड़ी खोजें', 'अंक', 'अवधि', 'तकनीकी श्रेष्ठता', 'चित', 'मानदंड से निर्णय', 'अनुपस्थिति', 'बंद करें'],
  pl: ['Organizacja', 'Zapasy w stylu wolnym', 'Zawodnicy', 'Mistrzowie', 'Kategorie wagowe', 'Tytuły', 'Szukaj zawodnika', 'Punkty', 'Okres', 'Przewaga techniczna', 'Tusz', 'Decyzja według kryterium', 'Walkower', 'Zamknij'],
} satisfies Record<SupportedLocale, RafLabels>;

export function rafLabels(locale: SupportedLocale) {
  const [organization, wrestling, athletes, champions, divisions, titles, search, points, period, techFall, fall, criteria, forfeit, close] = rafCatalogs[locale];
  return { organization, wrestling, athletes, champions, divisions, titles, search, points, period, techFall, fall, criteria, forfeit, close };
}
