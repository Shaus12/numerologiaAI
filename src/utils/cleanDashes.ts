/**
 * Utility to eliminate em dashes (—) and en dashes (–) from AI responses and static text.
 * Sensibly replaces dashes with a period or comma based on sentence structure and capitalization.
 */
export function cleanDashes(text: string): string {
    if (!text || typeof text !== 'string') return text;

    // 1. Spaced dashes before a capitalized word (new sentence/thought) -> '. '
    let res = text.replace(/[\t ]*[—–][\t ]+(?=[A-Z\u0410-\u042F\u05D0-\u05EA])/g, '. ');

    // 2. Spaced dashes before lowercase or mid-sentence -> ', '
    res = res.replace(/[\t ]+[—–][\t ]+/g, ', ');

    // 3. Unspaced dashes before capitalized word -> '. '
    res = res.replace(/[—–](?=[A-Z\u0410-\u042F\u05D0-\u05EA])/g, '. ');

    // 4. Any remaining em or en dashes -> ', '
    res = res.replace(/[—–]/g, ', ');

    // 5. Clean up punctuation, duplicate marks, and trailing commas
    res = res
        .replace(/,\s*\./g, '.')
        .replace(/\.\s*\./g, '.')
        .replace(/,\s*,/g, ',')
        .replace(/,\s*([?!])/g, '$1')
        .replace(/,\s*$/gm, '.')
        .replace(/\s+\./g, '.')
        .replace(/\s{2,}/g, ' ')
        .trim();

    return res;
}
