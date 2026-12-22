import re

with open('src/data/pathTranslations.ts', 'r', encoding='utf-8') as f:
    text = f.read()

# Hebrew replacements
he_fixes = {
    '"pathNotificationDay3Body_neutral": "השלמת הצעד של היום כדי לפתוח את התובנה הראשונה"':
    '"pathNotificationDay3Body_neutral": "התובנה הראשונה נפתחת אחרי הצעד של היום"',

    '"pathDay30ComparisonTitle_neutral": "נקודת ההתחלה לעומת היום"':
    '"pathDay30ComparisonTitle_neutral": "איפה שהכל התחיל ואיפה שעומדים עכשיו"',

    '"pathDay30Day30Label_neutral": "המצב והמיקום היום (יום 30)"':
    '"pathDay30Day30Label_neutral": "איפה שעומדים היום (יום 30)"',

    '"path_checkin_q_growth_neutral": "כמה הייתה היום פעולה ברוח האדם ששואפים להיות?"':
    '"path_checkin_q_growth_neutral": "עד כמה הפעולות היום תאמו את האדם שרוצים להיות?"',

    '"path_career_d1_intent_neutral": "לכתוב משפט אחד שמתאר מה האדם באמת רוצה לשנות בעבודה שלך."':
    '"path_career_d1_intent_neutral": "לכתוב משפט אחד שמתאר מה באמת רוצים לשנות בעבודה."',

    '"path_career_d5_intent_neutral": "לכתוב כמה האדם מרוויח עכשיו, ומהו המספר שהיה משנה את הרגשתך."':
    '"path_career_d5_intent_neutral": "לכתוב כמה מרוויחים עכשיו, ומה המספר שהיה משנה את ההרגשה."',

    '"path_career_d10_intent_neutral": "לציין ממי האדם מחכה לאישור כדי להתקדם."':
    '"path_career_d10_intent_neutral": "לציין ממי מחכים לאישור כדי להתקדם."',

    '"path_career_d11_intent_neutral": "לכתוב על מה האדם חושש \'לבזבז\' אם תשתנה, ומה ערכו האמיתי כיום."':
    '"path_career_d11_intent_neutral": "לכתוב על מה חוששים \'לבזבז\' אם יהיה שינוי, ומה ערכו האמיתי כיום."',

    '"path_career_d13_intent_neutral": "לבחור פריט אחד מרשימת הניקוז שלך והחלט כיצד האדם מפסיק לעשות אותו."':
    '"path_career_d13_intent_neutral": "לבחור פריט אחד מרשימת הניקוז ולהחליט איך מפסיקים לעשות אותו."',

    '"path_career_d14_intent_neutral": "מה האדם כבר לא נושא על גבך?"':
    '"path_career_d14_intent_neutral": "איזה משקל כבר לא סוחבים על הגב?"',

    '"path_love_single_d4_intent_neutral": "כמה שעות בשבוע האדם באמת פנוי עבור מישהו?"':
    '"path_love_single_d4_intent_neutral": "כמה שעות בשבוע באמת פנויים עבור מישהו?"',

    '"path_love_single_d5_intent_neutral": "לכתוב כיצד האדם מתאר את חיי האהבה שלך לחברים."':
    '"path_love_single_d5_intent_neutral": "לכתוב איך מתארים את חיי האהבה לחברים."',

    '"path_love_single_d10_intent_neutral": "לציין ממה האדם באמת מפחד למצוא."':
    '"path_love_single_d10_intent_neutral": "לציין ממה באמת חוששים לגלות."',

    '"path_love_single_d15_intent_neutral": "לעדכן תמונה או משפט אחד שמראה מי האדם באמת."':
    '"path_love_single_d15_intent_neutral": "לעדכן תמונה או משפט שמראים מי אנחנו באמת."',

    '"path_love_single_d26_intent_neutral": "למי האדם מתקשר כשמשהו משתבש?"':
    '"path_love_single_d26_intent_neutral": "למי מתקשרים כשמשהו משתבש?"',

    '"path_love_single_d30_intent_neutral": "לכתוב מי האדם ש הופך להיות."':
    '"path_love_single_d30_intent_neutral": "לכתוב מי האדם שרוצים להפוך להיות."',

    '"path_love_rel_d10_intent_neutral": "לפרט מה האדם סופר ורושם להם לחובתם."':
    '"path_love_rel_d10_intent_neutral": "לפרט מה שומרים ורושמים להם לחובתם בפנקס הפנימי."',

    '"path_growth_d1_intent_neutral": "לכתוב מה האדם רוצה שיהיה שונה בעוד 30 יום."':
    '"path_growth_d1_intent_neutral": "לכתוב מה רוצים שיהיה שונה בעוד 30 יום."',

    '"path_growth_d3_intent_neutral": "למה האדם נמשך כאשר נמנע מלעשות משהו?"':
    '"path_growth_d3_intent_neutral": "לאן בורחים כאשר נמנעים מלעשות משהו חשוב?"',

    '"path_growth_d4_intent_neutral": "לכתוב מה האדם אומר לעצמך כאשר נכשל."':
    '"path_growth_d4_intent_neutral": "לכתוב מה אומרים לעצמנו כשנכשלים."',

    '"path_growth_d6_intent_neutral": "מה האדם רוצה שאינך מעז לומר בקול?"':
    '"path_growth_d6_intent_neutral": "מה המשאלה שבלב שלא מעזים לומר בקול?"',

    '"path_growth_d11_intent_neutral": "מול מי האדם משווה את עצמך, ולמה דווקא מולם?"':
    '"path_growth_d11_intent_neutral": "מול מי משווים את עצמנו, ולמה דווקא מולם?"',

    '"path_growth_d29_intent_neutral": "כמה קרוב האדם מרגיש למטרה שהגדרת אז?"':
    '"path_growth_d29_intent_neutral": "עד כמה מרגישים קרובים למטרה שהוגדרה אז?"',

    '"path_wellness_d3_intent_neutral": "לכתוב מתי האדם באמת הולך לישון, ומתי היית רוצה."':
    '"path_wellness_d3_intent_neutral": "לכתוב מתי הולכים לישון בפועל, ומתי היה רצוי."',

    '"path_wellness_d8_intent_neutral": "לציין דבר אחד ש עושה רק כי האדם חושב ש \'חייב\'."':
    '"path_wellness_d8_intent_neutral": "לציין דבר אחד שעושים רק מתוך מחשבה ש\'חייבים\'."',

    '"path_wellness_d9_intent_neutral": "להחליט כיצד האדם מפסיק לעשות אותו למשך חודש."':
    '"path_wellness_d9_intent_neutral": "להחליט איך מפסיקים לעשות אותו למשך חודש."',

    '"path_wellness_d10_intent_neutral": "איפה האדם אף פעם לא מתנתק?"':
    '"path_wellness_d10_intent_neutral": "באיזה תחום אף פעם לא מצליחים להתנתק?"',

    '"path_wellness_d12_intent_neutral": "לכתוב ממה האדם מרגיש אשם כאשר נח ממנו."':
    '"path_wellness_d12_intent_neutral": "לכתוב ממה מרגישים אשמה כשעוצרים לנוח."',

    '"path_wellness_d27_intent_neutral": "לספר לאדם אחד למה האדם זקוק ממנו כדי לשמור על עצמך."':
    '"path_wellness_d27_intent_neutral": "לספר למישהו קרוב לאיזה סוג של תמיכה זקוקים ממנו."',
}

# Arabic replacements
ar_fixes = {
    '"pathNotificationDay3Body_neutral": "إكمال خطوة اليوم لفتح الرؤية الأولى"':
    '"pathNotificationDay3Body_neutral": "تُفتح الرؤية الأولى بعد إنجاز خطوة اليوم"',

    '"pathDay30ComparisonTitle_neutral": "من أين بدأت الرحلة وأين أصبحت الآن"':
    '"pathDay30ComparisonTitle_neutral": "من أين بدأت الرحلة وأين نقف الآن"',

    '"pathDay30Day30Label_neutral": "الموقع الحالي اليوم (اليوم 30)"':
    '"pathDay30Day30Label_neutral": "أين نقف اليوم (اليوم 30)"',

    '"path_checkin_q_growth_neutral": "إلى أي مدى كان التصرف مثل الشخص المنشود؟"':
    '"path_checkin_q_growth_neutral": "إلى أي مدى جاءت أفعال اليوم متوافقة مع الشخص الذي تطمح أن تكونه؟"',

    '"path_checkin_q_love_single_neutral": "ما مدى الانفتاح والاستعداد العاطفي اليوم؟"':
    '"path_checkin_q_love_single_neutral": "ما مدى الانفتاح الذي ساد اليوم؟"',

    '"path_checkin_q_love_rel_neutral": "ما مدى الشعور بالقرب منهم اليوم؟"':
    '"path_checkin_q_love_rel_neutral": "ما مدى القرب الذي ساد العلاقة اليوم؟"',

    '"path_checkin_q_wellness_neutral": "كم كان مقدار الطاقة والحيوية اليوم؟"':
    '"path_checkin_q_wellness_neutral": "ما مقدار الطاقة التي توفرت اليوم؟"',

    '"path_career_d16_intent_neutral": "القيام بـ بتلك الخطوة اليوم في ساعة ذروة نشاطك."':
    '"path_career_d16_intent_neutral": "تنفيذ تلك الخطوة اليوم في ساعة ذروة نشاطك."',
}

for k, v in he_fixes.items():
    if k in text:
        text = text.replace(k, v)
    else:
        print(f"WARN Hebrew not found: {k[:40]}...")

for k, v in ar_fixes.items():
    if k in text:
        text = text.replace(k, v)
    else:
        print(f"WARN Arabic not found: {k[:40]}...")

with open('src/data/pathTranslations.ts', 'w', encoding='utf-8') as f:
    f.write(text)

print("Applied fixes successfully.")
