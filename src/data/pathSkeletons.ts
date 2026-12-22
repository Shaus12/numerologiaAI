import rawSkeletons from './pathSkeletons.json';

export type PathBranch = 'love_single' | 'love_rel' | 'career' | 'growth' | 'wellness';
export type PathStage = 'clarity' | 'release' | 'action' | 'integration';

export interface PathStepSkeleton {
    day: number;
    stage: PathStage;
    titleKey: string;
    intentKey: string;
    title: string;
    intent: string;
    isReviewDay: boolean;
    checkInQuestion: string;
}

export interface StageInfo {
    stage: PathStage;
    nameKey: string;
    purposeKey: string;
    defaultName: string;
    defaultPurpose: string;
    startDay: number;
    endDay: number;
}

export const PATH_STAGES: Record<PathStage, StageInfo> = {
    clarity: {
        stage: 'clarity',
        nameKey: 'path_stage_clarity_name',
        purposeKey: 'path_stage_clarity_purpose',
        defaultName: 'Clarity',
        defaultPurpose: 'See the situation as it actually is',
        startDay: 1,
        endDay: 7,
    },
    release: {
        stage: 'release',
        nameKey: 'path_stage_release_name',
        purposeKey: 'path_stage_release_purpose',
        defaultName: 'Release',
        defaultPurpose: 'Let go of the story, the grudge, the obligation',
        startDay: 8,
        endDay: 14,
    },
    action: {
        stage: 'action',
        nameKey: 'path_stage_action_name',
        purposeKey: 'path_stage_action_purpose',
        defaultName: 'Action',
        defaultPurpose: 'Do something real in the world',
        startDay: 15,
        endDay: 21,
    },
    integration: {
        stage: 'integration',
        nameKey: 'path_stage_integration_name',
        purposeKey: 'path_stage_integration_purpose',
        defaultName: 'Integration',
        defaultPurpose: 'Make it stick past day 30',
        startDay: 22,
        endDay: 30,
    },
};

export const CHECK_IN_QUESTIONS: Record<PathBranch, { key: string; defaultQuestion: string }> = {
    love_single: {
        key: 'path_checkin_q_love_single',
        defaultQuestion: 'How open did you feel today?',
    },
    love_rel: {
        key: 'path_checkin_q_love_rel',
        defaultQuestion: 'How close did you feel to them today?',
    },
    career: {
        key: 'path_checkin_q_career',
        defaultQuestion: 'How clear are you about your next move?',
    },
    growth: {
        key: 'path_checkin_q_growth',
        defaultQuestion: 'How much did you act like the person you want to be?',
    },
    wellness: {
        key: 'path_checkin_q_wellness',
        defaultQuestion: 'How much did you have in the tank today?',
    },
};

export const DAY_1_FREE_TEXT_PROMPT = {
    key: 'path_checkin_day1_freetext',
    defaultPrompt: "In one sentence, what's on your mind right now?",
};

export const PATH_SKELETONS = rawSkeletons as Record<PathBranch, Record<string, PathStepSkeleton>>;

export function getStageForDay(day: number): PathStage {
    if (day <= 7) return 'clarity';
    if (day <= 14) return 'release';
    if (day <= 21) return 'action';
    return 'integration';
}

export function getPathStep(branch: PathBranch, day: number): PathStepSkeleton | null {
    const clampedDay = Math.max(1, Math.min(30, day));
    const branchSkeletons = PATH_SKELETONS[branch];
    if (!branchSkeletons) return null;
    return branchSkeletons[String(clampedDay)] ?? null;
}
