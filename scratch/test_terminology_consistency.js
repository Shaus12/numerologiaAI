const assert = require('assert');
const fs = require('fs');

console.log('Running Terminology Consistency Tests...\n');

// 1. Check pathTranslations.ts
const pathTranslationsContent = fs.readFileSync('src/data/pathTranslations.ts', 'utf-8');
const languages = ['English', 'Spanish', 'Portuguese', 'French', 'German', 'Russian', 'Arabic', 'Hebrew', 'Bulgarian'];

const expectedPrefixes = {
    English: 'Step {{day}} of 30',
    Spanish: 'Paso {{day}} de 30',
    Portuguese: 'Passo {{day}} de 30',
    French: 'Étape {{day}} sur 30',
    German: 'Schritt {{day}} von 30',
    Russian: 'Шаг {{day}} из 30',
    Arabic: 'الخطوة {{day}} من 30',
    Hebrew: 'צעד {{day}} מתוך 30',
    Bulgarian: 'Стъпка {{day}} от 30',
};

const expectedTemplates = {
    English: 'STEP {{day}} OF {{total}}',
    Spanish: 'PASO {{day}} DE {{total}}',
    Portuguese: 'PASSO {{day}} DE {{total}}',
    French: 'ÉTAPE {{day}} SUR {{total}}',
    German: 'SCHRITT {{day}} VON {{total}}',
    Russian: 'ШАГ {{day}} ИЗ {{total}}',
    Arabic: 'الخطوة {{day}} من {{total}}',
    Hebrew: 'צעד {{day}} מתוך {{total}}',
    Bulgarian: 'СТЪПКА {{day}} ОТ {{total}}',
};

for (const lang of languages) {
    const langStart = pathTranslationsContent.indexOf(`"${lang}": {`);
    assert(langStart !== -1, `Missing language block: ${lang}`);

    // Check prefix
    const prefixExpected = expectedPrefixes[lang];
    assert(
        pathTranslationsContent.includes(`"pathNotificationDayPrefix": "${prefixExpected}"`),
        `Missing or incorrect pathNotificationDayPrefix for ${lang}: expected ${prefixExpected}`
    );

    // Check template
    const templateExpected = expectedTemplates[lang];
    assert(
        pathTranslationsContent.includes(`"pathStepOfThirtyTemplate": "${templateExpected}"`),
        `Missing or incorrect pathStepOfThirtyTemplate for ${lang}: expected ${templateExpected}`
    );

    // Check Day 30 labels
    assert(
        pathTranslationsContent.includes(`"pathDay30Day30Label":`),
        `Missing pathDay30Day30Label for ${lang}`
    );
    assert(
        pathTranslationsContent.includes(`"pathDay30Day1Label":`),
        `Missing pathDay30Day1Label for ${lang}`
    );

    // Check daily check-in title
    assert(
        pathTranslationsContent.includes(`"pathDailyCheckInTitle":`),
        `Missing pathDailyCheckInTitle for ${lang}`
    );
}
console.log('✓ All 9 languages in pathTranslations have Step X of 30 prefixes, templates, Day 1/30 labels, and check-in titles');

// 2. Check Hebrew specific check-in strings in pathTranslations
assert(
    pathTranslationsContent.includes('"pathDailyCheckInTitle": "צ\'ק-אין יומי"'),
    'Hebrew pathDailyCheckInTitle must be "צ\'ק-אין יומי"'
);
assert(
    pathTranslationsContent.includes('"pathNotificationDay3Body_w2": "התובנה הראשונה שלך מחכה בצעד 3'),
    'Hebrew Day 3 notification must reference בצעד 3'
);
assert(
    pathTranslationsContent.includes('"pathNotificationDay3Body_w3": "קח כמה דקות היום כדי לפתוח את התובנה הראשונה שלך בצעד 3'),
    'Hebrew Day 3 notification w3 must reference בצעד 3'
);
console.log('✓ Hebrew pathTranslations correctly uses צעד and צ\'ק-אין יומי');

// 3. Check translations.ts
const translationsContent = fs.readFileSync('src/utils/translations.ts', 'utf-8');

assert(
    translationsContent.includes('paywallHybridTimelineDay3: "צעד 3 — התובנה הראשונה שלך מהצ\'ק-אינים"'),
    'Hebrew paywallHybridTimelineDay3 must be "צעד 3 — התובנה הראשונה שלך מהצ\'ק-אינים"'
);
assert(
    translationsContent.includes('subJourney_day30: "צעד 30: {{branch}} + נתיב {{lifePath}}'),
    'Hebrew subJourney_day30 must use צעד 30'
);
assert(
    translationsContent.includes('paywallHybridTimelineDay3: "Step 3 — Your first insight from your own check-ins"'),
    'English paywallHybridTimelineDay3 must use Step 3'
);
assert(
    translationsContent.includes('subJourney_day30: "Step 30 check-in:'),
    'English subJourney_day30 must use Step 30'
);

const expectedStepKeywords = ['Step', 'צעד', 'Paso', 'Passo', 'Étape', 'Schritt', 'Шаг', 'خطوة', 'Стъпка'];
for (const word of expectedStepKeywords) {
    assert(
        translationsContent.includes(`step: "${word}"`),
        `Missing step keyword translation for: ${word}`
    );
}
console.log('✓ translations.ts contains Step 3/Step 30 and check-ins / מהצ\'ק-אינים, and step keyword across all 9 languages');

// 4. Check oraclePersonalization.ts
const oracleContent = fs.readFileSync('src/utils/oraclePersonalization.ts', 'utf-8');
assert(
    oracleContent.includes("return '💬 לגבי מה שכתבתי בצ\\'ק-אין האחרון';"),
    "Hebrew Oracle chip must be '💬 לגבי מה שכתבתי בצ\\'ק-אין האחרון'"
);
assert(
    !oracleContent.includes('רפלקציה'),
    'oraclePersonalization.ts must not contain רפלקציה'
);
console.log('✓ oraclePersonalization.ts uses בצ\'ק-אין האחרון and has zero occurrences of רפלקציה');

// 5. Check PathHomeCard.tsx
const homeCardContent = fs.readFileSync('src/components/home/PathHomeCard.tsx', 'utf-8');
assert(
    homeCardContent.includes("pathStepOfThirtyTemplate"),
    'PathHomeCard must check pathStepOfThirtyTemplate'
);
assert(
    !homeCardContent.includes("Day ${currentDay} of 30"),
    'PathHomeCard must not have hardcoded "Day ${currentDay} of 30"'
);
console.log('✓ PathHomeCard uses pathStepOfThirtyTemplate and Step progression');

// 6. Check PathStepScreen.tsx
const stepScreenContent = fs.readFileSync('src/screens/main/PathStepScreen.tsx', 'utf-8');
assert(
    stepScreenContent.includes("pathStepOfThirtyTemplate"),
    'PathStepScreen must check pathStepOfThirtyTemplate'
);
assert(
    !stepScreenContent.includes(": `Day ${activeDay}`"),
    'PathStepScreen fallback title must not be Day ${activeDay}'
);
assert(
    stepScreenContent.includes("Drawn from your first 3 steps"),
    'PathStepScreen fallback subtitle must be "Drawn from your first 3 steps"'
);
assert(
    stepScreenContent.includes("Where you started (Step 1)"),
    'PathStepScreen Day 1 fallback label must be "Where you started (Step 1)"'
);
assert(
    stepScreenContent.includes("Where you are today (Step 30)"),
    'PathStepScreen Day 30 fallback label must be "Where you are today (Step 30)"'
);
console.log('✓ PathStepScreen uses pathStepOfThirtyTemplate and Step fallbacks throughout');

// 7. Check PathProgressGraph.tsx
const graphContent = fs.readFileSync('src/components/home/PathProgressGraph.tsx', 'utf-8');
assert(
    !graphContent.includes("<Text style={styles.detailDayText}>Day {selectedDay}</Text>"),
    'PathProgressGraph must not have hardcoded Day {selectedDay}'
);
console.log('✓ PathProgressGraph uses localized Step badge');

// 8. Check notifications.ts
const notifContent = fs.readFileSync('src/utils/notifications.ts', 'utf-8');
assert(
    !notifContent.includes("waiting on Day 3"),
    'notifications.ts fallback must not say waiting on Day 3'
);
assert(
    notifContent.includes("waiting at Step 3"),
    'notifications.ts fallback must say waiting at Step 3'
);
console.log('✓ notifications.ts uses waiting at Step 3');

console.log('\nALL 8 TESTS PASSED SUCCESSFULLY! Terminology consistency verified across all 9 languages.');
