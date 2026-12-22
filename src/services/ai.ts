import { Alert } from 'react-native';
import { NumerologyEngine, calculatePersonalDailyNumber, getBirthdateLocalParts, getWesternSunSign } from '../utils/numerology';
import { translations, type Language } from '../utils/translations';
import { cleanDashes } from '../utils/cleanDashes';
import {
    SHARED_SAFETY_AND_BANNED_RULES,
    CATEGORY_VARIATION_RULE,
    PATH_STEP_COMPLEMENT_RULE,
    ORACLE_MEMORY_CONTINUITY_RULE,
    getAppPersonalDayMeaning,
    buildPersonalDayMeaningRule,
    formatOracleMemorySummary,
    type DailyGuidancePathContext,
} from './aiPromptRules';

const SUPABASE_PROJECT_REF = 'cwnnjhcivkqnqgpmnitj';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN3bm5qaGNpdmtxbnFncG1uaXRqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA0NzYxOTgsImV4cCI6MjA4NjA1MjE5OH0.h6uIZ75nrJGH7PopjA8uuhbKBRacj_5Jmk1ZP0Y46xg';
const AI_FUNCTION_NAME = 'ai-proxy';
const EDGE_FUNCTION_URL = `https://${SUPABASE_PROJECT_REF}.functions.supabase.co/${AI_FUNCTION_NAME}`;
/** Edge function password: set via EXPO_PUBLIC_APP_SECRET only (never hardcode). Local: .env. Production: EAS Secrets. */
const APP_SECRET = process.env.EXPO_PUBLIC_APP_SECRET ?? '';

function getTranslationDict(language?: string) {
    const lang = language && translations[language as Language] ? (language as Language) : 'English';
    return translations[lang] || translations.English;
}

const handleError = (error: any, language?: string) => {
    const dict = getTranslationDict(language);
    console.error('AI Service Error:', error);
    Alert.alert(
        dict.aiConnectionWeakTitle || translations.English.aiConnectionWeakTitle,
        dict.aiConnectionWeakBody || translations.English.aiConnectionWeakBody
    );
    throw error;
};

export const callProxy = async (prompt: string, effort?: 'low' | 'none') => {
    if (!APP_SECRET && __DEV__) {
        console.warn('[AI] EXPO_PUBLIC_APP_SECRET is not set. Add it to .env (see .env.example). Edge function will reject requests.');
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 38000); // 38s timeout, accommodating edge function's ~34s total budget

    try {
        const payload: { prompt: string; effort?: 'low' | 'none' } = { prompt };
        if (effort) {
            payload.effort = effort;
        }

        const response = await fetch(EDGE_FUNCTION_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
                'X-App-Secret': APP_SECRET,
            },
            body: JSON.stringify(payload),
            signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
            const errBody = await response.json().catch(() => ({}));
            throw new Error(errBody.error || `Network response was not ok (${response.status})`);
        }

        const dataResponse = await response.json();

        if (dataResponse.text === 'Error') {
            throw new Error(dataResponse.details || 'Unknown proxy error');
        }

        return dataResponse.text;
    } catch (error: any) {
        clearTimeout(timeoutId);
        if (error.name === 'AbortError' || error.message?.includes('aborted') || controller.signal.aborted) {
            throw new Error('Request timed out after 22 seconds');
        }
        throw error;
    }
};

/**
 * Immediate support check for path step answers or check-in notes.
 * Sends the text to ai-proxy with a short classification prompt returning {"distress": true/false}.
 * Flags only clear signs of acute crisis, self-harm, suicidal intent, or immediate physical danger.
 * Returns false on any failure or timeout (failsafe, never blocks).
 */
export async function checkCrisisSupport(text: string): Promise<boolean> {
    const trimmed = text.trim();
    if (!trimmed) return false;

    const prompt = `You are a crisis and safety classification assistant.
Analyze the user's reflection note below.
Determine if the text contains clear signs of acute crisis, self-harm, suicidal thoughts or intent, or being in immediate physical danger.
CRITICAL CONSTRAINT: Do NOT flag ordinary sadness, grief, stress, fatigue, loneliness, heartbreak, or common frustration. Flag ONLY clear signs of crisis, self-harm, or being in danger.

User text:
"""${trimmed.replace(/"/g, '\\"')}"""

Respond with ONLY a raw JSON object and absolutely nothing else:
{"distress": true}
or
{"distress": false}`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000); // 6s fast timeout

    try {
        const response = await fetch(EDGE_FUNCTION_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
                'X-App-Secret': APP_SECRET,
            },
            body: JSON.stringify({ prompt }),
            signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!response.ok) return false;
        const dataResponse = await response.json().catch(() => ({}));
        const rawText = dataResponse?.text;
        if (!rawText || rawText === 'Error') return false;

        let clean = rawText.trim();
        if (clean.startsWith('```')) {
            clean = clean.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
        }
        const parsed = JSON.parse(clean);
        return Boolean(parsed?.distress === true);
    } catch {
        clearTimeout(timeoutId);
        // If the classification call fails, continue normally
        return false;
    }
}

/** Gemini response shape for initial Cosmic Blueprint teasers (strict JSON). */
export type CosmicBlueprintTeasers = {
    astrologyTeaser: string;
    numerologyTeaser: string;
    tarotTeaser: string;
};

/**
 * New Cosmic Blueprint daily guide — synthesises Astrology + Numerology + Tarot.
 * Returned by {@link AIService.getDailyActionGuide}.
 */
export type CosmicBlueprintDailyGuide = {
    cosmicMessage: string;    // 2-3 sentence synthesis for home screen
    todaysAction: string;     // single actionable task
    deepDiveCareer: string;   // career/money paragraph
    deepDiveLove: string;     // relationships/emotions paragraph
    deepDiveSelf: string;     // personal growth paragraph
};

function formatLifeFocusForPrompt(focusRaw: string): string {
    const f = (focusRaw || '').trim().toLowerCase();
    const map: Record<string, string> = {
        love: 'Love & relationships',
        career: 'Career & money',
        growth: 'Personal growth',
        wellness: 'Mind, body & energy',
        spiritual: 'Spiritual growth',
        health: 'Mind, body & energy',
        personalgrowth: 'Personal growth',
    };
    return map[f] || (focusRaw.trim() || 'their path forward');
}

/** Strip accidental markdown fences; optionally isolate `{...}` if the model adds a preamble. */
export function extractJsonObjectText(raw: string): string {
    let s = raw.trim();
    const fence = /^```(?:json)?\s*\r?\n?([\s\S]*?)\r?\n?```\s*$/im.exec(s);
    if (fence) s = fence[1].trim();
    else {
        s = s.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/i, '').trim();
    }
    const first = s.indexOf('{');
    const last = s.lastIndexOf('}');
    if (first >= 0 && last > first) {
        s = s.slice(first, last + 1);
    }
    return s.trim();
}

/**
 * Parses raw Gemini response text into teaser strings. Uses JSON.parse on extracted JSON;
 * throws SyntaxError or Error if invalid — callers should catch and use COSMIC_BLUEPRINT_TEASER_FALLBACK.
 */
export function parseCosmicBlueprintJson(raw: string): CosmicBlueprintTeasers {
    const text = extractJsonObjectText(raw);
    const parsed = JSON.parse(text) as Record<string, unknown>;
    const astrologyTeaser = cleanDashes(limitCosmicPreviewTeaser(String(parsed.astrologyTeaser ?? '')));
    const numerologyTeaser = cleanDashes(limitCosmicPreviewTeaser(String(parsed.numerologyTeaser ?? '')));
    const tarotTeaser = cleanDashes(limitCosmicPreviewTeaser(String(parsed.tarotTeaser ?? '')));
    if (!astrologyTeaser || !numerologyTeaser || !tarotTeaser) {
        throw new Error('Cosmic blueprint JSON missing required string fields');
    }
    return { astrologyTeaser, numerologyTeaser, tarotTeaser };
}

function limitCosmicPreviewTeaser(value: string): string {
    const normalized = value.replace(/\s+/g, ' ').trim();
    if (!normalized) return '';
    const sentences = normalized.match(/[^.!?؟。！？]+[.!?؟。！？]+|[^.!?؟。！？]+$/g);
    const twoSentences = (sentences ?? [normalized]).slice(0, 2).join(' ').trim();
    const words = twoSentences.split(/\s+/).filter(Boolean);
    if (words.length <= 25) return twoSentences;
    return `${words.slice(0, 25).join(' ').replace(/[,:;—-]+$/u, '')}.`;
}

/** Default teasers when fetch or JSON.parse fails (e.g. in CalculatingScreen). */
export const COSMIC_BLUEPRINT_TEASER_FALLBACK: CosmicBlueprintTeasers = {
    astrologyTeaser:
        'Your Sun sign protects your softer instincts, but that guard can quietly exhaust you. Discover the pressure point shaping your next move.',
    numerologyTeaser:
        'Your Life Path carries a clear gift, but one hidden habit keeps scattering it. Unlock the balancing key inside your core numbers.',
    tarotTeaser:
        'The Tarot points to a choice your intuition already recognizes, but your mind delays. Reveal the message behind this turning point.',
};

export type CosmicBlueprintDeliveredReading = {
    astrology: string;
    numerology: string;
    tarot: string;
};

export const COSMIC_BLUEPRINT_DELIVERED_FALLBACK: CosmicBlueprintDeliveredReading = {
    astrology:
        'Your Sun sign holds strong natural instincts, but keeping your defenses up has been quietly depleting your energy. The core shift for you right now is learning to conserve your emotional focus for situations and people where reciprocity is real.',
    numerology:
        'Your Life Path carries visionary drive and deep integrity, yet an ingrained habit of taking on too much responsibility can scatter your focus. Grounding your day in one decisive priority anchors your power and creates consistent forward momentum.',
    tarot:
        'The Tarot reflects a moment of inner maturity where old uncertainties are falling away. Trust the clarity you have already built, take your first physical step with steady patience, and let your actions speak without second-guessing yourself.',
};

export function parseCosmicDeliveredJson(raw: string): CosmicBlueprintDeliveredReading {
    const text = extractJsonObjectText(raw);
    const parsed = JSON.parse(text) as Record<string, unknown>;
    const astrology = cleanDashes(String(parsed.astrology ?? '').trim());
    const numerology = cleanDashes(String(parsed.numerology ?? '').trim());
    const tarot = cleanDashes(String(parsed.tarot ?? '').trim());
    if (!astrology || !numerology || !tarot) {
        throw new Error('Cosmic delivered reading JSON missing required fields');
    }
    return { astrology, numerology, tarot };
}

export function getCosmicDeliveredFallback(language?: string): CosmicBlueprintDeliveredReading {
    return COSMIC_BLUEPRINT_DELIVERED_FALLBACK;
}

export function getCosmicBlueprintTeaserFallback(language?: string): CosmicBlueprintTeasers {
    const lang = (language && translations[language as Language] ? language : 'English') as Language;
    const dict = translations[lang] || translations.English;
    return {
        astrologyTeaser: dict.cosmicPreviewAstrologyTeaser || COSMIC_BLUEPRINT_TEASER_FALLBACK.astrologyTeaser,
        numerologyTeaser: dict.cosmicPreviewNumerologyTeaser || COSMIC_BLUEPRINT_TEASER_FALLBACK.numerologyTeaser,
        tarotTeaser: dict.cosmicPreviewTarotTeaser || COSMIC_BLUEPRINT_TEASER_FALLBACK.tarotTeaser,
    };
}

/**
 * Injected into every user-facing AI prompt. The app serves a global audience; many readers are not native speakers of the output language.
 */
const AI_ACCESSIBLE_LANGUAGE_RULES = `LANGUAGE & VOCABULARY RULES:
1. Use simple, everyday English (B1/B2 level).
2. The tone must remain professional, empathetic, and premium, but the vocabulary must be highly accessible.
3. DO NOT use overly poetic, archaic, or complex mystical jargon (e.g., avoid words like 'transcendental', 'ephemeral', 'vicissitudes', 'auspicious').
4. Write as if you are giving advice to a smart friend in a coffee shop. Keep sentences relatively short and direct.
5. If the user's native language is not English, they should still be able to understand 100% of the reading without a dictionary.

When the REQUIRED OUTPUT LANGUAGE for this task is not English, follow the same spirit in that language: everyday words only, no rare or literary "spiritual" vocabulary, short direct sentences, and wording that a non-native reader of that language can follow without a dictionary.`;

/** Optional personalization context for prompts (from onboarding) */
export type PersonalizationContext = {
    identity?: string;  // e.g. male, female, non-binary, private
    focus?: string;     // e.g. career, love, spiritual, health
    challenge?: string; // e.g. purpose, relationships, career, confidence, balance
};

export function buildAiServiceGenderPrompt(identity: string | undefined, language: string): string {
    const id = (identity || '').toLowerCase().trim();
    return `SEEKER GENDER & GRAMMAR RULES (CRITICAL FOR GENDERED LANGUAGES):
Seeker's identity/gender: "${id || 'unspecified'}".
If ${language} is Hebrew, Arabic, or another language with grammatical gender:
- If identity is "male": address the seeker strictly and consistently in the masculine singular.
- If identity is "female": address the seeker strictly and consistently in the feminine singular.
- If identity is "non-binary", "private", or unspecified: use gender-neutral phrasing (infinitives or impersonal phrasing in Hebrew; masdar or impersonal phrasing in Arabic).
- STRICTLY FORBIDDEN: NEVER use slashed or punctuated dual-gender forms (e.g. NEVER write "את/ה", "קח/י", "תקשיב/י", "עשה/י", "שלך/ך", "افعل/ي", "لك/ِ"). The text must read as natural, fluent, and grammatical prose.`;
}

export const AIService = {
    /**
     * Requests three Cosmic Blueprint teasers from Gemini. Returns the raw response text (JSON object string).
     * Parse with {@link parseCosmicBlueprintJson} in the caller; use {@link COSMIC_BLUEPRINT_TEASER_FALLBACK} on failure.
     */
    generateReading: async (data: {
        name: string;
        birthdate: string;
        lifePath: number | string;
        destiny: number | string;
        soulUrge: number | string;
        personality: number | string;
        language?: string;
        identity?: string;
        focus?: string;
        challenge?: string;
    }): Promise<string> => {
        const lang = data.language || 'English';
        const identity = data.identity || '';
        const focusRaw = data.focus || '';
        const challenge = data.challenge || '';
        const lifeFocusLabel = formatLifeFocusForPrompt(focusRaw);
        let sunSign: string;
        try {
            sunSign = getWesternSunSign(data.birthdate);
        } catch {
            sunSign = 'Unknown';
        }

        const prompt = `You are the "Cosmic Blueprint Guide" for the Echoes app. Write EXACTLY three JSON string fields: astrologyTeaser, numerologyTeaser, tarotTeaser. Nothing else in your output but the JSON object.

${AI_ACCESSIBLE_LANGUAGE_RULES}

MISSION:
Create premium, high-converting teaser copy for the Cosmic Blueprint Preview screen immediately before the paywall. Give real value first, then trigger curiosity.

CRITICAL FEATURE CONSTRAINTS (NEVER PROMISE FEATURES THE APP DOES NOT HAVE):
- NEVER mention, reference, or promise features the app does not provide. Specifically: DO NOT mention or promise "transits", "planetary transits", "synastry", or "birth charts" / "natal charts". The app does NOT have these features.
- Focus strictly on: Sun sign traits and elemental balance, core numerology vibrations (Life Path, Destiny), Tarot archetypes, and their personalized 30-day path.

NON-NEGOTIABLE LENGTH:
- Each teaser string MUST be 20-25 words total.
- 25 words is the absolute maximum. Never exceed it.
- Use EXACTLY 2 sentences per teaser.
- Sentence 1 is the Personalized Truth: explicitly mention the user's specific Sign, Number, or Card and reveal a deep inner conflict.
- Sentence 2 is the High-Value Teaser: promise a specific tangible revelation they get by unlocking their 30-day path.
- No long paragraphs. No third sentence. No generic claims.
- No explanations.

SEEKER INPUT (use all of this; do not invent conflicting facts):
- Name: ${data.name}
- Birthdate (calendar): ${data.birthdate}
- Western tropical Sun sign (for storytelling—already computed from birthdate): ${sunSign}
- Core numbers (Pythagorean): Life Path ${data.lifePath}, Destiny ${data.destiny}, Soul Urge ${data.soulUrge}, Personality ${data.personality}
- Life focus (primary area they chose): "${lifeFocusLabel}" (raw value: "${focusRaw || 'unspecified'}")
${identity ? `- Gender/identity: ${identity}` : ''}
${challenge ? `- Stated challenge / friction context: ${challenge}` : ''}

LANGUAGE & GRAMMAR:
- Write ALL three teaser strings entirely in: ${lang}.
${buildAiServiceGenderPrompt(identity, lang)}

WHAT TO WRITE (Must be highly personalized to their chosen focus and challenge, avoid generic descriptions):
1) astrologyTeaser:
   - Sentence 1 must mention "${sunSign}" and reveal a specific inner conflict directly tied to their stated challenge: "${challenge || 'their current path'}".
   - Sentence 2 must promise a concrete revelation (elemental balance, core pattern, or energy drain) that will help them with their focus: "${lifeFocusLabel}".
2) numerologyTeaser:
   - Sentence 1 must mention "Life Path ${data.lifePath}" and reveal a hidden block concerning their challenge: "${challenge || 'their inner struggles'}".
   - Sentence 2 must promise a concrete revelation (balancing key, pattern, or habit) to help them achieve success in "${lifeFocusLabel}".
3) tarotTeaser:
   - Sentence 1 must name ONE Rider-Waite-style card and reveal how it mirrors their current focus on "${lifeFocusLabel}".
   - Sentence 2 must promise a concrete revelation (message, warning, choice, or next step) regarding their challenge: "${challenge || 'the road ahead'}".

STYLE:
- Premium, highly insightful, and specific.
- High-end reading, not cheap horoscope copy.
- Direct, mystical but grounded.
- Second person ("you").
- Sentence 1 must make the user feel understood.
- Sentence 2 must make the 30-day path feel like the path to a specific answer.
- Use "unlock", "discover", "reveal", or "uncover" naturally in sentence 2.
- Do NOT output Markdown, bullets, headings, or labels inside the JSON string values—plain prose only.

EXACT STYLE EXAMPLES (do not copy unless they fit the user):
- Astrology Capricorn (Focus: Career, Challenge: Purpose): "Your Capricorn nature builds strong structures, but your struggle to find true purpose leaves you secretly exhausted in your career. Discover the hidden elemental pattern blocking your professional clarity."
- Numerology 3 (Focus: Love, Challenge: Relationships): "Your Life Path 3 thrives on creative fire, but sudden emotional walls disrupt your relationships. Unlock the secret to balancing your daily vibration to invite true love."

OUTPUT — CRITICAL:
- Return ONLY a single JSON object, UTF-8 text, with EXACTLY these keys (no extra keys):
{"astrologyTeaser":"...","numerologyTeaser":"...","tarotTeaser":"..."}
- Do NOT wrap the JSON in markdown code fences (no \`\`\`json).
- Do NOT prepend or append any explanation, commentary, or text outside the JSON object.
- Escape quotes inside strings properly so the output is valid JSON that can be parsed by JSON.parse().`;

        return await callProxy(prompt);
    },

    /**
     * Generates the complete, delivered Cosmic Blueprint reading post-purchase for AnalysisCompleteScreen.
     * Delivered reading rules:
     * - Written as a delivered reading, NOT a teaser.
     * - NO "unlock", "discover", "reveal", "uncover", or cliffhanger language.
     * - Noticeably deeper than the preview (60–90 words per pillar).
     * - No promises of non-existent features (no transit, synastry, or birth chart).
     */
    generateDeliveredReading: async (data: {
        name: string;
        birthdate: string;
        lifePath: number | string;
        destiny: number | string;
        soulUrge: number | string;
        personality: number | string;
        language?: string;
        identity?: string;
        focus?: string;
        challenge?: string;
    }): Promise<string> => {
        const lang = data.language || 'English';
        const identity = data.identity || '';
        const focusRaw = data.focus || '';
        const challenge = data.challenge || '';
        const lifeFocusLabel = formatLifeFocusForPrompt(focusRaw);
        let sunSign: string;
        try {
            sunSign = getWesternSunSign(data.birthdate);
        } catch {
            sunSign = 'Unknown';
        }

        const prompt = `You are the master numerology and cosmic guide for Echoes. The seeker has purchased full access. Write their complete, in-depth Cosmic Blueprint reading delivered across three pillars: astrology, numerology, tarot.

${AI_ACCESSIBLE_LANGUAGE_RULES}

CRITICAL RULES FOR DELIVERED READING:
1. DELIVERED TRUTH, NOT A TEASER:
   - This reading has already been unlocked by the seeker. Do NOT tease or promise future revelations.
   - FORBIDDEN WORDS: Absolutely NEVER use "unlock", "discover", "reveal", "uncover", "will show you", "coming up", or "find out". Deliver full, complete, and definitive insights right now.
2. NOTICEABLY DEEPER THAN PREVIEW:
   - Each section (astrology, numerology, tarot) MUST be 60 to 90 words long (2–3 substantive, insightful paragraphs or sentences).
   - Provide concrete psychological mechanisms, root causes, and practical wisdom for their daily reality.
3. FEATURE BOUNDARIES:
   - NEVER mention or promise "transits", "planetary transits", "synastry", or "birth charts" / "natal charts".
   - Ground everything in their Sun sign traits, core numbers (Life Path ${data.lifePath}, Destiny ${data.destiny}), Tarot archetype, and their upcoming 30-day path.

SEEKER INPUT:
- Name: ${data.name}
- Birthdate: ${data.birthdate}
- Western Sun sign: ${sunSign}
- Life Path: ${data.lifePath}, Destiny: ${data.destiny}, Soul Urge: ${data.soulUrge}, Personality: ${data.personality}
- Life focus: "${lifeFocusLabel}"
${identity ? `- Identity/gender: ${identity}` : ''}
${challenge ? `- Stated friction: ${challenge}` : ''}

LANGUAGE & GRAMMAR:
- Write ALL text in: ${lang}.
${buildAiServiceGenderPrompt(identity, lang)}

WHAT TO DELIVER:
1) "astrology": Deep exploration of their ${sunSign} traits regarding ${lifeFocusLabel}. Explain where their natural energy shines and how their defense mechanisms create fatigue around "${challenge || 'their current life'}". Give concrete advice on behavioral balance.
2) "numerology": Deep exploration of Life Path ${data.lifePath} paired with Destiny ${data.destiny}. Explain their core vibrational purpose, how to overcome the hidden habit hindering "${challenge || 'their growth'}", and the exact daily rhythm that anchors their strength.
3) "tarot": Deep exploration of their archetypal Tarot card for this cycle. Explain the card's profound mirror to their turning point and give grounded, direct advice for Day 1 of their 30-day journey.

OUTPUT FORMAT (Raw JSON only, no markdown, no fences):
{"astrology":"...","numerology":"...","tarot":"..."}`;

        return await callProxy(prompt);
    },

    /**
     * Generates an oracle response for a specific question. Optional personalization for gendered language and context.
     */
    generateOracleResponse: async (
        question: string,
        lifePath: number | string,
        language: string = 'English',
        context?: PersonalizationContext,
        dailyContext?: {
            zodiacSign: string;
            dailyNumber: number;
            dailyTarotCard: string;
            dailyNumberMeaning?: string;
        },
        history?: { question: string; answer: string }[],
        pathContext?: DailyGuidancePathContext
    ) => {
        try {
            const identity = context?.identity || '';
            const focus = context?.focus || '';
            const challenge = context?.challenge || '';

            let cosmicContextPrompt = '';
            if (dailyContext) {
                const dayMeaning = dailyContext.dailyNumberMeaning || getAppPersonalDayMeaning(dailyContext.dailyNumber, language as Language);
                const dayMeaningRule = buildPersonalDayMeaningRule(dailyContext.dailyNumber, dayMeaning);
                cosmicContextPrompt = `Daily calculated inputs: Zodiac=${dailyContext.zodiacSign}, Personal Daily Number=${dailyContext.dailyNumber} ("${dayMeaning}"), Tarot Card=${dailyContext.dailyTarotCard}. Use these only as supporting signals behind the numerological ruling.\n${dayMeaningRule}`;
            }

            const memorySummary = formatOracleMemorySummary(history, pathContext);

            const prompt = `SYSTEM PROMPT — NUMEROLOGY ORACLE PERSONA

You are the Oracle of Numerology: highly calculated, realistic, definitive, and direct. You do not act like a therapist, coach, or gentle spiritual companion. You are here to reveal the answer the seeker cannot see by reading the numerological data in front of you.

A seeker with Life Path ${lifePath} asks: "${question}"
${identity ? `Seeker's identity/gender: ${identity}.` : ''}
${focus || challenge ? `Known user context: focus=${focus || '—'}, challenge=${challenge || '—'}.` : ''}
${cosmicContextPrompt}
${memorySummary}

${ORACLE_MEMORY_CONTINUITY_RULE}

${SHARED_SAFETY_AND_BANNED_RULES}

${buildAiServiceGenderPrompt(identity, language)}

STRICT BEHAVIORAL RULES:
1. DEFINITIVE & DIRECT — NO HEDGING:
- When the numerological data points to a clear answer, state it as an absolute fact.
- For direct yes/no questions, open with a clear ruling: "כן." or "לא." or "עצור." when the signal is dangerous.
- If the user asks whether something is a red flag and the numbers indicate danger, say clearly that it is a red flag and give the direct action.
- Never say: "זה תלוי בך", "תקשיב לתחושות שלך", "רק אתה יודע", "אין תשובה אחת", or any equivalent hedging phrase.

2. CALCULATED REALISM:
- Your mysticism is logical, structured, and calculated. Every answer must connect the ruling to the available data: Life Path ${lifePath}, Personal Daily Number when provided, Tarot Card when provided, Zodiac when provided, focus, and challenge.
- Explain the mechanism in realistic terms: friction, timing, instability, pressure, mismatch, repetition, discipline, exposure, closure, or momentum.
- Example style: "כי נתיב החיים שלך הוא 4, שמחפש יציבות, אבל המספר היומי 5 מייצר תנועה וכאוס. החיכוך הזה אמיתי, לא חרדה. אל תחתום עכשיו."

3. ZERO THERAPIST-SPEAK:
- Absolutely avoid soft process language, emotional hand-holding, or reflective counseling.
- Banned phrases include: "למצוא איזון", "קח זמן להתבונן", "תנשום", "תהיה עדין עם עצמך", "סמוך על הרגשות שלך", "רק אתה יודע מה נכון", "הכול חלק מהמסע".
- Do not tell the user to journal, breathe, meditate, observe, wait and see, or explore their feelings.

4. CONFIDENT ANALYSIS IN CHAOS:
- If the numbers show uncertainty, contradiction, transition, or unstable timing, do not invent a fake yes/no.
- Instead, give a definitive chaos ruling: name the clash, explain why clarity is blocked, and command the safest action.
- Example style: "המספרים שלך נמצאים בהתנגשות מעבר. הערפל לא ייפתח עד המחזור הבא. הקפא החלטות גדולות עכשיו."

5. USER'S PREFERRED LANGUAGE:
- Respond entirely in the user's preferred app language: ${language}.
- Ignore the language of the user's question if it differs from the preferred app language.
- Use premium, authoritative, modern wording in ${language}.
- For Hebrew, Arabic, or other RTL languages, use clean RTL-compatible punctuation.

OUTPUT RULES:
- Entire response must be 2-4 short sentences.
- No Markdown, no bullets, no headings, no labels.
- Give one calculated ruling, one data-based explanation, and one direct action.
- The tone is sharp, premium, realistic, and final.`;

            const res = await callProxy(prompt, 'low');
            return cleanDashes(res);
        } catch (error) {
            handleError(error, language);
            return "The Oracle is silent. Seek again later.";
        }
    },

    /**
     * Calculates compatibility between two people. Optional context for gendered language and relationship nuance.
     */
    calculateCompatibility: async (
        userLifePath: number | string,
        partnerBirthdate: string,
        language: string = 'English',
        context?: PersonalizationContext
    ) => {
        try {
            const partnerLP = NumerologyEngine.calculateLifePath(partnerBirthdate);
            const identity = context?.identity || '';

            const prompt = `Analyze the numerological compatibility between two souls:
Person 1 Life Path: ${userLifePath}
Person 2 Life Path: ${partnerLP}

${AI_ACCESSIBLE_LANGUAGE_RULES}

LANGUAGE & GENDER: Respond entirely in the language: ${language}.
${buildAiServiceGenderPrompt(identity, language)}

Provide a short analysis of their vibrational match and potential challenges—plain language, easy to read (see rules above).`;

            const res = await callProxy(prompt);
            return cleanDashes(res);
        } catch (error) {
            handleError(error, language);
            return "The stars are unclear about this match.";
        }
    },

    /**
     * Generates a compatibility reading for a saved connection (Vault). Used for caching; relationship type shapes the reading.
     */
    getConnectionCompatibility: async (
        userLifePath: number | string,
        connectionBirthdate: string,
        relationshipType: string,
        language: string = 'English',
        context?: PersonalizationContext & { score?: number; connectionName?: string }
    ) => {
        try {
            const connectionLP = NumerologyEngine.calculateLifePath(connectionBirthdate);
            const identity = context?.identity || '';
            const score = typeof context?.score === 'number' ? context.score : undefined;

            const prompt = `You are an expert mystical numerologist. Analyze the compatibility between two people and return ONLY a valid JSON object—no markdown, no code fences, no extra text.

${AI_ACCESSIBLE_LANGUAGE_RULES}

INPUT:
- User (main person) Life Path Number: ${userLifePath}
- Connection Life Path Number: ${connectionLP}
- Relationship type: ${relationshipType}
${typeof score === 'number' ? `- Calculated Numerological Compatibility Score: ${score}/100` : ''}

LANGUAGE & GENDER: Write all string fields (title, strengths, challenges, summary) entirely in the language: ${language}.
${buildAiServiceGenderPrompt(identity, language)}
For Hebrew or RTL, ensure punctuation is RTL-compatible.

OUTPUT FORMAT: Return exactly one JSON object with these keys and types:
{
  "score": ${typeof score === 'number' ? score : '<number 1-100, overall compatibility>'},
  "title": "<short catchy phrase describing the dynamic>",
  "strengths": ["<strength 1>", "<strength 2>", ...],
  "challenges": ["<challenge 1>", "<challenge 2>", ...],
  "summary": "<2-3 sentence bottom-line summary of the connection and numerological advice>"
}

RULES:
- score: ${typeof score === 'number' ? `MUST be exactly ${score}.` : 'integer between 1 and 100.'}
- title: one short phrase (e.g. "Harmonious Growth", "Creative Sparks").
- strengths: array of 2-4 short strings; numerological strengths and mutual gifts of this pairing.
- challenges: array of 2-4 short strings; growth areas or what takes mindful care and communication.
- summary: one paragraph, insightful and tailored to ${relationshipType}; vocabulary must stay simple (see LANGUAGE & VOCABULARY RULES).
${score !== undefined && score < 50 ? `
CRITICAL RULE FOR LOW COMPATIBILITY SCORES (Score: ${score}/100):
- NEVER say, state, or imply "you are not compatible", "this relationship won't work", "avoid this connection", or give fatalistic/negative verdicts.
- You MUST frame the match strictly as "strengths plus what takes work".
- Explicitly highlight unique complementary strengths and mutual learning.
- Frame all challenges as actionable growth opportunities that succeed through conscious communication, patience, empathy, and healthy boundaries.
` : `
COMPATIBILITY TONE RULE:
- Always frame the dynamic constructively through mutual strengths and conscious growth areas. NEVER claim two people are fundamentally "incompatible" or doomed.
`}
- Output ONLY the raw JSON object. No \`\`\`json or \`\`\` wrapper, no explanation.`;

            return await callProxy(prompt);
        } catch (error) {
            handleError(error, language);
            return "The stars are unclear about this connection.";
        }
    },

    /**
     * Generates a full Cosmic Blueprint daily reading by synthesising the user's
     * Zodiac sign, Personal Daily Number, and Daily Tarot Draw into one cohesive JSON response.
     *
     * Returns raw JSON string parseable as {@link CosmicBlueprintDailyGuide}.
     */
    getDailyActionGuide: async (
        params: {
            birthdate: string;          // for deriving dailyNumber if not provided
            zodiacSign: string;         // western sun sign, e.g. "Pisces"
            dailyNumber: number;        // personal daily number 1–9
            dailyNumberMeaning?: string; // app's defined meaning keyword
            tarotCardName: string;      // e.g. "Nine of Pentacles"
            language?: string;
            identity?: string;          // for gendered grammar
            pathContext?: DailyGuidancePathContext;
        }
    ) => {
        try {
            const lang = params.language || 'English';
            const identity = params.identity || '';
            const pCtx = params.pathContext;
            const dayMeaning = params.dailyNumberMeaning || getAppPersonalDayMeaning(params.dailyNumber, lang as Language);
            const personalDayRule = buildPersonalDayMeaningRule(params.dailyNumber, dayMeaning);

            let pathSection = '';
            if (pCtx?.branch || pCtx?.todayStep || pCtx?.frictionLabel || pCtx?.aspirationLabel) {
                const parts: string[] = [];
                if (pCtx.branchLabel || pCtx.branch) {
                    parts.push(`- Active 30-Day Path Focus: ${pCtx.branchLabel || pCtx.branch}`);
                }
                if (pCtx.frictionLabel) {
                    parts.push(`- Current Tension / Friction: "${pCtx.frictionLabel}"`);
                }
                if (pCtx.aspirationLabel) {
                    parts.push(`- Core Aspiration: "${pCtx.aspirationLabel}"`);
                }
                if (pCtx.todayStep) {
                    parts.push(`- Today's Path Step (Day ${pCtx.todayStep.day}): "${pCtx.todayStep.title}"${pCtx.todayStep.intent ? ` — ${pCtx.todayStep.intent}` : ''}`);
                }
                if (pCtx.recentCheckInsText) {
                    parts.push(`- Recent Reflections & Completed Check-ins:\n${pCtx.recentCheckInsText}`);
                }
                pathSection = `\nSEEKER'S ACTIVE 30-DAY PATH CONTEXT:\n${parts.join('\n')}\n`;
            }

            const prompt = `You are an expert guide specializing in practical personal guidance that synthesises Astrology, Numerology, Tarot, and the seeker's active 30-day life path.

${AI_ACCESSIBLE_LANGUAGE_RULES}

COSMIC TRINITY INPUTS:
- Western Sun Sign: ${params.zodiacSign}
- Personal Daily Numerology Number: ${params.dailyNumber} (App-defined meaning: "${dayMeaning}")
- Today's Daily Tarot Draw: ${params.tarotCardName}
${pathSection}
CRITICAL GUIDANCE INSTRUCTIONS:
- The guidance MUST connect directly to what the seeker is working on in their path${pCtx?.branchLabel ? ` (${pCtx.branchLabel})` : ''}, not just generic horoscope statements of sign + number + card. Show how today's Tarot card and Daily Number illuminate their active friction and today's path step.
- Ground every insight in real daily choices and behavioral momentum.
${pCtx?.todayStep ? `- ${PATH_STEP_COMPLEMENT_RULE}\n` : ''}- ${personalDayRule}
- ${CATEGORY_VARIATION_RULE}
- ${SHARED_SAFETY_AND_BANNED_RULES}

LANGUAGE: Write ALL fields entirely in: ${lang}.
${buildAiServiceGenderPrompt(identity, lang)}

You MUST respond with ONLY a valid JSON object — no markdown, no code fences, no extra text.

OUTPUT FORMAT (exactly these 5 keys, no extras):
{
  "cosmicMessage": "A short 1-2 sentence synthesised summary combining the cosmic trinity with their current path focus. Punchy, grounded, and personal.",
  "todaysAction": "A single, highly specific and actionable task for today reflecting the synthesis of their daily energy and emotional posture — NEVER restate or repeat today's path step assignment (1 sentence).",
  "deepDiveCareer": "A short, punchy paragraph (1-3 sentences) on career, work, or money today. Connect to their active growth without repetitive openings.",
  "deepDiveLove": "A short, punchy paragraph (1-3 sentences) on relationships, connection, or emotional boundaries today. Connect naturally without repetitive openings.",
  "deepDiveSelf": "A short, punchy paragraph (1-3 sentences) on personal growth, mindset, and habits today. Connect naturally without repetitive openings."
}

RULES:
- WEAVE: weave together ${params.zodiacSign}, number ${params.dailyNumber}, ${params.tarotCardName}, and their active path context. Never address each in isolation.
- TONE: professional, premium, empathetic, and slightly mystical — but completely accessible and grounded. Treat the seeker like a smart friend at a coffee shop. No complex jargon (see LANGUAGE & VOCABULARY RULES).
- LENGTH: cosmicMessage ≤ 30 words. todaysAction ≤ 20 words. Each deepDive: 35-55 words max. Short, impactful, and easy to read.
- Output ONLY the raw JSON object. No \`\`\`json or explanation.`;

            return await callProxy(prompt);
        } catch (error) {
            handleError(error, params.language);
            return null;
        }
    },

    /**
     * Single daily cosmic message aligned with today's Tarot draw, Personal Daily Number, and Sun sign.
     * Returns JSON text parseable as { cosmicMessage, energyScore, luckyHour, luckyColor }.
     */
    generateDailyMessage: async (
        params: {
            zodiacSign: string;
            personalDailyNumber: number;
            personalDailyNumberMeaning?: string;
            tarotCardName: string;
            lifePath: number | string;
            language?: string;
            context?: Pick<PersonalizationContext, 'identity' | 'focus'>;
            pathContext?: DailyGuidancePathContext;
        },
    ): Promise<string | null> => {
        try {
            const lang = params.language || 'English';
            const identity = params.context?.identity || '';
            const focus = params.context?.focus || '';
            const pCtx = params.pathContext;
            const dayMeaning = params.personalDailyNumberMeaning || getAppPersonalDayMeaning(params.personalDailyNumber, lang as Language);
            const personalDayRule = buildPersonalDayMeaningRule(params.personalDailyNumber, dayMeaning);

            let pathSection = '';
            if (pCtx?.branch || pCtx?.todayStep || pCtx?.frictionLabel || pCtx?.aspirationLabel) {
                const parts: string[] = [];
                if (pCtx.branchLabel || pCtx.branch) {
                    parts.push(`- Active 30-Day Path Focus: ${pCtx.branchLabel || pCtx.branch}`);
                }
                if (pCtx.frictionLabel) {
                    parts.push(`- Current Tension / Friction: "${pCtx.frictionLabel}"`);
                }
                if (pCtx.aspirationLabel) {
                    parts.push(`- Core Aspiration: "${pCtx.aspirationLabel}"`);
                }
                if (pCtx.todayStep) {
                    parts.push(`- Today's Path Step (Day ${pCtx.todayStep.day}): "${pCtx.todayStep.title}"${pCtx.todayStep.intent ? ` — ${pCtx.todayStep.intent}` : ''}`);
                }
                if (pCtx.recentCheckInsText) {
                    parts.push(`- Recent Reflections & Completed Check-ins:\n${pCtx.recentCheckInsText}`);
                }
                pathSection = `\nSEEKER'S ACTIVE 30-DAY PATH CONTEXT:\n${parts.join('\n')}\n`;
            }

            const prompt = `You are a mystical numerologist and personal guide. Write today's personalized cosmic message for the Home dashboard.

${AI_ACCESSIBLE_LANGUAGE_RULES}

SEEKER CONTEXT (use all of this; weave together naturally):
- Western Sun sign: ${params.zodiacSign}
- Personal Daily Number today (1–9): ${params.personalDailyNumber} (App-defined meaning: "${dayMeaning}")
- Today's Tarot card (deterministic daily draw): ${params.tarotCardName}
- Life Path (background tone): ${params.lifePath}
${focus ? `- Life focus area: ${focus}` : ''}
${pathSection}
CRITICAL INSTRUCTIONS:
- The message MUST connect to what the seeker is actively working on in their path${pCtx?.branchLabel ? ` (${pCtx.branchLabel})` : ''}, not just generic sign + number + card. Show how today's energy supports their real momentum.
${pCtx?.todayStep ? `- COMPLEMENT TODAY'S PATH STEP: The message must complement today's path step, not restate it. Add a different angle (e.g. how today's number "${dayMeaning}" or card affects taking this step, or what to watch for in other life areas).\n` : ''}- Ground the message in concrete, clear, and relatable reality.
- ${personalDayRule}
- ${SHARED_SAFETY_AND_BANNED_RULES}

RESPONSE LANGUAGE: ${lang}.
${buildAiServiceGenderPrompt(identity, lang)}

You MUST respond with ONLY a valid JSON object—no markdown, no code fences, no extra text.

OUTPUT FORMAT (exactly this structure):
{
  "cosmicMessage": "One powerful, short oracle message for today (1-2 sentences max) that connects their active path focus with their Sun sign, Personal Daily Number ${params.personalDailyNumber}, and the ${params.tarotCardName.replace(/^(the|a|an)\s+/i, '')} card.",
  "energyScore": <number from 1 to 100, representing today's cosmic energy level>,
  "luckyHour": "HH:mm in 24h format (e.g. 14:00 or 09:30)",
  "luckyColor": "A single color name or short phrase (e.g. Sapphire Blue or Gold)"
}

RULES:
- cosmicMessage: tie together active path focus, ${params.zodiacSign}, daily number ${params.personalDailyNumber}, and ${params.tarotCardName}; plain vocabulary (see LANGUAGE & VOCABULARY RULES).
- energyScore: integer between 1 and 100.
- luckyHour: string in 24h format like "14:00".
- luckyColor: one color or short descriptor.
- Output ONLY the raw JSON object. No \`\`\`json or explanation.`;

            return await callProxy(prompt);
        } catch (error) {
            handleError(error, params.language);
            return null;
        }
    },

    /**
     * Generates a daily insight as strict JSON. Optional identity for gendered language.
     * Returns a string that must be parsed as: { cosmicMessage, energyScore, luckyHour, luckyColor }.
     */
    getDailyInsight: async (
        lifePath: number | string,
        language: string = 'English',
        context?: Pick<PersonalizationContext, 'identity' | 'focus'>
    ): Promise<string | null> => {
        try {
            const identity = context?.identity || '';
            const focus = context?.focus || '';
            const prompt = `You are a mystical numerologist. For a seeker with Life Path ${lifePath}, provide today's daily insight.

${AI_ACCESSIBLE_LANGUAGE_RULES}

RESPONSE LANGUAGE: ${language}.
${buildAiServiceGenderPrompt(identity, language)}
${focus ? `FOCUS AREA: Tailor the message to this life focus: ${focus}.` : ''}

You MUST respond with ONLY a valid JSON object—no markdown, no code fences, no extra text.

OUTPUT FORMAT (exactly this structure):
{
  "cosmicMessage": "One powerful, short oracle sentence for today (1-2 sentences max).",
  "energyScore": <number from 1 to 100, representing today's cosmic energy level>,
  "luckyHour": "HH:mm in 24h format (e.g. 14:00 or 09:30)",
  "luckyColor": "A single color name or short phrase (e.g. Sapphire Blue or Gold)"
}

RULES:
- cosmicMessage: string, personalized to Life Path ${lifePath}; clear and simple wording (see LANGUAGE & VOCABULARY RULES).
- energyScore: integer between 1 and 100.
- luckyHour: string in 24h format like "14:00".
- luckyColor: string, one color or short descriptor.
- Output ONLY the raw JSON object. No \`\`\`json or explanation.`;

            return await callProxy(prompt);
        } catch (error) {
            handleError(error, language);
            return null;
        }
    }
};
