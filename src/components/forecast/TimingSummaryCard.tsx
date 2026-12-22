import React from 'react';
import { View, StyleSheet, Pressable, Text } from 'react-native';
import { MysticalText } from '../ui/MysticalText';
import { Colors } from '../../constants/Colors';
import { Calendar, ChevronRight, Zap } from 'lucide-react-native';
import { useSettings } from '../../context/SettingsContext';
import { PersonalYearInsights } from '../../data/forecastData';

interface TimingSummaryCardProps {
    onPress: () => void;
}

export const TimingSummaryCard: React.FC<TimingSummaryCardProps> = ({ onPress, personalYear }) => {
    const { t, textDirection, language } = useSettings();
    const isRtl = textDirection === 'rtl';

    // Strategy parameters
    const year = new Date().getFullYear().toString();
    const alignment = 78; // Higher alignment for "premium" feel
    
    const currentLang = language || 'English';
    const yearData = personalYear ? (PersonalYearInsights[currentLang]?.[personalYear] || PersonalYearInsights['English']?.[personalYear]) : null;
    
    const theme = personalYear 
        ? `Year ${personalYear} · ${yearData?.title || 'Building Foundations'}`
        : `${t('zodiacHorse') || 'Year of the Horse'} · ${t('timingThemeDefault') || 'Building Foundations'}`;

    return (
        <Pressable 
            style={({ pressed }) => [styles.card, pressed && styles.cardPressed]} 
            onPress={onPress}
        >
            <View style={[styles.topRow, { flexDirection: isRtl ? 'row-reverse' : 'row' }]}>
                <View style={[styles.titleWrap, { flexDirection: isRtl ? 'row-reverse' : 'row' }]}>
                    <Calendar color={Colors.primary} size={16} />
                    <MysticalText style={styles.title}>
                        {isRtl ? `${t('timingStrategy')} ${year}` : `${year} ${t('timingStrategy')}`}
                    </MysticalText>
                </View>
                <View style={[styles.scoreWrap, { flexDirection: isRtl ? 'row-reverse' : 'row' }]}>
                    <MysticalText style={styles.scoreText}>{alignment}%</MysticalText>
                    <ChevronRight color={Colors.primary} size={16} style={isRtl ? { transform: [{ rotate: '180deg'}] } : undefined} />
                </View>
            </View>
            
            <View style={styles.bottomRow}>
                <MysticalText style={[styles.themeText, { textAlign: isRtl ? 'right' : 'left' }]}>{theme}</MysticalText>
            </View>

            <View style={styles.progressContainer}>
                <View style={[styles.progressTrack, { flexDirection: isRtl ? 'row-reverse' : 'row' }]}>
                    <View style={[styles.progressFill, { width: `${alignment}%` }]} />
                </View>
                <Zap color={Colors.primary} size={12} style={styles.progressIcon} />
            </View>
        </Pressable>
    );
};

const styles = StyleSheet.create({
    card: {
        backgroundColor: 'rgba(26, 11, 46, 0.6)', // Deep purple glass
        borderRadius: 20,
        padding: 20,
        marginHorizontal: 0, // Reset margin since ForecastScreen handles padding
        marginBottom: 25,
        borderWidth: 1,
        borderColor: 'rgba(212, 175, 55, 0.15)',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 5,
    },
    cardPressed: {
        opacity: 0.9,
        backgroundColor: 'rgba(26, 11, 46, 0.8)',
    },
    topRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    titleWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    title: {
        color: Colors.text,
        fontSize: 16,
        fontWeight: '600',
    },
    scoreWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    scoreText: {
        color: Colors.primary,
        fontSize: 15,
        fontWeight: '700',
    },
    bottomRow: {
        marginBottom: 12,
    },
    themeText: {
        color: Colors.text,
        fontSize: 15,
        lineHeight: 22,
        fontWeight: '500',
        opacity: 0.9,
    },
    progressContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    progressTrack: {
        flex: 1,
        height: 8,
        backgroundColor: 'rgba(0,0,0,0.5)',
        borderRadius: 4,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        backgroundColor: Colors.primary,
        borderRadius: 4,
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.8,
        shadowRadius: 6,
    },
    progressIcon: {
        opacity: 0.8,
    },
});
