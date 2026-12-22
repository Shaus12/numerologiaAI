const fs = require('fs');
const path = require('path');

const targetPath = path.resolve(__dirname, '../src/utils/translations.ts');
let content = fs.readFileSync(targetPath, 'utf8');

const updates = {
    English: {
        calcStep2: "Decoding your Life Path & core numbers...",
        proDescription: "Your 30-day personal path, deep numerology compatibility, and personalized AI oracle insights.",
    },
    Hebrew: {
        calcStep2: "מפענח את שביל החיים ומספרי הליבה שלך...",
        proDescription: "המסלול האישי ל-30 יום, התאמה נומרולוגית עמוקה ותובנות אורקל בינה מלאכותית מותאמות אישית.",
    },
    Spanish: {
        calcStep2: "Decodificando tu Camino de Vida y números clave...",
        proDescription: "Tu camino personal de 30 días, compatibilidad numerológica profunda y respuestas del oráculo IA.",
    },
    Portuguese: {
        calcStep2: "Decodificando seu Caminho de Vida e números centrais...",
        proDescription: "Sua jornada pessoal de 30 dias, compatibilidade numerológica profunda e insights do oráculo IA.",
    },
    French: {
        calcStep2: "Décodage de votre Chemin de Vie et nombres clés...",
        proDescription: "Votre parcours personnel de 30 jours, compatibilité numérologique approfondie et insights d'oracle IA.",
    },
    German: {
        calcStep2: "Lebensweg & Kernzahlen decodieren...",
        proDescription: "Dein 30-Tage-Pfad, tiefe Numerologie-Kompatibilität und persönliche KI-Orakel-Einblicke.",
    },
    Russian: {
        calcStep2: "Расшифровка Жизненного пути и ключевых чисел...",
        proDescription: "Ваш 30-дневный личный путь, глубокая нумерологическая совместимость и ответы ИИ-оракула.",
    },
    Arabic: {
        calcStep2: "فك مسار الحياة وأرقامك الأساسية...",
        proDescription: "مسارك الشخصي لـ 30 يومًا، وتوافق علم الأرقام العميق، ورؤى الأوراكل الذكي المخصصة.",
    },
    Bulgarian: {
        calcStep2: "Декодиране на Жизнения път и основните ви числа...",
        proDescription: "Вашият 30-дневен личен път, дълбока нумерологична съвместимост и прозрения от AI оракул.",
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

    const startPattern = new RegExp(`(^|\\n)\\s*${lang}:\\s*\\{`, 'm');
    const match = startPattern.exec(content);
    if (!match) continue;

    const startIndex = match.index + match[0].length;
    const nextLang = languages[i + 1];
    let endIndex = content.length;
    if (nextLang) {
        const nextMatch = new RegExp(`(^|\\n)\\s*${nextLang}:\\s*\\{`, 'm').exec(content.slice(startIndex));
        if (nextMatch) endIndex = startIndex + nextMatch.index;
    } else {
        const lastBrace = content.lastIndexOf('};');
        if (lastBrace > startIndex) endIndex = lastBrace;
    }

    let langSlice = content.slice(startIndex, endIndex);

    for (const [key, val] of Object.entries(dict)) {
        const keyPattern = new RegExp(`([ \\t]*${key}\\s*:\\s*)(["'\`][\\s\\S]*?["'\`])(,)`, 'm');
        const escapedVal = JSON.stringify(val);
        if (keyPattern.test(langSlice)) {
            langSlice = langSlice.replace(keyPattern, `$1${escapedVal}$3`);
        }
    }

    content = content.slice(0, startIndex) + langSlice + content.slice(endIndex);
}

fs.writeFileSync(targetPath, content, 'utf8');
console.log('Successfully updated calcStep2 and proDescription!');
