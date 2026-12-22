/**
 * Shared AI prompt rules, safety guardrails, and banned phrase lists.
 * Used across 30-Day Path personalization, daily guidance generation, and Oracle.
 */

import { translations, type Language } from '../utils/translations';

export const BANNED_SPIRITUAL_PHRASES = [
    'the universe',
    'energy is shifting',
    'manifest',
    'align with',
    'divine',
    'cosmic energies align',
    'trust the universe',
    'new paths are opening',
    'the stars align',
] as const;

export const BANNED_PHRASES_RULE = `BANNED: Vague spiritual filler. Never use phrases like: "the universe", "energy is shifting", "manifest", "align with", "divine", "cosmic energies align", "trust the universe", "new paths are opening", "the stars align". Every sentence must say something specific, real, and actionable.`;

export const SAFETY_GUARDRAIL_RULE = `SAFETY GUARDRAIL (CRITICAL): Never give medical, psychological, or financial advice. If any check-in, reflection, or input suggests real distress (self-harm, crisis, severe health symptoms), do not coach or predict. Gently suggest seeking support from a qualified professional or someone trusted.`;

export const GROUNDED_IN_USER_DATA_RULE = `GROUNDED IN USER DATA ONLY (CRITICAL):
- Every specific detail MUST come strictly from the user's own data (onboarding answers, Day 1 text, check-ins).
- NEVER invent times (e.g. "at 11 AM"), events, people, places, or physical sensations (e.g. "knot in your throat", "tightness in your chest").
- When referencing the personal daily number, strictly use the app's defined keyword (e.g. "a Foundation day", NEVER "4 energy").`;

export const WRITING_STYLE_RULES = `WRITING STYLE RULES (MANDATORY):
- Never use em dashes (—) or en dashes (–) as punctuation. Use a period or comma instead.
- Short, plain sentences, under ~20 words each. One idea per sentence.
- Questions and instructions must be direct and easy to answer on first read.`;

export const SHARED_SAFETY_AND_BANNED_RULES = `
${BANNED_PHRASES_RULE}
${SAFETY_GUARDRAIL_RULE}
${GROUNDED_IN_USER_DATA_RULE}
${WRITING_STYLE_RULES}
`.trim();

/**
 * Returns the app's canonical meaning keyword for a personal day number (1-9, 11, 22, 33),
 * matching the exact string shown on HomeScreen.
 */
export function getAppPersonalDayMeaning(dayNum: number, language: Language = 'English'): string {
    const langPack = translations[language] || translations['English'];
    const key = `numMeaning${dayNum}`;
    return langPack?.[key] || translations['English']?.[key] || langPack?.['numMeaningDefault'] || 'Alignment';
}

/**
 * Strict instruction requiring the model to use the app's own defined meaning for the personal day number,
 * never substituting its own external numerology interpretation.
 */
export function buildPersonalDayMeaningRule(dayNum: number, meaning: string): string {
    return `PERSONAL DAY NUMBER MEANING RULE (CRITICAL):
- Today's Personal Day Number is ${dayNum} (App-defined meaning: "${meaning}").
- When referencing or interpreting Personal Day Number ${dayNum}, you MUST strictly and exclusively use the app's defined meaning ("${meaning}").
- NEVER substitute your own external numerology interpretation, definitions, or alternative keywords for Day ${dayNum}.`;
}

/**
 * Strict instruction ensuring daily guidance complements today's path step rather than restating it.
 */
export const PATH_STEP_COMPLEMENT_RULE = `PATH STEP COMPLEMENTARITY (CRITICAL):
- The guidance MUST complement today's path step, NOT restate, repeat, or summarize it.
- Do NOT simply tell the seeker to do the step again or repeat the step instruction.
- Reference the step as grounding context, but add a distinctly different angle:
  * How today's Personal Daily Number or Tarot card creates internal leverage, timing, or emotional posture around executing this step.
  * What hidden frictions, traps, or blindspots to watch for in other areas of life (career, relationships, energy) while their focus is on this step.
  * Give fresh perspective that expands on their path work rather than reciting it.
- CONCRETE CONTRAST:
  * RESTATING (BAD): If today's step is "The drain list" (identifying 3 draining obligations at work), the guidance MUST NOT say: "Take 10 minutes today to write down what drains you at work so you can stop doing it." (FAIL: This merely parrots the step's mechanical instruction).
  * ADDING A NEW ANGLE (GOOD): If today's step is "The drain list", the guidance SHOULD say: "You said meetings drain you most. Today is a Foundation day, so instead of cutting anything yet, notice which meeting you'd miss least. That's the first one to question next week." (PASS: Grounded in the user's actual data, uses the app's defined keyword, and gives tactical perspective without repeating the assignment).`;

/**
 * Strict instruction ensuring the 3 daily breakdown categories do not open formulaically (e.g. "Pisces, ...").
 */
export const CATEGORY_VARIATION_RULE = `CATEGORY VARIATION (CRITICAL):
- The three breakdown categories (Career, Love/Relationships, Personal Growth) MUST NOT all open the same way.
- NEVER start each category with the seeker's zodiac sign (e.g. NEVER write "Pisces, ...", "Pisces, ...", "Pisces, ...").
- Vary the sentence openings and perspective naturally across the three categories (e.g. lead one with an immediate concrete action or tension, another with the tarot archetype or relational dynamic, and the third with the daily numerological rhythm).`;

export interface DailyGuidancePathContext {
    branch?: string;
    branchLabel?: string;
    rawFriction?: string;
    frictionLabel?: string;
    rawAspiration?: string;
    aspirationLabel?: string;
    todayStep?: {
        day: number;
        title: string;
        intent?: string;
    };
    recentCheckInsText?: string;
}

/**
 * Instruction allowing the Oracle to selectively recall past questions and check-in reflections.
 */
export const ORACLE_MEMORY_CONTINUITY_RULE = `MEMORY & CONTINUITY (USE WHEN RELEVANT):
- You have memory of the seeker's recent Oracle conversations and their active 30-day path check-in reflections.
- When genuinely relevant to their current question, you may naturally refer back to something they previously asked or wrote (e.g. "Two days ago you hesitated to speak up; today the 8 demands you make your position clear.").
- NATURAL & SELECTIVE: Do NOT force past references into every reply. Only invoke memory when it exposes a repeated cycle, unresolved friction, or directly sharpens your calculated ruling.`;

/**
 * Formats recent conversation history (last 5 exchanges) and path check-ins into a concise summary block.
 */
export function formatOracleMemorySummary(
    history?: { question: string; answer: string }[],
    pathContext?: DailyGuidancePathContext
): string {
    const sections: string[] = [];

    // 1. Path context & check-ins
    if (pathContext && (pathContext.branch || pathContext.frictionLabel || pathContext.todayStep || pathContext.recentCheckInsText)) {
        const pathLines: string[] = [];
        if (pathContext.branchLabel || pathContext.branch) {
            pathLines.push(`• Focus Branch: ${pathContext.branchLabel || pathContext.branch}`);
        }
        if (pathContext.frictionLabel) {
            pathLines.push(`• Core Tension / Friction: "${pathContext.frictionLabel}"`);
        }
        if (pathContext.todayStep) {
            pathLines.push(`• Today's Path Step (Day ${pathContext.todayStep.day}): "${pathContext.todayStep.title}"${pathContext.todayStep.intent ? `. ${pathContext.todayStep.intent}` : ''}`);
        }
        if (pathContext.recentCheckInsText) {
            pathLines.push(`• Recent Path Check-ins:\n${pathContext.recentCheckInsText}`);
        }
        sections.push(`ACTIVE 30-DAY PATH CONTEXT:\n${pathLines.join('\n')}`);
    }

    // 2. Saved conversation history (up to last 5, latest first or chronological)
    if (history && history.length > 0) {
        // Take up to 5 entries
        const recentExchanges = history.slice(0, 5);
        const historyLines = recentExchanges.map((h, idx) => {
            const q = h.question.trim().replace(/\s+/g, ' ');
            const shortQ = q.length > 100 ? `${q.slice(0, 97)}...` : q;
            // Extract first sentence or max 120 chars for answer to keep prompt compact
            const rawAns = h.answer.trim().replace(/\s+/g, ' ');
            const firstSentenceMatch = rawAns.match(/^.*?[.!?](\s|$)/);
            const firstSentence = firstSentenceMatch ? firstSentenceMatch[0].trim() : rawAns;
            const shortA = firstSentence.length > 120 ? `${firstSentence.slice(0, 117)}...` : firstSentence;
            return `  [${idx + 1}] Seeker asked: "${shortQ}" → Oracle ruled: "${shortA}"`;
        });
        sections.push(`RECENT ORACLE CONVERSATION HISTORY (Last ${historyLines.length} exchanges):\n${historyLines.join('\n')}`);
    }

    if (sections.length === 0) return '';
    return `\nSEEKER MEMORY & CONTEXT:\n${sections.join('\n\n')}\n`;
}

