import AsyncStorage from '@react-native-async-storage/async-storage';

import { callProxy, extractJsonObjectText } from '../services/ai';
import { cleanDashes } from './cleanDashes';
import {
    BANNED_PHRASES_RULE,
    SAFETY_GUARDRAIL_RULE,
    SHARED_SAFETY_AND_BANNED_RULES,
    getAppPersonalDayMeaning,
    buildPersonalDayMeaningRule,
} from '../services/aiPromptRules';
export { getAppPersonalDayMeaning, buildPersonalDayMeaningRule };
import { getTodayLocalDateKey } from './dailyBlueprintStorage';
import { getPathStep, type PathBranch } from '../data/pathSkeletons';
import { usePathStore, getMilestoneReviewKey, type PathCheckIn } from '../../store/pathStore';
import { useOnboardingStore } from '../../store/onboardingStore';
import { resolveOnboardingString } from './onboardingLocale';
import { translations, type Language } from './translations';
import { calculatePersonalDailyNumber, getWesternSunSign } from './numerology';
import type { UserProfile } from '../context/UserContext';

export interface PersonalizedPathStep {
    step: string;
    whyToday: string;
}

const STORAGE_PREFIX = '@path_pers_step';

function getStepStorageKey(dateKey: string, day: number, branch: string): string {
    return `${STORAGE_PREFIX}_${dateKey}_d${day}_${branch}`;
}

/**
 * Calculates current real astronomical moon phase based on synodic month calculation.
 */
export function getRealMoonPhase(date: Date = new Date()): string {
    const refNewMoon = new Date('2024-01-11T11:57:00Z').getTime();
    const synodicMonthMs = 29.530588 * 24 * 60 * 60 * 1000;
    const diff = date.getTime() - refNewMoon;
    const phaseFraction = (((diff % synodicMonthMs) + synodicMonthMs) % synodicMonthMs) / synodicMonthMs;

    if (phaseFraction < 0.03 || phaseFraction > 0.97) return 'New Moon';
    if (phaseFraction < 0.22) return 'Waxing Crescent';
    if (phaseFraction < 0.28) return 'First Quarter';
    if (phaseFraction < 0.47) return 'Waxing Gibbous';
    if (phaseFraction < 0.53) return 'Full Moon';
    if (phaseFraction < 0.72) return 'Waning Gibbous';
    if (phaseFraction < 0.78) return 'Third Quarter';
    return 'Waning Crescent';
}

function cleanJsonResponse(raw: string): string {
    return extractJsonObjectText(raw);
}

async function callProxyAndParseJson<T>(prompt: string, effort?: 'low' | 'none'): Promise<T | null> {
    const tryOnce = async (): Promise<T | null> => {
        const raw = await callProxy(prompt, effort);
        if (!raw) return null;
        const cleaned = cleanJsonResponse(raw);
        return JSON.parse(cleaned) as T;
    };
    try {
        return await tryOnce();
    } catch (firstErr) {
        console.warn('[PathPersonalization] First proxy/JSON parse failed, retrying once...', firstErr);
        try {
            return await tryOnce();
        } catch (retryErr) {
            console.warn('[PathPersonalization] Retry failed:', retryErr);
            return null;
        }
    }
}

export const FRICTION_LABEL_MAP: Record<string, string> = {
    // Career
    c_f1: 'Career stagnation and feeling under-challenged at work',
    c_f2: 'Financial anxiety and decision paralysis around career direction',
    c_f3: 'Struggling to advocate for personal value and recognition',
    c_f4: 'Work burnout and difficulty seeing the next move',
    career: 'Career stagnation and direction uncertainty',

    // Love Single
    ls_f1: 'Exhausting and repetitive dating cycles',
    ls_f2: 'Difficulty finding partners who truly understand and get you',
    ls_f3: 'Guardedness and fear of vulnerability from past relationship hurts',
    ls_f4: 'Uncertainty around actual needs and boundaries in a partner',

    // Love Relationship
    lr_f1: 'Recurring communication breakdowns and repetitive arguments',
    lr_f2: 'Feeling emotionally distant or misunderstood by a partner',
    lr_f3: 'Uncertainty about growing together versus drifting apart',
    lr_f4: 'Difficulty naming personal needs and holding healthy boundaries',
    relationships: 'Relationship friction and emotional disconnect',

    // Growth
    g_f1: 'Desire for transformation without knowing where to begin',
    g_f2: 'Falling back into old self-defeating habits under stress',
    g_f3: 'Comparison traps and feeling behind others',
    g_f4: 'Overwhelm from ambitious goals',
    purpose: 'Lack of clarity around life purpose and calling',

    // Wellness
    w_f1: 'Mood swings and unpredictable energy crashes',
    w_f2: 'Difficulty sustaining rest, healthy boundaries, and daily routines',
    w_f3: 'Physical stress manifesting before mental awareness',
    w_f4: 'Chronic busyness and loss of life balance',
    balance: 'Burnout, boundary fatigue, and work-life imbalance',
    confidence: 'Self-doubt and hesitation to advocate for oneself',
};

export const ASPIRATION_LABEL_MAP: Record<string, string> = {
    // Career
    c_i1: 'Ambitious builder seeking confident, well-calculated risks',
    c_i2: 'Seeking sustainable stability while honoring inner ambition',
    c_i3: 'Untangling self-worth from external achievements',
    c_i4: 'Aligning daily professional work with deeper life purpose',
    career: 'Professional growth, purposeful leadership, and financial stability',

    // Love Single
    ls_i1: 'Honoring emotional boundaries while opening up to authentic love',
    ls_i2: 'Seeking soulful depth over surface-level romantic connection',
    ls_i3: 'Cultivating self-love to avoid settling for less',
    ls_i4: 'Choosing true energetic alignment over fleeting chemistry alone',
    love: 'Deep emotional connection and conscious partnership',

    // Love Relationship
    lr_i1: 'Embracing honest, courageous conversations over false harmony',
    lr_i2: 'Balancing generous devotion with mutual respect and self-care',
    lr_i3: 'Proactive partnership commitment rather than passive hoping',
    lr_i4: 'Showing up with unfiltered vulnerability and clarity',

    // Growth
    g_i1: 'Curious truth-seeker hungry for authentic self-knowledge',
    g_i2: 'Building steady discipline and sustaining long-term momentum',
    g_i3: 'Pursuing identity-level transformation rather than quick fixes',
    g_i4: 'Committed to doing the deep inner work with patience',
    spiritual: 'Spiritual alignment, inner clarity, and higher purpose',

    // Wellness
    w_i1: 'Protecting sensory sensitivity and cultivating calm environments',
    w_i2: 'Prioritizing self-replenishment before giving to others',
    w_i3: 'Establishing practical, grounding daily rituals that actually stick',
    w_i4: 'Designing a sustainable wellness rhythm that fits real daily life',
    health: 'Physical vitality, emotional balance, and restorative routines',
};

/**
 * Resolves a friction value (which may be an ID like 'c_f1', 'career', 'onboarding_c_f1', etc.)
 * into a human-readable English label.
 */
export function resolveHumanReadableFriction(raw: string | undefined): string {
    if (!raw) return '';
    const clean = raw.trim();
    if (!clean) return '';

    const normalizedKey = clean.replace(/^onboarding_/, '').toLowerCase();
    if (FRICTION_LABEL_MAP[normalizedKey]) {
        return FRICTION_LABEL_MAP[normalizedKey];
    }

    // Check if clean itself contains spaces or is already a descriptive English phrase
    if (clean.includes(' ') && clean.length > 10) {
        return clean;
    }

    return clean;
}

/**
 * Resolves an aspiration value (which may be an ID like 'c_i1', 'love', 'onboarding_ls_i2', etc.)
 * into a human-readable English label.
 */
export function resolveHumanReadableAspiration(raw: string | undefined): string {
    if (!raw) return '';
    const clean = raw.trim();
    if (!clean) return '';

    const normalizedKey = clean.replace(/^onboarding_/, '').toLowerCase();
    if (ASPIRATION_LABEL_MAP[normalizedKey]) {
        return ASPIRATION_LABEL_MAP[normalizedKey];
    }

    // Check if clean itself contains spaces or is already a descriptive English phrase
    if (clean.includes(' ') && clean.length > 10) {
        return clean;
    }

    return clean;
}

export function buildGenderGrammarPromptSection(gender: string | undefined, language: string): string {
    const g = (gender || '').toLowerCase().trim();
    return `
SEEKER GENDER & GRAMMAR RULES (CRITICAL FOR GENDERED LANGUAGES):
- Seeker's gender/identity: "${g || 'unspecified'}".
- If the output language is Hebrew, Arabic, or another language with grammatical gender:
  * If gender is "male", address the seeker strictly and consistently in masculine singular forms.
  * If gender is "female", address the seeker strictly and consistently in feminine singular forms.
  * If gender is "non-binary", "private", or unspecified, use gender-neutral phrasing (in Hebrew, use natural infinitives or impersonal phrasing; in Arabic, use neutral masdar or impersonal phrasing).
  * STRICTLY FORBIDDEN: NEVER use slashed or punctuated dual-gender forms (e.g. NEVER write "את/ה", "עשה/י", "קח/י", "שלך/ך", "افعل/ي", "لك/ِ"). The text must read as natural, fluent, and grammatical prose.`;
}

export interface BuildPathPromptParams {
    day: number;
    branch: PathBranch;
    fixedStep: {
        title: string;
        intent: string;
    };
    language: Language;
    frictionText?: string;
    aspirationText?: string;
    lp: number | string;
    sunSign: string;
    personalDayNum: number;
    personalDayMeaning: string;
    moonPhase: string;
    day1Answer?: string;
    recentCheckInsText?: string;
    gender?: string;
}

export function buildPathPersonalizationPrompt(params: BuildPathPromptParams): string {
    const {
        day,
        branch,
        fixedStep,
        language,
        frictionText,
        aspirationText,
        lp,
        sunSign,
        personalDayNum,
        personalDayMeaning,
        moonPhase,
        day1Answer,
        recentCheckInsText,
        gender,
    } = params;

    const wellnessGuardrail =
        branch === 'wellness'
            ? `\n7. WELLNESS GUARDRAIL: No diet, calorie, weight, or body-composition content. Keep all wellness guidance focused on nervous-system recovery, gentle movement, practical rhythm, and daily rest.`
            : '';

    const genderInstruction = buildGenderGrammarPromptSection(gender, language);

    return `You are a direct, practical guide who uses numerology and moon cycles as a framework for real-life action.
Rewrite today's action step for Day ${day} of the 30-day "${branch}" path.

FIXED STEP SKELETON:
- Title: "${fixedStep.title}"
- Base Intent: "${fixedStep.intent}"

SEEKER PROFILE:
- Life Path: ${lp}
- Western Sun Sign: ${sunSign}
- Today's Personal Day Number: ${personalDayNum} (App-defined meaning: "${personalDayMeaning}")
- Current Real Moon Phase: ${moonPhase}
${frictionText ? `- Core Friction/Tension: "${frictionText}"` : ''}
${aspirationText ? `- Aspiration/Identity: "${aspirationText}"` : ''}
${day1Answer ? `- Day 1 Honest Assessment: "${day1Answer}"` : ''}
${recentCheckInsText ? `- Last 3 Completed Check-ins:\n${recentCheckInsText}` : ''}
${gender ? `- Seeker Gender: ${gender}` : ''}

RESPONSE LANGUAGE: ${language} (Write strictly in ${language}).
${genderInstruction}

STRICT EDITING RULES:
1. "step": The base intent rewritten specifically for this seeker in 1 to 2 sentences. Personalize the phrasing and context only. NEVER change what the step asks the user to do.
2. "whyToday": Exactly one sentence tying this step to today's Personal Day Number (${personalDayNum}) or the ${moonPhase} moon phase.
${buildPersonalDayMeaningRule(personalDayNum, personalDayMeaning)}
3. Reference their core friction, Day 1 answer, or recent check-ins when it fits, in concrete, grounded terms.
4. STYLE EXAMPLES:
   - Bad: "The universe is inviting you to reflect on what drains you as energy shifts."
   - Good: "You said the endless meetings are what drain you most. List them today and put a name next to each."
5. ${SHARED_SAFETY_AND_BANNED_RULES}${wellnessGuardrail}

OUTPUT FORMAT:
Output MUST be ONLY valid raw JSON with this exact structure (no markdown, no backticks):
{
  "step": "<intent rewritten for this seeker in ${language}>",
  "whyToday": "<one concrete sentence tying the step to the day number or moon phase in ${language}, or empty string if in crisis>"
}`;
}

export interface PersonalizeStepParams {
    day: number;
    branch: PathBranch;
    fixedStep: {
        title: string;
        intent: string;
    };
    language: Language;
    friction?: string;
    aspiration?: string;
    userProfile?: UserProfile | null;
    birthdate?: string;
    lifePath?: number;
    personalDailyNumber?: number;
    personalDayMeaning?: string;
    sunSign?: string;
}

/**
 * Retrieves cached personalized step or generates it via Gemini (gemini-proxy).
 * Caches once per local calendar day per step.
 * If the call fails, returns null (allowing caller to fall back to skeleton text and hide whyToday).
 */
export async function getOrFetchPersonalizedPathStep(
    params: PersonalizeStepParams
): Promise<PersonalizedPathStep | null> {
    const { day, branch, fixedStep, language, userProfile } = params;
    const dateKey = getTodayLocalDateKey();
    const cacheKey = getStepStorageKey(dateKey, day, branch);

    // 1. Check local cache
    try {
        const cachedRaw = await AsyncStorage.getItem(cacheKey);
        if (cachedRaw) {
            const parsed = JSON.parse(cachedRaw) as Partial<PersonalizedPathStep>;
            if (
                typeof parsed?.step === 'string' &&
                parsed.step.trim().length > 0 &&
                typeof parsed?.whyToday === 'string'
            ) {
                return {
                    step: parsed.step.trim(),
                    whyToday: parsed.whyToday.trim(),
                };
            }
        }
    } catch (_) {}

    // 2. Assemble inputs
    const onboarding = useOnboardingStore.getState();
    const pathState = usePathStore.getState();

    // Life path & sun sign & personal daily number & app meaning
    const bdate = params.birthdate || userProfile?.birthdate || onboarding.birthDate || '1995-01-01';
    const lp = params.lifePath ?? userProfile?.lifePath ?? onboarding.lifePathNumber ?? 9;
    const sunSign = params.sunSign ?? getWesternSunSign(bdate);
    const personalDayNum = params.personalDailyNumber ?? calculatePersonalDailyNumber(bdate);
    const personalDayMeaning =
        params.personalDayMeaning ?? getAppPersonalDayMeaning(personalDayNum, language);
    const moonPhase = getRealMoonPhase(new Date());

    // Friction & aspiration (strictly mapped to human-readable English labels)
    const rawFriction = params.friction || onboarding.frictionId || userProfile?.challenge || '';
    const rawAspiration = params.aspiration || onboarding.identityId || userProfile?.identity || userProfile?.focus || '';
    const frictionText = resolveHumanReadableFriction(rawFriction);
    const aspirationText = resolveHumanReadableAspiration(rawAspiration);
    const gender = userProfile?.identity || userProfile?.gender || onboarding.gender || '';

    // Day 1 step answer (replaces free-text as core baseline)
    const day1Answer = pathState.checkIns[1]?.stepAnswer?.trim() || pathState.checkIns[1]?.text?.trim() || '';

    // Last 3 check-ins (before active day)
    const allCheckIns = Object.values(pathState.checkIns) as PathCheckIn[];
    const recentCheckIns = allCheckIns
        .filter((ci) => ci.day < day && (ci.score != null || (ci.stepAnswer && ci.stepAnswer.trim().length > 0) || (ci.text && ci.text.trim().length > 0)))
        .sort((a, b) => b.day - a.day)
        .slice(0, 3);

    const recentCheckInsText = recentCheckIns
        .map((ci) => {
            const parts: string[] = [`score ${ci.score}/5`];
            if (ci.stepAnswer?.trim()) parts.push(`step answer: "${ci.stepAnswer.trim()}"`);
            if (ci.text?.trim()) parts.push(`note: "${ci.text.trim()}"`);
            return `  • Day ${ci.day}: ${parts.join(', ')}`;
        })
        .join('\n');

    // 3. Construct prompt
    const prompt = buildPathPersonalizationPrompt({
        day,
        branch,
        fixedStep,
        language,
        frictionText,
        aspirationText,
        lp,
        sunSign,
        personalDayNum,
        personalDayMeaning,
        moonPhase,
        day1Answer,
        recentCheckInsText,
        gender,
    });

    // 4. Call gemini-proxy and parse
    try {
        const parsed = await callProxyAndParseJson<Partial<PersonalizedPathStep>>(prompt);

        if (
            parsed &&
            typeof parsed.step === 'string' &&
            parsed.step.trim().length > 0 &&
            typeof parsed.whyToday === 'string'
        ) {
            const result: PersonalizedPathStep = {
                step: cleanDashes(parsed.step.trim()),
                whyToday: cleanDashes(parsed.whyToday.trim()),
            };

            // Save to cache for the day
            await AsyncStorage.setItem(cacheKey, JSON.stringify(result)).catch(() => {});
            return result;
        }

        return null;
    } catch (err) {
        console.warn('[PathPersonalization] Fallback to skeleton text due to:', err);
        return null;
    }
}

// ============================================================================
// REVIEW DAYS (DAYS 7, 14, 21)
// ============================================================================

export interface WeekReviewSummaryResult {
    summary: string;
    hasUserCheckIns: boolean;
}

export interface GetWeekReviewParams {
    day: number;
    branch: PathBranch;
    language: Language;
    userProfile?: UserProfile | null;
}

export async function getOrFetchWeekReviewSummary(
    params: GetWeekReviewParams
): Promise<WeekReviewSummaryResult | null> {
    const { day, branch, language, userProfile } = params;
    const pathState = usePathStore.getState();
    const cycleKey = getMilestoneReviewKey(pathState.startDate, day, branch);

    // 1. Check permanent cycle cache in path store
    const stored = pathState.getMilestoneReview?.(cycleKey) as WeekReviewSummaryResult | undefined;
    if (stored && typeof stored.summary === 'string' && stored.summary.trim().length > 0) {
        return {
            summary: stored.summary.trim(),
            hasUserCheckIns: Boolean(stored.hasUserCheckIns),
        };
    }

    // 2. Identify week range and check-ins
    let startDay = 1;
    let endDay = 6;
    let stageName = 'Clarity';
    let stagePurpose = 'See the situation as it actually is';

    if (day === 14) {
        startDay = 8;
        endDay = 13;
        stageName = 'Release';
        stagePurpose = 'Let go of the story, the grudge, the obligation';
    } else if (day === 21) {
        startDay = 15;
        endDay = 20;
        stageName = 'Action';
        stagePurpose = 'Do something real in the world';
    }

    const onboarding = useOnboardingStore.getState();

    const rawFriction = onboarding.frictionId || userProfile?.challenge || '';
    const rawAspiration = onboarding.identityId || userProfile?.identity || userProfile?.focus || '';
    const frictionText = resolveHumanReadableFriction(rawFriction);
    const aspirationText = resolveHumanReadableAspiration(rawAspiration);
    const gender = userProfile?.identity || userProfile?.gender || onboarding.gender || '';
    const genderInstruction = buildGenderGrammarPromptSection(gender, language);

    const allCheckIns = Object.values(pathState.checkIns) as PathCheckIn[];
    const weekCheckIns = allCheckIns
        .filter((ci) => ci.day >= startDay && ci.day <= endDay && ((ci.stepAnswer && ci.stepAnswer.trim().length > 0) || (ci.text && ci.text.trim().length > 0)))
        .sort((a, b) => a.day - b.day);

    const hasUserCheckIns = weekCheckIns.length > 0;

    let prompt = '';
    if (hasUserCheckIns) {
        const userEntriesText = weekCheckIns
            .map((ci) => {
                const parts: string[] = [];
                if (ci.stepAnswer?.trim()) parts.push(`Step Answer: "${ci.stepAnswer.trim()}"`);
                if (ci.text?.trim()) parts.push(`Note: "${ci.text.trim()}"`);
                return `• Day ${ci.day} (Score ${ci.score}/5): ${parts.join(' | ')}`;
            })
            .join('\n');

        prompt = `You are a direct, practical guide who uses numerology and moon cycles as a framework for real-life action.
Generate a milestone weekly review for Day ${day} of the 30-day "${branch}" path.

STAGE: ${stageName} ("${stagePurpose}")

SEEKER PROFILE:
${frictionText ? `- Core Friction/Tension: "${frictionText}"` : ''}
${aspirationText ? `- Aspiration/Identity: "${aspirationText}"` : ''}
${gender ? `- Seeker Gender: ${gender}` : ''}

THE SEEKER'S ACTUAL CHECK-IN REFLECTIONS FROM THIS STAGE:
${userEntriesText}

RESPONSE LANGUAGE: ${language} (Write strictly in ${language}).
${genderInstruction}

STRICT EDITING RULES:
1. Read back and synthesize their actual reflections from this week. Quote or closely mirror the specific phrases and patterns they wrote.
2. Structure the output as 2 to 3 short paragraphs (separated by \n\n).
3. Each paragraph must contain 1 to 2 sentences.
4. Each sentence must be short, plain, and direct, under 20 words. One idea per sentence.
5. Highlight what shifted, what was difficult, or what pattern repeated.
6. NEVER invent insights, events, or breakthroughs that the user did not write.
7. ${SHARED_SAFETY_AND_BANNED_RULES}
8. Output MUST be ONLY valid raw JSON with this exact structure (no markdown, no backticks):
{
  "summary": "<2 to 3 short paragraphs separated by \\n\\n in ${language}>"
}`;
    } else {
        prompt = `You are a direct, practical guide who uses numerology and moon cycles as a framework for real-life action.
Generate a milestone stage review for Day ${day} of the 30-day "${branch}" path.

STAGE: ${stageName} ("${stagePurpose}")
SEEKER PROFILE:
${frictionText ? `- Core Friction/Tension: "${frictionText}"` : ''}
${aspirationText ? `- Aspiration/Identity: "${aspirationText}"` : ''}
${gender ? `- Seeker Gender: ${gender}` : ''}

NOTE: The seeker completed daily check-in scores but did not record free-text notes during this stage.

RESPONSE LANGUAGE: ${language} (Write strictly in ${language}).
${genderInstruction}

STRICT EDITING RULES:
1. Summarize the core purpose and practical shift of this completed stage.
2. Structure the output as 2 to 3 short paragraphs (separated by \n\n).
3. Each paragraph must contain 1 to 2 sentences.
4. Each sentence must be short, plain, and direct, under 20 words. One idea per sentence.
5. DO NOT invent, assume, or fabricate any personal reflections, actions, or breakthroughs the user had. Speak strictly to the focus of this stage.
6. ${SHARED_SAFETY_AND_BANNED_RULES}
7. Output MUST be ONLY valid raw JSON with this exact structure (no markdown, no backticks):
{
  "summary": "<2 to 3 short paragraphs separated by \\n\\n in ${language}>"
}`;
    }

    try {
        const parsed = await callProxyAndParseJson<{ summary?: string }>(prompt, 'low');

        if (parsed && typeof parsed?.summary === 'string' && parsed.summary.trim().length > 0) {
            const result: WeekReviewSummaryResult = {
                summary: cleanDashes(parsed.summary.trim()),
                hasUserCheckIns,
            };
            usePathStore.getState().saveMilestoneReview?.(cycleKey, result);
            return result;
        }

        return null;
    } catch (err) {
        console.warn('[PathPersonalization] Review summary error, fallback to stage text:', err);
        return null;
    }
}

// ============================================================================
// DAY 3 DECISION DAY INSIGHT & REMAINING STAGES PREVIEW
// ============================================================================

export interface Day3MilestoneInsightResult {
    insight: string;
    stage2Preview: string;
    stage3Preview: string;
    stage4Preview: string;
}

export interface GetDay3InsightParams {
    branch: PathBranch;
    language: Language;
    userProfile?: UserProfile | null;
    birthdate?: string;
    lifePath?: number;
    sunSign?: string;
}

export async function getOrFetchDay3Insight(
    params: GetDay3InsightParams
): Promise<Day3MilestoneInsightResult | null> {
    const { branch, language, userProfile } = params;
    const pathState = usePathStore.getState();
    const cycleKey = getMilestoneReviewKey(pathState.startDate, 3, branch);

    // 1. Check permanent cycle cache in path store
    const stored = pathState.getMilestoneReview?.(cycleKey) as Day3MilestoneInsightResult | undefined;
    if (stored && typeof stored.insight === 'string' && stored.insight.trim().length > 0) {
        return {
            insight: stored.insight.trim(),
            stage2Preview: stored.stage2Preview?.trim() || 'Identify and shed the outdated narratives holding you in place.',
            stage3Preview: stored.stage3Preview?.trim() || 'Execute focused, high-leverage steps that alter your day-to-day reality.',
            stage4Preview: stored.stage4Preview?.trim() || 'Build durable habits so your new baseline remains intact beyond Step 30.',
        };
    }

    // 2. Gather Days 1 to 3 data
    const onboarding = useOnboardingStore.getState();

    const bdate = params.birthdate || userProfile?.birthdate || onboarding.birthDate || '1995-01-01';
    const lp = params.lifePath ?? userProfile?.lifePath ?? onboarding.lifePathNumber ?? 9;
    const sunSign = params.sunSign ?? getWesternSunSign(bdate);

    const rawFriction = onboarding.frictionId || userProfile?.challenge || '';
    const rawAspiration = onboarding.identityId || userProfile?.identity || userProfile?.focus || '';
    const frictionText = resolveHumanReadableFriction(rawFriction);
    const aspirationText = resolveHumanReadableAspiration(rawAspiration);
    const gender = userProfile?.identity || userProfile?.gender || onboarding.gender || '';
    const genderInstruction = buildGenderGrammarPromptSection(gender, language);

    const day1Answer = pathState.checkIns[1]?.stepAnswer?.trim() || pathState.checkIns[1]?.text?.trim() || '';
    const ci1 = pathState.checkIns[1];
    const ci2 = pathState.checkIns[2];
    const ci3 = pathState.checkIns[3];

    const d1Score = ci1?.score ?? 3;
    const d2Score = ci2?.score ?? 3;
    const d3Score = ci3?.score ?? 3;

    const formatCiDetails = (ci?: PathCheckIn) => {
        const parts: string[] = [];
        if (ci?.stepAnswer?.trim()) parts.push(`step answer: "${ci.stepAnswer.trim()}"`);
        if (ci?.text?.trim()) parts.push(`note: "${ci.text.trim()}"`);
        return parts.length > 0 ? `, ${parts.join(', ')}` : '';
    };

    const d2Details = formatCiDetails(ci2);
    const d3Details = formatCiDetails(ci3);

    const prompt = `You are a direct, practical guide who uses numerology and moon cycles as a framework for real-life action.
Generate the Day 3 Milestone Decision Insight for the 30-day "${branch}" path.
Day 3 is the critical trial decision moment where the seeker sees their first tangible pattern drawn from their own answers.

SEEKER PROFILE:
- Branch: ${branch}
- Life Path: ${lp}
- Western Sun Sign: ${sunSign}
${frictionText ? `- Core Friction/Tension: "${frictionText}"` : ''}
${aspirationText ? `- Aspiration/Identity: "${aspirationText}"` : ''}
${gender ? `- Seeker Gender: ${gender}` : ''}

THEIR FIRST 3 DAYS OF CHECK-INS:
- Day 1 Honest Assessment: "${day1Answer || 'Focused on gaining clarity and establishing honest baseline.'}" (Score: ${d1Score}/5)
- Day 2 Check-in: Score ${d2Score}/5${d2Details}
- Day 3 Check-in: Score ${d3Score}/5${d3Details}

REMAINING STAGES AHEAD:
- Stage 2: Release (Days 8 to 14). Let go of the story, the grudge, the obligation
- Stage 3: Action (Days 15 to 21). Do something real in the world
- Stage 4: Integration (Days 22 to 30). Make it stick past day 30

RESPONSE LANGUAGE: ${language} (Write strictly in ${language}).
${genderInstruction}

STRICT EDITING RULES:
1. "insight": Synthesize their Day 1 honest assessment with their Day 2 and Day 3 check-ins. Name the exact tension or opening that has already surfaced in their own reflections. Make this the strongest, most compelling mirror of their reality.
   - Structure the insight as 2 to 3 short paragraphs (separated by \n\n).
   - Each paragraph must contain 1 to 2 sentences.
   - Each sentence must be short, plain, and direct, under 20 words. One idea per sentence.
2. "stage2Preview": Exactly 1 concrete sentence under 20 words describing what Stage 2 (Release) will specifically unlock for this seeker's focus.
3. "stage3Preview": Exactly 1 concrete sentence under 20 words describing what Stage 3 (Action) will demand and deliver.
4. "stage4Preview": Exactly 1 concrete sentence under 20 words describing how Stage 4 (Integration) cements this shift for the long term.
5. ${SHARED_SAFETY_AND_BANNED_RULES}
6. Output MUST be ONLY valid raw JSON with this exact structure (no markdown, no backticks):
{
  "insight": "<2 to 3 short paragraphs separated by \\n\\n in ${language}>",
  "stage2Preview": "<1 short sentence preview of Release for this seeker in ${language}>",
  "stage3Preview": "<1 short sentence preview of Action for this seeker in ${language}>",
  "stage4Preview": "<1 short sentence preview of Integration for this seeker in ${language}>"
}`;

    try {
        const parsed = await callProxyAndParseJson<Partial<Day3MilestoneInsightResult>>(prompt, 'low');

        if (parsed && typeof parsed?.insight === 'string' && parsed.insight.trim().length > 0) {
            const result: Day3MilestoneInsightResult = {
                insight: cleanDashes(parsed.insight.trim()),
                stage2Preview: cleanDashes(parsed.stage2Preview?.trim() || 'Identify and shed the outdated narratives holding you in place.'),
                stage3Preview: cleanDashes(parsed.stage3Preview?.trim() || 'Execute focused, high-leverage steps that alter your day-to-day reality.'),
                stage4Preview: cleanDashes(parsed.stage4Preview?.trim() || 'Build durable habits so your new baseline remains intact beyond Step 30.'),
            };
            usePathStore.getState().saveMilestoneReview?.(cycleKey, result);
            return result;
        }

        return null;
    } catch (err) {
        console.warn('[PathPersonalization] Day 3 insight error, falling back:', err);
        return null;
    }
}

// ============================================================================
// DAY 30 CLOSE THE CYCLE COMPARISON
// ============================================================================

export interface Day30ComparisonResult {
    synthesis: string;
}

export interface GetDay30ComparisonParams {
    branch: PathBranch;
    language: Language;
    day1Answer: string;
    day30Answer: string;
    userProfile?: UserProfile | null;
}

export async function getOrFetchDay30Comparison(
    params: GetDay30ComparisonParams
): Promise<Day30ComparisonResult | null> {
    const { branch, language, day1Answer, day30Answer, userProfile } = params;
    const pathState = usePathStore.getState();
    const cycleKey = getMilestoneReviewKey(pathState.startDate, 30, branch);

    // 1. Check permanent cycle cache in path store
    const stored = pathState.getMilestoneReview?.(cycleKey) as Day30ComparisonResult | undefined;
    if (stored && typeof stored.synthesis === 'string' && stored.synthesis.trim().length > 0) {
        return { synthesis: stored.synthesis.trim() };
    }

    const onboarding = useOnboardingStore.getState();
    const rawFriction = onboarding.frictionId || userProfile?.challenge || '';
    const rawAspiration = onboarding.identityId || userProfile?.identity || userProfile?.focus || '';
    const frictionText = resolveHumanReadableFriction(rawFriction);
    const aspirationText = resolveHumanReadableAspiration(rawAspiration);
    const gender = userProfile?.identity || userProfile?.gender || onboarding.gender || '';
    const genderInstruction = buildGenderGrammarPromptSection(gender, language);

    const prompt = `You are a direct, practical guide who uses numerology and moon cycles as a framework for real-life action.
Generate the final Day 30 Cycle Synthesis for the 30-day "${branch}" path.
Compare what the seeker wrote on Day 1 with what they wrote today on Day 30.

DAY 1 STARTING STATE:
"${day1Answer || 'Uncertainty about next steps and baseline friction.'}"

DAY 30 CLOSING STATE:
"${day30Answer || 'Commitment to protecting the new baseline and personal boundaries.'}"

SEEKER PROFILE:
- Branch: ${branch}
${frictionText ? `- Core Friction: "${frictionText}"` : ''}
${aspirationText ? `- Aspiration: "${aspirationText}"` : ''}
${gender ? `- Seeker Gender: ${gender}` : ''}

RESPONSE LANGUAGE: ${language} (Write strictly in ${language}).
${genderInstruction}

STRICT EDITING RULES:
1. Contrast their initial posture on Day 1 with their conclusion on Day 30.
2. Structure the output as 2 to 3 short paragraphs (separated by \n\n).
3. Each paragraph must contain 1 to 2 sentences.
4. Each sentence must be short, plain, and direct, under 20 words. One idea per sentence.
5. Highlight the concrete shift in tone, clarity, and agency. Contrast specific phrases or emotional stances.
6. ${SHARED_SAFETY_AND_BANNED_RULES}
7. Output MUST be ONLY valid raw JSON with this exact structure (no markdown, no backticks):
{
  "synthesis": "<2 to 3 short paragraphs separated by \\n\\n in ${language}>"
}`;

    try {
        const parsed = await callProxyAndParseJson<Partial<Day30ComparisonResult>>(prompt, 'low');

        if (parsed && typeof parsed?.synthesis === 'string' && parsed.synthesis.trim().length > 0) {
            const result: Day30ComparisonResult = {
                synthesis: cleanDashes(parsed.synthesis.trim()),
            };
            usePathStore.getState().saveMilestoneReview?.(cycleKey, result);
            return result;
        }

        return null;
    } catch (err) {
        console.warn('[PathPersonalization] Day 30 comparison error, falling back:', err);
        return null;
    }
}

export type { DailyGuidancePathContext } from '../services/aiPromptRules';
import type { DailyGuidancePathContext } from '../services/aiPromptRules';

/**
 * Extracts active 30-day path context, friction/aspiration labels, today's step, and recent check-ins
 * for enriching the daily guidance prompt and breakdowns.
 */
export function getDailyGuidancePathContext(
    userProfile?: UserProfile | null,
    language: Language = 'English',
    gender?: string
): DailyGuidancePathContext {
    const pathState = usePathStore.getState();
    const onboarding = useOnboardingStore.getState();
    const resolvedGender = gender || userProfile?.identity || userProfile?.gender || onboarding.gender || '';

    // Friction & aspiration (strictly mapped to human-readable English labels)
    const rawFriction = onboarding.frictionId || userProfile?.challenge || '';
    const rawAspiration = onboarding.identityId || userProfile?.identity || userProfile?.focus || '';
    const frictionLabel = resolveHumanReadableFriction(rawFriction);
    const aspirationLabel = resolveHumanReadableAspiration(rawAspiration);

    const hasActivePath = pathState.isStarted && !pathState.isCompleted && !!pathState.branch;

    if (!hasActivePath || !pathState.branch) {
        return {
            rawFriction: rawFriction || undefined,
            frictionLabel: frictionLabel || undefined,
            rawAspiration: rawAspiration || undefined,
            aspirationLabel: aspirationLabel || undefined,
        };
    }

    const branch = pathState.branch;
    const langPack = translations[language] || translations.English;
    const branchKey = `branchLabel_${branch}` as keyof typeof langPack;
    const branchLabel = (langPack?.[branchKey] as string) || branch;

    const currentDay = pathState.currentDay;
    const skeleton = getPathStep(branch, currentDay);

    let stepTitle = skeleton?.title || '';
    let stepIntent = skeleton?.intent || '';
    if (skeleton) {
        const titleKey = skeleton.titleKey as keyof typeof langPack;
        const intentKey = skeleton.intentKey as keyof typeof langPack;
        if (titleKey && langPack?.[titleKey]) {
            stepTitle = langPack[titleKey] as string;
        }
        if (intentKey && langPack?.[intentKey]) {
            stepIntent = langPack[intentKey] as string;
        }
    }

    const allCheckIns = Object.values(pathState.checkIns) as PathCheckIn[];
    const recentCheckIns = allCheckIns
        .filter((ci) => ci.score != null || (ci.stepAnswer && ci.stepAnswer.trim().length > 0) || (ci.text && ci.text.trim().length > 0))
        .sort((a, b) => b.day - a.day)
        .slice(0, 3);

    const recentCheckInsText = recentCheckIns.length > 0
        ? recentCheckIns
            .map((ci) => {
                const parts: string[] = [`score ${ci.score}/5`];
                if (ci.stepAnswer?.trim()) parts.push(`step answer: "${ci.stepAnswer.trim()}"`);
                if (ci.text?.trim()) parts.push(`note: "${ci.text.trim()}"`);
                return `  • Day ${ci.day}: ${parts.join(', ')}`;
            })
            .join('\n')
        : undefined;

    return {
        branch,
        branchLabel,
        rawFriction: rawFriction || undefined,
        frictionLabel: frictionLabel || undefined,
        rawAspiration: rawAspiration || undefined,
        aspirationLabel: aspirationLabel || undefined,
        todayStep: skeleton
            ? {
                day: currentDay,
                title: stepTitle,
                intent: stepIntent,
            }
            : undefined,
        recentCheckInsText,
    };
}

