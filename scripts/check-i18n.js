#!/usr/bin/env node

/**
 * Permanent i18n Translation Checker
 * Scans the codebase for all t('key') and t("key") calls and verifies that
 * every key exists across all 9 supported languages.
 * Exits with code 1 if any key is missing in any language.
 */

const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');

// 1. Load pathTranslations
const pPath = path.join(ROOT_DIR, 'src', 'data', 'pathTranslations.ts');
const pContent = fs.readFileSync(pPath, 'utf8')
    .replace('export type PathLanguage =', '//')
    .replace('export const pathTranslations: Record<PathLanguage, Record<string, string>> =', 'module.exports =');

const pModule = {};
eval(pContent);
const pathTranslations = module.exports;

// 2. Load translations
const tPath = path.join(ROOT_DIR, 'src', 'utils', 'translations.ts');
let tContent = fs.readFileSync(tPath, 'utf8');
tContent = tContent.replace("import { pathTranslations } from '../data/pathTranslations';", 'const pathTranslations = global.__checkI18nPathTranslations;');
tContent = tContent.replace('export type Language =', '//');
tContent = tContent.replace('export const translations: Record<Language, Record<string, string>> =', 'const translations =');
tContent = tContent.replace('as Language[]', '');
tContent = tContent.replace('export const localeForLanguage: Record<Language, string> =', 'const localeForLanguage =');
tContent += '\nmodule.exports = { translations };';

global.__checkI18nPathTranslations = pathTranslations;
const tModule = {};
eval(tContent);
const { translations } = module.exports;

const LANGUAGES = [
    'English',
    'Spanish',
    'Portuguese',
    'French',
    'German',
    'Russian',
    'Arabic',
    'Hebrew',
    'Bulgarian',
];

// 3. Scan codebase for t(...) calls
const SCAN_DIRS = [
    path.join(ROOT_DIR, 'src'),
    path.join(ROOT_DIR, 'store'),
];

function getSourceFiles(dir) {
    let files = [];
    if (!fs.existsSync(dir)) return files;
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const e of entries) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) {
            if (['node_modules', '.git', '.expo', 'dist', 'build', '__tests__'].includes(e.name)) continue;
            files = files.concat(getSourceFiles(full));
        } else if (
            (e.name.endsWith('.ts') || e.name.endsWith('.tsx')) &&
            !e.name.endsWith('.test.ts') &&
            !e.name.endsWith('.test.tsx') &&
            !e.name.endsWith('.d.ts')
        ) {
            files.push(full);
        }
    }
    return files;
}

const allFiles = SCAN_DIRS.flatMap(getSourceFiles);
const tRegex = /\bt\(\s*['"]([a-zA-Z0-9_]+)['"]/g;

const usedKeys = new Set();
const keyToFiles = new Map();

for (const file of allFiles) {
    const content = fs.readFileSync(file, 'utf8');
    let match;
    while ((match = tRegex.exec(content)) !== null) {
        const key = match[1];
        usedKeys.add(key);
        if (!keyToFiles.has(key)) {
            keyToFiles.set(key, new Set());
        }
        keyToFiles.get(key).add(path.relative(ROOT_DIR, file));
    }
}

// 4. Verify forbidden suffixes (_male / _female must be _masc / _fem / _neutral)
const forbiddenSuffixes = ['_male', '_female'];
const forbiddenFound = [];

for (const lang of LANGUAGES) {
    const dict = translations[lang] || {};
    for (const key of Object.keys(dict)) {
        if (forbiddenSuffixes.some((s) => key.endsWith(s))) {
            forbiddenFound.push({ type: `defined in [${lang}]`, key });
        }
    }
}

for (const key of usedKeys) {
    if (forbiddenSuffixes.some((s) => key.endsWith(s))) {
        const files = Array.from(keyToFiles.get(key) || []).join(', ');
        forbiddenFound.push({ type: `used in code (${files})`, key });
    }
}

// 5. Verify each key against all languages
let hasErrors = false;
const missingByLanguage = {};

for (const lang of LANGUAGES) {
    const dict = translations[lang] || {};
    const missing = [];

    for (const key of usedKeys) {
        // Base key without gender suffixes
        const baseKey = key.replace(/_(?:masc|fem|neutral)$/, '');
        const exists =
            dict[key] !== undefined ||
            dict[baseKey] !== undefined ||
            dict[baseKey + '_masc'] !== undefined ||
            dict[baseKey + '_neutral'] !== undefined ||
            dict[baseKey + '_fem'] !== undefined;

        if (!exists) {
            missing.push(key);
        }
    }

    if (missing.length > 0) {
        missingByLanguage[lang] = missing;
        hasErrors = true;
    }
}

// 6. Output results
console.log(`[i18n-check] Scanned ${allFiles.length} files. Found ${usedKeys.size} distinct t() keys across ${LANGUAGES.length} languages.`);

if (forbiddenFound.length > 0) {
    hasErrors = true;
    console.error('\n❌ ERROR: Deprecated gender suffixes detected!');
    console.error('All gender variants must use _masc, _fem, or _neutral suffixes (never _male or _female).\n');
    for (const item of forbiddenFound) {
        console.error(`  - "${item.key}" (${item.type})`);
    }
}

if (missingByLanguage && Object.keys(missingByLanguage).length > 0) {
    console.error('\n❌ ERROR: Missing translation keys detected:');
    for (const [lang, keys] of Object.entries(missingByLanguage)) {
        console.error(`\n  Language [${lang}] (${keys.length} missing):`);
        for (const k of keys) {
            const files = Array.from(keyToFiles.get(k) || []).join(', ');
            console.error(`    - "${k}" (used in: ${files})`);
        }
    }
    console.error('\nPlease add the missing keys to src/data/pathTranslations.ts or src/utils/translations.ts.\n');
}

if (hasErrors) {
    process.exit(1);
} else {
    console.log(`✅ SUCCESS: All ${usedKeys.size} translation keys are valid and defined in all ${LANGUAGES.length} languages.\n`);
    process.exit(0);
}
