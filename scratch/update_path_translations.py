import re

with open('src/data/pathTranslations.ts', 'r', encoding='utf-8') as f:
    content = f.read()

updates = {
    'English': {
        'pathStepOfThirtyTemplate': 'STEP {{day}} OF {{total}}',
        'pathDayOfThirtyTemplate': 'STEP {{day}} OF {{total}}',
        'pathNotificationDayPrefix': 'Step {{day}} of 30',
        'pathNotificationDay3Body_w2': "Your first insight is waiting at Step 3. Complete today's step to reveal it.",
        'pathNotificationDay3Body_w3': "Take a few minutes today to unlock your first insight at Step 3.",
        'path_stage_integration_purpose': 'Make it stick beyond Step 30',
        'pathDay30Day1Label': 'Where you started (Step 1)',
        'pathDay30Day30Label': 'Where you are today (Step 30)',
        'pathDailyCheckInTitle': 'Daily check-in',
    },
    'Spanish': {
        'pathStepOfThirtyTemplate': 'PASO {{day}} DE {{total}}',
        'pathDayOfThirtyTemplate': 'PASO {{day}} DE {{total}}',
        'pathNotificationDayPrefix': 'Paso {{day}} de 30',
        'pathNotificationDay3Body_w2': 'Tu primera revelación te espera en el Paso 3. Completa el paso de hoy para verla.',
        'pathNotificationDay3Body_w3': 'Dedica unos minutos hoy para desbloquear tu primera revelación en el Paso 3.',
        'path_stage_integration_purpose': 'Hacerlo perdurable más allá del Paso 30',
        'pathDay30Day1Label': 'Donde empezaste (Paso 1)',
        'pathDay30Day30Label': 'Dónde estás hoy (Paso 30)',
        'pathDailyCheckInTitle': 'Check-in diario',
    },
    'Portuguese': {
        'pathStepOfThirtyTemplate': 'PASSO {{day}} DE {{total}}',
        'pathDayOfThirtyTemplate': 'PASSO {{day}} DE {{total}}',
        'pathNotificationDayPrefix': 'Passo {{day}} de 30',
        'pathNotificationDay3Body_w2': 'Sua primeira revelação espera por você no Passo 3. Complete o passo de hoje para revelá-la.',
        'pathNotificationDay3Body_w3': 'Dedique alguns minutos hoje para desbloquear sua primeira revelação no Passo 3.',
        'path_stage_integration_purpose': 'Fazer durar além do Passo 30',
        'pathDay30Day1Label': 'Onde você começou (Passo 1)',
        'pathDay30Day30Label': 'Onde você está hoje (Passo 30)',
        'pathDailyCheckInTitle': 'Check-in diário',
    },
    'French': {
        'pathStepOfThirtyTemplate': 'ÉTAPE {{day}} SUR {{total}}',
        'pathDayOfThirtyTemplate': 'ÉTAPE {{day}} SUR {{total}}',
        'pathNotificationDayPrefix': 'Étape {{day}} sur 30',
        'pathNotificationDay3Body_w2': "Votre premier éclairage vous attend à l'Étape 3. Complétez l'étape d'aujourd'hui pour le révéler.",
        'pathNotificationDay3Body_w3': "Prenez quelques minutes aujourd'hui pour débloquer votre premier éclairage à l'Étape 3.",
        'path_stage_integration_purpose': "Ancrer les acquis au-delà de l'Étape 30",
        'pathDay30Day1Label': 'Où vous avez commencé (Étape 1)',
        'pathDay30Day30Label': "Où vous en êtes aujourd'hui (Étape 30)",
        'pathDailyCheckInTitle': 'Check-in quotidien',
    },
    'German': {
        'pathStepOfThirtyTemplate': 'SCHRITT {{day}} VON {{total}}',
        'pathDayOfThirtyTemplate': 'SCHRITT {{day}} VON {{total}}',
        'pathNotificationDayPrefix': 'Schritt {{day}} von 30',
        'pathNotificationDay3Body_w2': 'Deine erste Erkenntnis wartet bei Schritt 3 auf dich. Schließe den heutigen Schritt ab, um sie zu enthüllen.',
        'pathNotificationDay3Body_w3': 'Nimm dir heute ein paar Minuten, um deine erste Erkenntnis bei Schritt 3 freizuschalten.',
        'path_stage_integration_purpose': 'Nachhaltig über Schritt 30 hinaus etablieren',
        'pathDay30Day1Label': 'Wo du begonnen hast (Schritt 1)',
        'pathDay30Day30Label': 'Wo du heute stehst (Schritt 30)',
        'pathDailyCheckInTitle': 'Täglicher Check-in',
    },
    'Russian': {
        'pathStepOfThirtyTemplate': 'ШАГ {{day}} ИЗ {{total}}',
        'pathDayOfThirtyTemplate': 'ШАГ {{day}} ИЗ {{total}}',
        'pathNotificationDayPrefix': 'Шаг {{day}} из 30',
        'pathNotificationDay3Body_w2': 'Ваш первый инсайт ждет вас на Шаге 3. Завершите сегодняшний шаг, чтобы открыть его.',
        'pathNotificationDay3Body_w3': 'Уделите несколько минут сегодня, чтобы открыть свой первый инсайт на Шаге 3.',
        'path_stage_integration_purpose': 'Закрепить изменения за пределами 30 шагов',
        'pathDay30Day1Label': 'С чего вы начинали (Шаг 1)',
        'pathDay30Day30Label': 'Где вы находитесь сегодня (Шаг 30)',
        'pathDailyCheckInTitle': 'Ежедневный чек-ин',
    },
    'Arabic': {
        'pathStepOfThirtyTemplate': 'الخطوة {{day}} من {{total}}',
        'pathDayOfThirtyTemplate': 'الخطوة {{day}} من {{total}}',
        'pathNotificationDayPrefix': 'الخطوة {{day}} من 30',
        'pathNotificationDay3Body_w2': 'رؤيتك الأولى في انتظارك في الخطوة 3. أكمل خطوة اليوم لتكتشفها.',
        'pathNotificationDay3Body_w2_masc': 'رؤيتك الأولى في انتظارك في الخطوة 3. أكمل خطوة اليوم لتكتشفها.',
        'pathNotificationDay3Body_w2_fem': 'رؤيتكِ الأولى في انتظاركِ في الخطوة 3. أكملي خطوة اليوم لتكتشفيها.',
        'pathNotificationDay3Body_w2_neutral': 'الرؤية الأولى في الانتظار بالخطوة 3 وتُفتح مع خطوة اليوم.',
        'pathNotificationDay3Body_w3': 'خصّص بضع دقائق اليوم لفتح رؤيتك الأولى في الخطوة 3.',
        'pathNotificationDay3Body_w3_masc': 'خصّص بضع دقائق اليوم لفتح رؤيتك الأولى في الخطوة 3.',
        'pathNotificationDay3Body_w3_fem': 'خصّصي بضع دقائق اليوم لفتح رؤيتكِ الأولى في الخطوة 3.',
        'pathNotificationDay3Body_w3_neutral': 'بضع دقائق اليوم تفتح الطريق نحو الرؤية الأولى في الخطوة 3.',
        'path_stage_integration_purpose': 'تثبيت الأثر ليدوم إلى ما بعد الخطوة 30',
        'pathDay30Day1Label': 'أين بدأت (الخطوة 1)',
        'pathDay30Day1Label_masc': 'أين بدأت (الخطوة 1)',
        'pathDay30Day1Label_fem': 'أين بدأتِ (الخطوة 1)',
        'pathDay30Day1Label_neutral': 'من أين بدأت الرحلة (الخطوة 1)',
        'pathDay30Day30Label': 'أين أنت اليوم (الخطوة 30)',
        'pathDay30Day30Label_masc': 'أين أنت اليوم (الخطوة 30)',
        'pathDay30Day30Label_fem': 'أين أنتِ اليوم (الخطوة 30)',
        'pathDay30Day30Label_neutral': 'أين نقف اليوم (الخطوة 30)',
        'pathDailyCheckInTitle': 'التقييم اليومي',
    },
    'Hebrew': {
        'pathStepOfThirtyTemplate': 'צעד {{day}} מתוך {{total}}',
        'pathDayOfThirtyTemplate': 'צעד {{day}} מתוך {{total}}',
        'pathNotificationDayPrefix': 'צעד {{day}} מתוך 30',
        'pathNotificationDay3Body_w2': 'התובנה הראשונה שלך מחכה בצעד 3. השלם את הצעד של היום כדי לחשוף אותה.',
        'pathNotificationDay3Body_w2_masc': 'התובנה הראשונה שלך מחכה בצעד 3. השלם את הצעד של היום כדי לחשוף אותה.',
        'pathNotificationDay3Body_w2_fem': 'התובנה הראשונה שלך מחכה בצעד 3. השלימי את הצעד של היום כדי לחשוף אותה.',
        'pathNotificationDay3Body_w2_neutral': 'התובנה הראשונה מחכה בצעד 3 ונפתחת עם הצעד של היום.',
        'pathNotificationDay3Body_w3': 'קח כמה דקות היום כדי לפתוח את התובנה הראשונה שלך בצעד 3.',
        'pathNotificationDay3Body_w3_masc': 'קח כמה דקות היום כדי לפתוח את התובנה הראשונה שלך בצעד 3.',
        'pathNotificationDay3Body_w3_fem': 'קחי כמה דקות היום כדי לפתוח את התובנה הראשונה שלך בצעד 3.',
        'pathNotificationDay3Body_w3_neutral': 'כמה דקות היום פותחות את התובנה הראשונה בצעד 3.',
        'path_stage_integration_purpose': 'להפוך את זה להרגל שמחזיק מעבר לצעד 30',
        'pathDay30Day1Label': 'איפה שהתחלת (צעד 1)',
        'pathDay30Day1Label_masc': 'איפה שהתחלת (צעד 1)',
        'pathDay30Day1Label_fem': 'איפה שהתחלת (צעד 1)',
        'pathDay30Day1Label_neutral': 'איפה שהכל התחיל (צעד 1)',
        'pathDay30Day30Label': 'איפה שאתה נמצא היום (צעד 30)',
        'pathDay30Day30Label_masc': 'איפה שאתה נמצא היום (צעד 30)',
        'pathDay30Day30Label_fem': 'איפה שאת נמצאת היום (צעד 30)',
        'pathDay30Day30Label_neutral': 'איפה שעומדים היום (צעד 30)',
        'pathDailyCheckInTitle': "צ'ק-אין יומי",
    },
    'Bulgarian': {
        'pathStepOfThirtyTemplate': 'СТЪПКА {{day}} ОТ {{total}}',
        'pathDayOfThirtyTemplate': 'СТЪПКА {{day}} ОТ {{total}}',
        'pathNotificationDayPrefix': 'Стъпка {{day}} от 30',
        'pathNotificationDay3Body_w2': 'Твоят първи инсайт те очаква в Стъпка 3. Завърши днешната стъпка, за да го разкриеш.',
        'pathNotificationDay3Body_w3': 'Отдели няколко минути днес, за да отключиш първия си инсайт в Стъпка 3.',
        'path_stage_integration_purpose': 'Да го превърнете в трайна промяна след 30-те стъпки',
        'pathDay30Day1Label': 'Откъде започнахте (Стъпка 1)',
        'pathDay30Day30Label': 'Къде сте днес (Стъпка 30)',
        'pathDailyCheckInTitle': 'Ежедневен чек-ин',
    },
}

languages = ['English', 'Spanish', 'Portuguese', 'French', 'German', 'Russian', 'Arabic', 'Hebrew', 'Bulgarian']

new_content = content
for lang in languages:
    lang_updates = updates[lang]
    # find lang block start
    pattern = r'\"' + lang + r'\"\s*:\s*\{'
    match = re.search(pattern, new_content)
    if not match:
        print(f'ERROR: {lang} not found')
        continue
    start_pos = match.end()

    # find next language
    next_pos = len(new_content)
    for other in languages:
        if other != lang:
            m_other = re.search(r'\"' + other + r'\"\s*:\s*\{', new_content[start_pos:])
            if m_other:
                pos = start_pos + m_other.start()
                if pos < next_pos:
                    next_pos = pos
    block = new_content[start_pos:next_pos]

    # Apply updates within block
    for k, v in lang_updates.items():
        if re.search(r'\"' + k + r'\"\s*:\s*\"', block):
            block = re.sub(r'\"' + k + r'\"\s*:\s*\"[^\"]*\"', f'\"{k}\": \"{v}\"', block)
        else:
            block = f'\n    \"{k}\": \"{v}\",' + block

    new_content = new_content[:start_pos] + block + new_content[next_pos:]

with open('src/data/pathTranslations.ts', 'w', encoding='utf-8') as f:
    f.write(new_content)

print('SUCCESS')
