const fs = require('fs');
const path = require('path');

// 1. Check pathTranslations.ts
const pathTranslationsContent = fs.readFileSync(
    path.join(__dirname, '../src/data/pathTranslations.ts'),
    'utf-8'
);

const languages = [
    'English', 'Spanish', 'Portuguese', 'French',
    'German', 'Russian', 'Arabic', 'Hebrew', 'Bulgarian'
];

console.log('--- 1. Testing pathNotification keys in all 9 languages ---');
const jsonMatch = pathTranslationsContent.match(/export const pathTranslations:[^=]*=\s*(\{[\s\S]*?\n\};)/);
let pathTranslations;
if (jsonMatch) {
    const objStr = jsonMatch[1].replace(/;\s*$/, '');
    pathTranslations = eval('(' + objStr + ')');
} else {
    throw new Error('Could not parse pathTranslations');
}

for (const lang of languages) {
    const langObj = pathTranslations[lang];
    if (!langObj) throw new Error(`Missing lang: ${lang}`);
    const keys = [
        'pathNotificationDay3Body',
        'pathNotificationDay3Body_w2',
        'pathNotificationDay3Body_w3',
        'pathNotificationWindow2',
        'pathNotificationWindow3',
        'pathNotificationDayPrefix',
        'pathNotificationTitle',
    ];
    for (const k of keys) {
        if (!langObj[k]) {
            console.error(`FAIL: Missing key ${k} in ${lang}`);
            process.exit(1);
        }
    }
}
console.log('PASS: All 9 languages have rolling window keys defined.');

// 2. Test getStr gender logic directly
function testGetStr(language, key, gender) {
    const lang = pathTranslations[language] ?? pathTranslations['English'];
    if (language === 'Hebrew' || language === 'Arabic') {
        const g = (gender || '').toLowerCase().trim();
        const suffix = g === 'male' ? '_masc' : g === 'female' ? '_fem' : '_neutral';
        if (lang && lang[key + suffix] !== undefined) {
            return lang[key + suffix];
        }
    }
    return (lang && lang[key]) ?? (pathTranslations['English'] && pathTranslations['English'][key]) ?? '';
}

console.log('\n--- 2. Testing Gender-Neutral Phrasing with Verbs (Hebrew & Arabic) ---');
const heDay3Neutral = testGetStr('Hebrew', 'pathNotificationDay3Body', 'neutral');
console.log(`Hebrew Day 3 Neutral: "${heDay3Neutral}"`);
if (heDay3Neutral !== "התובנה הראשונה נפתחת אחרי הצעד של היום") {
    console.error(`FAIL: Hebrew Day 3 Neutral mismatch! Found: "${heDay3Neutral}"`);
    process.exit(1);
}

const arDay3Neutral = testGetStr('Arabic', 'pathNotificationDay3Body', 'neutral');
console.log(`Arabic Day 3 Neutral: "${arDay3Neutral}"`);
if (arDay3Neutral !== "تُفتح الرؤية الأولى بعد إنجاز خطوة اليوم") {
    console.error(`FAIL: Arabic Day 3 Neutral mismatch! Found: "${arDay3Neutral}"`);
    process.exit(1);
}

const heDay30TitleNeutral = testGetStr('Hebrew', 'pathDay30ComparisonTitle', 'neutral');
console.log(`Hebrew Day 30 Title Neutral: "${heDay30TitleNeutral}"`);
const heDay30LabelNeutral = testGetStr('Hebrew', 'pathDay30Day30Label', 'neutral');
console.log(`Hebrew Day 30 Label Neutral: "${heDay30LabelNeutral}"`);

console.log('PASS: Gender-neutral phrasing verified.');

console.log('\n--- 3. Testing 3-Day Rolling Window Copy Variation ---');
function simulateRollingWindow(state, nowHour = 7, language = 'English', gender = 'neutral') {
    const SUBSCRIBER_JOURNEY_HOUR = 8;
    const todayKey = '2026-09-23';
    const isTodayCompleted = state.lastCompletedDateKey === todayKey;

    if (!state.isStarted || state.isCompleted) return [];

    let baseOffset = 0;
    const waitingDay = state.currentDay;

    if (isTodayCompleted) {
        baseOffset = 1;
    } else {
        if (nowHour < SUBSCRIBER_JOURNEY_HOUR) {
            baseOffset = 0;
        } else {
            baseOffset = 1;
        }
    }

    if (waitingDay > 30) return [];

    const window = [];
    const rawStepTitle = `Step Title for Day ${waitingDay}`;

    for (let i = 0; i < 3; i++) {
        const daysFromNow = baseOffset + i;
        let body = '';
        if (waitingDay === 3) {
            if (i === 0) body = testGetStr(language, 'pathNotificationDay3Body', gender);
            else if (i === 1) body = testGetStr(language, 'pathNotificationDay3Body_w2', gender);
            else body = testGetStr(language, 'pathNotificationDay3Body_w3', gender);
        } else {
            if (i === 0) body = rawStepTitle;
            else if (i === 1) body = testGetStr(language, 'pathNotificationWindow2', gender).replace('{{title}}', rawStepTitle);
            else body = testGetStr(language, 'pathNotificationWindow3', gender).replace('{{title}}', rawStepTitle);
        }
        window.push({
            index: i + 1,
            daysFromNow,
            body,
        });
    }
    return window;
}

// Test Day 1 Window (English)
const winDay1 = simulateRollingWindow({ isStarted: true, currentDay: 1, completedDays: [], lastCompletedDateKey: null }, 7, 'English');
console.log('Day 1 Rolling Window (English):');
winDay1.forEach(w => console.log(`  [Day +${w.daysFromNow}]: "${w.body}"`));
if (winDay1[0].body === winDay1[1].body || winDay1[1].body === winDay1[2].body) {
    throw new Error('Day 1 window copy repeats!');
}

// Test Day 3 Window (Hebrew Neutral)
const winDay3He = simulateRollingWindow({ isStarted: true, currentDay: 3, completedDays: [1, 2], lastCompletedDateKey: '2026-09-22' }, 7, 'Hebrew', 'neutral');
console.log('\nDay 3 Rolling Window (Hebrew Neutral):');
winDay3He.forEach(w => console.log(`  [Day +${w.daysFromNow}]: "${w.body}"`));
if (winDay3He[0].body === winDay3He[1].body || winDay3He[1].body === winDay3He[2].body) {
    throw new Error('Day 3 window copy repeats!');
}

console.log('\nAll tests PASSED successfully!');
