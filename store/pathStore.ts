import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

import type { PathBranch, PathStepSkeleton } from '../src/data/pathSkeletons';
export type { PathBranch, PathStepSkeleton };
import { getPathStep } from '../src/data/pathSkeletons';
import { getTodayLocalDateKey } from '../src/utils/dailyBlueprintStorage';
import { useOnboardingStore } from './onboardingStore';

export const THIRTY_DAY_PATH_STORAGE_KEY = '@thirty_day_path_data_v1';

export interface PathCheckIn {
    day: number;
    score: number; // 1 to 5
    text?: string;
    stepAnswer?: string;
    completedAt: string; // ISO date string
}

export type StepCompletionResult =
    | { success: true; unlockedNextDay: number; isCompleted: boolean }
    | { success: false; reason: 'locked_until_tomorrow' | 'path_not_started' | 'invalid_day' };

export interface PathState {
    branch: PathBranch | null;
    startDate: string | null;
    currentDay: number; // 1 to 30
    completedDays: number[];
    checkIns: Record<number, PathCheckIn>;
    milestoneReviews: Record<string, any>; // Keyed by startDate + day + branch
    lastCompletedDateKey: string | null; // Local calendar date key: YYYY-MM-DD
    isStarted: boolean;
    isCompleted: boolean;

    // Actions
    startPath: (branch: PathBranch) => void;
    completeDay: (day: number, checkIn: { score: number; text?: string; stepAnswer?: string }) => StepCompletionResult;
    saveStepAnswer: (day: number, stepAnswer: string) => void;
    resetPath: () => void;
    hasCompletedDay: (day: number) => boolean;
    getCheckInForDay: (day: number) => PathCheckIn | undefined;
    saveMilestoneReview: (key: string, data: any) => void;
    getMilestoneReview: (key: string) => any;
    clearMilestoneReviews: () => void;
    getCurrentStep: () => PathStepSkeleton | null;
    isStepAvailableToday: () => boolean;
    isNextStepLockedUntilTomorrow: () => boolean;
    getNextStepMessageKey: () => string;
}

/**
 * Builds the permanent per-cycle key for milestone reviews (Day 3 insight, 7/14/21 reviews, Day 30 comparison).
 * Format: `${startDate}_${day}_${branch}`
 */
export function getMilestoneReviewKey(
    startDate: string | null | undefined,
    day: number,
    branch: string
): string {
    return `${startDate || 'active'}_${day}_${branch}`;
}

const initialState = {
    branch: null as PathBranch | null,
    startDate: null as string | null,
    currentDay: 1,
    completedDays: [] as number[],
    checkIns: {} as Record<number, PathCheckIn>,
    milestoneReviews: {} as Record<string, any>,
    lastCompletedDateKey: null as string | null,
    isStarted: false,
    isCompleted: false,
};

/**
 * Resolves a 30-day path branch from branchId, focusId, and relationshipStatus.
 *
 * Mappings:
 * - love + single → 'love_single'
 * - love + relationship / in_relationship / married → 'love_rel'
 * - wellness / health → 'wellness'
 * - career / work / money → 'career'
 * - growth / spiritual / other → 'growth'
 */
export function resolvePathBranch(
    branchId?: string | null,
    focusId?: string | null,
    relationshipStatus?: string | null
): PathBranch {
    // Exact 30-day branch provided
    if (
        branchId === 'love_single' ||
        branchId === 'love_rel' ||
        branchId === 'career' ||
        branchId === 'growth' ||
        branchId === 'wellness'
    ) {
        return branchId;
    }

    const normFocus = (focusId || branchId || '').toLowerCase().trim();
    const normStatus = (relationshipStatus || '').toLowerCase().trim();

    if (normFocus === 'love') {
        if (
            normStatus === 'in_relationship' ||
            normStatus === 'relationship' ||
            normStatus === 'married' ||
            normStatus === 'complicated' ||
            normStatus === 'engaged'
        ) {
            return 'love_rel';
        }
        return 'love_single';
    }

    if (normFocus === 'career' || normFocus === 'work' || normFocus === 'money') {
        return 'career';
    }

    if (normFocus === 'wellness' || normFocus === 'health') {
        return 'wellness';
    }

    if (normFocus === 'growth' || normFocus === 'spiritual') {
        return 'growth';
    }

    return 'growth';
}

/**
 * Helper to dynamically resolve the current user's branch from onboarding store
 * or saved userProfile in AsyncStorage.
 */
export async function resolveCurrentBranch(): Promise<PathBranch> {
    const ob = useOnboardingStore.getState();
    if (ob.branchId || ob.focusId) {
        return resolvePathBranch(ob.branchId, ob.focusId, ob.relationshipStatus);
    }
    try {
        const raw = await AsyncStorage.getItem('userProfile');
        if (raw) {
            const profile = JSON.parse(raw);
            return resolvePathBranch(
                profile.branchId,
                profile.focus,
                profile.relationshipStatus || profile.status
            );
        }
    } catch (_) {}
    return 'growth';
}

export const usePathStore = create<PathState>()(
    persist(
        (set, get) => ({
            ...initialState,

            startPath: (branch: PathBranch) => {
                set((state) => {
                    // If already started with this branch and has progress, keep existing progress
                    if (state.isStarted && state.branch === branch) {
                        return state;
                    }
                    return {
                        branch,
                        startDate: state.startDate || new Date().toISOString(),
                        currentDay: 1,
                        completedDays: [],
                        checkIns: {},
                        milestoneReviews: {},
                        lastCompletedDateKey: null,
                        isStarted: true,
                        isCompleted: false,
                    };
                });
            },

            saveStepAnswer: (day: number, stepAnswer: string) => {
                const clampedDay = Math.min(30, Math.max(1, Math.round(day)));
                const trimmed = stepAnswer.trim();
                set((state) => {
                    const existingCi = state.checkIns[clampedDay];
                    return {
                        checkIns: {
                            ...state.checkIns,
                            [clampedDay]: {
                                ...(existingCi || {
                                    day: clampedDay,
                                    score: 3,
                                    completedAt: new Date().toISOString(),
                                }),
                                stepAnswer: trimmed || undefined,
                            },
                        },
                    };
                });
            },

            completeDay: (day: number, checkInData: { score: number; text?: string; stepAnswer?: string }): StepCompletionResult => {
                const state = get();
                if (!state.isStarted) {
                    return { success: false, reason: 'path_not_started' };
                }

                const clampedDay = Math.min(30, Math.max(1, Math.round(day)));
                const clampedScore = Math.min(5, Math.max(1, Math.round(checkInData.score)));
                const todayKey = getTodayLocalDateKey();
                const alreadyCompletedThisDay = state.completedDays.includes(clampedDay);

                // Limit progress to one new step per local calendar day:
                // If a step was already completed today and this is a NEW uncompleted step, lock until tomorrow
                if (!alreadyCompletedThisDay && state.lastCompletedDateKey === todayKey) {
                    return { success: false, reason: 'locked_until_tomorrow' };
                }

                const now = new Date().toISOString();
                const nextCompletedDays = alreadyCompletedThisDay
                    ? state.completedDays
                    : [...state.completedDays, clampedDay].sort((a, b) => a - b);

                const existingCi = state.checkIns[clampedDay];
                const resolvedStepAnswer = checkInData.stepAnswer !== undefined
                    ? (checkInData.stepAnswer.trim() || undefined)
                    : existingCi?.stepAnswer;

                const nextCheckIns: Record<number, PathCheckIn> = {
                    ...state.checkIns,
                    [clampedDay]: {
                        day: clampedDay,
                        score: clampedScore,
                        text: checkInData.text?.trim() || undefined,
                        stepAnswer: resolvedStepAnswer,
                        completedAt: existingCi?.completedAt || now,
                    },
                };

                // Path advances by completion, not by calendar.
                // Advance currentDay to the next day if completing currentDay or beyond (capped at 30).
                let nextCurrentDay = state.currentDay;
                if (clampedDay >= state.currentDay && clampedDay < 30) {
                    nextCurrentDay = clampedDay + 1;
                }

                const isCompleted = nextCompletedDays.includes(30);

                set({
                    completedDays: nextCompletedDays,
                    checkIns: nextCheckIns,
                    currentDay: nextCurrentDay,
                    lastCompletedDateKey: todayKey,
                    isCompleted: state.isCompleted || isCompleted,
                });

                // Silence today's notification upon completion and reschedule for the next waiting step at 8am
                import('../src/utils/notifications')
                    .then((m) => {
                        m.cancelPathNotificationOnStepComplete()
                            .then(() => m.scheduleNextPathNotification())
                            .catch(() => {});
                    })
                    .catch(() => {});

                return {
                    success: true,
                    unlockedNextDay: nextCurrentDay,
                    isCompleted: state.isCompleted || isCompleted,
                };
            },

            resetPath: () => {
                set(() => ({ ...initialState }));
            },

            hasCompletedDay: (day: number) => {
                return get().completedDays.includes(day);
            },

            getCheckInForDay: (day: number) => {
                return get().checkIns[day];
            },

            saveMilestoneReview: (key: string, data: any) => {
                set((state) => ({
                    milestoneReviews: {
                        ...(state.milestoneReviews || {}),
                        [key]: data,
                    },
                }));
            },

            getMilestoneReview: (key: string) => {
                return (get().milestoneReviews || {})[key];
            },

            clearMilestoneReviews: () => {
                set({ milestoneReviews: {} });
            },

            getCurrentStep: () => {
                const state = get();
                if (!state.branch) return null;
                return getPathStep(state.branch, state.currentDay);
            },

            isStepAvailableToday: () => {
                const state = get();
                if (!state.isStarted || state.isCompleted) return false;
                const todayKey = getTodayLocalDateKey();
                // If no step completed today, today's step is ready and available
                return state.lastCompletedDateKey !== todayKey;
            },

            isNextStepLockedUntilTomorrow: () => {
                const state = get();
                if (!state.isStarted || state.isCompleted) return false;
                const todayKey = getTodayLocalDateKey();
                // If a step was completed today, the next step is locked until tomorrow
                return state.lastCompletedDateKey === todayKey;
            },

            getNextStepMessageKey: () => {
                const state = get();
                if (!state.isStarted) return '';
                if (state.isCompleted) return 'pathCompleted';
                const todayKey = getTodayLocalDateKey();
                if (state.lastCompletedDateKey === todayKey) {
                    return 'pathNextStepUnlocksTomorrow';
                }
                return 'pathNextStepAvailable';
            },
        }),
        {
            name: THIRTY_DAY_PATH_STORAGE_KEY,
            storage: createJSONStorage(() => AsyncStorage),
        }
    )
);
