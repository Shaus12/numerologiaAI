export type RootStackParamList = {
    Splash: undefined;
    Settings: undefined;
    Paywall: { variant?: 'onboarding' };
    Welcome: undefined;
    OnboardingFlow: undefined;
    Language: undefined;
    Name: undefined;
    Identity: undefined;
    Birthdate: undefined;
    Focus: undefined;
    Challenge: undefined;
    AIConsent: { userData: any };
    LoadingAnalysis: undefined;
    /** Cosmic preview after onboarding; params optional when reopening from Paywall (uses in-memory cache). */
    Analysis: {
        astrologyTeaser?: string;
        numerologyTeaser?: string;
        tarotTeaser?: string;
        birthDate?: string;
        lifePathNumber?: number;
    };
    Calculating: { userData: any };
    AnalysisComplete: {
        reading: string;
        lifePath: number | string;
        destiny: number | string;
        soulUrge: number | string;
        personality: number | string;
        language: string;
        personalYear: number | string;
        dailyNumber: number | string;
        /** For zodiac + deterministic tarot hero (optional; falls back to saved profile). */
        birthdate?: string;
        name?: string;
        /** Structured teasers from Gemini (same content as `reading` split into three paragraphs when present). */
        cosmicTeasers?: {
            astrologyTeaser: string;
            numerologyTeaser: string;
            tarotTeaser: string;
        };
        astrologyTeaser?: string;
        numerologyTeaser?: string;
        tarotTeaser?: string;
        /** When true, "Enter My Sanctuary" routes to NotificationPermission before MainTabs (post-Calculating onboarding). */
        promptForNotifications?: boolean;
    };
    /** Soft ask for push notifications after onboarding; params are passed through to MainTabs. */
    NotificationPermission?: (Partial<RootStackParamList['MainTabs']> & {
        variant?: 'path' | 'onboarding' | 'evening';
    }) | undefined;
    MainTabs: {
        reading: string;
        lifePath: number | string;
        destiny: number | string;
        soulUrge: number | string;
        personality: number | string;
        language: string;
        personalYear: number | string;
        dailyNumber: number | string;
    };
    ConnectionReading: { connectionId: string };
    PathStep?: {
        day?: number;
        fromOnboarding?: boolean;
        mainParams?: Partial<RootStackParamList['MainTabs']>;
    };
    Milestone: {
        day: number;
    };
    PhoneNumberEnergy: undefined;
    NameEnergy: undefined;
    DateEnergy: undefined;
    HomeEnergy: undefined;
    PrivacyPolicy: undefined;
    TermsOfUse: undefined;
};

export type MainTabParamList = {
    Vault: undefined;
    Home: {
        name: string;
        reading: string;
        lifePath: number | string;
        destiny: number | string;
        soulUrge: number | string;
        personality: number | string;
        language: string;
        personalYear: number | string;
        dailyNumber: number | string;
    };
    Oracle: {
        lifePath: number | string;
        language: string;
    };
    Forecast: undefined;
    Profile: {
        name: string;
        reading: string;
        lifePath: number | string;
        destiny: number | string;
        soulUrge: number | string;
        personality: number | string;
        language: string;
        personalYear: number | string;
        dailyNumber: number | string;
    };
};
