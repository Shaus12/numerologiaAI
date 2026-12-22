import React, { createContext, useContext, useEffect, useState, useCallback, useMemo, useRef, ReactNode } from 'react';
import { InteractionManager, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Purchases, { CustomerInfo, PurchasesPackage, LOG_LEVEL } from 'react-native-purchases';
import { RevenueCatConfig } from '../constants/RevenueCat';
import { usePathStore, resolveCurrentBranch } from '../../store/pathStore';

const IS_PRO_CACHE_KEY = 'rc_is_pro_cached';

interface RevenueCatContextType {
    isPro: boolean;
    hasBillingIssue: boolean;
    isLoading: boolean;
    purchasePackage: (pack: PurchasesPackage) => Promise<void>;
    restorePurchases: () => Promise<CustomerInfo | null>;
    presentPaywall: () => Promise<boolean>;
    presentCustomerCenter: () => Promise<void>;
}

const RevenueCatContext = createContext<RevenueCatContextType | undefined>(undefined);

export const useRevenueCat = () => {
    const context = useContext(RevenueCatContext);
    if (!context) {
        throw new Error('useRevenueCat must be used within a RevenueCatProvider');
    }
    return context;
};

/** True only when the app’s Pro entitlement ("NumerologiaAI Pro") is active. */
export function computeIsPro(info: CustomerInfo | null): boolean {
    if (!info?.entitlements) return false;

    const active = info.entitlements.active || {};
    return active[RevenueCatConfig.entitlementId] !== undefined;
}

/** True when customer info indicates a billing issue (e.g. payment retry / grace period state). */
export function computeHasBillingIssue(info: CustomerInfo | null): boolean {
    if (!info?.entitlements) return false;
    const all = Object.values(info.entitlements.all || {});
    return all.some((ent) => ent.billingIssueDetectedAt !== null && (ent.isActive || ent.willRenew));
}

async function ensureConfigured(): Promise<boolean> {
    try {
        if (Platform.OS !== 'android' && Platform.OS !== 'ios') return false;
        const isConfigured = await Purchases.isConfigured();
        if (!isConfigured) {
            const apiKey = Platform.OS === 'ios' ? RevenueCatConfig.iosApiKey : RevenueCatConfig.androidApiKey;
            Purchases.configure({ apiKey });
        }
        return true;
    } catch (e) {
        console.error('RevenueCat configure error:', e);
        return false;
    }
}

export const RevenueCatProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [isPro, setIsPro] = useState(false);
    const [hasBillingIssue, setHasBillingIssue] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const configuredRef = useRef(false);

    const updateIsPro = useCallback((newPro: boolean) => {
        setIsPro(prev => {
            if (prev === newPro) return prev;
            AsyncStorage.setItem(IS_PRO_CACHE_KEY, JSON.stringify(newPro)).catch(() => {});
            return newPro;
        });
    }, []);

    const updateCustomerStatus = useCallback((info: CustomerInfo | null) => {
        if (!info) return;
        const activePro = computeIsPro(info);
        updateIsPro(activePro);
        setHasBillingIssue(computeHasBillingIssue(info));

        // Start the path for existing subscribers on app launch & CustomerInfo update
        if (activePro && !usePathStore.getState().isStarted) {
            resolveCurrentBranch()
                .then((branch) => {
                    if (!usePathStore.getState().isStarted) {
                        usePathStore.getState().startPath(branch);
                    }
                })
                .catch(() => {});
        }
    }, [updateIsPro]);

    useEffect(() => {
        if (isPro && !usePathStore.getState().isStarted) {
            resolveCurrentBranch()
                .then((branch) => {
                    if (!usePathStore.getState().isStarted) {
                        usePathStore.getState().startPath(branch);
                    }
                })
                .catch(() => {});
        }
    }, [isPro]);

    useEffect(() => {
        let cancelled = false;
        let listenerAdded = false;

        const updateListener = (info: CustomerInfo) => {
            if (!cancelled) updateCustomerStatus(info);
        };

        /**
         * Do not hydrate `isPro` from AsyncStorage on cold start — a stale `true` causes “ghost Pro.”
         * `isLoading` stays true until `getCustomerInfo()` completes so the first meaningful frame uses server/SDK state.
         */
        const initRC = async () => {
            try {
                Purchases.setLogLevel(LOG_LEVEL.ERROR);
                const ok = await ensureConfigured();
                if (!ok || cancelled) return;

                configuredRef.current = true;

                const info = await Purchases.getCustomerInfo();
                if (cancelled) return;
                if (info) {
                    updateCustomerStatus(info);
                }

                try {
                    Purchases.addCustomerInfoUpdateListener(updateListener);
                    listenerAdded = true;
                } catch (_) {}
            } catch (e) {
                console.error('RevenueCat init error:', e);
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        };

        const handle = InteractionManager.runAfterInteractions(() => {
            if (!cancelled) void initRC();
        });

        return () => {
            cancelled = true;
            handle.cancel();
            if (listenerAdded) {
                try {
                    Purchases.removeCustomerInfoUpdateListener(updateListener);
                } catch (_) {}
            }
        };
    }, [updateCustomerStatus]);

    const purchasePackage = useCallback(async (pack: PurchasesPackage) => {
        if (!configuredRef.current) await ensureConfigured();
        try {
            const { customerInfo: info } = await Purchases.purchasePackage(pack);
            if (info) updateCustomerStatus(info);
        } catch (e: any) {
            console.error('Purchase error:', e);
            throw e;
        }
    }, [updateCustomerStatus]);

    const restorePurchases = useCallback(async () => {
        if (!configuredRef.current) await ensureConfigured();
        try {
            const info = await Purchases.restorePurchases();
            if (info) updateCustomerStatus(info);
            return info;
        } catch (e) {
            console.error('Restore error:', e);
            return null;
        }
    }, [updateCustomerStatus]);

    const presentPaywall = useCallback(async (): Promise<boolean> => {
        if (!configuredRef.current) await ensureConfigured();
        try {
            const RCUI = require('react-native-purchases-ui').default;
            await RCUI.presentPaywall();
        } catch (e) {
            console.error('Paywall presentation error:', e);
        }

        try {
            const info = await Purchases.getCustomerInfo();
            if (info) {
                updateCustomerStatus(info);
                return computeIsPro(info);
            }
            return false;
        } catch (e) {
            console.error('Error refreshing customer info after paywall:', e);
            return false;
        }
    }, [updateCustomerStatus]);

    const presentCustomerCenter = useCallback(async () => {
        if (!configuredRef.current) await ensureConfigured();
        try {
            const RCUI = require('react-native-purchases-ui').default;
            await RCUI.presentCustomerCenter();
        } catch (e) {
            console.error('Customer Center error:', e);
        }
    }, []);

    const contextValue = useMemo(() => ({
        isPro,
        hasBillingIssue,
        isLoading,
        purchasePackage,
        restorePurchases,
        presentPaywall,
        presentCustomerCenter,
    }), [isPro, hasBillingIssue, isLoading, purchasePackage, restorePurchases, presentPaywall, presentCustomerCenter]);

    return (
        <RevenueCatContext.Provider value={contextValue}>
            {children}
        </RevenueCatContext.Provider>
    );
};
