const fs = require('fs');

// Simple test running numerology engine logic
const NumerologyEngine = {
    reduceToSingleDigit: (num) => {
        if (!num || num <= 0) return 1;
        const sum = String(num).split('').reduce((acc, d) => acc + parseInt(d, 10), 0);
        return sum > 9 ? NumerologyEngine.reduceToSingleDigit(sum) : sum;
    },
    calculateLifePath: (birthdate) => {
        const s = String(birthdate).trim();
        const match = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
        const parts = match ? [parseInt(match[1]), parseInt(match[2]), parseInt(match[3])] : [1990, 1, 1];
        const sumDigits = (n) => {
            let sum = String(n).split('').reduce((acc, d) => acc + parseInt(d), 0);
            return sum > 9 && sum !== 11 && sum !== 22 && sum !== 33 ? sumDigits(sum) : sum;
        };
        return sumDigits(sumDigits(parts[0]) + sumDigits(parts[1]) + sumDigits(parts[2]));
    },
    calculateDestiny: (name) => {
        let sum = 0;
        for (let i = 0; i < name.length; i++) {
            sum += name.charCodeAt(i) % 9 + 1;
        }
        return sum > 9 ? NumerologyEngine.reduceToSingleDigit(sum) : sum;
    },
    getDateEnergy: (date) => {
        const d = date.getDate();
        const m = date.getMonth() + 1;
        const y = date.getFullYear();
        return NumerologyEngine.reduceToSingleDigit(d + m + y);
    },
    calculateSynergy: (userLifePath, connectionName, connectionBirthdate) => {
        const SCORE_TABLE = {
            1: { 1: 65, 2: 45, 3: 75, 4: 40, 5: 90, 6: 50, 7: 88, 8: 80, 9: 55 },
            2: { 1: 45, 2: 72, 3: 60, 4: 88, 5: 42, 6: 90, 7: 50, 8: 85, 9: 65 },
            3: { 1: 75, 2: 60, 3: 68, 4: 38, 5: 80, 6: 88, 7: 55, 8: 42, 9: 90 },
            4: { 1: 40, 2: 88, 3: 38, 4: 75, 5: 35, 6: 80, 7: 60, 8: 90, 9: 45 },
            5: { 1: 90, 2: 42, 3: 80, 4: 35, 5: 65, 6: 45, 7: 88, 8: 50, 9: 72 },
            6: { 1: 50, 2: 90, 3: 88, 4: 80, 5: 45, 6: 70, 7: 40, 8: 60, 9: 85 },
            7: { 1: 88, 2: 50, 3: 55, 4: 60, 5: 88, 6: 40, 7: 75, 8: 38, 9: 80 },
            8: { 1: 80, 2: 85, 3: 42, 4: 90, 5: 50, 6: 60, 7: 38, 8: 68, 9: 45 },
            9: { 1: 55, 2: 65, 3: 90, 4: 45, 5: 72, 6: 85, 7: 80, 8: 45, 9: 70 },
        };
        const connLifePath = NumerologyEngine.reduceToSingleDigit(NumerologyEngine.calculateLifePath(connectionBirthdate));
        const uLP = NumerologyEngine.reduceToSingleDigit(userLifePath || 1);
        const baseScore = SCORE_TABLE[uLP]?.[connLifePath] ?? 55;
        const connDestiny = NumerologyEngine.reduceToSingleDigit(NumerologyEngine.calculateDestiny(connectionName));
        const destinyModifier = ((uLP + connDestiny) % 5) - 2;
        let h = 0;
        const seed = `${connectionName}:${connectionBirthdate}:${uLP}`;
        for (let i = 0; i < seed.length; i++) {
            h = (Math.imul(31, h) + seed.charCodeAt(i)) | 0;
        }
        const fineTune = (Math.abs(h) % 15) - 7;
        const raw = baseScore + destinyModifier * 2.5 + fineTune * 1.1;
        return Math.min(98, Math.max(25, Math.round(raw)));
    }
};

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

console.log('--- Calibrated Synergy Score Distribution (10,000 samples) ---');
console.log(`Min: ${minScore}%, Max: ${maxScore}%`);
console.log(`>= 85%: ${(countAbove85 / 100).toFixed(1)}%`);
console.log(`70-84%: ${(countBetween70And84 / 100).toFixed(1)}%`);
console.log(`50-69%: ${(countBetween50And69 / 100).toFixed(1)}%`);
console.log(`< 50%: ${(countBelow50 / 100).toFixed(1)}%`);

if (countAbove85 / 100 > 35) {
    throw new Error('Distribution too bunched at top!');
}

console.log('✅ Spread is beautifully distributed!');
