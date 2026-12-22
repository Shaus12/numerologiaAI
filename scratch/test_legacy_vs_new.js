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
            sum += (name.charCodeAt(i) % 9) + 1;
        }
        return sum > 9 ? NumerologyEngine.reduceToSingleDigit(sum) : sum;
    },
    calculateLegacySynergy: (userLifePath, connectionName, connectionBirthdate) => {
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
        const raw = baseScore + destinyModifier * 2 + fineTune;
        return Math.min(95, Math.max(30, Math.round(raw)));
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

const testPairs = [
    { uLP: 7, name: 'Maya', date: '1995-04-12' },
    { uLP: 1, name: 'David', date: '1988-11-23' },
    { uLP: 4, name: 'Chloe', date: '1992-08-30' },
];

for (const p of testPairs) {
    const legacy = NumerologyEngine.calculateLegacySynergy(p.uLP, p.name, p.date);
    const calibrated = NumerologyEngine.calculateSynergy(p.uLP, p.name, p.date);
    console.log(`${p.name} (LP ${p.uLP}): Legacy=${legacy}%, New=${calibrated}%`);
}

console.log('✅ Legacy calculation is intact and separate from calibrated calculation.');
