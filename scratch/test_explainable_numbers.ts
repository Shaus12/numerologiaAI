import { NumerologyEngine } from '../src/utils/numerology';
import { translations } from '../src/utils/translations';

console.log('--- Testing NumerologyEngine Breakdown Methods ---');

const languages = ['English', 'Hebrew', 'Spanish', 'Portuguese', 'French', 'German', 'Russian', 'Arabic', 'Bulgarian'] as const;

for (const lang of languages) {
    const t = (k: string) => (translations[lang] as any)?.[k] || (translations['English'] as any)?.[k] || k;

    // 1. Harmony Breakdown
    const harmony = NumerologyEngine.getHarmonyScoreBreakdown(7, 3, t);
    if (!harmony.explanation || !harmony.tierLabel || harmony.score === undefined) {
        throw new Error(`Harmony breakdown failed for language ${lang}`);
    }

    // 2. Synergy Breakdown
    const synergy = NumerologyEngine.getSynergyBreakdown(1, 'Alex', '1992-05-15', t);
    if (!synergy.explanation || !synergy.tierLabel || synergy.score === undefined) {
        throw new Error(`Synergy breakdown failed for language ${lang}`);
    }

    // 3. Daily Energy Breakdown
    const energy = NumerologyEngine.getDailyEnergyBreakdown(7, 5, new Date(), 82, t);
    if (!energy.explanation || !energy.tierLabel || energy.score !== 82) {
        throw new Error(`Daily energy breakdown failed for language ${lang}`);
    }
}

console.log('✅ All 9 languages tested successfully for Harmony, Synergy, and Daily Energy breakdowns!');

// Test synergy distribution across 10,000 random pairs to ensure widened spread
let countAbove85 = 0;
let countBetween70And84 = 0;
let countBetween50And69 = 0;
let countBelow50 = 0;
let minScore = 100;
let maxScore = 0;

for (let i = 0; i < 10000; i++) {
    const userLp = (i % 9) + 1;
    const names = ['Sarah', 'David', 'Michael', 'Emma', 'Daniel', 'Noa', 'Liam', 'Maya', 'Adam'];
    const connName = names[i % names.length];
    const year = 1970 + (i % 40);
    const month = String((i % 12) + 1).padStart(2, '0');
    const day = String((i % 28) + 1).padStart(2, '0');
    const birthdate = `${year}-${month}-${day}`;

    const score = NumerologyEngine.calculateSynergy(userLp, connName, birthdate);
    if (score < minScore) minScore = score;
    if (score > maxScore) maxScore = score;

    if (score >= 85) countAbove85++;
    else if (score >= 70) countBetween70And84++;
    else if (score >= 50) countBetween50And69++;
    else countBelow50++;
}

console.log('--- Synergy Score Distribution (10,000 samples) ---');
console.log(`Min: ${minScore}%, Max: ${maxScore}%`);
console.log(`>= 85%: ${(countAbove85 / 100).toFixed(1)}%`);
console.log(`70-84%: ${(countBetween70And84 / 100).toFixed(1)}%`);
console.log(`50-69%: ${(countBetween50And69 / 100).toFixed(1)}%`);
console.log(`< 50%: ${(countBelow50 / 100).toFixed(1)}%`);

if (countAbove85 / 100 > 50) {
    throw new Error('Distribution too bunched at top!');
}

console.log('✅ Spread is healthy and well-distributed!');
