/**
 * Full 78-card Rider–Waite–style Tarot deck metadata + deterministic daily draw.
 */

export type TarotCardType = 'major' | 'minor';

export type TarotCard = {
    id: string;
    name: string;
    type: TarotCardType;
    /** Fallback asset path pattern until real card art exists */
    imagePlaceholder: string;
};

/** Canonical ids + display names for the 22 Major Arcana (0–XXI). */
const MAJOR_ARCANA: readonly { id: string; name: string }[] = [
    { id: 'the_fool', name: 'The Fool' },
    { id: 'the_magician', name: 'The Magician' },
    { id: 'the_high_priestess', name: 'The High Priestess' },
    { id: 'the_empress', name: 'The Empress' },
    { id: 'the_emperor', name: 'The Emperor' },
    { id: 'the_hierophant', name: 'The Hierophant' },
    { id: 'the_lovers', name: 'The Lovers' },
    { id: 'the_chariot', name: 'The Chariot' },
    { id: 'strength', name: 'Strength' },
    { id: 'the_hermit', name: 'The Hermit' },
    { id: 'wheel_of_fortune', name: 'Wheel of Fortune' },
    { id: 'justice', name: 'Justice' },
    { id: 'the_hanged_man', name: 'The Hanged Man' },
    { id: 'death', name: 'Death' },
    { id: 'temperance', name: 'Temperance' },
    { id: 'the_devil', name: 'The Devil' },
    { id: 'the_tower', name: 'The Tower' },
    { id: 'the_star', name: 'The Star' },
    { id: 'the_moon', name: 'The Moon' },
    { id: 'the_sun', name: 'The Sun' },
    { id: 'judgement', name: 'Judgement' },
    { id: 'the_world', name: 'The World' },
];

function buildMajorArcana(): TarotCard[] {
    return MAJOR_ARCANA.map(({ id, name }) => ({
        id,
        name,
        type: 'major' as const,
        imagePlaceholder: `assets/images/tarot/major/${id}.png`,
    }));
}

const SUITS = ['wands', 'cups', 'swords', 'pentacles'] as const;

/** Pip & court ranks for minors (14 per suit) */
const MINOR_RANKS: readonly { idPart: string; display: string }[] = [
    { idPart: 'ace', display: 'Ace' },
    { idPart: '2', display: 'Two' },
    { idPart: '3', display: 'Three' },
    { idPart: '4', display: 'Four' },
    { idPart: '5', display: 'Five' },
    { idPart: '6', display: 'Six' },
    { idPart: '7', display: 'Seven' },
    { idPart: '8', display: 'Eight' },
    { idPart: '9', display: 'Nine' },
    { idPart: '10', display: 'Ten' },
    { idPart: 'page', display: 'Page' },
    { idPart: 'knight', display: 'Knight' },
    { idPart: 'queen', display: 'Queen' },
    { idPart: 'king', display: 'King' },
];

function capitalize(word: string): string {
    return word.charAt(0).toUpperCase() + word.slice(1);
}

function buildMinorArcana(): TarotCard[] {
    const cards: TarotCard[] = [];
    for (const suit of SUITS) {
        const suitTitle = capitalize(suit);
        for (const rank of MINOR_RANKS) {
            const id = `${suit}_${rank.idPart}`;
            const name =
                rank.display === 'Ace'
                    ? `Ace of ${suitTitle}`
                    : ['Page', 'Knight', 'Queen', 'King'].includes(rank.display)
                      ? `${rank.display} of ${suitTitle}`
                      : `${rank.display} of ${suitTitle}`;
            cards.push({
                id,
                name,
                type: 'minor',
                imagePlaceholder: `assets/images/tarot/minor/${id}.png`,
            });
        }
    }
    return cards;
}

/** All 78 cards: 22 Major + 56 Minor (standard ordering). */
export const TAROT_DECK: readonly TarotCard[] = [...buildMajorArcana(), ...buildMinorArcana()] as const;

/** Sanity check at module load */
if (TAROT_DECK.length !== 78) {
    console.warn(`tarotDeck: expected 78 cards, got ${TAROT_DECK.length}`);
}

function hashSeed(seed: string): number {
    let h = 0;
    for (let i = 0; i < seed.length; i++) {
        h = (Math.imul(31, h) + seed.charCodeAt(i)) | 0;
    }
    return Math.abs(h);
}

/**
 * Deterministic daily card: same `userId` + same calendar `dateString` (`YYYY-MM-DD`) ⇒ same card.
 * Closing/reopening the app does not change the pick until the date changes.
 */
export function drawDailyCard(userId: string, dateString: string): TarotCard {
    const seed = `${userId}|${dateString}`;
    const idx = hashSeed(seed) % TAROT_DECK.length;
    return TAROT_DECK[idx];
}
