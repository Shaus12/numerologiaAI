const fs = require('fs');
const path = require('path');

const targetPath = path.resolve(__dirname, '../src/utils/translations.ts');
let content = fs.readFileSync(targetPath, 'utf8');

// The 9 languages and their new/updated strings
const updates = {
    English: {
        cosmicPreviewUnlockCta: "Start My 30-Day Path",
        paywallHybridFeatLove1: "30-day love path with daily steps & check-ins",
        paywallHybridFeatLove2: "The Oracle: Unlimited personalized guidance & answers",
        paywallHybridFeatLove3: "Monthly and yearly numerology forecasts",
        paywallHybridFeatCareer1: "30-day career path with daily steps & check-ins",
        paywallHybridFeatCareer2: "The Oracle: Unlimited personalized guidance & answers",
        paywallHybridFeatCareer3: "Monthly and yearly numerology forecasts",
        paywallHybridFeatGrowth1: "30-day personal growth path with daily steps & check-ins",
        paywallHybridFeatGrowth2: "The Oracle: Unlimited personalized guidance & answers",
        paywallHybridFeatGrowth3: "Monthly and yearly numerology forecasts",
        paywallHybridFeatWellness1: "30-day wellbeing path with daily steps & check-ins",
        paywallHybridFeatWellness2: "The Oracle: Unlimited personalized guidance & answers",
        paywallHybridFeatWellness3: "Monthly and yearly numerology forecasts",
        paywallHybridFeatDefault1: "30-day personal path with daily steps & check-ins",
        paywallHybridFeatDefault2: "The Oracle: Unlimited personalized guidance & answers",
        paywallHybridFeatDefault3: "Monthly and yearly numerology forecasts",
        paywallFeature2: "The Oracle: Unlimited guidance & daily check-ins",
        paywallHybridTimelineDay3: "Day 3 — Your first insight from your own check-ins",
        paywallPeriodMonth: "mo",
        paywallPeriodYear: "yr",
        paywallPostTrialPricing: "3 days free, then {{price}}/{{period}}",
        startStep1: "Start Step 1",
        step1CardHeading: "Your 30-Day Path Starts Now",
        step1StageLabel: "Stage 1: Clarity · Day 1",
    },
    Hebrew: {
        cosmicPreviewUnlockCta: "להתחיל את המסלול ל-30 יום",
        paywallHybridFeatLove1: "מסלול אהבה ל-30 יום עם צעדים וצ'ק-אינים יומיים",
        paywallHybridFeatLove2: "האורקל: הכוונה אישית ותשובות ללא הגבלה",
        paywallHybridFeatLove3: "תחזיות נומרולוגיות חודשיות ושנתיות",
        paywallHybridFeatCareer1: "מסלול קריירה ל-30 יום עם צעדים וצ'ק-אינים יומיים",
        paywallHybridFeatCareer2: "האורקל: הכוונה אישית ותשובות ללא הגבלה",
        paywallHybridFeatCareer3: "תחזיות נומרולוגיות חודשיות ושנתיות",
        paywallHybridFeatGrowth1: "מסלול צמיחה ל-30 יום עם צעדים וצ'ק-אינים יומיים",
        paywallHybridFeatGrowth2: "האורקל: הכוונה אישית ותשובות ללא הגבלה",
        paywallHybridFeatGrowth3: "תחזיות נומרולוגיות חודשיות ושנתיות",
        paywallHybridFeatWellness1: "מסלול רווחה ל-30 יום עם צעדים וצ'ק-אינים יומיים",
        paywallHybridFeatWellness2: "האורקל: הכוונה אישית ותשובות ללא הגבלה",
        paywallHybridFeatWellness3: "תחזיות נומרולוגיות חודשיות ושנתיות",
        paywallHybridFeatDefault1: "מסלול אישי ל-30 יום עם צעדים וצ'ק-אינים יומיים",
        paywallHybridFeatDefault2: "האורקל: הכוונה אישית ותשובות ללא הגבלה",
        paywallHybridFeatDefault3: "תחזיות נומרולוגיות חודשיות ושנתיות",
        paywallFeature2: "האורקל: הכוונה אישית וצ'ק-אינים יומיים",
        paywallHybridTimelineDay3: "יום 3 — התובנה הראשונה שלך מהצ'ק-אינים",
        paywallPeriodMonth: "חודש",
        paywallPeriodYear: "שנה",
        paywallPostTrialPricing: "3 ימים חינם, לאחר מכן {{price}}/{{period}}",
        startStep1: "להתחיל את צעד 1",
        step1CardHeading: "המסלול ל-30 יום מתחיל עכשיו",
        step1StageLabel: "שלב 1: בהירות · יום 1",
    },
    Spanish: {
        cosmicPreviewUnlockCta: "Comenzar mi camino de 30 días",
        paywallHybridFeatLove1: "Camino de amor de 30 días con pasos y check-ins diarios",
        paywallHybridFeatLove2: "El Oráculo: Guía personalizada y respuestas ilimitadas",
        paywallHybridFeatLove3: "Previsiones numerológicas mensuales y anuales",
        paywallHybridFeatCareer1: "Camino profesional de 30 días con pasos y check-ins diarios",
        paywallHybridFeatCareer2: "El Oráculo: Guía personalizada y respuestas ilimitadas",
        paywallHybridFeatCareer3: "Previsiones numerológicas mensuales y anuales",
        paywallHybridFeatGrowth1: "Camino de crecimiento de 30 días con pasos y check-ins diarios",
        paywallHybridFeatGrowth2: "El Oráculo: Guía personalizada y respuestas ilimitadas",
        paywallHybridFeatGrowth3: "Previsiones numerológicas mensuales y anuales",
        paywallHybridFeatWellness1: "Camino de bienestar de 30 días con pasos y check-ins diarios",
        paywallHybridFeatWellness2: "El Oráculo: Guía personalizada y respuestas ilimitadas",
        paywallHybridFeatWellness3: "Previsiones numerológicas mensuales y anuales",
        paywallHybridFeatDefault1: "Camino personal de 30 días con pasos y check-ins diarios",
        paywallHybridFeatDefault2: "El Oráculo: Guía personalizada y respuestas ilimitadas",
        paywallHybridFeatDefault3: "Previsiones numerológicas mensuales y anuales",
        paywallFeature2: "El Oráculo: Guía personalizada y check-ins diarios",
        paywallHybridTimelineDay3: "Día 3 — Tu primera reflexión a partir de tus check-ins",
        paywallPeriodMonth: "mes",
        paywallPeriodYear: "año",
        paywallPostTrialPricing: "3 días gratis, luego {{price}}/{{period}}",
        startStep1: "Comenzar el paso 1",
        step1CardHeading: "Tu camino de 30 días comienza ahora",
        step1StageLabel: "Etapa 1: Claridad · Día 1",
    },
    Portuguese: {
        cosmicPreviewUnlockCta: "Iniciar minha jornada de 30 dias",
        paywallHybridFeatLove1: "Jornada de amor de 30 dias com passos e check-ins diários",
        paywallHybridFeatLove2: "O Oráculo: Orientação personalizada e respostas ilimitadas",
        paywallHybridFeatLove3: "Previsões numerológicas mensais e anuais",
        paywallHybridFeatCareer1: "Jornada de carreira de 30 dias com passos e check-ins diários",
        paywallHybridFeatCareer2: "O Oráculo: Orientação personalizada e respostas ilimitadas",
        paywallHybridFeatCareer3: "Previsões numerológicas mensais e anuais",
        paywallHybridFeatGrowth1: "Jornada de evolução de 30 dias com passos e check-ins diários",
        paywallHybridFeatGrowth2: "O Oráculo: Orientação personalizada e respostas ilimitadas",
        paywallHybridFeatGrowth3: "Previsões numerológicas mensais e anuais",
        paywallHybridFeatWellness1: "Jornada de bem-estar de 30 dias com passos e check-ins diários",
        paywallHybridFeatWellness2: "O Oráculo: Orientação personalizada e respostas ilimitadas",
        paywallHybridFeatWellness3: "Previsões numerológicas mensais e anuais",
        paywallHybridFeatDefault1: "Jornada pessoal de 30 dias com passos e check-ins diários",
        paywallHybridFeatDefault2: "O Oráculo: Orientação personalizada e respostas ilimitadas",
        paywallHybridFeatDefault3: "Previsões numerológicas mensais e anuais",
        paywallFeature2: "O Oráculo: Orientação personalizada e check-ins diários",
        paywallHybridTimelineDay3: "Dia 3 — Seu primeiro insight com base nos seus check-ins",
        paywallPeriodMonth: "mês",
        paywallPeriodYear: "ano",
        paywallPostTrialPricing: "3 dias grátis, depois {{price}}/{{period}}",
        startStep1: "Iniciar o passo 1",
        step1CardHeading: "Sua jornada de 30 dias começa agora",
        step1StageLabel: "Fase 1: Clareza · Dia 1",
    },
    French: {
        cosmicPreviewUnlockCta: "Commencer mon parcours de 30 jours",
        paywallHybridFeatLove1: "Parcours d'amour de 30 jours avec étapes et bilans quotidiens",
        paywallHybridFeatLove2: "L'Oracle : Conseils personnalisés et réponses illimitées",
        paywallHybridFeatLove3: "Prévisions numérologiques mensuelles et annuelles",
        paywallHybridFeatCareer1: "Parcours carrière de 30 jours avec étapes et bilans quotidiens",
        paywallHybridFeatCareer2: "L'Oracle : Conseils personnalisés et réponses illimitées",
        paywallHybridFeatCareer3: "Prévisions numérologiques mensuelles et annuelles",
        paywallHybridFeatGrowth1: "Parcours d'évolution de 30 jours avec étapes et bilans quotidiens",
        paywallHybridFeatGrowth2: "L'Oracle : Conseils personnalisés et réponses illimitées",
        paywallHybridFeatGrowth3: "Prévisions numérologiques mensuelles et annuelles",
        paywallHybridFeatWellness1: "Parcours bien-être de 30 jours avec étapes et bilans quotidiens",
        paywallHybridFeatWellness2: "L'Oracle : Conseils personnalisés et réponses illimitées",
        paywallHybridFeatWellness3: "Prévisions numérologiques mensuelles et annuelles",
        paywallHybridFeatDefault1: "Parcours personnel de 30 jours avec étapes et bilans quotidiens",
        paywallHybridFeatDefault2: "L'Oracle : Conseils personnalisés et réponses illimitées",
        paywallHybridFeatDefault3: "Prévisions numérologiques mensuelles et annuelles",
        paywallFeature2: "L'Oracle : Conseils personnalisés et bilans quotidiens",
        paywallHybridTimelineDay3: "Jour 3 — Votre première prise de conscience issue de vos bilans",
        paywallPeriodMonth: "mois",
        paywallPeriodYear: "an",
        paywallPostTrialPricing: "3 jours gratuits, puis {{price}}/{{period}}",
        startStep1: "Commencer l'étape 1",
        step1CardHeading: "Votre parcours de 30 jours commence maintenant",
        step1StageLabel: "Étape 1 : Clarté · Jour 1",
    },
    German: {
        cosmicPreviewUnlockCta: "Meinen 30-Tage-Pfad starten",
        paywallHybridFeatLove1: "30-Tage-Liebespfad mit täglichen Schritten & Check-ins",
        paywallHybridFeatLove2: "Das Orakel: Unbegrenzte persönliche Führung & Antworten",
        paywallHybridFeatLove3: "Monatliche und jährliche Numerologie-Prognosen",
        paywallHybridFeatCareer1: "30-Tage-Karrierepfad mit täglichen Schritten & Check-ins",
        paywallHybridFeatCareer2: "Das Orakel: Unbegrenzte persönliche Führung & Antworten",
        paywallHybridFeatCareer3: "Monatliche und jährliche Numerologie-Prognosen",
        paywallHybridFeatGrowth1: "30-Tage-Wachstumspfad mit täglichen Schritten & Check-ins",
        paywallHybridFeatGrowth2: "Das Orakel: Unbegrenzte persönliche Führung & Antworten",
        paywallHybridFeatGrowth3: "Monatliche und jährliche Numerologie-Prognosen",
        paywallHybridFeatWellness1: "30-Tage-Wohlfühlpfad mit täglichen Schritten & Check-ins",
        paywallHybridFeatWellness2: "Das Orakel: Unbegrenzte persönliche Führung & Antworten",
        paywallHybridFeatWellness3: "Monatliche und jährliche Numerologie-Prognosen",
        paywallHybridFeatDefault1: "30-Tage-Pfad mit täglichen Schritten & Check-ins",
        paywallHybridFeatDefault2: "Das Orakel: Unbegrenzte persönliche Führung & Antworten",
        paywallHybridFeatDefault3: "Monatliche und jährliche Numerologie-Prognosen",
        paywallFeature2: "Das Orakel: Persönliche Führung und tägliche Check-ins",
        paywallHybridTimelineDay3: "Tag 3 — Deine erste Erkenntnis aus deinen eigenen Check-ins",
        paywallPeriodMonth: "Mon.",
        paywallPeriodYear: "Jahr",
        paywallPostTrialPricing: "3 Tage kostenlos, danach {{price}}/{{period}}",
        startStep1: "Schritt 1 starten",
        step1CardHeading: "Dein 30-Tage-Pfad beginnt jetzt",
        step1StageLabel: "Phase 1: Klarheit · Tag 1",
    },
    Russian: {
        cosmicPreviewUnlockCta: "Начать мой 30-дневный путь",
        paywallHybridFeatLove1: "30-дневный путь любви с ежедневными шагами и чек-инами",
        paywallHybridFeatLove2: "Оракул: Безлимитные персональные ответы и наставления",
        paywallHybridFeatLove3: "Ежемесячные и ежегодные нумерологические прогнозы",
        paywallHybridFeatCareer1: "30-дневный путь карьеры с ежедневными шагами и чек-инами",
        paywallHybridFeatCareer2: "Оракул: Безлимитные персональные ответы и наставления",
        paywallHybridFeatCareer3: "Ежемесячные и ежегодные нумерологические прогнозы",
        paywallHybridFeatGrowth1: "30-дневный путь роста с ежедневными шагами и чек-инами",
        paywallHybridFeatGrowth2: "Оракул: Безлимитные персональные ответы и наставления",
        paywallHybridFeatGrowth3: "Ежемесячные и ежегодные нумерологические прогнозы",
        paywallHybridFeatWellness1: "30-дневный путь здоровья с ежедневными шагами и чек-инами",
        paywallHybridFeatWellness2: "Оракул: Безлимитные персональные ответы и наставления",
        paywallHybridFeatWellness3: "Ежемесячные и ежегодные нумерологические прогнозы",
        paywallHybridFeatDefault1: "30-дневный личный путь с ежедневными шагами и чек-инами",
        paywallHybridFeatDefault2: "Оракул: Безлимитные персональные ответы и наставления",
        paywallHybridFeatDefault3: "Ежемесячные и ежегодные нумерологические прогнозы",
        paywallFeature2: "Оракул: Персональные ответы и ежедневные чек-ины",
        paywallHybridTimelineDay3: "День 3 — Ваше первое озарение из собственных чек-инов",
        paywallPeriodMonth: "мес",
        paywallPeriodYear: "год",
        paywallPostTrialPricing: "3 дня бесплатно, затем {{price}}/{{period}}",
        startStep1: "Начать шаг 1",
        step1CardHeading: "Ваш 30-дневный путь начинается сейчас",
        step1StageLabel: "Этап 1: Ясность · День 1",
    },
    Arabic: {
        cosmicPreviewUnlockCta: "ابدأ مساري لـ 30 يومًا",
        paywallHybridFeatLove1: "مسار حب لـ 30 يومًا مع خطوات ومتابعات يومية",
        paywallHybridFeatLove2: "الأوراكل: إرشادات شخصية وإجابات غير محدودة",
        paywallHybridFeatLove3: "توقعات علم الأرقام الشهرية والسنوية",
        paywallHybridFeatCareer1: "مسار مهني لـ 30 يومًا مع خطوات ومتابعات يومية",
        paywallHybridFeatCareer2: "الأوراكل: إرشادات شخصية وإجابات غير محدودة",
        paywallHybridFeatCareer3: "توقعات علم الأرقام الشهرية والسنوية",
        paywallHybridFeatGrowth1: "مسار نمו شخصي لـ 30 يومًا مع خطوات ومتابعات يومية",
        paywallHybridFeatGrowth2: "الأوراكل: إرشادات شخصية وإجابات غير محدودة",
        paywallHybridFeatGrowth3: "توقعات علم الأرقام الشهرية والسنوية",
        paywallHybridFeatWellness1: "مسار عافية لـ 30 يومًا مع خطوات ومتابعات يومية",
        paywallHybridFeatWellness2: "الأوراكل: إرشادات شخصية وإجابات غير محدودة",
        paywallHybridFeatWellness3: "توقعات علم الأرقام الشهرية والسنوية",
        paywallHybridFeatDefault1: "مسار شخصي لـ 30 يومًا مع خطوات ومتابعات يومية",
        paywallHybridFeatDefault2: "الأوراكل: إرشادات شخصية وإجابات غير محدودة",
        paywallHybridFeatDefault3: "توقعات علم الأرقام الشهرية والسنوية",
        paywallFeature2: "الأوراكل: إرشادات شخصية ومتابعات يومية",
        paywallHybridTimelineDay3: "اليوم 3 — أول رؤية مستخلصة من متابعاتك",
        paywallPeriodMonth: "شهر",
        paywallPeriodYear: "سنة",
        paywallPostTrialPricing: "3 أيام مجانًا، ثم {{price}}/{{period}}",
        startStep1: "ابدأ الخطوة 1",
        step1CardHeading: "مسارك لـ 30 يومًا يبدأ الآن",
        step1StageLabel: "المرحلة 1: الوضوح · اليوم 1",
    },
    Bulgarian: {
        cosmicPreviewUnlockCta: "Започни моя 30-дневен път",
        paywallHybridFeatLove1: "30-дневен път на любовта с ежедневни стъпки и чекирания",
        paywallHybridFeatLove2: "Оракулът: Неограничени персонални насоки и отговори",
        paywallHybridFeatLove3: "Месечни и годишни нумерологични прогнози",
        paywallHybridFeatCareer1: "30-дневен път в кариерата с ежедневни стъпки и чекирания",
        paywallHybridFeatCareer2: "Оракулът: Неограничени персонални насоки и отговори",
        paywallHybridFeatCareer3: "Месечни и годишни нумерологични прогнози",
        paywallHybridFeatGrowth1: "30-дневен път на израстване с ежедневни стъпки и чекирания",
        paywallHybridFeatGrowth2: "Оракулът: Неограничени персонални насоки и отговори",
        paywallHybridFeatGrowth3: "Месечни и годишни нумерологични прогнози",
        paywallHybridFeatWellness1: "30-дневен път на благополучие с ежедневни стъпки и чекирания",
        paywallHybridFeatWellness2: "Оракулът: Неограничени персонални насоки и отговори",
        paywallHybridFeatWellness3: "Месечни и годишни нумерологични прогнози",
        paywallHybridFeatDefault1: "30-дневен личен път с ежедневни стъпки и чекирания",
        paywallHybridFeatDefault2: "Оракулът: Неограничени персонални насоки и отговори",
        paywallHybridFeatDefault3: "Месечни и годишни нумерологични прогнози",
        paywallFeature2: "Оракулът: Персонални насоки и ежедневни чекирания",
        paywallHybridTimelineDay3: "Ден 3 — Първото ви прозрение от вашите чекирания",
        paywallPeriodMonth: "мес.",
        paywallPeriodYear: "год.",
        paywallPostTrialPricing: "3 дни безплатно, след това {{price}}/{{period}}",
        startStep1: "Започни стъпка 1",
        step1CardHeading: "Вашият 30-дневен път започва сега",
        step1StageLabel: "Етап 1: Яснота · Ден 1",
    },
};

const languages = [
    'English', 'Hebrew', 'Spanish', 'Portuguese',
    'French', 'German', 'Russian', 'Arabic', 'Bulgarian'
];

for (let i = 0; i < languages.length; i++) {
    const lang = languages[i];
    const dict = updates[lang];
    if (!dict) continue;

    // Find section for this language: e.g. "English: {" or "Hebrew: {"
    const startPattern = new RegExp(`(^|\\n)\\s*${lang}:\\s*\\{`, 'm');
    const match = startPattern.exec(content);
    if (!match) {
        console.error(`Could not find dictionary for ${lang}`);
        continue;
    }
    const startIndex = match.index + match[0].length;
    // Find next language or end of object
    const nextLang = languages[i + 1];
    let endIndex = content.length;
    if (nextLang) {
        const nextMatch = new RegExp(`(^|\\n)\\s*${nextLang}:\\s*\\{`, 'm').exec(content.slice(startIndex));
        if (nextMatch) {
            endIndex = startIndex + nextMatch.index;
        }
    } else {
        const lastBrace = content.lastIndexOf('};');
        if (lastBrace > startIndex) endIndex = lastBrace;
    }

    let langSlice = content.slice(startIndex, endIndex);

    // Update existing keys or add new keys
    for (const [key, val] of Object.entries(dict)) {
        const keyPattern = new RegExp(`([ \\t]*${key}\\s*:\\s*)(["'\`][\\s\\S]*?["'\`])(,)`, 'm');
        const escapedVal = JSON.stringify(val);
        if (keyPattern.test(langSlice)) {
            langSlice = langSlice.replace(keyPattern, `$1${escapedVal}$3`);
        } else {
            // Append right before the end of the language dictionary block (before the trailing "}")
            const closeBraceIndex = langSlice.lastIndexOf('}');
            if (closeBraceIndex !== -1) {
                const insertion = `        ${key}: ${escapedVal},\n    `;
                langSlice = langSlice.slice(0, closeBraceIndex) + insertion + langSlice.slice(closeBraceIndex);
            }
        }
    }

    content = content.slice(0, startIndex) + langSlice + content.slice(endIndex);
}

fs.writeFileSync(targetPath, content, 'utf8');
console.log('Successfully updated translations across all 9 languages!');
