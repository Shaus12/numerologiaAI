import type { CosmicBlueprintTeasers } from '../services/ai';

export type CosmicPreviewMeta = {
    birthDate: string;
    lifePathNumber: number;
};

let cachedTeasers: CosmicBlueprintTeasers | null = null;
let cachedMeta: CosmicPreviewMeta | null = null;

/** Called before navigating to Analysis so Paywall → Analysis can restore the same teasers without params. */
export function setCosmicPreviewPayload(teasers: CosmicBlueprintTeasers, meta: CosmicPreviewMeta): void {
    cachedTeasers = teasers;
    cachedMeta = meta;
}

export function getCosmicPreviewPayload(): { teasers: CosmicBlueprintTeasers; meta: CosmicPreviewMeta } | null {
    if (!cachedTeasers || !cachedMeta) return null;
    return { teasers: cachedTeasers, meta: cachedMeta };
}

/** Clear in-memory preview after account deletion or full sign-out. */
export function clearCosmicPreviewCache(): void {
    cachedTeasers = null;
    cachedMeta = null;
}
