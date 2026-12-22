function reduceToSingleDigit(num) {
    if (!Number.isFinite(num) || num <= 0) return 0;
    let n = Math.floor(num);
    while (n > 9) {
        let sum = 0;
        while (n > 0) {
            sum += n % 10;
            n = Math.floor(n / 10);
        }
        n = sum;
    }
    return n;
}

function calculateLifePath(birthdate) {
    if (!birthdate) return 1;
    const clean = birthdate.replace(/\D/g, '');
    const sum = clean.split('').reduce((acc, digit) => acc + parseInt(digit, 10), 0);
    return reduceToSingleDigit(sum);
}

const letterMap = {
    A: 1, B: 2, C: 3, D: 4, E: 5, F: 6, G: 7, H: 8, I: 9,
    J: 1, K: 2, L: 3, M: 4, N: 5, O: 6, P: 7, Q: 8, R: 9,
    S: 1, T: 2, U: 3, V: 4, W: 5, X: 6, Y: 7, Z: 8,
};

function calculateDestiny(name) {
    if (!name) return 1;
    const upper = name.toUpperCase().replace(/[^A-Z]/g, '');
    let sum = 0;
    for (const char of upper) {
        if (letterMap[char]) sum += letterMap[char];
    }
    return reduceToSingleDigit(sum);
}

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

function calculateSynergyCurrent(userLifePath, connectionName, connectionBirthdate) {
    const connLifePath = reduceToSingleDigit(calculateLifePath(connectionBirthdate));
    const uLP = reduceToSingleDigit(userLifePath || 1);
    const baseScore = SCORE_TABLE[uLP]?.[connLifePath] ?? 55;
    const connDestiny = reduceToSingleDigit(calculateDestiny(connectionName));
    const destinyModifier = ((uLP + connDestiny) % 5) - 2;

    let h = 0;
    const seed = `${connectionName}:${connectionBirthdate}:${uLP}`;
    for (let i = 0; i < seed.length; i++) {
        h = (Math.imul(31, h) + seed.charCodeAt(i)) | 0;
    }
    const fineTune = (Math.abs(h) % 15) - 7;
    const raw = baseScore + destinyModifier * 2 + fineTune;
    return Math.min(95, Math.max(30, raw));
}

// Let's generate 50,000 real-world pairs
const sampleNames = ['Emma', 'Liam', 'Olivia', 'Noah', 'Ava', 'Ethan', 'Sophia', 'Mason', 'Isabella', 'William', 'Mia', 'James', 'Charlotte', 'Benjamin', 'Amelia', 'Lucas', 'Harper', 'Henry', 'Evelyn', 'Alexander'];

const scores = [];
for (let y1 = 1980; y1 <= 2000; y1 += 2) {
    for (let m1 = 1; m1 <= 12; m1 += 2) {
        for (let d1 = 1; d1 <= 28; d1 += 5) {
            const bd1 = `${y1}-${String(m1).padStart(2, '0')}-${String(d1).padStart(2, '0')}`;
            const lp1 = calculateLifePath(bd1);
            for (let y2 = 1980; y2 <= 2000; y2 += 3) {
                for (let m2 = 1; m2 <= 12; m2 += 3) {
                    for (let d2 = 1; d2 <= 28; d2 += 4) {
                        const bd2 = `${y2}-${String(m2).padStart(2, '0')}-${String(d2).padStart(2, '0')}`;
                        const name = sampleNames[(y1 + m1 + d1 + y2 + m2 + d2) % sampleNames.length];
                        const s = calculateSynergyCurrent(lp1, name, bd2);
                        scores.push(s);
                    }
                }
            }
        }
    }
}

console.log('Total pairs evaluated:', scores.length);
scores.sort((a, b) => a - b);
const min = scores[0];
const max = scores[scores.length - 1];
const avg = (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1);
const median = scores[Math.floor(scores.length / 2)];

const above85 = scores.filter(s => s >= 85).length;
const between70and84 = scores.filter(s => s >= 70 && s < 85).length;
const between50and69 = scores.filter(s => s >= 50 && s < 70).length;
const below50 = scores.filter(s => s < 50).length;

console.log({ min, max, avg, median });
console.log(`Scores >= 85: ${above85} (${((above85/scores.length)*100).toFixed(1)}%)`);
console.log(`Scores 70-84: ${between70and84} (${((between70and84/scores.length)*100).toFixed(1)}%)`);
console.log(`Scores 50-69: ${between50and69} (${((between50and69/scores.length)*100).toFixed(1)}%)`);
console.log(`Scores < 50:  ${below50} (${((below50/scores.length)*100).toFixed(1)}%)`);
