const fs = require('fs');
const path = require('path');

const translationsPath = path.join(__dirname, '../src/utils/translations.ts');
let content = fs.readFileSync(translationsPath, 'utf8');

// Replacement for pathStepCompletedSubtitle across languages
const subtitleUpdates = [
    {
        old: 'pathStepCompletedSubtitle: "Step {{step}} completed • Tap to review your journey"',
        new: 'pathStepCompletedSubtitle: "Step {{step}} completed • Tap to view your answer"',
    },
    {
        old: 'pathStepCompletedSubtitle: "צעד {{step}} הושלם • לחיצה לצפייה במסע"',
        new: 'pathStepCompletedSubtitle: "צעד {{step}} הושלם • לחיצה לצפייה בתשובתך"',
    },
    {
        old: 'pathStepCompletedSubtitle_masc: "צעד {{step}} הושלם • הקש לצפייה במסע שלך"',
        new: 'pathStepCompletedSubtitle_masc: "צעד {{step}} הושלם • הקש לצפייה בתשובתך"',
    },
    {
        old: 'pathStepCompletedSubtitle_fem: "צעד {{step}} הושלם • הקישי לצפייה במסע שלך"',
        new: 'pathStepCompletedSubtitle_fem: "צעד {{step}} הושלם • הקישי לצפייה בתשובתך"',
    },
    {
        old: 'pathStepCompletedSubtitle_neutral: "צעד {{step}} הושלם • לחיצה לצפייה במסע"',
        new: 'pathStepCompletedSubtitle_neutral: "צעד {{step}} הושלם • לחיצה לצפייה בתשובתך"',
    },
    {
        old: 'pathStepCompletedSubtitle: "Paso {{step}} completado • Toca para revisar tu viaje"',
        new: 'pathStepCompletedSubtitle: "Paso {{step}} completado • Toca para ver tu respuesta"',
    },
    {
        old: 'pathStepCompletedSubtitle: "Passo {{step}} concluído • Toque para revisar sua jornada"',
        new: 'pathStepCompletedSubtitle: "Passo {{step}} concluído • Toque para ver sua resposta"',
    },
    {
        old: 'pathStepCompletedSubtitle: "Étape {{step}} terminée • Touchez pour revoir votre parcours"',
        new: 'pathStepCompletedSubtitle: "Étape {{step}} terminée • Touchez pour voir votre réponse"',
    },
    {
        old: 'pathStepCompletedSubtitle: "Schritt {{step}} abgeschlossen • Tippen, um deine Reise anzusehen"',
        new: 'pathStepCompletedSubtitle: "Schritt {{step}} abgeschlossen • Tippen, um deine Antwort zu sehen"',
    },
    {
        old: 'pathStepCompletedSubtitle: "Шаг {{step}} завершен • Нажмите, чтобы просмотреть свой путь"',
        new: 'pathStepCompletedSubtitle: "Шаг {{step}} завершен • Нажмите, чтобы посмотреть свой ответ"',
    },
    {
        old: 'pathStepCompletedSubtitle: "اكتملت الخطوة {{step}} • النقر لمراجعة المسار"',
        new: 'pathStepCompletedSubtitle: "اكتملت الخطوة {{step}} • النقر لعرض إجابتك"',
    },
    {
        old: 'pathStepCompletedSubtitle_masc: "اكتملت الخطوة {{step}} • اضغط لمراجعة مسارك"',
        new: 'pathStepCompletedSubtitle_masc: "اكتملت الخطوة {{step}} • اضغط لعرض إجابتك"',
    },
    {
        old: 'pathStepCompletedSubtitle_fem: "اكتملت الخطوة {{step}} • اضغطي لمراجعة مسارك"',
        new: 'pathStepCompletedSubtitle_fem: "اكتملت الخطوة {{step}} • اضغطي لعرض إجابتك"',
    },
    {
        old: 'pathStepCompletedSubtitle_neutral: "اكتملت الخطوة {{step}} • النقر لمراجعة المسار"',
        new: 'pathStepCompletedSubtitle_neutral: "اكتملت الخطوة {{step}} • النقر لعرض إجابتك"',
    },
    {
        old: 'pathStepCompletedSubtitle: "Стъпка {{step}} е завършена • Докоснете за преглед на пътя си"',
        new: 'pathStepCompletedSubtitle: "Стъпка {{step}} е завършена • Докоснете, за да видите отговора си"',
    },
];

for (const u of subtitleUpdates) {
    if (content.includes(u.old)) {
        content = content.replace(u.old, u.new);
        console.log(`Updated subtitle: ${u.old.substring(0, 40)}...`);
    } else {
        console.warn(`Could not find: ${u.old}`);
    }
}

// Add notifPermissionEvening* and pathSaveChanges / pathChangesSaved to all 9 languages
const additions = {
    English: {
        anchor: 'notifPermissionPathBullet3: "🔔 Gentle reminder for your daily reflection and check-in",',
        eveningLines: `        notifPermissionEveningHeadline: "We'll remind you this evening",
        notifPermissionEveningBullet1: "🌙 Your first step takes just 2 minutes",
        notifPermissionEveningBullet2: "✨ Start your 30-day journey at your own pace",
        notifPermissionEveningBullet3: "🔔 A single reminder at 20:00 tonight",`,
        saveAnchor: 'pathSaveCheckIn: "Complete Step",',
        saveLines: `        pathSaveChanges: "Save changes",
        pathChangesSaved: "Changes saved",`,
    },
    Hebrew: {
        anchor: 'notifPermissionPathBullet3: "🔔 תזכורת עדינה לצ\'ק-אין ולהתבוננות היומית",',
        eveningLines: `        notifPermissionEveningHeadline: "נזכיר לך הערב",
        notifPermissionEveningHeadline_masc: "נזכיר לך הערב",
        notifPermissionEveningHeadline_fem: "נזכיר לך הערב",
        notifPermissionEveningHeadline_neutral: "תזכורת תישלח הערב",
        notifPermissionEveningBullet1: "🌙 הצעד הראשון לוקח כ-2 דקות בלבד",
        notifPermissionEveningBullet2: "✨ התחלת מסע ה-30 יום בקצב שלך",
        notifPermissionEveningBullet3: "🔔 תזכורת אחת בלבד הערב ב-20:00",`,
        saveAnchor: 'pathSaveCheckIn_neutral: "להשלים צעד",',
        saveLines: `        pathSaveChanges: "שמור שינויים",
        pathSaveChanges_masc: "שמור שינויים",
        pathSaveChanges_fem: "שמרי שינויים",
        pathSaveChanges_neutral: "שמירת שינויים",
        pathChangesSaved: "השינויים נשמרו",`,
    },
    Spanish: {
        anchor: 'notifPermissionPathBullet3: "🔔 Recordatorio suave para tu reflexión y registro diario",',
        eveningLines: `        notifPermissionEveningHeadline: "Te lo recordaremos esta noche",
        notifPermissionEveningBullet1: "🌙 Tu primer paso toma solo 2 minutos",
        notifPermissionEveningBullet2: "✨ Comienza tu viaje de 30 días a tu propio ritmo",
        notifPermissionEveningBullet3: "🔔 Un único recordatorio a las 20:00 de hoy",`,
        saveAnchor: 'pathSaveCheckIn: "Completar paso",',
        saveLines: `        pathSaveChanges: "Guardar cambios",
        pathChangesSaved: "Cambios guardados",`,
    },
    Portuguese: {
        anchor: 'notifPermissionPathBullet3: "🔔 Lembrete suave para sua reflexão e check-in diário",',
        eveningLines: `        notifPermissionEveningHeadline: "Vamos te lembrar esta noite",
        notifPermissionEveningBullet1: "🌙 Seu primeiro passo leva apenas 2 minutos",
        notifPermissionEveningBullet2: "✨ Comece sua jornada de 30 dias no seu próprio ritmo",
        notifPermissionEveningBullet3: "🔔 Um único lembrete às 20:00 de hoje",`,
        saveAnchor: 'pathSaveCheckIn: "Concluir passo",',
        saveLines: `        pathSaveChanges: "Salvar alterações",
        pathChangesSaved: "Alterações salvas",`,
    },
    French: {
        anchor: 'notifPermissionPathBullet3: "🔔 Un doux rappel pour votre réflexion et check-in du jour",',
        eveningLines: `        notifPermissionEveningHeadline: "Nous vous le rappellerons ce soir",
        notifPermissionEveningBullet1: "🌙 Votre première étape prend environ 2 minutes",
        notifPermissionEveningBullet2: "✨ Commencez votre parcours de 30 jours à votre rythme",
        notifPermissionEveningBullet3: "🔔 Un rappel unique ce soir à 20:00",`,
        saveAnchor: 'pathSaveCheckIn: "Terminer l\'étape",',
        saveLines: `        pathSaveChanges: "Enregistrer les modifications",
        pathChangesSaved: "Modifications enregistrées",`,
    },
    German: {
        anchor: 'notifPermissionPathBullet3: "🔔 Eine sanfte Erinnerung für deine tägliche Reflexion",',
        eveningLines: `        notifPermissionEveningHeadline: "Wir erinnern dich heute Abend",
        notifPermissionEveningBullet1: "🌙 Dein erster Schritt dauert nur 2 Minuten",
        notifPermissionEveningBullet2: "✨ Starte deinen 30-Tage-Pfad in deinem eigenen Tempo",
        notifPermissionEveningBullet3: "🔔 Eine einzige Erinnerung heute Abend um 20:00 Uhr",`,
        saveAnchor: 'pathSaveCheckIn: "Schritt abschließen",',
        saveLines: `        pathSaveChanges: "Änderungen speichern",
        pathChangesSaved: "Änderungen gespeichert",`,
    },
    Russian: {
        anchor: 'notifPermissionPathBullet3: "🔔 Мягкое напоминание о вашей ежедневной рефлексии",',
        eveningLines: `        notifPermissionEveningHeadline: "Мы напомним вам сегодня вечером",
        notifPermissionEveningBullet1: "🌙 Ваш первый шаг займет всего 2 минуты",
        notifPermissionEveningBullet2: "✨ Начните свой 30-дневный путь в удобном ритме",
        notifPermissionEveningBullet3: "🔔 Одно напоминание сегодня в 20:00",`,
        saveAnchor: 'pathSaveCheckIn: "Завершить шаг",',
        saveLines: `        pathSaveChanges: "Сохранить изменения",
        pathChangesSaved: "Изменения сохранены",`,
    },
    Arabic: {
        anchor: 'notifPermissionPathBullet3: "🔔 تذكير لطيف لتسجيل تأملك وملاحظاتك اليومية",',
        eveningLines: `        notifPermissionEveningHeadline: "سنذكّرك هذا المساء",
        notifPermissionEveningHeadline_masc: "سنذكّرك هذا المساء",
        notifPermissionEveningHeadline_fem: "سنذكّركِ هذا المساء",
        notifPermissionEveningHeadline_neutral: "سيتم إرسال تذكير هذا المساء",
        notifPermissionEveningBullet1: "🌙 خطوتك الأولى تستغرق دقيقتين فقط",
        notifPermissionEveningBullet2: "✨ ابدأ مسارك الممتد لـ 30 يوماً بالوتيرة التي تناسبك",
        notifPermissionEveningBullet3: "🔔 تذكير واحد فقط في الساعة 20:00 الليلة",`,
        saveAnchor: 'pathSaveCheckIn_neutral: "إكمال الخطوة",',
        saveLines: `        pathSaveChanges: "حفظ التغييرات",
        pathSaveChanges_masc: "احفظ التغييرات",
        pathSaveChanges_fem: "احفظي التغييرات",
        pathSaveChanges_neutral: "حفظ التغييرات",
        pathChangesSaved: "تم حفظ التغييرات",`,
    },
    Bulgarian: {
        anchor: 'notifPermissionPathBullet3: "🔔 Нежно напомняне за ежедневния ви чек-ин и размисъл",',
        eveningLines: `        notifPermissionEveningHeadline: "Ще ви напомним тази вечер",
        notifPermissionEveningBullet1: "🌙 Първата ви стъпка отнема само 2 минути",
        notifPermissionEveningBullet2: "✨ Започнете своето 30-дневно пътешествие със собствено темпо",
        notifPermissionEveningBullet3: "🔔 Еднократно напомняне тази вечер в 20:00",`,
        saveAnchor: 'pathSaveCheckIn: "Завършване на стъпката",',
        saveLines: `        pathSaveChanges: "Запази промените",
        pathChangesSaved: "Промените са запазени",`,
    },
};

for (const [lang, data] of Object.entries(additions)) {
    if (content.includes(data.anchor)) {
        content = content.replace(data.anchor, `${data.anchor}\n${data.eveningLines}`);
        console.log(`Added evening lines for ${lang}`);
    } else {
        console.error(`Anchor not found for ${lang}: ${data.anchor}`);
    }

    if (content.includes(data.saveAnchor)) {
        content = content.replace(data.saveAnchor, `${data.saveAnchor}\n${data.saveLines}`);
        console.log(`Added save lines for ${lang}`);
    } else {
        console.error(`Save anchor not found for ${lang}: ${data.saveAnchor}`);
    }
}

fs.writeFileSync(translationsPath, content, 'utf8');
console.log('Done!');
