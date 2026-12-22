const fs = require('fs');
const path = require('path');
const assert = require('assert');

// 1. Test aiPromptRules.ts
console.log('--- 1. Testing aiPromptRules.ts ---');
const promptRulesContent = fs.readFileSync(
    path.join(__dirname, '../src/services/aiPromptRules.ts'),
    'utf-8'
);

assert(promptRulesContent.includes("'the universe'"), 'Should contain "the universe"');
assert(promptRulesContent.includes("'manifest'"), 'Should contain "manifest"');
assert(promptRulesContent.includes('Never give medical, psychological, or financial advice'), 'Safety guardrail missing');
assert(promptRulesContent.includes("NEVER start each category with the seeker's zodiac sign"), 'Category variation rule missing');
assert(promptRulesContent.includes('buildPersonalDayMeaningRule'), 'buildPersonalDayMeaningRule missing');
assert(promptRulesContent.includes('PATH_STEP_COMPLEMENT_RULE'), 'PATH_STEP_COMPLEMENT_RULE missing');
assert(promptRulesContent.includes('getAppPersonalDayMeaning'), 'getAppPersonalDayMeaning missing');
assert(promptRulesContent.includes('NEVER substitute your own external numerology interpretation'), 'Strict rule missing');
assert(promptRulesContent.includes('The guidance MUST complement today\'s path step, NOT restate'), 'Complement rule missing');
console.log('PASS: aiPromptRules constants and rules validated.');

// 2. Test translations.ts
console.log('\n--- 2. Testing guidanceFocusPrefix in translations.ts ---');
const translationsContent = fs.readFileSync(
    path.join(__dirname, '../src/utils/translations.ts'),
    'utf-8'
);

const languages = ['English', 'Hebrew', 'Spanish', 'Portuguese', 'French', 'German', 'Russian', 'Arabic', 'Bulgarian'];

for (const lang of languages) {
    const langSectionRegex = new RegExp(`${lang}:\\s*\\{[\\s\\S]*?guidanceFocusPrefix:\\s*"([^"]+)"`);
    const match = translationsContent.match(langSectionRegex);
    assert(match, `Missing guidanceFocusPrefix in ${lang}`);
    const template = match[1];
    assert(template.includes('{{focus}}'), `Missing {{focus}} placeholder in ${lang}: ${template}`);
    console.log(`  ${lang}: ${template}`);
}

// Hebrew gendered variants
assert(translationsContent.includes('guidanceFocusPrefix_male: "ממוקד ב{{focus}}"'), 'Hebrew male missing');
assert(translationsContent.includes('guidanceFocusPrefix_female: "ממוקדת ב{{focus}}"'), 'Hebrew female missing');
assert(translationsContent.includes('guidanceFocusPrefix_neutral: "מיקוד: {{focus}}"'), 'Hebrew neutral missing');

// Arabic gendered variants
assert(translationsContent.includes('guidanceFocusPrefix_male: "مركّز على {{focus}}"'), 'Arabic male missing');
assert(translationsContent.includes('guidanceFocusPrefix_female: "مركّزة على {{focus}}"'), 'Arabic female missing');
assert(translationsContent.includes('guidanceFocusPrefix_neutral: "التركيز: {{focus}}"'), 'Arabic neutral missing');

console.log('PASS: All 9 languages and Hebrew/Arabic gender variants validated.');

// 3. Test ai.ts prompt rewrites
console.log('\n--- 3. Testing ai.ts prompt rewrites ---');
const aiContent = fs.readFileSync(
    path.join(__dirname, '../src/services/ai.ts'),
    'utf-8'
);

// Check getDailyActionGuide
assert(aiContent.includes('pathContext?: DailyGuidancePathContext;'), 'getDailyActionGuide must accept pathContext');
assert(aiContent.includes('dailyNumberMeaning?: string;'), 'getDailyActionGuide must accept dailyNumberMeaning');
assert(aiContent.includes('CATEGORY_VARIATION_RULE'), 'getDailyActionGuide must include CATEGORY_VARIATION_RULE');
assert(aiContent.includes('PATH_STEP_COMPLEMENT_RULE'), 'getDailyActionGuide must include PATH_STEP_COMPLEMENT_RULE');
assert(aiContent.includes('SHARED_SAFETY_AND_BANNED_RULES'), 'getDailyActionGuide must include SHARED_SAFETY_AND_BANNED_RULES');
assert(aiContent.includes('personalDayRule'), 'getDailyActionGuide must inject personalDayRule');
assert(aiContent.includes('Active 30-Day Path Focus:'), 'Must inject Active 30-Day Path Focus in prompt');
assert(aiContent.includes('The guidance MUST connect directly to what the seeker is working on in their path'), 'Must instruct model to connect to path');

// Check generateDailyMessage
assert(aiContent.includes('personalDailyNumberMeaning?: string;'), 'generateDailyMessage must accept personalDailyNumberMeaning');
assert(aiContent.includes('COMPLEMENT TODAY\'S PATH STEP: The message must complement today\'s path step, not restate it'), 'generateDailyMessage must complement path step');
assert(aiContent.includes('The message MUST connect to what the seeker is actively working on in their path'), 'generateDailyMessage must connect to path');

// Check Oracle
assert(aiContent.includes('dailyNumberMeaning?: string;'), 'Oracle must accept dailyNumberMeaning');
assert(aiContent.includes('dayMeaningRule'), 'Oracle must inject dayMeaningRule');

console.log('PASS: ai.ts prompts correctly restructured with all inputs and rules.');

// 4. Test pathPersonalizationStorage.ts shared constants usage and helper
console.log('\n--- 4. Testing pathPersonalizationStorage.ts ---');
const ppsContent = fs.readFileSync(
    path.join(__dirname, '../src/utils/pathPersonalizationStorage.ts'),
    'utf-8'
);

assert(ppsContent.includes('SHARED_SAFETY_AND_BANNED_RULES'), 'Must import SHARED_SAFETY_AND_BANNED_RULES');
assert(ppsContent.includes('buildPersonalDayMeaningRule'), 'Must import and use buildPersonalDayMeaningRule');
assert(ppsContent.includes('getDailyGuidancePathContext'), 'Must export getDailyGuidancePathContext');
assert(!ppsContent.includes('5. BANNED: Vague spiritual filler. Never use phrases like: "the universe"'), 'Old duplicated banned text should be replaced');

console.log('PASS: pathPersonalizationStorage.ts unifies shared rules and exports helper.');

// 5. Test HomeScreen.tsx usage
console.log('\n--- 5. Testing HomeScreen.tsx integration ---');
const homeContent = fs.readFileSync(
    path.join(__dirname, '../src/screens/main/HomeScreen.tsx'),
    'utf-8'
);

assert(homeContent.includes('getDailyGuidancePathContext'), 'HomeScreen must import getDailyGuidancePathContext');
assert(homeContent.includes('daily_action_guide_v4_'), 'HomeScreen must use v4 cache key');
assert(homeContent.includes('pathContext,'), 'HomeScreen must pass pathContext to getDailyActionGuide & generateDailyMessage');
assert(homeContent.includes('personalDailyNumberMeaning,'), 'HomeScreen must pass personalDailyNumberMeaning');
assert(homeContent.includes('focusAttributionPrefix'), 'HomeScreen must compute focusAttributionPrefix');
assert(!homeContent.includes("attributionPrefix={t('synthesizedFrom')}"), 'Synthesised from attribution prefix must be replaced');

console.log('PASS: HomeScreen.tsx correctly passes pathContext, personalDayMeaning, and focus-reflective attribution.');

// 6. Test OracleScreen.tsx usage
console.log('\n--- 6. Testing OracleScreen.tsx integration ---');
const oracleContent = fs.readFileSync(
    path.join(__dirname, '../src/screens/main/OracleScreen.tsx'),
    'utf-8'
);

assert(oracleContent.includes('getAppPersonalDayMeaning'), 'OracleScreen must import getAppPersonalDayMeaning');
assert(oracleContent.includes('dailyNumberMeaning: dailyMeaning'), 'OracleScreen must pass dailyNumberMeaning');

console.log('PASS: OracleScreen.tsx passes dailyNumberMeaning to AIService.generateOracleResponse.');

console.log('\nALL TESTS PASSED SUCCESSFULLY! 🎉');
