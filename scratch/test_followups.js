const fs = require('fs');

const content = fs.readFileSync('/Users/user/Dev/Nomrologia/numerologiaAI/src/utils/translations.ts', 'utf-8');

console.log('--- Checking translations.ts directly ---');

// Check English
if (!content.includes('scoreTierDeepResonance: "Deep Resonance"')) throw new Error('English scoreTierDeepResonance missing');
if (!content.includes('scoreTierGrowth: "Growth Dynamic"')) throw new Error('English scoreTierGrowth missing');

// Check Hebrew
if (!content.includes('scoreTierDeepResonance: "תהודה עמוקה"')) throw new Error('Hebrew scoreTierDeepResonance missing');
if (!content.includes('scoreTierGrowth_masc: "מרחב לצמיחה משותפת"')) throw new Error('Hebrew scoreTierGrowth_masc missing');
if (!content.includes('scoreTierGrowth_fem: "מרחב לצמיחה משותפת"')) throw new Error('Hebrew scoreTierGrowth_fem missing');
if (!content.includes('scoreExplainLowScoreFraming_masc')) throw new Error('Hebrew scoreExplainLowScoreFraming_masc missing');

// Check Arabic
if (!content.includes('scoreTierDeepResonance: "رنين عميق"')) throw new Error('Arabic scoreTierDeepResonance missing');
if (!content.includes('scoreTierGrowth_masc: "مسار للنمو المشترك"')) throw new Error('Arabic scoreTierGrowth_masc missing');
if (!content.includes('scoreTierGrowth_fem: "مسار للنمو المشترك"')) throw new Error('Arabic scoreTierGrowth_fem missing');
if (!content.includes('scoreExplainLowScoreFraming_masc')) throw new Error('Arabic scoreExplainLowScoreFraming_masc missing');

// Check French, German, Spanish, Portuguese, Russian, Bulgarian
const checks = [
    ['Spanish', 'scoreTierDeepResonance: "Resonancia Profunda"'],
    ['Portuguese', 'scoreTierDeepResonance: "Ressonância Profunda"'],
    ['French', 'scoreTierDeepResonance: "Résonance Profonde"'],
    ['German', 'scoreTierDeepResonance: "Tiefe Resonanz"'],
    ['Russian', 'scoreTierDeepResonance: "Глубокий резонанс"'],
    ['Bulgarian', 'scoreTierDeepResonance: "Дълбок резонанс"'],
];

for (const [lang, needle] of checks) {
    if (!content.includes(needle)) {
        throw new Error(`Missing ${needle} in ${lang}`);
    }
    console.log(`[${lang}] Verified: ${needle}`);
}

// Ensure no Soulmate remains in any tier labels
const soulmateMatches = content.match(/scoreTier[A-Za-z]+:\s*["'][^"']*Soulmate[^"']*["']/gi);
if (soulmateMatches) {
    throw new Error('Found Soulmate in tier value: ' + JSON.stringify(soulmateMatches));
}

console.log('✅ All translations, gender forms, and tier labels successfully verified!');
