const fs = require('fs');
const path = require('path');

const content = fs.readFileSync(path.resolve(__dirname, '../src/utils/translations.ts'), 'utf-8');

const languages = [
    'English', 'Hebrew', 'Spanish', 'Portuguese',
    'French', 'German', 'Russian', 'Arabic', 'Bulgarian'
];

const requiredKeys = [
    'cosmicPreviewUnlockCta',
    'paywallHybridFeatLove1', 'paywallHybridFeatLove2', 'paywallHybridFeatLove3',
    'paywallHybridFeatCareer1', 'paywallHybridFeatCareer2', 'paywallHybridFeatCareer3',
    'paywallHybridFeatGrowth1', 'paywallHybridFeatGrowth2', 'paywallHybridFeatGrowth3',
    'paywallHybridFeatWellness1', 'paywallHybridFeatWellness2', 'paywallHybridFeatWellness3',
    'paywallHybridFeatDefault1', 'paywallHybridFeatDefault2', 'paywallHybridFeatDefault3',
    'paywallHybridTimelineToday', 'paywallHybridTimelineDay2', 'paywallHybridTimelineDay3',
    'paywallPeriodMonth', 'paywallPeriodYear', 'paywallPostTrialPricing',
    'startStep1', 'step1StageLabel'
];

let allPassed = true;

for (let i = 0; i < languages.length; i++) {
    const lang = languages[i];
    const startPattern = new RegExp(`(^|\\n)\\s*${lang}:\\s*\\{`, 'm');
    const match = startPattern.exec(content);
    if (!match) {
        console.error(`Could not find language: ${lang}`);
        allPassed = false;
        continue;
    }
    const startIndex = match.index + match[0].length;
    const nextLang = languages[i + 1];
    let endIndex = content.length;
    if (nextLang) {
        const nextMatch = new RegExp(`(^|\\n)\\s*${nextLang}:\\s*\\{`, 'm').exec(content.slice(startIndex));
        if (nextMatch) endIndex = startIndex + nextMatch.index;
    }

    const langSlice = content.slice(startIndex, endIndex);

    for (const key of requiredKeys) {
        const keyPattern = new RegExp(`${key}\\s*:`, 'm');
        if (!keyPattern.test(langSlice)) {
            console.error(`[${lang}] Missing key: ${key}`);
            allPassed = false;
        }
    }

    if (langSlice.toLowerCase().includes('synastry') || langSlice.includes('סינאסטריה')) {
        console.error(`[${lang}] Still contains synastry!`);
        allPassed = false;
    }
}

// Check that no "birth chart" exists in user facing strings in translations
if (content.toLowerCase().includes('birth chart')) {
    console.error('translations.ts still contains "birth chart"');
    allPassed = false;
}

if (allPassed) {
    console.log('✅ All 9 languages verified: paywall features, timeline (Day 1/2/3), StoreKit price suffix, post-trial pricing, and Step 1 card!');
} else {
    console.error('❌ Verification failed');
    process.exit(1);
}
