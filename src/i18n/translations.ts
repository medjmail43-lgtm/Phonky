import { SupportedLanguage } from '../types/void';

export interface LanguageOption {
  code: SupportedLanguage;
  nativeName: string;
  dir: 'rtl' | 'ltr';
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'ar', nativeName: 'العربية', dir: 'rtl' },
  { code: 'en', nativeName: 'English', dir: 'ltr' },
  { code: 'pt', nativeName: 'Português', dir: 'ltr' },
  { code: 'es', nativeName: 'Español', dir: 'ltr' },
  { code: 'ru', nativeName: 'Русский', dir: 'ltr' },
  { code: 'fr', nativeName: 'Français', dir: 'ltr' },
];

export interface Translations {
  nav: {
    home: string;
    library: string;
    playlists: string;
    search: string;
    settings: string;
  };
  greetings: {
    morning: string;
    afternoon: string;
    evening: string;
    night: string;
  };
  home: {
    subtitle: string;
    featuredNow: string;
    scanDevice: string;
    importFiles: string;
    recentlyPlayed: string;
    recentlyAdded: string;
    mostPlayed: string;
    favorites: string;
    albums: string;
    artists: string;
    playlists: string;
    recommended: string;
    songsCount: string;
    playsCount: string;
    noHistory: string;
  };
  library: {
    title: string;
    tabs: {
      songs: string;
      albums: string;
      artists: string;
      genres: string;
      folders: string;
      favorites: string;
      recent: string;
      most_played: string;
    };
    scanFolder: string;
    addAudioFiles: string;
    rescan: string;
    scanning: string;
    foundTracks: string;
    sortBy: string;
    sortTitle: string;
    sortArtist: string;
    sortAdded: string;
    sortPlays: string;
    sortDuration: string;
    selectMode: string;
    cancelSelect: string;
    selectedCount: string;
    addToQueue: string;
    addToPlaylist: string;
    toggleFav: string;
    editMetadata: string;
    songInfo: string;
    deleteFromLibrary: string;
    emptyTitle: string;
    emptyDesc: string;
    localBadge: string;
    studioBadge: string;
    saveMeta: string;
    customCover: string;
  };
  player: {
    nowPlaying: string;
    layoutLabel: string;
    layouts: {
      classic: string;
      vinyl: string;
      fullart: string;
      minimal: string;
      neon: string;
    };
    lyrics: string;
    queue: string;
    equalizer: string;
    sleepTimer: string;
    share: string;
    speed: string;
    noLyricsTitle: string;
    noLyricsDesc: string;
    addLyrics: string;
    editLyrics: string;
    saveLyrics: string;
    syncLine: string;
    karaokeMode: string;
    queueTitle: string;
    upNext: string;
    clearQueue: string;
    emptyQueue: string;
    sleepOff: string;
    sleepMinutes: string;
    sleepEndOfTrack: string;
    shareCopied: string;
  };
  eq: {
    title: string;
    subtitle: string;
    enableEq: string;
    reset: string;
    bassBoost: string;
    virtualizer: string;
    reverb: string;
    saturation: string;
    balance: string;
    crossfade: string;
    normalize: string;
    playbackSpeed: string;
    preservePitch: string;
    presets: string;
    savePreset: string;
    presetNamePlaceholder: string;
    deletePreset: string;
    customBadge: string;
    deviceNote: string;
  };
  playlists: {
    title: string;
    createNew: string;
    namePlaceholder: string;
    create: string;
    rename: string;
    delete: string;
    smartPlaylists: string;
    yourPlaylists: string;
    recentlyDeleted: string;
    restore: string;
    emptyPlaylists: string;
    tracks: string;
    playAll: string;
    backupExport: string;
    backupImport: string;
    backupSuccess: string;
    moveUp: string;
    moveDown: string;
    removeSong: string;
  };
  search: {
    title: string;
    placeholder: string;
    recentSearches: string;
    clearHistory: string;
    allResults: string;
    songs: string;
    artists: string;
    albums: string;
    playlists: string;
    genres: string;
    folders: string;
    noResults: string;
  };
  settings: {
    title: string;
    categories: {
      appearance: string;
      audio: string;
      library: string;
      playback: string;
      language: string;
      build: string;
    };
    themes: string;
    customAccent: string;
    customBg: string;
    amoledMode: string;
    gradientBg: string;
    dynamicArtwork: string;
    visualizerStyle: string;
    visualizerColor: string;
    visualizerSensitivity: string;
    visualizerSpeed: string;
    visualizerOpacity: string;
    saveCustomTheme: string;
    themeNamePlaceholder: string;
    restoreDefaults: string;
    playerLayout: string;
    autoScan: string;
    minDuration: string;
    excludedFolders: string;
    addExcludedFolder: string;
    resumePlayback: string;
    pauseOnDisconnect: string;
    gaplessPlayback: string;
    selectLanguage: string;
    storageStats: string;
    totalTracks: string;
    localFiles: string;
    totalPlays: string;
    exportBackup: string;
    importBackup: string;
    aboutTitle: string;
    aboutDesc: string;
    apkTitle: string;
    apkDesc: string;
    apkSteps: string[];
  };
  common: {
    play: string;
    pause: string;
    cancel: string;
    save: string;
    close: string;
    confirm: string;
    offlineBadge: string;
    installApp: string;
    seconds: string;
    minutes: string;
  };
}

const en: Translations = {
  nav: {
    home: 'Home',
    library: 'Library',
    playlists: 'Playlists',
    search: 'Search',
    settings: 'Settings',
  },
  greetings: {
    morning: 'Good morning',
    afternoon: 'Good afternoon',
    evening: 'Good evening',
    night: 'Late night session',
  },
  home: {
    subtitle: 'Offline Phonk & Hi-Res Audio Deck',
    featuredNow: 'Featured Deck',
    scanDevice: 'Scan Music Folder',
    importFiles: 'Add Audio Files',
    recentlyPlayed: 'Recently Played',
    recentlyAdded: 'Recently Added',
    mostPlayed: 'Most Played',
    favorites: 'Favorite Tracks',
    albums: 'Albums',
    artists: 'Artists',
    playlists: 'Playlists',
    recommended: 'Recommended For You',
    songsCount: 'tracks',
    playsCount: 'plays',
    noHistory: 'Play any track to build your listening history.',
  },
  library: {
    title: 'Music Library',
    tabs: {
      songs: 'All Songs',
      albums: 'Albums',
      artists: 'Artists',
      genres: 'Genres',
      folders: 'Folders',
      favorites: 'Favorites',
      recent: 'Recent',
      most_played: 'Most Played',
    },
    scanFolder: 'Scan Folder',
    addAudioFiles: 'Import Audio',
    rescan: 'Rescan Library',
    scanning: 'Scanning audio files...',
    foundTracks: 'tracks in library',
    sortBy: 'Sort',
    sortTitle: 'Title',
    sortArtist: 'Artist',
    sortAdded: 'Date Added',
    sortPlays: 'Most Played',
    sortDuration: 'Duration',
    selectMode: 'Select',
    cancelSelect: 'Done',
    selectedCount: 'selected',
    addToQueue: 'Add to Queue',
    addToPlaylist: 'Add to Playlist',
    toggleFav: 'Favorite',
    editMetadata: 'Edit Metadata',
    songInfo: 'Track Info',
    deleteFromLibrary: 'Remove from Library',
    emptyTitle: 'No tracks match this filter',
    emptyDesc: 'Import local MP3, FLAC, WAV, AAC, OGG, M4A, or OPUS audio files from your device.',
    localBadge: 'Device File',
    studioBadge: 'Void Synth',
    saveMeta: 'Save Changes',
    customCover: 'Custom Cover',
  },
  player: {
    nowPlaying: 'Now Playing',
    layoutLabel: 'Player Layout',
    layouts: {
      classic: 'Classic',
      vinyl: 'Vinyl',
      fullart: 'Full Artwork',
      minimal: 'Minimal',
      neon: 'Neon',
    },
    lyrics: 'Lyrics',
    queue: 'Queue',
    equalizer: 'Equalizer',
    sleepTimer: 'Sleep Timer',
    share: 'Share',
    speed: 'Speed',
    noLyricsTitle: 'No Lyrics Available',
    noLyricsDesc: 'Add plain text or LRC [mm:ss.xx] synchronized lyrics manually.',
    addLyrics: 'Add Lyrics',
    editLyrics: 'Edit Lyrics',
    saveLyrics: 'Save Lyrics',
    syncLine: 'Stamp Current Time',
    karaokeMode: 'Karaoke Sync',
    queueTitle: 'Playback Queue',
    upNext: 'Up Next',
    clearQueue: 'Clear',
    emptyQueue: 'Queue is empty. Add songs from your library.',
    sleepOff: 'Off',
    sleepMinutes: 'min',
    sleepEndOfTrack: 'End of track',
    shareCopied: 'Track details copied',
  },
  eq: {
    title: 'Audio Engine & Equalizer',
    subtitle: 'Real-time Web Audio 10-band EQ, Bass Boost, Spatializer & Crossfade',
    enableEq: '10-Band Equalizer',
    reset: 'Reset',
    bassBoost: 'Bass Boost',
    virtualizer: 'Stereo Virtualizer',
    reverb: 'Hall Reverb',
    saturation: 'Analog Tape Drive',
    balance: 'Stereo Balance (L / R)',
    crossfade: 'Crossfade Duration',
    normalize: 'Volume Normalization & Limiter',
    playbackSpeed: 'Playback Speed',
    preservePitch: 'Preserve Pitch',
    presets: 'Sound Presets',
    savePreset: 'Save Custom Preset',
    presetNamePlaceholder: 'Preset name...',
    deletePreset: 'Delete',
    customBadge: 'Custom',
    deviceNote: 'All DSP stages process active audio in real time via Web Audio API.',
  },
  playlists: {
    title: 'Playlists',
    createNew: 'New Playlist',
    namePlaceholder: 'Playlist name...',
    create: 'Create',
    rename: 'Rename',
    delete: 'Delete',
    smartPlaylists: 'Smart Playlists',
    yourPlaylists: 'Your Playlists',
    recentlyDeleted: 'Recently Deleted',
    restore: 'Restore',
    emptyPlaylists: 'Create your first playlist to organize Phonk & local tracks.',
    tracks: 'tracks',
    playAll: 'Play All',
    backupExport: 'Export Backup',
    backupImport: 'Import Backup',
    backupSuccess: 'Backup restored',
    moveUp: 'Move Up',
    moveDown: 'Move Down',
    removeSong: 'Remove',
  },
  search: {
    title: 'Global Search',
    placeholder: 'Search songs, artists, albums, genres, folders...',
    recentSearches: 'Recent Searches',
    clearHistory: 'Clear History',
    allResults: 'Results',
    songs: 'Songs',
    artists: 'Artists',
    albums: 'Albums',
    playlists: 'Playlists',
    genres: 'Genres',
    folders: 'Folders',
    noResults: 'No matching audio results found.',
  },
  settings: {
    title: 'Settings',
    categories: {
      appearance: 'Appearance',
      audio: 'Audio & EQ',
      library: 'Library',
      playback: 'Playback',
      language: 'Language',
      build: 'APK & Backup',
    },
    themes: 'Built-in & Custom Themes',
    customAccent: 'Custom Accent Color',
    customBg: 'Custom Background',
    amoledMode: 'Pure AMOLED Black (#000000)',
    gradientBg: 'Ambient Gradient Lighting',
    dynamicArtwork: 'Dynamic Artwork Backdrop',
    visualizerStyle: 'Visualizer Style',
    visualizerColor: 'Visualizer Color',
    visualizerSensitivity: 'Sensitivity',
    visualizerSpeed: 'Animation Speed',
    visualizerOpacity: 'Backdrop Opacity',
    saveCustomTheme: 'Save Current Theme',
    themeNamePlaceholder: 'Theme name...',
    restoreDefaults: 'Restore Default Themes',
    playerLayout: 'Default Player Layout',
    autoScan: 'Auto-scan local library on launch',
    minDuration: 'Exclude short clips under (seconds)',
    excludedFolders: 'Excluded Folders',
    addExcludedFolder: 'Folder name to exclude...',
    resumePlayback: 'Restore last played track on open',
    pauseOnDisconnect: 'Pause when audio device disconnects',
    gaplessPlayback: 'Gapless queue transitions',
    selectLanguage: 'App Language',
    storageStats: 'Library Statistics',
    totalTracks: 'Total Tracks',
    localFiles: 'Device Files',
    totalPlays: 'Total Plays',
    exportBackup: 'Export Playlists & Settings JSON',
    importBackup: 'Restore Backup JSON',
    aboutTitle: 'VOID MUSIC',
    aboutDesc: 'Offline Phonk & Hi-Res Music Player built with Capacitor for Android APK & PWA.',
    apkTitle: 'GitHub Actions APK Build',
    apkDesc: 'Push this repository to GitHub and run "Build Android APK" in Actions to download VOID_MUSIC.apk.',
    apkSteps: [
      'Push the repository to GitHub.',
      'Open Actions > Build Android APK > Run workflow.',
      'Download void-music-android-apk or grab VOID_MUSIC.apk from Releases.',
    ],
  },
  common: {
    play: 'Play',
    pause: 'Pause',
    cancel: 'Cancel',
    save: 'Save',
    close: 'Close',
    confirm: 'Confirm',
    offlineBadge: 'Offline Mode',
    installApp: 'Install App',
    seconds: 's',
    minutes: 'm',
  },
};

const ar: Translations = {
  nav: {
    home: 'الرئيسية',
    library: 'المكتبة',
    playlists: 'القوائم',
    search: 'بحث',
    settings: 'الإعدادات',
  },
  greetings: {
    morning: 'صباح الخير',
    afternoon: 'مساء النور',
    evening: 'مساء الخير',
    night: 'جلسة ليلية هادئة',
  },
  home: {
    subtitle: 'مشغل موسيقى أوفلاين ومعالج صوت فونك احترافي',
    featuredNow: 'المشغل الرئيسي',
    scanDevice: 'مسح مجلد موسيقى',
    importFiles: 'استيراد ملفات صوت',
    recentlyPlayed: 'شُغّل مؤخراً',
    recentlyAdded: 'أُضيف حديثاً',
    mostPlayed: 'الأكثر تشغيلاً',
    favorites: 'المفضلة',
    albums: 'الألبومات',
    artists: 'الفنانون',
    playlists: 'قوائم التشغيل',
    recommended: 'مقترح لك حسب استماعك',
    songsCount: 'مقطع',
    playsCount: 'تشغيل',
    noHistory: 'شغّل أي مقطع لتظهر توصياتك وسجل الاستماع هنا.',
  },
  library: {
    title: 'مكتبة الموسيقى',
    tabs: {
      songs: 'كل الأغاني',
      albums: 'الألبومات',
      artists: 'الفنانون',
      genres: 'الأنواع',
      folders: 'المجلدات',
      favorites: 'المفضلة',
      recent: 'الأخيرة',
      most_played: 'الأكثر تشغيلاً',
    },
    scanFolder: 'مسح مجلد',
    addAudioFiles: 'استيراد صوت',
    rescan: 'إعادة المسح',
    scanning: 'جاري مسح الملفات الصوتية...',
    foundTracks: 'مقطع في المكتبة',
    sortBy: 'ترتيب',
    sortTitle: 'الاسم',
    sortArtist: 'الفنان',
    sortAdded: 'تاريخ الإضافة',
    sortPlays: 'الأكثر تشغيلاً',
    sortDuration: 'المدة',
    selectMode: 'تحديد',
    cancelSelect: 'تم',
    selectedCount: 'محدد',
    addToQueue: 'أضف لقائمة الانتظار',
    addToPlaylist: 'أضف لقائمة تشغيل',
    toggleFav: 'تفضيل',
    editMetadata: 'تعديل البيانات',
    songInfo: 'معلومات المقطع',
    deleteFromLibrary: 'إزالة من المكتبة',
    emptyTitle: 'لا توجد مقاطع مطابقة',
    emptyDesc: 'استورد ملفات MP3 أو FLAC أو WAV أو AAC أو OGG أو M4A أو OPUS من هاتفك.',
    localBadge: 'ملف محلي',
    studioBadge: 'استوديو Void',
    saveMeta: 'حفظ التعديلات',
    customCover: 'غلاف مخصص',
  },
  player: {
    nowPlaying: 'يعمل الآن',
    layoutLabel: 'تصميم المشغل',
    layouts: {
      classic: 'كلاسيكي',
      vinyl: 'فينيل دوّار',
      fullart: 'غلاف كامل',
      minimal: 'بسيط',
      neon: 'نيون',
    },
    lyrics: 'الكلمات',
    queue: 'الانتظار',
    equalizer: 'المعادل EQ',
    sleepTimer: 'مؤقت النوم',
    share: 'مشاركة',
    speed: 'السرعة',
    noLyricsTitle: 'لا توجد كلمات لهذا المقطع',
    noLyricsDesc: 'يمكنك إضافة كلمات نصية أو متزامنة بصيغة LRC يدوياً.',
    addLyrics: 'إضافة كلمات',
    editLyrics: 'تعديل الكلمات',
    saveLyrics: 'حفظ الكلمات',
    syncLine: 'تثبيت الوقت الحالي',
    karaokeMode: 'تمرير كاريوكي',
    queueTitle: 'قائمة الانتظار',
    upNext: 'التالي',
    clearQueue: 'مسح',
    emptyQueue: 'قائمة الانتظار فارغة. أضف مقاطع من المكتبة.',
    sleepOff: 'إيقاف',
    sleepMinutes: 'دقيقة',
    sleepEndOfTrack: 'نهاية المقطع الحالي',
    shareCopied: 'تم نسخ تفاصيل المقطع',
  },
  eq: {
    title: 'محرك الصوت والمعادل الاحترافي',
    subtitle: 'معالج صوت حقيقي بـ 10 نطاقات، تضخيم بيس، محيطي وتلاشي متداخل',
    enableEq: 'تفعيل المعادل (10 نطاقات)',
    reset: 'إعادة ضبط',
    bassBoost: 'تضخيم البيس (Bass Boost)',
    virtualizer: 'الصوت المحيطي (Virtualizer)',
    reverb: 'صدى القاعة (Reverb)',
    saturation: 'تشبّع الكاسيت التناظري',
    balance: 'توازن السماعات (يمين / يسار)',
    crossfade: 'التداخل بين الأغاني (Crossfade)',
    normalize: 'توحيد وموازنة مستوى الصوت',
    playbackSpeed: 'سرعة التشغيل',
    preservePitch: 'الحفاظ على طبقة الصوت',
    presets: 'الأوضاع الجاهزة',
    savePreset: 'حفظ وضع مخصص',
    presetNamePlaceholder: 'اسم الوضع...',
    deletePreset: 'حذف',
    customBadge: 'مخصص',
    deviceNote: 'جميع الفلاتر تعالج الصوت فعلياً في الوقت الحقيقي عبر محرك Web Audio.',
  },
  playlists: {
    title: 'قوائم التشغيل',
    createNew: 'قائمة جديدة',
    namePlaceholder: 'اسم قائمة التشغيل...',
    create: 'إنشاء',
    rename: 'إعادة تسمية',
    delete: 'حذف',
    smartPlaylists: 'القوائم الذكية',
    yourPlaylists: 'قوائمك',
    recentlyDeleted: 'المحذوفة مؤخراً',
    restore: 'استعادة',
    emptyPlaylists: 'أنشئ أول قائمة تشغيل لترتيب مقاطع الفونك وملفاتك.',
    tracks: 'مقطع',
    playAll: 'تشغيل الكل',
    backupExport: 'تصدير نسخة احتياطية',
    backupImport: 'استيراد نسخة',
    backupSuccess: 'تمت استعادة النسخة بنجاح',
    moveUp: 'لأعلى',
    moveDown: 'لأسفل',
    removeSong: 'إزالة',
  },
  search: {
    title: 'البحث الشامل',
    placeholder: 'ابحث في الأغاني، الفنانين، الألبومات، الأنواع، المجلدات...',
    recentSearches: 'عمليات البحث الأخيرة',
    clearHistory: 'مسح السجل',
    allResults: 'النتائج',
    songs: 'الأغاني',
    artists: 'الفنانون',
    albums: 'الألبومات',
    playlists: 'القوائم',
    genres: 'الأنواع',
    folders: 'المجلدات',
    noResults: 'لا توجد نتائج صوتية مطابقة.',
  },
  settings: {
    title: 'الإعدادات',
    categories: {
      appearance: 'المظهر',
      audio: 'الصوت والمعادل',
      library: 'المكتبة',
      playback: 'التشغيل',
      language: 'اللغة',
      build: 'APK والنسخ',
    },
    themes: 'الثيمات المدمجة والمخصصة',
    customAccent: 'لون التمييز المخصص',
    customBg: 'لون الخلفية المخصص',
    amoledMode: 'وضع AMOLED الأسود الخالص (#000000)',
    gradientBg: 'تدرجات إضاءة نيون خفيفة',
    dynamicArtwork: 'خلفية ديناميكية من غلاف الألبوم',
    visualizerStyle: 'نمط المرقاب البصري',
    visualizerColor: 'لون المرقاب',
    visualizerSensitivity: 'الحساسية',
    visualizerSpeed: 'سرعة الحركة',
    visualizerOpacity: 'شفافية الخلفية',
    saveCustomTheme: 'حفظ الثيم الحالي',
    themeNamePlaceholder: 'اسم الثيم...',
    restoreDefaults: 'استعادة الثيمات الافتراضية',
    playerLayout: 'شكل المشغل الافتراضي',
    autoScan: 'فحص المكتبة تلقائياً عند الفتح',
    minDuration: 'استبعاد المقاطع القصيرة أقل من (ثانية)',
    excludedFolders: 'المجلدات المستبعدة',
    addExcludedFolder: 'اسم المجلد للاستبعاد...',
    resumePlayback: 'استعادة آخر مقطع عند فتح التطبيق',
    pauseOnDisconnect: 'إيقاف التشغيل عند فصل السماعة',
    gaplessPlayback: 'تشغيل متواصل بدون فجوات',
    selectLanguage: 'لغة التطبيق',
    storageStats: 'إحصائيات المكتبة',
    totalTracks: 'إجمالي المقاطع',
    localFiles: 'ملفات الجهاز',
    totalPlays: 'مرات التشغيل',
    exportBackup: 'تصدير القوائم والإعدادات JSON',
    importBackup: 'استعادة نسخة احتياطية JSON',
    aboutTitle: 'VOID MUSIC',
    aboutDesc: 'مشغل موسيقى فونك أوفلاين متكامل ومبني عبر Capacitor لـ Android APK و PWA.',
    apkTitle: 'بناء APK عبر GitHub Actions',
    apkDesc: 'ارفع المشروع إلى GitHub وشغّل Build Android APK من تبويب Actions لتحميل ملف VOID_MUSIC.apk مباشرة.',
    apkSteps: [
      'ارفع ملفات المشروع إلى مستودع GitHub الخاص بك.',
      'افتح تبويب Actions > Build Android APK > Run workflow.',
      'حمّل VOID_MUSIC.apk من Artifacts أو من قسم Releases.',
    ],
  },
  common: {
    play: 'تشغيل',
    pause: 'إيقاف مؤقت',
    cancel: 'إلغاء',
    save: 'حفظ',
    close: 'إغلاق',
    confirm: 'تأكيد',
    offlineBadge: 'وضع بدون إنترنت',
    installApp: 'تثبيت التطبيق',
    seconds: 'ث',
    minutes: 'د',
  },
};

const pt: Translations = {
  ...en,
  nav: {
    home: 'Início',
    library: 'Biblioteca',
    playlists: 'Playlists',
    search: 'Buscar',
    settings: 'Ajustes',
  },
  greetings: {
    morning: 'Bom dia',
    afternoon: 'Boa tarde',
    evening: 'Boa noite',
    night: 'Sessão da madrugada',
  },
  home: {
    ...en.home,
    subtitle: 'Player Offline de Phonk e Áudio Hi-Res',
    scanDevice: 'Escanear Pasta',
    importFiles: 'Importar Áudio',
    recentlyPlayed: 'Tocados Recentemente',
    recentlyAdded: 'Adicionados Agora',
    mostPlayed: 'Mais Tocadas',
    favorites: 'Favoritas',
    albums: 'Álbuns',
    artists: 'Artistas',
    playlists: 'Playlists',
    recommended: 'Recomendados para Você',
    songsCount: 'faixas',
    playsCount: 'reproduções',
  },
  library: {
    ...en.library,
    title: 'Biblioteca Musical',
    tabs: {
      songs: 'Todas',
      albums: 'Álbuns',
      artists: 'Artistas',
      genres: 'Gêneros',
      folders: 'Pastas',
      favorites: 'Favoritas',
      recent: 'Recentes',
      most_played: 'Mais Tocadas',
    },
    scanFolder: 'Escanear Pasta',
    addAudioFiles: 'Importar Áudios',
    rescan: 'Reescanear',
  },
  player: {
    ...en.player,
    nowPlaying: 'Tocando Agora',
    lyrics: 'Letras',
    queue: 'Fila',
    equalizer: 'Equalizador',
    sleepTimer: 'Temporizador',
    share: 'Compartilhar',
  },
  eq: {
    ...en.eq,
    title: 'Motor de Áudio & Equalizador',
    bassBoost: 'Reforço de Graves',
    virtualizer: 'Virtualizador Espacial',
    presets: 'Perfis de Som',
  },
  settings: {
    ...en.settings,
    title: 'Configurações',
    categories: {
      appearance: 'Aparência',
      audio: 'Áudio & EQ',
      library: 'Biblioteca',
      playback: 'Reprodução',
      language: 'Idioma',
      build: 'APK & Backup',
    },
    selectLanguage: 'Idioma do Aplicativo',
  },
  common: {
    ...en.common,
    play: 'Tocar',
    pause: 'Pausar',
    cancel: 'Cancelar',
    save: 'Salvar',
    close: 'Fechar',
    offlineBadge: 'Modo Offline',
  },
};

const es: Translations = {
  ...en,
  nav: {
    home: 'Inicio',
    library: 'Biblioteca',
    playlists: 'Listas',
    search: 'Buscar',
    settings: 'Ajustes',
  },
  greetings: {
    morning: 'Buenos días',
    afternoon: 'Buenas tardes',
    evening: 'Buenas noches',
    night: 'Sesión nocturna',
  },
  home: {
    ...en.home,
    subtitle: 'Reproductor Offline de Phonk y Audio Hi-Res',
    scanDevice: 'Escanear Carpeta',
    importFiles: 'Importar Audio',
    recentlyPlayed: 'Escuchado Recientemente',
    recentlyAdded: 'Añadido Recientemente',
    mostPlayed: 'Más Escuchadas',
    favorites: 'Favoritas',
    albums: 'Álbumes',
    artists: 'Artistas',
    playlists: 'Listas',
    recommended: 'Recomendado para Ti',
    songsCount: 'pistas',
    playsCount: 'reproducciones',
  },
  library: {
    ...en.library,
    title: 'Biblioteca Musical',
    tabs: {
      songs: 'Canciones',
      albums: 'Álbumes',
      artists: 'Artistas',
      genres: 'Géneros',
      folders: 'Carpetas',
      favorites: 'Favoritas',
      recent: 'Recientes',
      most_played: 'Más Escuchadas',
    },
  },
  player: {
    ...en.player,
    nowPlaying: 'Reproduciendo',
    lyrics: 'Letras',
    queue: 'Cola',
    equalizer: 'Ecualizador',
    sleepTimer: 'Temporizador',
    share: 'Compartir',
  },
  settings: {
    ...en.settings,
    title: 'Configuración',
    categories: {
      appearance: 'Apariencia',
      audio: 'Audio & EQ',
      library: 'Biblioteca',
      playback: 'Reproducción',
      language: 'Idioma',
      build: 'APK & Copia',
    },
    selectLanguage: 'Idioma de la Aplicación',
  },
  common: {
    ...en.common,
    play: 'Reproducir',
    pause: 'Pausar',
    cancel: 'Cancelar',
    save: 'Guardar',
    close: 'Cerrar',
    offlineBadge: 'Modo Sin Conexión',
  },
};

const ru: Translations = {
  ...en,
  nav: {
    home: 'Главная',
    library: 'Медиатека',
    playlists: 'Плейлисты',
    search: 'Поиск',
    settings: 'Настройки',
  },
  greetings: {
    morning: 'Доброе утро',
    afternoon: 'Добрый день',
    evening: 'Добрый вечер',
    night: 'Ночная сессия',
  },
  home: {
    ...en.home,
    subtitle: 'Офлайн Phonk плеер и студия эффектов',
    scanDevice: 'Сканировать папку',
    importFiles: 'Добавить аудио',
    recentlyPlayed: 'Недавние',
    recentlyAdded: 'Добавленные',
    mostPlayed: 'Популярные',
    favorites: 'Избранное',
    albums: 'Альбомы',
    artists: 'Исполнители',
    playlists: 'Плейлисты',
    recommended: 'Рекомендации',
    songsCount: 'треков',
    playsCount: 'прослушиваний',
  },
  library: {
    ...en.library,
    title: 'Медиатека',
    tabs: {
      songs: 'Все треки',
      albums: 'Альбомы',
      artists: 'Артисты',
      genres: 'Жанры',
      folders: 'Папки',
      favorites: 'Избранное',
      recent: 'Недавние',
      most_played: 'Топ треков',
    },
  },
  player: {
    ...en.player,
    nowPlaying: 'Сейчас играет',
    lyrics: 'Текст',
    queue: 'Очередь',
    equalizer: 'Эквалайзер',
    sleepTimer: 'Таймер сна',
    share: 'Поделиться',
  },
  eq: {
    ...en.eq,
    title: 'Аудиодвижок и Эквалайзер',
    bassBoost: 'Усиление баса',
    virtualizer: 'Объёмный звук',
    presets: 'Пресеты',
  },
  settings: {
    ...en.settings,
    title: 'Настройки',
    categories: {
      appearance: 'Оформление',
      audio: 'Звук и EQ',
      library: 'Медиатека',
      playback: 'Плеер',
      language: 'Язык',
      build: 'APK и Бэкап',
    },
    selectLanguage: 'Язык приложения',
  },
  common: {
    ...en.common,
    play: 'Играть',
    pause: 'Пауза',
    cancel: 'Отмена',
    save: 'Сохранить',
    close: 'Закрыть',
    offlineBadge: 'Офлайн-режим',
  },
};

const fr: Translations = {
  ...en,
  nav: {
    home: 'Accueil',
    library: 'Bibliothèque',
    playlists: 'Playlists',
    search: 'Recherche',
    settings: 'Paramètres',
  },
  greetings: {
    morning: 'Bonjour',
    afternoon: 'Bon après-midi',
    evening: 'Bonsoir',
    night: 'Session nocturne',
  },
  home: {
    ...en.home,
    subtitle: 'Lecteur Audio Offline Phonk & Hi-Res',
    scanDevice: 'Scanner Dossier',
    importFiles: 'Importer Audio',
    recentlyPlayed: 'Écoutés Récemment',
    recentlyAdded: 'Ajoutés Récemment',
    mostPlayed: 'Les Plus Écoutés',
    favorites: 'Favoris',
    albums: 'Albums',
    artists: 'Artistes',
    playlists: 'Playlists',
    recommended: 'Recommandés pour Vous',
    songsCount: 'titres',
    playsCount: 'écoutes',
  },
  library: {
    ...en.library,
    title: 'Bibliothèque',
    tabs: {
      songs: 'Titres',
      albums: 'Albums',
      artists: 'Artistes',
      genres: 'Genres',
      folders: 'Dossiers',
      favorites: 'Favoris',
      recent: 'Récents',
      most_played: 'Plus Écoutés',
    },
  },
  player: {
    ...en.player,
    nowPlaying: 'Lecture en cours',
    lyrics: 'Paroles',
    queue: 'File',
    equalizer: 'Égaliseur',
    sleepTimer: 'Minuteur',
    share: 'Partager',
  },
  settings: {
    ...en.settings,
    title: 'Paramètres',
    categories: {
      appearance: 'Apparence',
      audio: 'Audio & EQ',
      library: 'Bibliothèque',
      playback: 'Lecture',
      language: 'Langue',
      build: 'APK & Sauvegarde',
    },
    selectLanguage: 'Langue de l’application',
  },
  common: {
    ...en.common,
    play: 'Lire',
    pause: 'Pause',
    cancel: 'Annuler',
    save: 'Enregistrer',
    close: 'Fermer',
    offlineBadge: 'Mode Hors-ligne',
  },
};

export const TRANSLATIONS: Record<SupportedLanguage, Translations> = {
  ar,
  en,
  pt,
  es,
  ru,
  fr,
};
