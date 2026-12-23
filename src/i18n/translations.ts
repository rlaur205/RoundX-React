import type { CardSegment, DivisionId, WinMethod } from '@/types/mma';

export type SupportedLocale = 'es' | 'en';

export interface Translations {
  tabs: {
    home: string;
    events: string;
    rankings: string;
    fighters: string;
    settings: string;
  };
  common: {
    live: string;
    final: string;
    upcoming: string;
    titleFight: string;
    mainEvent: string;
    coMainEvent: string;
    round: string;
    rounds: string;
    total: string;
    vs: string;
    liveDelayed: string;
    offline: string;
    offlineCache: string;
    staleData: string;
    unavailable: string;
    timeUnknown: string;
    cancelled: string;
    loadNext: string;
    loadPrevious: string;
    historyWindow: string;
    historyPartial: string;
    liveUnavailable: string;
    demoTag: string;
    demoNotice: string;
    retry: string;
    loading: string;
    errorTitle: string;
    errorDescription: string;
    emptyTitle: string;
    viewCard: string;
    seeAll: string;
    localTime: string;
    champion: string;
    defenses: string;
    win: string;
    loss: string;
    draw: string;
    noContest: string;
  };
  home: {
    title: string;
    subtitle: string;
    featuredEvent: string;
    nextEventCountdown: string;
    days: string;
    hours: string;
    minutes: string;
    seconds: string;
    liveNow: string;
    noLiveFights: string;
    recentResults: string;
    openMatchup: string;
    viewFight: string;
    nextEvent: string;
    alsoScheduled: string;
    card: string;
    outOf: string;
    round: string;
    allResults: string;
    roundsLower: string;
    titleBout: string;
  };
  events: {
    title: string;
    upcoming: string;
    past: string;
    noEvents: string;
    historicalSearch: string;
    historicalHint: string;
    historicalResults: string;
    historicalEmpty: string;
    noPublishedStats: string;
    clearSearch: string;
    eventDetails: string;
    nextSpotlight: string;
    liveSpotlight: string;
    mainEventSection: string;
    eventSingular: string;
    eventPlural: string;
    segments: Record<CardSegment, string>;
    boutsCount: string;
  };
  fight: {
    title: string;
    liveRound: string;
    scheduledRounds: string;
    finalResult: string;
    winner: string;
    method: string;
    roundAndTime: string;
    redCorner: string;
    blueCorner: string;
    statsTitle: string;
    totalStrikes: string;
    sigStrikes: string;
    takedowns: string;
    knockdowns: string;
    subAttempts: string;
    controlTime: string;
    targetBreakdown: string;
    head: string;
    body: string;
    leg: string;
    taleOfTheTape: string;
    age: string;
    height: string;
    reach: string;
    stance: string;
    record: string;
    cumulativeLabel: string;
    cumulativeSummary: string;
    roundStatsLabel: string;
    accuracyShort: string;
    ofWord: string;
    intensityLow: string;
    intensityHigh: string;
    targetLegend: string;
    noStatsYet: string;
    noStatsYetDesc: string;
  };
  rankings: {
    title: string;
    p4p: string;
    men: string;
    women: string;
    p4pMen: string;
    p4pWomen: string;
    reigningChampion: string;
    contenders: string;
    vacant: string;
    p4pRankingTitle: string;
    p4pMenShort: string;
    p4pWomenShort: string;
    championShort: string;
    defensesLabel: string;
    recordLabel: string;
    noContenders: string;
  };
  fighters: {
    title: string;
    searchPlaceholder: string;
    allDivisions: string;
    noFighters: string;
    noFightersDesc: string;
    profileTitle: string;
    physicalAttributes: string;
    age: string;
    years: string;
    height: string;
    weight: string;
    reach: string;
    stance: string;
    team: string;
    winDistribution: string;
    careerStats: string;
    sigStrikesPerMin: string;
    strikingAccuracy: string;
    takedownsPer15: string;
    takedownDefense: string;
    submissionsPer15: string;
    fightHistory: string;
    fighterSingular: string;
    fighterPlural: string;
    allGenders: string;
    winsLabel: string;
    lossesLabel: string;
    drawsLabel: string;
    koLabel: string;
    subLabel: string;
    decLabel: string;
    sigStrikesAbsorbedPerMin: string;
    strikingDefense: string;
    takedownAccuracy: string;
    paceSectionLabel: string;
    noHistory: string;
    viewFightDetails: string;
  };
  settings: {
    title: string;
    appearanceSection: string;
    themeLabel: string;
    themeSystem: string;
    themeLight: string;
    themeDark: string;
    notificationsSection: string;
    notifLiveStart: string;
    notifLiveStartDesc: string;
    notifMainEvent: string;
    notifMainEventDesc: string;
    notifResults: string;
    notifResultsDesc: string;
    dataSection: string;
    dataSaver: string;
    dataSaverDesc: string;
    languageSection: string;
    languageLabel: string;
    langSystem: string;
    langEs: string;
    langEn: string;
    aboutSection: string;
    appVersion: string;
    dataMode: string;
    dataModeValue: string;
    backendTitle: string;
    backendValue: string;
    freePromise: string;
    notifPendingNotice: string;
    appNameLabel: string;
  };
  divisions: Record<DivisionId, string>;
  methods: Record<WinMethod, string>;
}

const es: Translations = {
  tabs: {
    home: 'Inicio',
    events: 'Eventos',
    rankings: 'Rankings',
    fighters: 'Peleadores',
    settings: 'Ajustes',
  },
  common: {
    live: 'EN VIVO',
    final: 'FINAL',
    upcoming: 'PRÓXIMO',
    titleFight: 'TÍTULO',
    mainEvent: 'ESTELAR',
    coMainEvent: 'CO-ESTELAR',
    round: 'Round',
    rounds: 'Rounds',
    total: 'Total',
    vs: 'VS',
    liveDelayed: 'En vivo · retrasado',
    offline: 'Sin conexión',
    offlineCache: 'Sin conexión · copia guardada',
    staleData: 'Datos desactualizados',
    unavailable: 'Datos no disponibles',
    timeUnknown: 'Fecha por confirmar',
    cancelled: 'Cancelado',
    loadNext: 'Siguiente página',
    loadPrevious: 'Página anterior',
    historyWindow: 'Historial disponible de los últimos {days} días.',
    historyPartial: 'Cito indica que puede haber más registros.',
    liveUnavailable: 'Seguimiento en vivo temporalmente no disponible.',
    demoTag: 'DEMO',
    demoNotice: 'Datos simulados para demostración. Sin conexión a APIs externas.',
    retry: 'Reintentar',
    loading: 'Cargando datos',
    errorTitle: 'No se pudo cargar la información',
    errorDescription: 'No se pudieron cargar los datos.',
    emptyTitle: 'Sin resultados disponibles',
    viewCard: 'Ver cartelera',
    seeAll: 'Ver todo',
    localTime: 'Hora local',
    champion: 'CAMPEÓN',
    defenses: 'defensas',
    win: 'G',
    loss: 'P',
    draw: 'E',
    noContest: 'NC',
  },
  home: {
    title: 'RoundX',
    subtitle: 'Marcadores, carteleras y estadísticas UFC',
    featuredEvent: 'Cartelera destacada',
    nextEventCountdown: 'Próximo evento en',
    days: 'DÍAS',
    hours: 'HRS',
    minutes: 'MIN',
    seconds: 'SEG',
    liveNow: 'En vivo ahora',
    noLiveFights: 'No hay combates en curso en este momento',
    recentResults: 'Resultados recientes',
    openMatchup: 'Ver estadísticas',
    viewFight: 'Ver combate',
    nextEvent: 'Próximo evento',
    alsoScheduled: 'También en agenda',
    card: 'Cartelera',
    outOf: 'de',
    round: 'Asalto',
    allResults: 'Ver todos',
    roundsLower: 'asaltos',
    titleBout: 'Combate por el título',
  },
  events: {
    title: 'Eventos',
    upcoming: 'Próximos',
    past: 'Pasados',
    noEvents: 'No hay eventos en esta categoría',
    historicalSearch: 'Buscar cartelera histórica',
    historicalHint: 'Escribe al menos dos caracteres.',
    historicalResults: 'Resultados de búsqueda',
    historicalEmpty: 'No se encontraron carteleras finalizadas.',
    noPublishedStats: 'Estadísticas por asalto no disponibles',
    clearSearch: 'Borrar búsqueda',
    eventDetails: 'Cartelera del evento',
    nextSpotlight: 'Próximo destacado',
    liveSpotlight: 'Evento en directo',
    mainEventSection: 'Combate estelar',
    eventSingular: 'evento',
    eventPlural: 'eventos',
    segments: {
      main: 'Cartelera principal',
      prelims: 'Preliminares',
      early_prelims: 'Preliminares tempranas',
    },
    boutsCount: 'combates',
  },
  fight: {
    title: 'Centro del combate',
    liveRound: 'Round en curso',
    scheduledRounds: 'Combate programado',
    finalResult: 'Resultado oficial',
    winner: 'Ganador',
    method: 'Método',
    roundAndTime: 'Round y tiempo',
    redCorner: 'Esquina roja',
    blueCorner: 'Esquina azul',
    statsTitle: 'Estadísticas comparativas',
    totalStrikes: 'Golpes totales',
    sigStrikes: 'Golpes significativos',
    takedowns: 'Derribos',
    knockdowns: 'Knockdowns',
    subAttempts: 'Intentos de sumisión',
    controlTime: 'Tiempo de control',
    targetBreakdown: 'Zona de golpes significativos',
    head: 'Cabeza',
    body: 'Cuerpo',
    leg: 'Piernas',
    taleOfTheTape: 'Comparativa física',
    age: 'Edad',
    height: 'Altura',
    reach: 'Alcance',
    stance: 'Guardia',
    record: 'Récord',
    cumulativeLabel: 'Acumulado',
    cumulativeSummary: 'Resumen acumulado',
    roundStatsLabel: 'Solo round',
    accuracyShort: 'prec.',
    ofWord: 'de',
    intensityLow: 'Menor volumen',
    intensityHigh: 'Mayor volumen',
    targetLegend: 'Distribución por zona conectada',
    noStatsYet: 'Estadísticas disponibles al iniciar',
    noStatsYetDesc: 'Los golpes, derribos y tiempos de control aparecerán en tiempo real cuando comience el combate.',
  },
  rankings: {
    title: 'Rankings UFC',
    p4p: 'L×L',
    men: 'Masculino',
    women: 'Femenino',
    p4pMen: 'Libra por libra Masculino',
    p4pWomen: 'Libra por libra Femenino',
    reigningChampion: 'Campeón vigente',
    contenders: 'Clasificados',
    vacant: 'Título vacante',
    p4pRankingTitle: 'Clasificación libra por libra',
    p4pMenShort: 'Masculino',
    p4pWomenShort: 'Femenino',
    championShort: 'C',
    defensesLabel: 'Defensas',
    recordLabel: 'Récord',
    noContenders: 'Sin clasificados registrados',
  },
  fighters: {
    title: 'Peleadores',
    searchPlaceholder: 'Buscar peleador o apodo',
    allDivisions: 'Todas',
    noFighters: 'Sin coincidencias',
    noFightersDesc: 'Prueba con otro nombre o cambia el filtro de división.',
    profileTitle: 'Perfil del peleador',
    physicalAttributes: 'Ficha física',
    age: 'Edad',
    years: 'años',
    height: 'Altura',
    weight: 'Peso',
    reach: 'Alcance',
    stance: 'Guardia',
    team: 'Equipo',
    winDistribution: 'Métodos de victoria',
    careerStats: 'Estadísticas de carrera',
    sigStrikesPerMin: 'Golpes sig. / min',
    strikingAccuracy: 'Precisión de golpeo',
    takedownsPer15: 'Derribos / 15 min',
    takedownDefense: 'Defensa de derribos',
    submissionsPer15: 'Sumisiones / 15 min',
    fightHistory: 'Historial reciente',
    fighterSingular: 'peleador',
    fighterPlural: 'peleadores',
    allGenders: 'Todos',
    winsLabel: 'Victorias',
    lossesLabel: 'Derrotas',
    drawsLabel: 'Empates',
    koLabel: 'KO/TKO',
    subLabel: 'Sumisión',
    decLabel: 'Decisión',
    sigStrikesAbsorbedPerMin: 'Golpes abs. / min',
    strikingDefense: 'Defensa de golpeo',
    takedownAccuracy: 'Precisión derribos',
    paceSectionLabel: 'Ritmo promedio',
    noHistory: 'Sin combates registrados',
    viewFightDetails: 'Ver combate',
  },
  settings: {
    title: 'Ajustes',
    appearanceSection: 'Apariencia',
    themeLabel: 'Tema visual',
    themeSystem: 'Sistema',
    themeLight: 'Claro',
    themeDark: 'Oscuro',
    notificationsSection: 'Notificaciones',
    notifLiveStart: 'Inicio de combates en vivo',
    notifLiveStartDesc: 'Aviso cuando arranque cada pelea de la cartelera principal.',
    notifMainEvent: 'Recordatorio de evento estelar',
    notifMainEventDesc: 'Alerta 30 minutos antes del combate principal.',
    notifResults: 'Resultados oficiales',
    notifResultsDesc: 'Resumen breve al finalizar un evento.',
    dataSection: 'Consumo de datos',
    dataSaver: 'Modo ahorro de datos',
    dataSaverDesc: 'Reduce la frecuencia de actualización durante los eventos para ahorrar datos.',
    languageSection: 'Idioma',
    languageLabel: 'Idioma de la interfaz',
    langSystem: 'Sistema',
    langEs: 'Español',
    langEn: 'English',
    aboutSection: 'Acerca de RoundX',
    appVersion: 'Versión',
    dataMode: 'Fuente de datos',
    dataModeValue: 'Simulación local (v1)',
    backendTitle: 'Arquitectura futura',
    backendValue: 'Cloudflare Workers + API-Sports MMA + Cito API + Supabase',
    freePromise: 'Aplicación 100% gratuita, sin publicidad, sin suscripciones y sin funciones de IA.',
    notifPendingNotice: 'Las notificaciones push aún no están activas. Tus preferencias se guardan localmente.',
    appNameLabel: 'Aplicación',
  },
  divisions: {
    p4p_men: 'L×L Masculino',
    p4p_women: 'L×L Femenino',
    heavyweight: 'Peso Pesado',
    light_heavyweight: 'Peso Semipesado',
    middleweight: 'Peso Mediano',
    welterweight: 'Peso Wélter',
    lightweight: 'Peso Ligero',
    featherweight: 'Peso Pluma',
    bantamweight: 'Peso Gallo',
    flyweight: 'Peso Mosca',
    women_bantamweight: 'Peso Gallo Fem.',
    women_flyweight: 'Peso Mosca Fem.',
    women_strawweight: 'Peso Paja Fem.',
  },
  methods: {
    'KO/TKO': 'KO / TKO',
    SUB: 'Sumisión',
    'U-DEC': 'Decisión Unánime',
    'S-DEC': 'Decisión Dividida',
    'M-DEC': 'Decisión Mayoritaria',
    DRAW: 'Empate',
    NC: 'Sin Resultado',
  },
};

const en: Translations = {
  tabs: {
    home: 'Home',
    events: 'Events',
    rankings: 'Rankings',
    fighters: 'Fighters',
    settings: 'Settings',
  },
  common: {
    live: 'LIVE',
    final: 'FINAL',
    upcoming: 'UPCOMING',
    titleFight: 'TITLE',
    mainEvent: 'MAIN EVENT',
    coMainEvent: 'CO-MAIN',
    round: 'Round',
    rounds: 'Rounds',
    total: 'Total',
    vs: 'VS',
    liveDelayed: 'Live · delayed',
    offline: 'No connection',
    offlineCache: 'Offline · saved copy',
    staleData: 'Data may be out of date',
    unavailable: 'Data unavailable',
    timeUnknown: 'Date to be confirmed',
    cancelled: 'Cancelled',
    loadNext: 'Next page',
    loadPrevious: 'Previous page',
    historyWindow: 'History available for the last {days} days.',
    historyPartial: 'Cito indicates more records may be available.',
    liveUnavailable: 'Live tracking is temporarily unavailable.',
    demoTag: 'DEMO',
    demoNotice: 'Simulated demo data. External APIs are not connected yet.',
    retry: 'Retry',
    loading: 'Loading data',
    errorTitle: 'Unable to load data',
    errorDescription: 'The data could not be loaded.',
    emptyTitle: 'No results available',
    viewCard: 'View fight card',
    seeAll: 'See all',
    localTime: 'Local time',
    champion: 'CHAMPION',
    defenses: 'defenses',
    win: 'W',
    loss: 'L',
    draw: 'D',
    noContest: 'NC',
  },
  home: {
    title: 'RoundX',
    subtitle: 'UFC live scores, cards & fight stats',
    featuredEvent: 'Featured event',
    nextEventCountdown: 'Next event starts in',
    days: 'DAYS',
    hours: 'HRS',
    minutes: 'MIN',
    seconds: 'SEC',
    liveNow: 'Live now',
    noLiveFights: 'No live bouts currently in progress',
    recentResults: 'Recent results',
    openMatchup: 'Matchup stats',
    viewFight: 'View fight',
    nextEvent: 'Next event',
    alsoScheduled: 'Also on the schedule',
    card: 'Fight card',
    outOf: 'of',
    round: 'Round',
    allResults: 'See all',
    roundsLower: 'rounds',
    titleBout: 'Title fight',
  },
  events: {
    title: 'Events',
    upcoming: 'Upcoming',
    past: 'Past',
    noEvents: 'No events in this category',
    historicalSearch: 'Search historical events',
    historicalHint: 'Enter at least two characters.',
    historicalResults: 'Search results',
    historicalEmpty: 'No completed events found.',
    noPublishedStats: 'Round statistics unavailable',
    clearSearch: 'Clear search',
    eventDetails: 'Event fight card',
    nextSpotlight: 'Up next',
    liveSpotlight: 'Live event',
    mainEventSection: 'Main event',
    eventSingular: 'event',
    eventPlural: 'events',
    segments: {
      main: 'Main card',
      prelims: 'Prelims',
      early_prelims: 'Early prelims',
    },
    boutsCount: 'bouts',
  },
  fight: {
    title: 'Fight center',
    liveRound: 'Current round',
    scheduledRounds: 'Scheduled bout',
    finalResult: 'Official result',
    winner: 'Winner',
    method: 'Method',
    roundAndTime: 'Round & time',
    redCorner: 'Red corner',
    blueCorner: 'Blue corner',
    statsTitle: 'Comparative statistics',
    totalStrikes: 'Total strikes',
    sigStrikes: 'Significant strikes',
    takedowns: 'Takedowns',
    knockdowns: 'Knockdowns',
    subAttempts: 'Submission attempts',
    controlTime: 'Control time',
    targetBreakdown: 'Significant strikes by target',
    head: 'Head',
    body: 'Body',
    leg: 'Leg',
    taleOfTheTape: 'Tale of the tape',
    age: 'Age',
    height: 'Height',
    reach: 'Reach',
    stance: 'Stance',
    record: 'Record',
    cumulativeLabel: 'Cumulative',
    cumulativeSummary: 'Cumulative summary',
    roundStatsLabel: 'Round only',
    accuracyShort: 'acc.',
    ofWord: 'of',
    intensityLow: 'Lower volume',
    intensityHigh: 'Higher volume',
    targetLegend: 'Distribution by landed zone',
    noStatsYet: 'Stats available once fight begins',
    noStatsYetDesc: 'Strikes, takedowns and control time will update live when the bout gets underway.',
  },
  rankings: {
    title: 'UFC Rankings',
    p4p: 'P4P',
    men: 'Men',
    women: 'Women',
    p4pMen: "Men's Pound-for-Pound",
    p4pWomen: "Women's Pound-for-Pound",
    reigningChampion: 'Reigning champion',
    contenders: 'Ranked contenders',
    vacant: 'Vacant title',
    p4pRankingTitle: 'Pound-for-Pound rankings',
    p4pMenShort: 'Men',
    p4pWomenShort: 'Women',
    championShort: 'C',
    defensesLabel: 'Defenses',
    recordLabel: 'Record',
    noContenders: 'No ranked contenders yet',
  },
  fighters: {
    title: 'Fighters',
    searchPlaceholder: 'Search fighter or nickname',
    allDivisions: 'All',
    noFighters: 'No matching fighters',
    noFightersDesc: 'Try another name or switch the division filter.',
    profileTitle: 'Fighter profile',
    physicalAttributes: 'Physical profile',
    age: 'Age',
    years: 'yrs',
    height: 'Height',
    weight: 'Weight',
    reach: 'Reach',
    stance: 'Stance',
    team: 'Gym',
    winDistribution: 'Win methods',
    careerStats: 'Career averages',
    sigStrikesPerMin: 'Sig. strikes / min',
    strikingAccuracy: 'Striking accuracy',
    takedownsPer15: 'Takedowns / 15 min',
    takedownDefense: 'Takedown defense',
    submissionsPer15: 'Submissions / 15 min',
    fightHistory: 'Recent bout history',
    fighterSingular: 'fighter',
    fighterPlural: 'fighters',
    allGenders: 'All',
    winsLabel: 'Wins',
    lossesLabel: 'Losses',
    drawsLabel: 'Draws',
    koLabel: 'KO/TKO',
    subLabel: 'Submission',
    decLabel: 'Decision',
    sigStrikesAbsorbedPerMin: 'Strikes abs. / min',
    strikingDefense: 'Striking defense',
    takedownAccuracy: 'Takedown accuracy',
    paceSectionLabel: 'Pace averages',
    noHistory: 'No recorded bouts',
    viewFightDetails: 'Fight stats',
  },
  settings: {
    title: 'Settings',
    appearanceSection: 'Appearance',
    themeLabel: 'Color theme',
    themeSystem: 'System',
    themeLight: 'Light',
    themeDark: 'Dark',
    notificationsSection: 'Notifications',
    notifLiveStart: 'Live bout alerts',
    notifLiveStartDesc: 'Notify when each main card bout starts.',
    notifMainEvent: 'Main event reminder',
    notifMainEventDesc: 'Alert 30 minutes before the headliner.',
    notifResults: 'Official results',
    notifResultsDesc: 'Brief summary when an event concludes.',
    dataSection: 'Data usage',
    dataSaver: 'Data saver mode',
    dataSaverDesc: 'Reduces how often live events refresh to save data.',
    languageSection: 'Language',
    languageLabel: 'App language',
    langSystem: 'System',
    langEs: 'Español',
    langEn: 'English',
    aboutSection: 'About RoundX',
    appVersion: 'Version',
    dataMode: 'Data source',
    dataModeValue: 'Local simulation (v1)',
    backendTitle: 'Planned backend',
    backendValue: 'Cloudflare Workers + API-Sports MMA + Cito API + Supabase',
    freePromise: '100% free app with zero ads, no subscriptions, and no AI features.',
    notifPendingNotice: 'Push notifications are not active yet. Your preferences are saved locally.',
    appNameLabel: 'Application',
  },
  divisions: {
    p4p_men: "Men's P4P",
    p4p_women: "Women's P4P",
    heavyweight: 'Heavyweight',
    light_heavyweight: 'Light Heavyweight',
    middleweight: 'Middleweight',
    welterweight: 'Welterweight',
    lightweight: 'Lightweight',
    featherweight: 'Featherweight',
    bantamweight: 'Bantamweight',
    flyweight: 'Flyweight',
    women_bantamweight: "Women's Bantamweight",
    women_flyweight: "Women's Flyweight",
    women_strawweight: "Women's Strawweight",
  },
  methods: {
    'KO/TKO': 'KO / TKO',
    SUB: 'Submission',
    'U-DEC': 'Unanimous Decision',
    'S-DEC': 'Split Decision',
    'M-DEC': 'Majority Decision',
    DRAW: 'Draw',
    NC: 'No Contest',
  },
};

export const translations: Record<SupportedLocale, Translations> = {
  es,
  en,
};
