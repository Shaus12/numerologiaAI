with open('src/utils/translations.ts', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Update paywallHybridTimelineDay3 in all 9 languages
replacements = [
    (
        'paywallHybridTimelineDay3: "Day 3 — Your first insight from your own check-ins"',
        'paywallHybridTimelineDay3: "Step 3 — Your first insight from your own check-ins"',
    ),
    (
        'paywallHybridTimelineDay3: "יום 3 — התובנה הראשונה שלך מהבדיקות היומיות"',
        'paywallHybridTimelineDay3: "צעד 3 — התובנה הראשונה שלך מהצ\'ק-אינים"',
    ),
    (
        'paywallHybridTimelineDay3: "Día 3 — Tu primera revelación a partir de tus registros"',
        'paywallHybridTimelineDay3: "Paso 3 — Tu primera revelación a partir de tus check-ins"',
    ),
    (
        'paywallHybridTimelineDay3: "Dia 3 — Seu primeiro insight a partir dos seus registros"',
        'paywallHybridTimelineDay3: "Passo 3 — Seu primeiro insight a partir dos seus check-ins"',
    ),
    (
        'paywallHybridTimelineDay3: "Jour 3 — Votre premier éclairage grâce à vos bilans"',
        'paywallHybridTimelineDay3: "Étape 3 — Votre premier éclairage grâce à vos check-ins"',
    ),
    (
        'paywallHybridTimelineDay3: "Tag 3 — Erste Erkenntnisse aus deinen Check-ins"',
        'paywallHybridTimelineDay3: "Schritt 3 — Erste Erkenntnisse aus deinen Check-ins"',
    ),
    (
        'paywallHybridTimelineDay3: "День 3 — Первый инсайт на основе ваших отметок"',
        'paywallHybridTimelineDay3: "Шаг 3 — Первый инсайт на основе ваших чек-инов"',
    ),
    (
        'paywallHybridTimelineDay3: "اليوم 3 — بصيرتك الأولى من تقييماتك الذاتية"',
        'paywallHybridTimelineDay3: "الخطوة 3 — بصيرتك الأولى من تقييماتك الذاتية"',
    ),
    (
        'paywallHybridTimelineDay3: "Ден 3 — Първо прозрение от вашите ежедневни отбелязвания"',
        'paywallHybridTimelineDay3: "Стъпка 3 — Първо прозрение от вашите чек-ини"',
    ),
    # 2. Update subJourney_day30 in English and Hebrew
    (
        'subJourney_day30: "Day 30 check-in: {{branch}} + Life Path {{lifePath}} — what\'s steady, what\'s shifting? Echoes sums the arc for you."',
        'subJourney_day30: "Step 30 check-in: {{branch}} + Life Path {{lifePath}} — what\'s steady, what\'s shifting? Echoes sums the arc for you."',
    ),
    (
        'subJourney_day30: "יום 30: {{branch}} + נתיב {{lifePath}} — מה יציב ומה זז? Echoes מסכמת את הקשת בשבילך."',
        'subJourney_day30: "צעד 30: {{branch}} + נתיב {{lifePath}} — מה יציב ומה זז? Echoes מסכמת את הקשת בשבילך."',
    ),
    # 3. Add step key next to continue key in each language
    (
        'continue: "Continue",',
        'continue: "Continue",\n        step: "Step",',
    ),
    (
        'continue: "המשך",',
        'continue: "המשך",\n        step: "צעד",',
    ),
    (
        'continue: "Continuar",\n\n        // Onboarding - Language\n        chooseYour: "Elige tu",',
        'continue: "Continuar",\n        step: "Paso",\n\n        // Onboarding - Language\n        chooseYour: "Elige tu",',
    ),
    (
        'continue: "Continuar",\n\n        // Onboarding - Language\n        chooseYour: "Escolha o seu",',
        'continue: "Continuar",\n        step: "Passo",\n\n        // Onboarding - Language\n        chooseYour: "Escolha o seu",',
    ),
    (
        'continue: "Continuer",',
        'continue: "Continuer",\n        step: "Étape",',
    ),
    (
        'continue: "Weiter",',
        'continue: "Weiter",\n        step: "Schritt",',
    ),
    (
        'continue: "Продолжить",',
        'continue: "Продолжить",\n        step: "Шаг",',
    ),
    (
        'continue: "متابعة",',
        'continue: "متابعة",\n        step: "خطوة",',
    ),
    (
        'continue: "Продължи",',
        'continue: "Продължи",\n        step: "Стъпка",',
    ),
]

for old, new in replacements:
    if old not in content:
        print(f"NOT FOUND: {old[:50]}")
    else:
        content = content.replace(old, new, 1)

with open('src/utils/translations.ts', 'w', encoding='utf-8') as f:
    f.write(content)

print("SUCCESS")
