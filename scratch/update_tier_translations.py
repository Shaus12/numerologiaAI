import re

file_path = "/Users/user/Dev/Nomrologia/numerologiaAI/src/utils/translations.ts"

with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

replacements = [
    # English
    (
        '''        scoreTierSoulmate: "Peak Alignment",
        scoreTierFlow: "Natural Flow",
        scoreTierBalanced: "Steady Ground",
        scoreTierGrowth: "Growth Crucible",''',
        '''        scoreTierDeepResonance: "Deep Resonance",
        scoreTierSoulmate: "Deep Resonance",
        scoreTierFlow: "Natural Flow",
        scoreTierBalanced: "Steady Ground",
        scoreTierGrowth: "Growth Dynamic",
        scoreExplainLowScoreFraming: "A dynamic growth pairing: distinct complementary strengths alongside areas that flourish with conscious communication and patience.",'''
    ),
    # Hebrew
    (
        '''        scoreTierSoulmate: "תיאום שיא",
        scoreTierFlow: "זרימה טבעית",
        scoreTierBalanced: "קרקע יציבה",
        scoreTierGrowth: "אתגר לצמיחה",''',
        '''        scoreTierDeepResonance: "תהודה עמוקה",
        scoreTierDeepResonance_masc: "תהודה עמוקה",
        scoreTierDeepResonance_fem: "תהודה עמוקה",
        scoreTierDeepResonance_neutral: "תהודה עמוקה",
        scoreTierSoulmate: "תהודה עמוקה",
        scoreTierFlow: "זרימה טבעית",
        scoreTierBalanced: "קרקע יציבה",
        scoreTierGrowth: "דינמיקת צמיחה",
        scoreTierGrowth_masc: "מרחב לצמיחה משותפת",
        scoreTierGrowth_fem: "מרחב לצמיחה משותפת",
        scoreTierGrowth_neutral: "דינמיקת צמיחה",
        scoreExplainLowScoreFraming: "חיבור של צמיחה: חוזקות משלימות לצד היבטים שפורחים עם תקשורת פתוחה, הקשבה וסבלנות.",
        scoreExplainLowScoreFraming_masc: "חיבור של צמיחה: חוזקות משלימות לצד היבטים שפורחים כשתבחר בתקשורת פתוחה, הקשבה וסבלנות.",
        scoreExplainLowScoreFraming_fem: "חיבור של צמיחה: חוזקות משלימות לצד היבטים שפורחים כשתבחרי בתקשורת פתוחה, הקשבה וסבלנות.",
        scoreExplainLowScoreFraming_neutral: "חיבור של צמיחה: חוזקות משלימות לצד היבטים שפורחים עם תקשורת פתוחה, הקשבה וסבלנות.",'''
    ),
    # Spanish
    (
        '''        scoreTierSoulmate: "Alineación Máxima",
        scoreTierFlow: "Fluidez Natural",
        scoreTierBalanced: "Base Estable",
        scoreTierGrowth: "Crisol de Crecimiento",''',
        '''        scoreTierDeepResonance: "Resonancia Profunda",
        scoreTierSoulmate: "Resonancia Profunda",
        scoreTierFlow: "Fluidez Natural",
        scoreTierBalanced: "Base Estable",
        scoreTierGrowth: "Dinámica de Crecimiento",
        scoreExplainLowScoreFraming: "Unión de crecimiento dinámico: fortalezas complementarias que florecen con comunicación consciente y paciencia mutua.",'''
    ),
    # Portuguese
    (
        '''        scoreTierSoulmate: "Alinhamento Máximo",
        scoreTierFlow: "Fluidez Natural",
        scoreTierBalanced: "Base Estável",
        scoreTierGrowth: "Desafio de Crescimento",''',
        '''        scoreTierDeepResonance: "Ressonância Profunda",
        scoreTierSoulmate: "Ressonância Profunda",
        scoreTierFlow: "Fluidez Natural",
        scoreTierBalanced: "Base Estável",
        scoreTierGrowth: "Dinâmica de Crescimento",
        scoreExplainLowScoreFraming: "Parceria de crescimento dinâmico: pontos fortes complementares que florescem com comunicação consciente e paciência mútua.",'''
    ),
    # French
    (
        '''        scoreTierSoulmate: "Harmonie Suprême",
        scoreTierFlow: "Fluidité Naturelle",
        scoreTierBalanced: "Équilibre Stable",
        scoreTierGrowth: "Défi Évolutif",''',
        '''        scoreTierDeepResonance: "Résonance Profonde",
        scoreTierSoulmate: "Résonance Profonde",
        scoreTierFlow: "Fluidité Naturelle",
        scoreTierBalanced: "Équilibre Stable",
        scoreTierGrowth: "Dynamique d'Évolution",
        scoreExplainLowScoreFraming: "Alliance d'évolution dynamique : des forces complémentaires qui s'épanouissent grâce à une communication consciente et de la patience.",'''
    ),
    # German
    (
        '''        scoreTierSoulmate: "Höchste Harmonie",
        scoreTierFlow: "Natürlicher Fluss",
        scoreTierBalanced: "Stabile Basis",
        scoreTierGrowth: "Wachstumsherausforderung",''',
        '''        scoreTierDeepResonance: "Tiefe Resonanz",
        scoreTierSoulmate: "Tiefe Resonanz",
        scoreTierFlow: "Natürlicher Fluss",
        scoreTierBalanced: "Stabile Basis",
        scoreTierGrowth: "Wachstumsdynamik",
        scoreExplainLowScoreFraming: "Dynamische Wachstumspartnerschaft: komplementäre Stärken, die durch bewusste Kommunikation und Geduld aufblühen.",'''
    ),
    # Russian
    (
        '''        scoreTierSoulmate: "Высшая гармония",
        scoreTierFlow: "Естественный поток",
        scoreTierBalanced: "Стабильный баланс",
        scoreTierGrowth: "Точка роста",''',
        '''        scoreTierDeepResonance: "Глубокий резонанс",
        scoreTierSoulmate: "Глубокий резонанс",
        scoreTierFlow: "Естественный поток",
        scoreTierBalanced: "Стабильный баланс",
        scoreTierGrowth: "Динамика роста",
        scoreExplainLowScoreFraming: "Динамичный союз для роста: дополняющие сильные стороны, которые раскрываются через осознанное общение и терпение.",'''
    ),
    # Arabic
    (
        '''        scoreTierSoulmate: "تناغم فائق",
        scoreTierFlow: "تدفق طبيعي",
        scoreTierBalanced: "توازن ثابت",
        scoreTierGrowth: "تحدي النمو",''',
        '''        scoreTierDeepResonance: "رنين عميق",
        scoreTierDeepResonance_masc: "رنين عميق",
        scoreTierDeepResonance_fem: "رنين عميق",
        scoreTierDeepResonance_neutral: "رنين عميق",
        scoreTierSoulmate: "رنين عميق",
        scoreTierFlow: "تدفق طبيعي",
        scoreTierBalanced: "توازن ثابت",
        scoreTierGrowth: "ديناميكية النمو",
        scoreTierGrowth_masc: "مسار للنمو المشترك",
        scoreTierGrowth_fem: "مسار للنمו المشترك",
        scoreTierGrowth_neutral: "ديناميكية النمو",
        scoreExplainLowScoreFraming: "شراكة للنمو والتكامل: نقاط قوة متمايزة تزدهر بالتواصل الصادق والصبر والتفاهم المتبادل.",
        scoreExplainLowScoreFraming_masc: "شراكة للنمو والتكامل: نقاط قوة متمايزة تزدهر عندما تختار التواصل الواعي والتفاهم والصبر.",
        scoreExplainLowScoreFraming_fem: "شراكة للنمو والتكامل: نقاط قوة متمايزة تزدهر عندما تختارين التواصل الواعي والتفاهم والصبر.",
        scoreExplainLowScoreFraming_neutral: "شراكة للنمو والتكامل: نقاط قوة متمايزة تزدهر بالتواصل الصادق والصبر والتفاهم المتبادل.",'''
    ),
    # Bulgarian
    (
        '''        scoreTierSoulmate: "Върховна хармония",
        scoreTierFlow: "Естествен поток",
        scoreTierBalanced: "Стабилен баланс",
        scoreTierGrowth: "Предизвикателство за растеж",''',
        '''        scoreTierDeepResonance: "Дълбок резонанс",
        scoreTierSoulmate: "Дълбок резонанс",
        scoreTierFlow: "Естествен поток",
        scoreTierBalanced: "Стабилен баланс",
        scoreTierGrowth: "Динамика на растеж",
        scoreExplainLowScoreFraming: "Динамично партньорство за израстване: допълващи се сили, които разцъфтяват с осъзнато общуване и търпение.",'''
    ),
]

for old, new in replacements:
    if old not in content:
        print(f"ERROR: old pattern not found:\n{old[:40]}...")
        exit(1)
    content = content.replace(old, new, 1)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Successfully updated all 9 languages in translations.ts!")
