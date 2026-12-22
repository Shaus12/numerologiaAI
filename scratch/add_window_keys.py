import re

with open('src/data/pathTranslations.ts', 'r', encoding='utf-8') as f:
    text = f.read()

additions = {
    "English": """    "pathNotificationWindow2": "Your step is waiting: {{title}}",
    "pathNotificationWindow3": "Take a few minutes today for: {{title}}",
    "pathNotificationDay3Body_w2": "Your first insight is waiting on Day 3. Complete today's step to reveal it.",
    "pathNotificationDay3Body_w3": "Take a few minutes today to unlock your first insight on Day 3.",""",

    "Spanish": """    "pathNotificationWindow2": "Tu paso está esperando: {{title}}",
    "pathNotificationWindow3": "Dedica unos minutos hoy a: {{title}}",
    "pathNotificationDay3Body_w2": "Tu primera revelación te espera en el Día 3. Completa el paso de hoy para verla.",
    "pathNotificationDay3Body_w3": "Dedica unos minutos hoy para desbloquear tu primera revelación del Día 3.",""",

    "Portuguese": """    "pathNotificationWindow2": "O seu passo está esperando: {{title}}",
    "pathNotificationWindow3": "Dedique alguns minutos hoje para: {{title}}",
    "pathNotificationDay3Body_w2": "Sua primeira revelação espera por você no Dia 3. Complete o passo de hoje para revelá-la.",
    "pathNotificationDay3Body_w3": "Dedique alguns minutos hoje para desbloquear sua primeira revelação do Dia 3.",""",

    "French": """    "pathNotificationWindow2": "Votre étape vous attend : {{title}}",
    "pathNotificationWindow3": "Prenez quelques minutes aujourd'hui pour : {{title}}",
    "pathNotificationDay3Body_w2": "Votre premier éclairage vous attend au Jour 3. Complétez l'étape d'aujourd'hui pour le révéler.",
    "pathNotificationDay3Body_w3": "Prenez quelques minutes aujourd'hui pour débloquer votre premier éclairage au Jour 3.",""",

    "German": """    "pathNotificationWindow2": "Dein Schritt wartet auf dich: {{title}}",
    "pathNotificationWindow3": "Nimm dir heute ein paar Minuten für: {{title}}",
    "pathNotificationDay3Body_w2": "Deine erste Erkenntnis wartet an Tag 3 auf dich. Schließe den heutigen Schritt ab, um sie zu enthüllen.",
    "pathNotificationDay3Body_w3": "Nimm dir heute ein paar Minuten, um deine erste Erkenntnis an Tag 3 freizuschalten.",""",

    "Russian": """    "pathNotificationWindow2": "Ваш шаг ждет вас: {{title}}",
    "pathNotificationWindow3": "Уделите несколько минут сегодня: {{title}}",
    "pathNotificationDay3Body_w2": "Ваш первый инсайт ждет вас в Дне 3. Завершите сегодняшний шаг, чтобы открыть его.",
    "pathNotificationDay3Body_w3": "Уделите несколько минут сегодня, чтобы открыть свой первый инсайт в Дне 3.",""",

    "Arabic": """    "pathNotificationWindow2": "خطوتك في انتظارك: {{title}}",
    "pathNotificationWindow2_masc": "خطوتك في انتظارك: {{title}}",
    "pathNotificationWindow2_fem": "خطوتكِ في انتظاركِ: {{title}}",
    "pathNotificationWindow2_neutral": "الخطوة اليومية في الانتظار: {{title}}",
    "pathNotificationWindow3": "خصّص بضع دقائق اليوم لخطوة: {{title}}",
    "pathNotificationWindow3_masc": "خصّص بضع دقائق اليوم لخطوة: {{title}}",
    "pathNotificationWindow3_fem": "خصّصي بضع دقائق اليوم لخطوة: {{title}}",
    "pathNotificationWindow3_neutral": "بضع دقائق اليوم تكفي لإنجاز: {{title}}",
    "pathNotificationDay3Body_w2": "رؤيتك الأولى في انتظارك في اليوم 3. أكمل خطوة اليوم لتكتشفها.",
    "pathNotificationDay3Body_w2_masc": "رؤيتك الأولى في انتظارك في اليوم 3. أكمل خطوة اليوم لتكتشفها.",
    "pathNotificationDay3Body_w2_fem": "رؤيتكِ الأولى في انتظاركِ في اليوم 3. أكملي خطوة اليوم لتكتشفيها.",
    "pathNotificationDay3Body_w2_neutral": "الرؤية الأولى في الانتظار باليوم 3 وتُفتح مع خطوة اليوم.",
    "pathNotificationDay3Body_w3": "خصّص بضع دقائق اليوم لفتح رؤيتك الأولى في اليوم 3.",
    "pathNotificationDay3Body_w3_masc": "خصّص بضع دقائق اليوم لفتح رؤيتك الأولى في اليوم 3.",
    "pathNotificationDay3Body_w3_fem": "خصّصي بضع دقائق اليوم لفتح رؤيتكِ الأولى في اليوم 3.",
    "pathNotificationDay3Body_w3_neutral": "بضع دقائق اليوم تفتح الطريق نحو الرؤية الأولى في اليوم 3.",""",

    "Hebrew": """    "pathNotificationWindow2": "הצעד שלך מחכה לך: {{title}}",
    "pathNotificationWindow2_masc": "הצעד שלך מחכה לך: {{title}}",
    "pathNotificationWindow2_fem": "הצעד שלך מחכה לך: {{title}}",
    "pathNotificationWindow2_neutral": "הצעד של היום כבר מחכה: {{title}}",
    "pathNotificationWindow3": "קח כמה דקות היום עבור: {{title}}",
    "pathNotificationWindow3_masc": "קח כמה דקות היום עבור: {{title}}",
    "pathNotificationWindow3_fem": "קחי כמה דקות היום עבור: {{title}}",
    "pathNotificationWindow3_neutral": "כמה דקות שקטות היום מוקדשות ל: {{title}}",
    "pathNotificationDay3Body_w2": "התובנה הראשונה שלך מחכה ביום 3. השלם את הצעד של היום כדי לחשוף אותה.",
    "pathNotificationDay3Body_w2_masc": "התובנה הראשונה שלך מחכה ביום 3. השלם את הצעד של היום כדי לחשוף אותה.",
    "pathNotificationDay3Body_w2_fem": "התובנה הראשונה שלך מחכה ביום 3. השלימי את הצעד של היום כדי לחשוף אותה.",
    "pathNotificationDay3Body_w2_neutral": "התובנה הראשונה מחכה ביום 3 ונפתחת עם הצעד של היום.",
    "pathNotificationDay3Body_w3": "קח כמה דקות היום כדי לפתוח את התובנה הראשונה שלך ביום 3.",
    "pathNotificationDay3Body_w3_masc": "קח כמה דקות היום כדי לפתוח את התובנה הראשונה שלך ביום 3.",
    "pathNotificationDay3Body_w3_fem": "קחי כמה דקות היום כדי לפתוח את התובנה הראשונה שלך ביום 3.",
    "pathNotificationDay3Body_w3_neutral": "כמה דקות היום פותחות את התובנה הראשונה ביום 3.",""",

    "Bulgarian": """    "pathNotificationWindow2": "Твоята стъпка те чака: {{title}}",
    "pathNotificationWindow3": "Отдели няколко минути днес за: {{title}}",
    "pathNotificationDay3Body_w2": "Твоят първи инсайт те очаква в Ден 3. Завърши днешната стъпка, за да го разкриеш.",
    "pathNotificationDay3Body_w3": "Отдели няколко минути днес, за да отключиш първия си инсайт в Ден 3.",""",
}

for lang, snippet in additions.items():
    # Insert right before "pathNotificationDayPrefix"
    target = f'"pathNotificationDayPrefix"'
    pattern = rf'(\"{lang}\":\s*\{{[\s\S]*?)(    \"pathNotificationDayPrefix\")'
    m = re.search(pattern, text)
    if m:
        text = text[:m.start(2)] + snippet + "\n" + text[m.start(2):]
        print(f"Added window keys to {lang}")
    else:
        print(f"ERROR: Could not find insert location for {lang}")

with open('src/data/pathTranslations.ts', 'w', encoding='utf-8') as f:
    f.write(text)

print("Saved updated pathTranslations.ts")
