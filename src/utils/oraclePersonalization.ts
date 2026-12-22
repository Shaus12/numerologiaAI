import type { Language } from './translations';
import type { DailyGuidancePathContext } from '../services/aiPromptRules';
import { getAppPersonalDayMeaning } from '../services/aiPromptRules';
import type { UserProfile } from '../context/UserContext';
import { resolveOnboardingString } from './onboardingLocale';

/** Strip trailing sentence punctuation for safe insertion into a sentence. */
export function stripTerminalPunctuation(s: string): string {
    return (s ?? '').trim().replace(/[.!?…]+$/u, '').trim();
}

/**
 * Gendered Hebrew forms for all 20 onboarding friction options.
 * The option strings the user actually saw during onboarding, matched to their gender.
 */
const HEBREW_GENDERED_FRICTIONS: Record<string, { male: string; female: string; neutral: string }> = {
    ls_f1: {
        male: 'דייטים מרגישים מעייפים או חוזרים על עצמם',
        female: 'דייטים מרגישים מעייפים או חוזרים על עצמם',
        neutral: 'עייפות או חזרתיות בדייטים',
    },
    ls_f2: {
        male: 'קשה למצוא אנשים שבאמת מבינים אותך',
        female: 'קשה למצוא אנשים שבאמת מבינים אותך',
        neutral: 'קושי למצוא חיבור עמוק ומבין',
    },
    ls_f3: {
        male: 'פצעים מהעבר מקשים לפתוח את הלב שוב',
        female: 'פצעים מהעבר מקשים לפתוח את הלב שוב',
        neutral: 'קושי לפתוח את הלב בעקבות העבר',
    },
    ls_f4: {
        male: 'לא בטוח מה אתה באמת צריך בזוגיות',
        female: 'לא בטוחה מה את באמת צריכה בזוגיות',
        neutral: 'חוסר בהירות לגבי הצרכים בזוגיות',
    },
    lr_f1: {
        male: 'שיח הופך לאותם ריבים',
        female: 'שיח הופך לאותם ריבים',
        neutral: 'ריבים חוזרים בתקשורת הזוגית',
    },
    lr_f2: {
        male: 'אתה מרגיש לא מובן או מרוחק רגשית',
        female: 'את מרגישה לא מובנת או מרוחקת רגשית',
        neutral: 'תחושת חוסר הבנה או ריחוק רגשי',
    },
    lr_f3: {
        male: 'לא ברור אם גדלים יחד או מתרחקים',
        female: 'לא ברור אם גדלים יחד או מתרחקים',
        neutral: 'ספק אם גדלים יחד או מתרחקים',
    },
    lr_f4: {
        male: 'קשה לתת שמות לצרכים ולגבולות',
        female: 'קשה לתת שמות לצרכים ולגבולות',
        neutral: 'קושי בהגדרת גבולות וצרכים',
    },
    c_f1: {
        male: 'מרגיש תקוע או לא מאותגר מספיק בעבודה',
        female: 'מרגישה תקועה או לא מאותגרת מספיק בעבודה',
        neutral: 'תחושת תקיעות או חוסר אתגר בעבודה',
    },
    c_f2: {
        male: 'החלטות על כסף או כיוון יוצרות חרדה',
        female: 'החלטות על כסף או כיוון יוצרות חרדה',
        neutral: 'חרדה סביב החלטות כספיות וכיוון',
    },
    c_f3: {
        male: 'קשה לך לתמוך בערך שלך',
        female: 'קשה לך לתמוך בערך שלך',
        neutral: 'קושי בהכרה ובביטוי הערך העצמי',
    },
    c_f4: {
        male: 'שחיקה מקשה לראות את הצעד הבא',
        female: 'שחיקה מקשה לראות את הצעד הבא',
        neutral: 'שחיקה שמקשה לראות את הצעד הבא',
    },
    g_f1: {
        male: 'יודע שרוצה שינוי אבל לא איפה להתחיל',
        female: 'יודעת שרוצה שינוי אבל לא איפה להתחיל',
        neutral: 'רצון בשינוי בלי לדעת מאיפה להתחיל',
    },
    g_f2: {
        male: 'הרגלים ישנים חוזרים תחת לחץ',
        female: 'הרגלים ישנים חוזרים תחת לחץ',
        neutral: 'נפילה להרגלים ישנים תחת לחץ',
    },
    g_f3: {
        male: 'משווה קצב לאחרים ומרגיש מאחור',
        female: 'משווה קצב לאחרים ומרגישה מאחור',
        neutral: 'השוואת קצב לאחרים ותחושת פיגור',
    },
    g_f4: {
        male: 'מטרות גדולות גם מרגשות וגם מכבידות',
        female: 'מטרות גדולות גם מרגשות וגם מכבידות',
        neutral: 'הצפה מול מטרות גדולות',
    },
    w_f1: {
        male: 'אנרגיה ומצב רוח מתנדנדים יותר ממה שתרצה',
        female: 'אנרגיה ומצב רוח מתנדנדים יותר ממה שתרצי',
        neutral: 'תנודות תכופות באנרגיה ובמצב הרוח',
    },
    w_f2: {
        male: 'מנוחה, גבולות ושגרה קשים לשמור',
        female: 'מנוחה, גבולות ושגרה קשים לשמור',
        neutral: 'קושי לשמור על מנוחה, שגרה וגבולות',
    },
    w_f3: {
        male: 'לחץ מופיע בגוף לפני שהמוח מודה',
        female: 'לחץ מופיע בגוף לפני שהמוח מודה',
        neutral: 'לחץ פיזי שמצטבר בגוף',
    },
    w_f4: {
        male: 'רוצה איזון אבל החיים מאיצים',
        female: 'רוצה איזון אבל החיים מאיצים',
        neutral: 'חיפוש איזון כשהחיים מאיצים',
    },
};

/**
 * Gendered Arabic forms for all 20 onboarding friction options.
 */
const ARABIC_GENDERED_FRICTIONS: Record<string, { male: string; female: string; neutral: string }> = {
    ls_f1: { male: 'المواعدة مرهقة أو مكررة', female: 'المواعدة مرهقة أو مكررة', neutral: 'إرهاق المواعدة والتكرار' },
    ls_f2: { male: 'تجد صعوبة في إيجاد من يفهمك حقًا', female: 'تجدين صعوبة في إيجاد من يفهمكِ حقًا', neutral: 'صعوبة إيجاد من يفهم بعمق' },
    ls_f3: { male: 'جراح الماضي تجعل فتح قلبك من جديد أصعب', female: 'جراح الماضي تجعل فتح قلبكِ من جديد أصعب', neutral: 'صعوبة فتح القلب مجددًا' },
    ls_f4: { male: 'غير متأكد ماذا تحتاج فعلًا في شريك', female: 'غير متأكدة ماذا تحتاجين فعلًا في شريك', neutral: 'عدم وضوח الاحتياج الحقيقي في השريك' },
    lr_f1: { male: 'التواصل يتحول لنفس الخلافات', female: 'التواصل يتحول لنفس الخلافات', neutral: 'تكرار نفس الخلافات' },
    lr_f2: { male: 'تشعر بعدم الفهم أو بعد عاطفي', female: 'تشعرين بعدم الفهم أو بعد عاطفي', neutral: 'الشعور بالبعد العاطفي' },
    lr_f3: { male: 'لا تدري إن كنتما تكبران معًا أو تبتعدان', female: 'لا تدرين إن كنتما تكبران معًا أو تبتعدان', neutral: 'الشك حول اتجاه العلاقة' },
    lr_f4: { male: 'صعب تسمية الحدود والاحتياجات', female: 'صعب تسمية الحدود والاحتياجات', neutral: 'صعوبة وضع الحدود والاحتياجات' },
    c_f1: { male: 'تشعر بالجمود أو قلة التحدي في العمل', female: 'تشعرين بالجمود أو قلة التحدي في العمل', neutral: 'الشعور بالجمود المهني' },
    c_f2: { male: 'قرارات المال أو الاتجاه تسبب قلقًا', female: 'قرارات المال أو الاتجاه تسبب قلقًا', neutral: 'قلق القرارات المالية والمهنية' },
    c_f3: { male: 'تجد صعوبة في الدفاع عن قيمتك', female: 'تجدين صعوبة في الدفاع عن قيمتكِ', neutral: 'صعوبة إثبات القيمة الذاتية' },
    c_f4: { male: 'الإرهاق يصعّב رؤية الخطوة التالية', female: 'الإرهاق يصعّב رؤية الخطوة التالية', neutral: 'الإرهاق وصعوبة وضوח الخطوة القادمة' },
    g_f1: { male: 'تريد تغييرًا لكن لا تعلم من أين تبدأ', female: 'تريدين تغييرًا لكن لا تعلمين من أين تبدئين', neutral: 'الرغبة في التغيير دون معرفة البداية' },
    g_f2: { male: 'عادات قديمة تعود تحت الضغط', female: 'عادات قديمة تعود تحت الضغط', neutral: 'عودة العادات القديمة تحت الضغط' },
    g_f3: { male: 'تقارن وتيرتك بالآخرين وتشعر بالتأخر', female: 'تقارنين وتيرتكِ بالآخرين وتشعرين بالتأخر', neutral: 'مقارنة الوتيرة مع الآخرين' },
    g_f4: { male: 'أهداف كبيرة تُثير وتُرهق معًا', female: 'أهداف كبيرة تُثير وتُرهق معًا', neutral: 'الإرهاق من الأهداف الكبيرة' },
    w_f1: { male: 'تتقلب الطاقة والمزاج أكثر مما تحب', female: 'تتقلب الطاقة والمزاج أكثر مما تحبين', neutral: 'تقلبات الطاقة والمزاج' },
    w_f2: { male: 'الراحة والحدود والروتين صعب الاستمرار', female: 'الراحة والحدود والروتين صعب الاستمرار', neutral: 'صعوبة حماية الروتين والراحة' },
    w_f3: { male: 'الضغط يظهر في الجسد قبل أن يعترف العقل', female: 'الضغط يظهر في الجسد قبل أن يعترف العقل', neutral: 'تراكم الضغط في الجسد' },
    w_f4: { male: 'تريد توازنًا لكن الحياة تسرع', female: 'تريدين توازنًا لكن الحياة تسرع', neutral: 'صعوبة التوازن مع تسارع الحياة' },
};

/**
 * Returns the exact localized text the seeker saw during onboarding for their friction,
 * formatted to their grammatical gender.
 */
export function getLocalizedFrictionText(
    rawFriction: string | undefined,
    language: Language,
    gender?: string
): string {
    if (!rawFriction) return '';
    const clean = rawFriction.trim();
    if (!clean) return '';

    const normalizedId = clean.replace(/^onboarding_/, '').toLowerCase();
    const g = (gender || '').toLowerCase().trim();

    if (language === 'Hebrew') {
        const entry = HEBREW_GENDERED_FRICTIONS[normalizedId];
        if (entry) {
            return g === 'female' ? entry.female : g === 'male' ? entry.male : entry.neutral;
        }
    }

    if (language === 'Arabic') {
        const entry = ARABIC_GENDERED_FRICTIONS[normalizedId];
        if (entry) {
            return g === 'female' ? entry.female : g === 'male' ? entry.male : entry.neutral;
        }
    }

    // Standard localized onboarding text lookup
    const localized = resolveOnboardingString(language, `onboarding_${normalizedId}`);
    if (localized) {
        return localized;
    }

    // If it's already a localized/custom phrase
    return clean;
}

/**
 * Shortened friction labels (under ~20 characters) for compact prompt chips under 50 characters total.
 */
const SHORT_FRICTION_MAP: Record<Language, Record<string, string>> = {
    English: {
        ls_f1: 'dating fatigue',
        ls_f2: 'finding depth',
        ls_f3: 'opening my heart',
        ls_f4: 'partner clarity',
        lr_f1: 'repeating fights',
        lr_f2: 'emotional distance',
        lr_f3: 'growing apart',
        lr_f4: 'naming boundaries',
        c_f1: 'work stagnation',
        c_f2: 'money anxiety',
        c_f3: 'claiming my value',
        c_f4: 'burnout',
        g_f1: 'starting change',
        g_f2: 'old stress habits',
        g_f3: 'comparing pace',
        g_f4: 'overwhelmed goals',
        w_f1: 'energy swings',
        w_f2: 'routine & rest',
        w_f3: 'physical stress',
        w_f4: 'racing pace',
    },
    Hebrew: {
        ls_f1: 'עייפות מדייטים',
        ls_f2: 'מציאת חיבור עמוק',
        ls_f3: 'פתיחת הלב',
        ls_f4: 'בהירות בזוגיות',
        lr_f1: 'ריבים חוזרים',
        lr_f2: 'ריחוק רגשי',
        lr_f3: 'ספקות בקשר',
        lr_f4: 'הצבת גבולות',
        c_f1: 'תקיעות בעבודה',
        c_f2: 'חרדה כלכלית',
        c_f3: 'ערך עצמי בעבודה',
        c_f4: 'שחיקה',
        g_f1: 'התחלת השינוי',
        g_f2: 'הרגלים ישנים',
        g_f3: 'השוואה לאחרים',
        g_f4: 'הצפה ממטרות',
        w_f1: 'תנודות באנרגיה',
        w_f2: 'שמירה על גבולות',
        w_f3: 'לחץ בגוף',
        w_f4: 'איזון ושקט',
    },
    Arabic: {
        ls_f1: 'إرهاق المواعدة',
        ls_f2: 'إيجاد عمق حقيقي',
        ls_f3: 'فتح القلب مجددًا',
        ls_f4: 'وضوح الشريك',
        lr_f1: 'الخلافات المتكررة',
        lr_f2: 'البعد العاطفي',
        lr_f3: 'الشك في العلاقة',
        lr_f4: 'تحديد الحدود',
        c_f1: 'الجمود في العمل',
        c_f2: 'قلق المال والمسار',
        c_f3: 'إثبات القيمة',
        c_f4: 'الإرهاق المهني',
        g_f1: 'بدء التغيير',
        g_f2: 'العادات القديمة',
        g_f3: 'المقارنة بالآخرين',
        g_f4: 'ثقل الأهداف',
        w_f1: 'تقلبات المزاج',
        w_f2: 'حماية الروتين',
        w_f3: 'الضغط الجسدي',
        w_f4: 'استعادة التوازن',
    },
    Spanish: {
        ls_f1: 'fatiga en citas',
        ls_f2: 'conexión profunda',
        ls_f3: 'abrir el corazón',
        ls_f4: 'claridad de pareja',
        lr_f1: 'peleas repetitivas',
        lr_f2: 'distancia emocional',
        lr_f3: 'dudas en la relación',
        lr_f4: 'poner límites',
        c_f1: 'estancamiento laboral',
        c_f2: 'ansiedad por dinero',
        c_f3: 'valor profesional',
        c_f4: 'agotamiento',
        g_f1: 'iniciar el cambio',
        g_f2: 'hábitos pasados',
        g_f3: 'comparar mi ritmo',
        g_f4: 'metas abrumadoras',
        w_f1: 'altibajos de energía',
        w_f2: 'límites y descanso',
        w_f3: 'tensión en el cuerpo',
        w_f4: 'ritmo acelerado',
    },
    Portuguese: {
        ls_f1: 'cansaço em dates',
        ls_f2: 'conexão profunda',
        ls_f3: 'abrir o coração',
        ls_f4: 'clareza no amor',
        lr_f1: 'brigas repetitivas',
        lr_f2: 'distância emocional',
        lr_f3: 'dúvidas na relação',
        lr_f4: 'definir limites',
        c_f1: 'estagnação no trabalho',
        c_f2: 'ansiedade financeira',
        c_f3: 'meu valor no trabalho',
        c_f4: 'esgotamento',
        g_f1: 'começar a mudança',
        g_f2: 'hábitos antigos',
        g_f3: 'comparar meu ritmo',
        g_f4: 'metas pesadas',
        w_f1: 'oscilações de energia',
        w_f2: 'rotina e descanso',
        w_f3: 'tensão no corpo',
        w_f4: 'ritmo acelerado',
    },
    French: {
        ls_f1: 'fatigue des rencontres',
        ls_f2: 'liens profonds',
        ls_f3: 'rouvrir son cœur',
        ls_f4: 'clarté amoureuse',
        lr_f1: 'disputes récurrentes',
        lr_f2: 'distance affective',
        lr_f3: 'doutes du couple',
        lr_f4: 'poser des limites',
        c_f1: 'blocage au travail',
        c_f2: 'anxiété financière',
        c_f3: 'ma juste valeur',
        c_f4: 'épuisement',
        g_f1: 'amorcer le changement',
        g_f2: 'anciennes habitudes',
        g_f3: 'comparaison aux autres',
        g_f4: 'objectifs lourds',
        w_f1: 'variations d’énergie',
        w_f2: 'repos et limites',
        w_f3: 'tension corporelle',
        w_f4: 'rythme effréné',
    },
    German: {
        ls_f1: 'Dating-Müdigkeit',
        ls_f2: 'echte Nähe finden',
        ls_f3: 'Herz wieder öffnen',
        ls_f4: 'Klarheit in der Liebe',
        lr_f1: 'wiederkehrende Streits',
        lr_f2: 'emotionale Distanz',
        lr_f3: 'Zweifel am Wir',
        lr_f4: 'Grenzen setzen',
        c_f1: 'Stillstand im Job',
        c_f2: 'Zukunfts- & Geldsorgen',
        c_f3: 'eigener Wert im Job',
        c_f4: 'Erschöpfung',
        g_f1: 'Wandel beginnen',
        g_f2: 'alte Stressmuster',
        g_f3: 'Vergleich mit anderen',
        g_f4: 'überfordernde Ziele',
        w_f1: 'Energieschwankungen',
        w_f2: 'Erholung & Grenzen',
        w_f3: 'körperlicher Stress',
        w_f4: 'gehetzter Alltag',
    },
    Russian: {
        ls_f1: 'усталость от свиданий',
        ls_f2: 'глубокая близость',
        ls_f3: 'открыть сердце вновь',
        ls_f4: 'ясность в отношениях',
        lr_f1: 'повторяющиеся ссоры',
        lr_f2: 'холод в паре',
        lr_f3: 'сомнения в союзе',
        lr_f4: 'личные границы',
        c_f1: 'застой в карьере',
        c_f2: 'тревога о деньгах',
        c_f3: 'моя ценность в работе',
        c_f4: 'выгорание',
        g_f1: 'начать перемены',
        g_f2: 'старые привычки',
        g_f3: 'сравнение с другими',
        g_f4: 'давление целей',
        w_f1: 'перепады энергии',
        w_f2: 'отдых и режим',
        w_f3: 'зажимы в теле',
        w_f4: 'бешеный ритм',
    },
    Bulgarian: {
        ls_f1: 'умора от срещи',
        ls_f2: 'дълбока връзка',
        ls_f3: 'отваряне на сърцето',
        ls_f4: 'яснота в любовта',
        lr_f1: 'повтарящи се спорове',
        lr_f2: 'дистанция във връзката',
        lr_f3: 'съмнения за двама ни',
        lr_f4: 'поставяне на граници',
        c_f1: 'застой в работата',
        c_f2: 'тревога за парите',
        c_f3: 'моята стойност',
        c_f4: 'прегаряне',
        g_f1: 'начало на промяната',
        g_f2: 'стари навици',
        g_f3: 'сравнение с другите',
        g_f4: 'тежест от цели',
        w_f1: 'сривове в енергията',
        w_f2: 'почивка и граници',
        w_f3: 'стрес в тялото',
        w_f4: 'забързан ритъм',
    },
};

export function getShortFrictionLabel(
    rawFriction: string | undefined,
    language: Language
): string {
    if (!rawFriction) return '';
    const clean = rawFriction.trim();
    if (!clean) return '';

    const normalizedId = clean.replace(/^onboarding_/, '').toLowerCase();
    const langDict = SHORT_FRICTION_MAP[language] || SHORT_FRICTION_MAP.English;
    if (langDict[normalizedId]) {
        return langDict[normalizedId];
    }
    if (SHORT_FRICTION_MAP.English[normalizedId]) {
        return SHORT_FRICTION_MAP.English[normalizedId];
    }

    // Safe truncation for custom text
    const stripped = stripTerminalPunctuation(clean);
    return stripped.length > 20 ? `${stripped.slice(0, 18)}...` : stripped;
}

export interface OracleWelcomeParams {
    language: Language;
    gender?: string;
    pathContext?: DailyGuidancePathContext | null;
    formattedCard: string;
    dailyNum: number;
    zodiacSign: string;
    userProfile?: UserProfile | null;
}

export function getPersonalizedOracleGreeting(params: OracleWelcomeParams): string {
    const { language, gender, pathContext, formattedCard, dailyNum, zodiacSign, userProfile } = params;
    const g = (gender || '').toLowerCase().trim();
    const branch = pathContext?.branch;
    const branchLabel = pathContext?.branchLabel;
    const todayStep = pathContext?.todayStep;

    const rawFriction = pathContext?.rawFriction || userProfile?.challenge || '';
    const localizedFriction = getLocalizedFrictionText(rawFriction, language, gender);
    const dayMeaning = getAppPersonalDayMeaning(dailyNum, language);

    const hasPath = Boolean(branch && todayStep);

    if (language === 'Hebrew') {
        const isFemale = g === 'female';
        const isMale = g === 'male';

        if (hasPath && branchLabel && todayStep) {
            const prefix = isFemale ? 'ברוכה השבה.' : isMale ? 'ברוך הבא.' : 'ברוכים השבים.';
            const frictionClause = localizedFriction ? ` סביב ההתמודדות עם "${stripTerminalPunctuation(localizedFriction)}"` : '';
            return `${prefix} את/ה נמצא/ת בצעד ${todayStep.day} במסלול ${branchLabel}${frictionClause} (צעד: "${todayStep.title}"). תחת קלף ${formattedCard} ואנרגיית ה${dayMeaning} של היום, המספרים מזהים בדיוק איפה הדברים עומדים. מה השאלה שמעסיקה אותך עכשיו?`
                .replace(/את\/ה נמצא\/ת/g, isFemale ? 'את נמצאת' : isMale ? 'אתה נמצא' : 'המסע נמצא כרגע')
                .replace(/אותך/g, isFemale ? 'אותך' : isMale ? 'אותך' : 'את המחשבות');
        }

        const prefix = isFemale ? 'ברוכה הבאה.' : isMale ? 'ברוך הבא.' : 'שלום.';
        if (localizedFriction) {
            return `${prefix} הקלף היומי שלך הוא ${formattedCard}, בליווי אנרגיית ה${dayMeaning} של היום ומזל ${zodiacSign}. לגבי ההתמודדות עם "${stripTerminalPunctuation(localizedFriction)}" – לאיזו הכרעה נדרשת לך בהירות היום?`;
        }
        return `${prefix} הקלף היומי שלך הוא ${formattedCard}, בליווי אנרגיית ה${dayMeaning} של היום ומזל ${zodiacSign}. לאיזו החלטה או מצב נדרשת לך בהירות היום?`;
    }

    if (language === 'Arabic') {
        const isFemale = g === 'female';
        const isMale = g === 'male';

        if (hasPath && branchLabel && todayStep) {
            const prefix = isFemale ? 'أهلاً بعودتكِ.' : isMale ? 'أهلاً بعودتكَ.' : 'أهلاً بعودتك.';
            const frictionClause = localizedFriction ? ` والتركيز على تجاوز: "${stripTerminalPunctuation(localizedFriction)}"` : '';
            return `${prefix} أنت في الخطوة ${todayStep.day} من مسار "${branchLabel}"${frictionClause} (خطوة: "${todayStep.title}"). تحت بطاقة ${formattedCard} وطاقة ${dayMeaning} لليوم، تكشف الأرقام حقيقة الموقف بدقة. ما السؤال الذي تبحث عن إجابته اليوم؟`;
        }

        const prefix = isFemale ? 'أهلاً بكِ.' : isMale ? 'أهلاً بكَ.' : 'أهلاً بك.';
        if (localizedFriction) {
            return `${prefix} بطاقتك اليومية هي ${formattedCard} وطاقة ${dayMeaning} لليوم. فيما يخص تجاوز "${stripTerminalPunctuation(localizedFriction)}"، ما القرار الذي تبحث عن وضوח حاسم بشأنه اليوم؟`;
        }
        return `${prefix} بطاقتك اليومية هي ${formattedCard}، وطاقة ${dayMeaning} لليوم توجه مسار ${zodiacSign}. في أي قرار أو موقف تحتاج إلى وضوח قاطع اليوم؟`;
    }

    if (language === 'Spanish') {
        if (hasPath && branchLabel && todayStep) {
            const frictionClause = localizedFriction ? ` trabajando en superar "${stripTerminalPunctuation(localizedFriction)}"` : '';
            return `Bienvenido/a de nuevo. Estás en el Paso ${todayStep.day} de tu camino de ${branchLabel}${frictionClause} (paso: "${todayStep.title}"). Con ${formattedCard} y la energía de ${dayMeaning} de hoy, los números ven con claridad tus tensiones y tu avance. ¿Qué verdad necesitas ver hoy?`;
        }
        if (localizedFriction) {
            return `Bienvenido/a. Tu carta diaria es ${formattedCard} con la energía de ${dayMeaning} de hoy. Frente a tu desafío con "${stripTerminalPunctuation(localizedFriction)}", ¿sobre qué decisión buscas claridad decisiva hoy?`;
        }
        return `Bienvenido/a. Tu carta diaria es ${formattedCard} y la energía de ${dayMeaning} de hoy resuena con ${zodiacSign}. ¿Sobre qué situación buscas claridad decisiva hoy?`;
    }

    if (language === 'Portuguese') {
        if (hasPath && branchLabel && todayStep) {
            const frictionClause = localizedFriction ? ` focando em superar "${stripTerminalPunctuation(localizedFriction)}"` : '';
            return `Boas-vindas de volta. Você está no Passo ${todayStep.day} da sua jornada de ${branchLabel}${frictionClause} (passo: "${todayStep.title}"). Sob a carta ${formattedCard} e a energia de ${dayMeaning} de hoje, os números mostram exatamente onde você está. Qual clareza você busca hoje?`;
        }
        if (localizedFriction) {
            return `Boas-vindas. Sua carta do dia é ${formattedCard} com a energia de ${dayMeaning} de hoje. Em relação ao seu desafio com "${stripTerminalPunctuation(localizedFriction)}", qual direcionamento decisivo você busca hoje?`;
        }
        return `Boas-vindas. Sua carta do dia é ${formattedCard} e a energia de ${dayMeaning} de hoje ilumina a energia de ${zodiacSign}. Em qual decisão você precisa de direção hoje?`;
    }

    if (language === 'French') {
        if (hasPath && branchLabel && todayStep) {
            const frictionClause = localizedFriction ? ` axé sur le dépassement de "${stripTerminalPunctuation(localizedFriction)}"` : '';
            return `Bon retour. Vous êtes à l'Étape ${todayStep.day} de votre parcours ${branchLabel}${frictionClause} (étape: "${todayStep.title}"). Sous la carte ${formattedCard} et l'énergie de ${dayMeaning} d'aujourd'hui, les nombres révèlent précisément votre dynamique. Quelle réponse cherchez-vous aujourd'hui?`;
        }
        if (localizedFriction) {
            return `Bienvenue. Votre tirage est ${formattedCard} avec l'énergie de ${dayMeaning} d'aujourd'hui. Face à votre défi "${stripTerminalPunctuation(localizedFriction)}", sur quelle décision souhaitez-vous un éclairage tranché aujourd'hui?`;
        }
        return `Bienvenue. Votre tirage est ${formattedCard} et l'énergie de ${dayMeaning} d'aujourd'hui éclaire ${zodiacSign}. Sur quelle situation souhaitez-vous un éclairage décisif aujourd'hui?`;
    }

    if (language === 'German') {
        if (hasPath && branchLabel && todayStep) {
            const frictionClause = localizedFriction ? ` mit Fokus auf "${stripTerminalPunctuation(localizedFriction)}"` : '';
            return `Willkommen zurück. Du bist bei Schritt ${todayStep.day} deines Pfads für ${branchLabel}${frictionClause} (Schritt: "${todayStep.title}"). Unter ${formattedCard} und der heutigen ${dayMeaning}-Energie sehen die Zahlen genau deine Reibung und deinen Fortschritt. Welche Antwort suchst du heute?`;
        }
        if (localizedFriction) {
            return `Willkommen. Deine Tageskarte ist ${formattedCard} mit der heutigen ${dayMeaning}-Energie. Bezüglich "${stripTerminalPunctuation(localizedFriction)}": Welche Entscheidung verlangt heute nach Klarheit?`;
        }
        return `Willkommen. Deine Tageskarte ist ${formattedCard} und die heutige ${dayMeaning}-Energie beleuchtet dein Zeichen ${zodiacSign}. Bei welcher Entscheidung brauchst du heute Klarheit?`;
    }

    if (language === 'Russian') {
        if (hasPath && branchLabel && todayStep) {
            const frictionClause = localizedFriction ? ` с преодолением "${stripTerminalPunctuation(localizedFriction)}"` : '';
            return `С возвращением. Вы на Шаге ${todayStep.day} пути "${branchLabel}"${frictionClause} (шаг: "${todayStep.title}"). Карта ${formattedCard} и сегодняшняя энергия "${dayMeaning}" точно показывают ваши препятствия и импульс. Какой ответ вам нужен прямо сейчас?`;
        }
        if (localizedFriction) {
            return `Добро пожаловать. Ваша карта дня — ${formattedCard} с сегодняшней энергией "${dayMeaning}". В отношении "${stripTerminalPunctuation(localizedFriction)}" — по какому вопросу вам требуется окончательная ясность?`;
        }
        return `Добро пожаловать. Ваша карта дня — ${formattedCard}, а сегодняшняя энергия "${dayMeaning}" направляет знак ${zodiacSign}. В какой ситуации вам требуется окончательная ясность?`;
    }

    if (language === 'Bulgarian') {
        if (hasPath && branchLabel && todayStep) {
            const frictionClause = localizedFriction ? ` и преодоляване на "${stripTerminalPunctuation(localizedFriction)}"` : '';
            return `Добре дошли отново. Намирате се на Стъпка ${todayStep.day} от вашата пътека "${branchLabel}"${frictionClause} (стъпка: "${todayStep.title}"). С карта ${formattedCard} и днешната енергия на "${dayMeaning}", числата показват точно къде се намирате. Какъв отговор търсите днес?`;
        }
        if (localizedFriction) {
            return `Добре дошли. Днешната ви карта е ${formattedCard} с днешната енергия на "${dayMeaning}". Относно "${stripTerminalPunctuation(localizedFriction)}" — за кое решение търсите категорична яснота днес?`;
        }
        return `Добре дошли. Днешната ви карта е ${formattedCard}, а днешната енергия на "${dayMeaning}" води знака ${zodiacSign}. За кое решение ви е нужна категорична яснота днес?`;
    }

    // Default English
    if (hasPath && branchLabel && todayStep) {
        const frictionClause = localizedFriction ? ` working through "${stripTerminalPunctuation(localizedFriction)}"` : '';
        return `Welcome back. You are on Step ${todayStep.day} of your ${branchLabel} path${frictionClause} (step: "${todayStep.title}"). Under ${formattedCard} and today's ${dayMeaning} energy, the numbers see your momentum and where you hesitate. What answer are you seeking today?`;
    }
    if (localizedFriction) {
        return `Welcome back. Your daily draw is ${formattedCard}, aligned with today's ${dayMeaning} energy. Facing your challenge with "${stripTerminalPunctuation(localizedFriction)}", what specific decision or guidance do you need calculated clarity on today?`;
    }
    return `Welcome back. Your daily draw is ${formattedCard}, and today's ${dayMeaning} energy aligns with your ${zodiacSign} traits. What specific guidance or decision do you need clarity on today?`;
}

/**
 * Localized check-in prompt chip without quoting reflection text and without the word "ruling".
 */
function getCheckInPromptChip(language: Language, gender?: string): string {
    const isFemale = (gender || '').toLowerCase().trim() === 'female';
    switch (language) {
        case 'Hebrew':
            return '💬 לגבי מה שכתבתי בצ\'ק-אין האחרון';
        case 'Arabic':
            return '💬 بخصوص ما كتبته في التقييم الأخير';
        case 'Spanish':
            return '💬 Sobre lo que escribí en mi último check-in';
        case 'Portuguese':
            return '💬 Sobre o que escrevi no último check-in';
        case 'French':
            return '💬 À propos de ce que j’ai écrit dans mon dernier check-in';
        case 'German':
            return '💬 Zu dem, was ich im letzten Check-in notiert habe';
        case 'Russian':
            return isFemale
                ? '💬 О том, что я написала в последнем чек-ине'
                : '💬 О том, что я написал в последнем чек-ине';
        case 'Bulgarian':
            return '💬 Относно това, което записах в последния чек-ин';
        default:
            return '💬 About what I wrote in my last check-in';
    }
}

/**
 * Fallback prompt chip when no check-in exists.
 */
function getTarotFallbackPromptChip(language: Language, formattedCard: string): string {
    switch (language) {
        case 'Hebrew':
            return `🃏 מה קלף ${formattedCard} חושף כרגע?`;
        case 'Arabic':
            return `🃏 ماذا تكشف بطاقة ${formattedCard} الآن؟`;
        case 'Spanish':
            return `🃏 ¿Qué revela hoy ${formattedCard}?`;
        case 'Portuguese':
            return `🃏 O que ${formattedCard} revela hoje?`;
        case 'French':
            return `🃏 Que révèle ${formattedCard} aujourd'hui?`;
        case 'German':
            return `🃏 Was enthüllt ${formattedCard} heute?`;
        case 'Russian':
            return `🃏 Что карта ${formattedCard} открывает сейчас?`;
        case 'Bulgarian':
            return `🃏 Какво разкрива ${formattedCard} днес?`;
        default:
            return `🃏 What does ${formattedCard} reveal right now?`;
    }
}

export interface OraclePromptChipsParams {
    language: Language;
    pathContext?: DailyGuidancePathContext | null;
    hasRecentCheckIn?: boolean;
    gender?: string;
    formattedCard: string;
    dailyNum: number;
    zodiacSign: string;
    userProfile?: UserProfile | null;
}

/**
 * Generates 3 contextual prompt chips under 50 characters, reflecting the user's
 * branch, localized friction, and check-in memory without quoting text or using "ruling".
 */
export function getPersonalizedOraclePrompts(params: OraclePromptChipsParams): string[] {
    const { language, pathContext, hasRecentCheckIn, gender, formattedCard, dailyNum, userProfile } = params;
    const branch = pathContext?.branch;
    const rawFriction = pathContext?.rawFriction || userProfile?.challenge || '';
    const shortFriction = getShortFrictionLabel(rawFriction, language);
    const dayMeaning = getAppPersonalDayMeaning(dailyNum, language);

    // Slot 1: Branch + Today's personal day meaning keyword (never "Day X")
    let slot1 = '';
    if (language === 'Hebrew') {
        const energyTerm = `אנרגיית ה${dayMeaning}`;
        if (branch === 'career') slot1 = `🔮 ${energyTerm} מול תקיעות בעבודה?`;
        else if (branch === 'love_single') slot1 = `🔮 ${energyTerm} בדייטים שלי היום?`;
        else if (branch === 'love_rel') slot1 = `🔮 מה ${energyTerm} דורשת מהקשר היום?`;
        else if (branch === 'growth') slot1 = `🔮 ${energyTerm} לשבירת התנגדות?`;
        else if (branch === 'wellness') slot1 = `🔮 ${energyTerm} לשקט ואיזון היום?`;
        else slot1 = `🔮 מה ${energyTerm} דורשת ממני היום?`;
    } else if (language === 'Arabic') {
        const energyTerm = `طاقة ${dayMeaning}`;
        if (branch === 'career') slot1 = `🔮 كيف تدعم ${energyTerm} مساري اليوم؟`;
        else if (branch === 'love_single') slot1 = `🔮 كيف توجهني ${energyTerm} في الارتباط؟`;
        else if (branch === 'love_rel') slot1 = `🔮 ماذا تطلب ${energyTerm} من علاقتنا؟`;
        else if (branch === 'growth') slot1 = `🔮 ${energyTerm} لتجاوز المقاومة اليوم؟`;
        else if (branch === 'wellness') slot1 = `🔮 ${energyTerm} لاستعادة الهدوء اليوم؟`;
        else slot1 = `🔮 ماذا تطلب ${energyTerm} مني اليوم؟`;
    } else {
        const energyTerm = `today's ${dayMeaning} energy`;
        if (branch === 'career') slot1 = `🔮 ${energyTerm} for my career?`;
        else if (branch === 'love_single') slot1 = `🔮 ${energyTerm} in dating?`;
        else if (branch === 'love_rel') slot1 = `🔮 What does ${energyTerm} ask of love?`;
        else if (branch === 'growth') slot1 = `🔮 ${energyTerm} for breaking resistance?`;
        else if (branch === 'wellness') slot1 = `🔮 ${energyTerm} for restoring balance?`;
        else slot1 = `🔮 What does ${energyTerm} demand today?`;
    }

    // Slot 2: Localized friction breakthrough (under 50 chars, no "ruling")
    let slot2 = '';
    if (language === 'Hebrew') {
        slot2 = shortFriction
            ? `⚡ איפה נקודת התורפה מול ${shortFriction}?`
            : `⚡ איפה נקודת התורפה שלי היום?`;
    } else if (language === 'Arabic') {
        slot2 = shortFriction
            ? `⚡ أين نقطة ضعفي أمام ${shortFriction}؟`
            : `⚡ أين نقطة ضعفي الحالية اليوم؟`;
    } else if (language === 'Spanish') {
        slot2 = shortFriction
            ? `⚡ ¿Mi punto ciego en ${shortFriction}?`
            : `⚡ ¿Cuál es mi mayor obstáculo hoy?`;
    } else if (language === 'Portuguese') {
        slot2 = shortFriction
            ? `⚡ Meu ponto ciego em ${shortFriction}?`
            : `⚡ Qual é meu maior obstáculo hoje?`;
    } else if (language === 'French') {
        slot2 = shortFriction
            ? `⚡ Mon angle mort face à ${shortFriction}?`
            : `⚡ Quel est mon angle mort aujourd'hui?`;
    } else if (language === 'German') {
        slot2 = shortFriction
            ? `⚡ Mein blinder Fleck bei ${shortFriction}?`
            : `⚡ Wo ist mein blinder Fleck heute?`;
    } else if (language === 'Russian') {
        slot2 = shortFriction
            ? `⚡ Моя уязвимость при ${shortFriction}?`
            : `⚡ Где моя главная уязвимость сегодня?`;
    } else if (language === 'Bulgarian') {
        slot2 = shortFriction
            ? `⚡ Слабото ми място при ${shortFriction}?`
            : `⚡ Къде е слабото ми място днес?`;
    } else {
        slot2 = shortFriction
            ? `⚡ Where is my blindspot in ${shortFriction}?`
            : `⚡ Where is my biggest blindspot today?`;
    }

    // Slot 3: Check-in memory chip or tarot fallback (under 50 chars, no "ruling", no text quote)
    const slot3 = hasRecentCheckIn
        ? getCheckInPromptChip(language, gender)
        : getTarotFallbackPromptChip(language, formattedCard);

    return [slot1, slot2, slot3];
}
