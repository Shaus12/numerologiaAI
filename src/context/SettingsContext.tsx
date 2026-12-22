import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { translations, Language } from '../utils/translations';
import { resolveOnboardingString } from '../utils/onboardingLocale';
import { useUser } from './UserContext';
import { useOnboardingStore } from '../../store/onboardingStore';

interface SettingsContextType {
    language: Language;
    setLanguage: (lang: Language) => void;
    t: (key: string, genderOverride?: string) => string;
    isRTL: boolean;
    textDirection: 'left' | 'right';
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [language, setLanguageState] = useState<Language>('English');
    const { userProfile } = useUser();
    const onboardingGender = useOnboardingStore((s) => s.gender);

    const effectiveGender = useMemo(() => {
        const raw = userProfile?.identity || userProfile?.gender || onboardingGender || '';
        const lower = String(raw).toLowerCase().trim();
        if (lower === 'male') return 'male';
        if (lower === 'female') return 'female';
        return 'neutral';
    }, [userProfile?.identity, userProfile?.gender, onboardingGender]);

    useEffect(() => {
        loadSettings();
    }, []);

    const loadSettings = async () => {
        try {
            const savedLang = await AsyncStorage.getItem('user_language');
            // Strict check: only update if the saved language exists in our translations
            if (savedLang && translations[savedLang as Language]) {
                setLanguageState(savedLang as Language);
            }
        } catch (error) {
            console.error('Failed to load settings:', error);
        }
    };

    const setLanguage = useCallback(async (lang: Language) => {
        try {
            if (translations[lang]) {
                setLanguageState(lang);
                await AsyncStorage.setItem('user_language', lang);
            }
        } catch (error) {
            console.error('Failed to save settings:', error);
        }
    }, []);

    const t = useCallback((key: string, genderOverride?: string) => {
        if (!key) return '';

        const currentTranslation = translations[language] || translations['English'];
        const englishTranslation = translations['English'];

        // Determine base key without gender suffixes
        const baseKey = key.replace(/_(?:masc|fem|neutral)$/, '');
        const hasSuffix = baseKey !== key;

        let g = effectiveGender;
        if (genderOverride) {
            const oLower = String(genderOverride).toLowerCase().trim();
            g = oLower === 'male' ? 'male' : oLower === 'female' ? 'female' : 'neutral';
        }
        const suffix = g === 'male' ? '_masc' : g === 'female' ? '_fem' : '_neutral';

        const lookupInDict = (dict: Record<string, string> | undefined, isGenderLang: boolean): string | undefined => {
            if (!dict) return undefined;

            // 1. If key itself exists directly in the dictionary
            if (dict[key] !== undefined) return dict[key];

            // 2. If it's a gendered language and key had no explicit suffix, try gender suffixes
            if (isGenderLang && !hasSuffix) {
                if (dict[baseKey + suffix] !== undefined) return dict[baseKey + suffix];
                if (dict[baseKey + '_neutral'] !== undefined) return dict[baseKey + '_neutral'];
            }

            // 3. Fallback from gender suffix to base key
            if (dict[baseKey] !== undefined) return dict[baseKey];

            // 4. If key was baseKey and dictionary only has gender variants, pick neutral or gender variant
            if (!hasSuffix) {
                if (dict[baseKey + '_neutral'] !== undefined) return dict[baseKey + '_neutral'];
                if (dict[baseKey + suffix] !== undefined) return dict[baseKey + suffix];
                if (dict[baseKey + '_masc'] !== undefined) return dict[baseKey + '_masc'];
                if (dict[baseKey + '_fem'] !== undefined) return dict[baseKey + '_fem'];
            }

            return undefined;
        };

        // 1. Look up in current language
        const isTargetGenderLang = language === 'Hebrew' || language === 'Arabic';
        let found = lookupInDict(currentTranslation, isTargetGenderLang);
        if (found !== undefined) return found;

        // 2. Check onboarding locale for current language
        const fromOnboarding = resolveOnboardingString(language, key)
            ?? (hasSuffix ? resolveOnboardingString(language, baseKey) : undefined);
        if (fromOnboarding !== undefined) return fromOnboarding;

        // 3. Fall back to English
        if (language !== 'English') {
            found = lookupInDict(englishTranslation, false);
            if (found !== undefined) return found;

            const fromEnglishOnboarding = resolveOnboardingString('English', key)
                ?? (hasSuffix ? resolveOnboardingString('English', baseKey) : undefined);
            if (fromEnglishOnboarding !== undefined) return fromEnglishOnboarding;
        }

        // 4. Dev-only warning for missing key
        if (__DEV__) {
            console.warn(`[i18n] Missing translation for key: "${key}" (lang: ${language})`);
        }

        return key;
    }, [language, effectiveGender]);

    const isRTL = useMemo(() => language === 'Hebrew' || language === 'Arabic', [language]);
    const textDirection = useMemo(() => (isRTL ? 'right' : 'left') as 'left' | 'right', [isRTL]);

    const contextValue = useMemo(() => ({
        language,
        setLanguage,
        t,
        isRTL,
        textDirection
    }), [language, setLanguage, t, isRTL, textDirection]);

    return (
        <SettingsContext.Provider value={contextValue}>
            {children}
        </SettingsContext.Provider>
    );
};

export const useSettings = () => {
    const context = useContext(SettingsContext);
    if (!context) {
        throw new Error('useSettings must be used within a SettingsProvider');
    }
    return context;
};
