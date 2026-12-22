const fs = require('fs');

// Load pathSkeletons
const sk = JSON.parse(fs.readFileSync('src/data/pathSkeletons.json', 'utf8'));

// Load current pathTranslations.ts
const content = fs.readFileSync('src/data/pathTranslations.ts', 'utf8');
const script = content.replace('export type PathLanguage =', '//')
  .replace('export const pathTranslations: Record<PathLanguage, Record<string, string>> =', 'module.exports =');
const m = {};
eval(script);
const pt = module.exports;

// Record of changes for the final audit report
const changesReport = [];

function recordChange(lang, key, oldVal, newVal, reason) {
  if (oldVal !== newVal) {
    changesReport.push({ lang, key, oldVal, newVal, reason });
    pt[lang][key] = newVal;
  }
}

// ----------------------------------------------------
// 1. RUSSIAN UPDATES
// ----------------------------------------------------

// Career D30
recordChange('Russian', 'path_career_d30_title', pt.Russian.path_career_d30_title, 'Завершите круг', 'Faithful title');
recordChange('Russian', 'path_career_d30_intent', pt.Russian.path_career_d30_intent, 'Запишите предложение, которое вы бы сказали себе в день 1.', 'Changed "совет" (advice) to "предложение" (sentence)');

// Love Single Days 24-28, 30
recordChange('Russian', 'path_love_single_d24_title', pt.Russian.path_love_single_d24_title, 'Без компромиссов', 'Changed from "Красные флаги"');
recordChange('Russian', 'path_love_single_d24_intent', pt.Russian.path_love_single_d24_intent, 'Запишите три вещи, от которых вы не откажетесь.', 'Retranslated faithfully: "Write the three you won\'t trade"');

recordChange('Russian', 'path_love_single_d25_title', pt.Russian.path_love_single_d25_title, 'Ранний сигнал', 'Changed from "Зеленые флаги"');
recordChange('Russian', 'path_love_single_d25_intent', pt.Russian.path_love_single_d25_intent, 'Назовите красный флаг, на который вы отреагируете в следующий раз.', 'Retranslated faithfully: "Name the red flag you\'ll act on next time"');

recordChange('Russian', 'path_love_single_d26_title', pt.Russian.path_love_single_d26_title, 'Ваши люди', 'Faithful title');
recordChange('Russian', 'path_love_single_d26_intent', pt.Russian.path_love_single_d26_intent, 'Кому вы звоните, когда что-то идет не так?', 'Retranslated faithfully: "Who do you call when it goes wrong?"');

recordChange('Russian', 'path_love_single_d27_title', pt.Russian.path_love_single_d27_title, 'Будьте добры к себе', 'Changed from "Следующие 30 дней"');
recordChange('Russian', 'path_love_single_d27_intent', pt.Russian.path_love_single_d27_intent, 'Запишите, что бы вы сказали другу в вашем положении.', 'Retranslated faithfully: "Write what you\'d tell a friend in your position"');

recordChange('Russian', 'path_love_single_d28_title', pt.Russian.path_love_single_d28_title, 'Следующие 30 дней', 'Changed from "Обратная связь"');
recordChange('Russian', 'path_love_single_d28_intent', pt.Russian.path_love_single_d28_intent, 'Одно действие, которое вы сделаете иначе.', 'Retranslated faithfully: "One thing you\'ll do differently"');

recordChange('Russian', 'path_love_single_d30_title', pt.Russian.path_love_single_d30_title, 'Завершите круг', 'Faithful title');
recordChange('Russian', 'path_love_single_d30_intent', pt.Russian.path_love_single_d30_intent, 'Запишите, кем вы становитесь.', 'Retranslated faithfully: "Write who you\'re becoming"');

// Love Rel (All 30 Days)
const ruLoveRel = {
  1: { t: 'Дистанция', i: 'Назовите то, чего не хватает между вами.' },
  2: { t: 'Хорошее', i: 'Запишите три вещи, которые все еще работают.' },
  3: { t: 'Замкнутый круг', i: 'Опишите спор, который повторяется у вас снова и снова.' },
  4: { t: 'Ваша роль', i: 'Напишите свою роль в этом замкнутом круге.' },
  5: { t: 'Их мир', i: 'Напишите, какой груз, по вашему мнению, партнер несет прямо сейчас.' },
  6: { t: 'В прошлый раз', i: 'Когда вы в последний раз чувствовали близость? Что происходило?' },
  7: { t: 'Итоги недели', i: 'Какой из ваших ответов удивил бы партнера?' },
  8: { t: 'Обида', i: 'Запишите то, что вы еще не простили.' },
  9: { t: 'Старое или новое', i: 'Определите, относится ли это к настоящему или к чему-то более старому.' },
  10: { t: 'Счет обид', i: 'Перечислите претензии, которые вы мысленно копите.' },
  11: { t: 'Сбросьте счет', i: 'Уберите одну претензию из своего списка.' },
  12: { t: 'Домысел', i: 'Назовите то, что вы предполагаете о партнере, но никогда не проверяли.' },
  13: { t: 'Спросите', i: 'Задайте этот вопрос вместо домыслов.' },
  14: { t: 'Итоги недели', i: 'Что ответил партнер?' },
  15: { t: 'Скажите правду', i: 'Расскажите партнеру об одной вещи из первой недели.' },
  16: { t: 'Измените ход', i: 'Когда спор начнется снова, поступите противоположно обычному.' },
  17: { t: 'Спросите о нужном', i: 'Спросите, что партнеру нужно, и просто выслушайте.' },
  18: { t: 'Сделайте шаг', i: 'Сделайте то, о чем вас просили больше одного раза.' },
  19: { t: 'Время', i: 'Запланируйте один час с партнером на этой неделе.' },
  20: { t: 'Вслух', i: 'Скажите вслух об одной конкретной вещи, которую вы заметили и оценили.' },
  21: { t: 'Итоги недели', i: 'Что сдвинулось с места?' },
  22: { t: 'Что сработало', i: 'Какой шаг дал лучший результат?' },
  23: { t: 'Ритуал', i: 'Выберите одну вещь, которую вы продолжите делать еженедельно.' },
  24: { t: 'Сигнал', i: 'Договоритесь, как подавать знак, когда спор начинается снова.' },
  25: { t: 'Примирение', i: 'Решите, как вы будете мириться после ссоры.' },
  26: { t: 'Ваш предел', i: 'Назовите то, с чем вы не станете мириться в будущем.' },
  27: { t: 'Честная проверка', i: 'Становится ли лучше, или вы просто терпите?' },
  28: { t: 'Следующие 30 дней', i: 'Одна вещь, которую вы продолжите строить.' },
  29: { t: 'Перечитайте день 1', i: 'Изменилась ли дистанция между вами?' },
  30: { t: 'Завершите круг', i: 'Запишите, какими вы хотите видеть ваши отношения через год.' }
};

for (let d = 1; d <= 30; d++) {
  const tKey = `path_love_rel_d${d}_title`;
  const iKey = `path_love_rel_d${d}_intent`;
  recordChange('Russian', tKey, pt.Russian[tKey], ruLoveRel[d].t, 'Faithful translation matching EN skeleton');
  recordChange('Russian', iKey, pt.Russian[iKey], ruLoveRel[d].i, 'Faithful translation matching EN skeleton');
}

// Growth (All 30 Days)
const ruGrowth = {
  1: { t: 'Одно предложение', i: 'Запишите, что именно должно измениться через 30 дней.' },
  2: { t: 'Ваш день', i: 'Отследите, куда на самом деле уходят ваши часы.' },
  3: { t: 'Привычное бегство', i: 'К чему вы тянетесь, когда чего-то избегаете?' },
  4: { t: 'Внутренний голос', i: 'Запишите, что вы говорите себе при неудаче.' },
  5: { t: 'Доказательства', i: 'Три случая, когда вы справились с трудным делом.' },
  6: { t: 'Тайное желание', i: 'Чего вы хотите, но не говорите вслух?' },
  7: { t: 'Итоги недели', i: 'Какая закономерность проявилась?' },
  8: { t: 'Ярлык', i: 'Запишите ярлык, который вы сами себе дали.' },
  9: { t: 'Откуда он взялся', i: 'Кто сказал это первым?' },
  10: { t: 'Проверьте это', i: 'Одно доказательство против этого ярлыка.' },
  11: { t: 'Сравнение', i: 'С кем вы себя сравниваете и почему именно с ними?' },
  12: { t: 'Остановите одно', i: 'Назовите одну вещь, которую вы перестанете делать на этой неделе.' },
  13: { t: 'Простите себе одно', i: 'Запишите одну вещь, за которую перестанете себя корить.' },
  14: { t: 'Итоги недели', i: 'Что стало тише?' },
  15: { t: 'Минимальная версия', i: 'Уменьшите цель из дня 1 до простого действия на сегодня.' },
  16: { t: 'Сделайте это', i: 'Сделайте это сегодня, в час вашей лучшей энергии.' },
  17: { t: 'Снова', i: 'Сделайте это снова.' },
  18: { t: 'Скажите кому-то', i: 'Назовите эту цель вслух одному человеку.' },
  19: { t: 'Трудное дело', i: 'Сделайте то, что откладывали неделями.' },
  20: { t: 'Осознанный отдых', i: 'Проведите один час без дел и без чувства вины.' },
  21: { t: 'Итоги недели', i: 'Сколько дней вы действительно действовали?' },
  22: { t: 'Что сработало', i: 'Какой день был самым легким? Почему?' },
  23: { t: 'Якорь', i: 'Привяжите эту привычку к тому, что вы уже делаете каждый день.' },
  24: { t: 'План при пропуске', i: 'Решите, что вы сделаете на следующий день после пропуска.' },
  25: { t: 'Ваши люди', i: 'Кто делает этот путь легче?' },
  26: { t: 'Следующий уровень', i: 'Какая версия этого шага чуть сложнее?' },
  27: { t: 'Доказательство', i: 'Запишите, что вы реально сделали за 30 дней.' },
  28: { t: 'Новый ярлык', i: 'Перепишите предложение из дня 8.' },
  29: { t: 'Перечитайте день 1', i: 'Насколько вы приблизились к цели?' },
  30: { t: 'Завершите круг', i: 'Опишите следующие 30 дней одним предложением.' }
};

for (let d = 1; d <= 30; d++) {
  const tKey = `path_growth_d${d}_title`;
  const iKey = `path_growth_d${d}_intent`;
  recordChange('Russian', tKey, pt.Russian[tKey], ruGrowth[d].t, 'Faithful translation matching EN skeleton');
  recordChange('Russian', iKey, pt.Russian[iKey], ruGrowth[d].i, 'Faithful translation matching EN skeleton');
}

// Wellness (Retranslations for divergent days, including food removal on d11)
const ruWellness = {
  1: { t: 'Главная утечка', i: 'Назовите то, что отнимает у вас больше всего сил прямо сейчас.' },
  2: { t: 'Карта энергии', i: 'Отметьте уровень энергии по шкале от 1 до 5 в трех точках сегодня.' },
  3: { t: 'Правда о сне', i: 'Запишите, во сколько вы реально ложитесь спать и во сколько хотите.' },
  4: { t: 'Общий груз', i: 'Перечислите все, что вы сейчас несете на себе, по работе и дома.' },
  5: { t: 'Восстановление', i: 'Что действительно восстанавливает вас, а не то, что, как вы думаете, должно.' },
  6: { t: 'Ваш сигнал', i: 'Как ваше тело сообщает вам, что вы зашли слишком далеко?' },
  7: { t: 'Итоги недели', i: 'Какая закономерность проявилась в вашей карте энергии?' },
  8: { t: 'Обязанность', i: 'Назовите одну вещь, которую вы делаете лишь потому, что считаете, что должны.' },
  9: { t: 'Отказ', i: 'Решите, как вы перестанете делать это на месяц.' },
  10: { t: 'Всегда включены', i: 'Где вы никогда не отключаетесь?' },
  11: { t: 'Одна граница', i: 'Выберите один час или одно место, куда вход закрыт.' },
  12: { t: 'Чувство вины', i: 'Запишите, от отдыха от чего вы чувствуете вину.' },
  13: { t: 'Один отказ', i: 'Откажитесь от одного дела на этой неделе.' },
  14: { t: 'Итоги недели', i: 'Что к вам вернулось?' },
  16: { t: 'Движение', i: 'Сделайте сегодня одно движение телом, пусть даже самое малое.' },
  20: { t: 'Ничего не делайте', i: 'Проведите двадцать минут совсем без внешнего шума и информации.' },
  21: { t: 'Итоги недели', i: 'Что из этого изменило ваше самочувствие?' },
  22: { t: 'Что сработало', i: 'Какую практику было легче всего сохранять?' },
  25: { t: 'Еженедельный сброс', i: 'Выберите время, когда вы сверяетесь с собой.' },
  27: { t: 'Попросите', i: 'Скажите одному человеку, что вам от него нужно.' },
  28: { t: 'Следующие 30 дней', i: 'Одна вещь, которую вы будете защищать.' },
  30: { t: 'Завершите круг', i: 'Запишите, как выглядит настоящее благополучие для вас.' }
};

for (const [d, obj] of Object.entries(ruWellness)) {
  const tKey = `path_wellness_d${d}_title`;
  const iKey = `path_wellness_d${d}_intent`;
  recordChange('Russian', tKey, pt.Russian[tKey], obj.t, 'Faithful translation matching EN skeleton (no food/diet)');
  recordChange('Russian', iKey, pt.Russian[iKey], obj.i, 'Faithful translation matching EN skeleton (no food/diet)');
}


// ----------------------------------------------------
// 2. BULGARIAN UPDATES
// ----------------------------------------------------

// Career D30
recordChange('Bulgarian', 'path_career_d30_title', pt.Bulgarian.path_career_d30_title, 'Затворете кръга', 'Faithful title');
recordChange('Bulgarian', 'path_career_d30_intent', pt.Bulgarian.path_career_d30_intent, 'Запишете изречението, което бихте казали на себе си в ден 1.', 'Changed "съвет" (advice) to "изречение" (sentence)');

// Love Single Days 24-28, 30
recordChange('Bulgarian', 'path_love_single_d24_title', pt.Bulgarian.path_love_single_d24_title, 'Без компромиси', 'Changed from "Червени флагове"');
recordChange('Bulgarian', 'path_love_single_d24_intent', pt.Bulgarian.path_love_single_d24_intent, 'Запишете трите неща, с които няма да направите компромис.', 'Retranslated faithfully');

recordChange('Bulgarian', 'path_love_single_d25_title', pt.Bulgarian.path_love_single_d25_title, 'Ранният знак', 'Changed from "Зелени флагове"');
recordChange('Bulgarian', 'path_love_single_d25_intent', pt.Bulgarian.path_love_single_d25_intent, 'Посочете червения флаг, според който ще действате следващия път.', 'Retranslated faithfully');

recordChange('Bulgarian', 'path_love_single_d26_title', pt.Bulgarian.path_love_single_d26_title, 'Вашите хора', 'Faithful title');
recordChange('Bulgarian', 'path_love_single_d26_intent', pt.Bulgarian.path_love_single_d26_intent, 'На кого се обаждате, когато нещата се объркат?', 'Retranslated faithfully');

recordChange('Bulgarian', 'path_love_single_d27_title', pt.Bulgarian.path_love_single_d27_title, 'Проявете състрадание', 'Changed from "Следващите 30 дни"');
recordChange('Bulgarian', 'path_love_single_d27_intent', pt.Bulgarian.path_love_single_d27_intent, 'Запишете какво бихте казали на приятел във вашето положение.', 'Retranslated faithfully');

recordChange('Bulgarian', 'path_love_single_d28_title', pt.Bulgarian.path_love_single_d28_title, 'Следващите 30 дни', 'Changed from "Споделете напредъка"');
recordChange('Bulgarian', 'path_love_single_d28_intent', pt.Bulgarian.path_love_single_d28_intent, 'Едно нещо, което ще направите по различен начин.', 'Retranslated faithfully');

recordChange('Bulgarian', 'path_love_single_d30_title', pt.Bulgarian.path_love_single_d30_title, 'Затворете кръга', 'Faithful title');
recordChange('Bulgarian', 'path_love_single_d30_intent', pt.Bulgarian.path_love_single_d30_intent, 'Запишете в кого се превръщате.', 'Retranslated faithfully');

// Love Rel (All 30 Days)
const bgLoveRel = {
  1: { t: 'Пропастта', i: 'Посочете какво липсва между вас.' },
  2: { t: 'Доброто', i: 'Запишете три неща, които все още работят.' },
  3: { t: 'Омагьосаният кръг', i: 'Опишете спора, който продължавате да водите.' },
  4: { t: 'Вашата роля', i: 'Запишете своята роля в този омагьосан кръг.' },
  5: { t: 'Техният свят', i: 'Запишете какъв товар според вас носи партньорът ви в момента.' },
  6: { t: 'Последният път', i: 'Кога за последно се почувствахте близки? Какво се случваше?' },
  7: { t: 'Седмичен обзор', i: 'Кой от вашите отговори би изненадал партньора ви?' },
  8: { t: 'Огорчението', i: 'Запишете какво все още не сте простили.' },
  9: { t: 'Старо или ново', i: 'Преценете дали става дума за сега, или за нещо по-старо.' },
  10: { t: 'Сметката', i: 'Избройте нещата, за които водите негласна сметка.' },
  11: { t: 'Зачеркнете едно', i: 'Премахнете едно нещо от списъка с упреци.' },
  12: { t: 'Предположението', i: 'Посочете нещо, което предполагате за тях, но никога не сте проверявали.' },
  13: { t: 'Попитайте', i: 'Задайте им въпроса, вместо да предполагате.' },
  14: { t: 'Седмичен обзор', i: 'Какво ви отговориха?' },
  15: { t: 'Кажете истината', i: 'Кажете им едно нещо от седмица 1.' },
  16: { t: 'Сменете хода', i: 'Следващия път, когато спорът започне, направете обратното на обичайното.' },
  17: { t: 'Попитайте от какво имат нужда', i: 'Попитайте от какво имат нужда и просто изслушайте.' },
  18: { t: 'Направете крачка', i: 'Направете това, за което са ви молили повече от веднъж.' },
  19: { t: 'Време', i: 'Отделете един час с тях в календара си тази седмица.' },
  20: { t: 'На глас', i: 'Кажете им едно конкретно нещо, което забелязахте и оценихте.' },
  21: { t: 'Седмичен обзор', i: 'Какво се промени?' },
  22: { t: 'Какво проработи', i: 'Коя ваша постъпка даде най-добър резултат?' },
  23: { t: 'Ритуалът', i: 'Изберете едно нещо, което ще продължите да правите всяка седмица.' },
  24: { t: 'Сигналът', i: 'Разберете се как ще сигнализирате, когато омагьосаният кръг започне.' },
  25: { t: 'Сдобряването', i: 'Решете как се връщате един към друг след скарване.' },
  26: { t: 'Вашата граница', i: 'Посочете какво няма да приемете в дългосрочен план.' },
  27: { t: 'Честна проверка', i: 'Подобряват ли се нещата, или просто се справяте с тях?' },
  28: { t: 'Следващите 30 дни', i: 'Едно нещо, което да продължите да градите.' },
  29: { t: 'Прочетете отново ден 1', i: 'Промени ли се дистанцията?' },
  30: { t: 'Затворете кръга', i: 'Запишете как искате да изглежда това след една година.' }
};

for (let d = 1; d <= 30; d++) {
  const tKey = `path_love_rel_d${d}_title`;
  const iKey = `path_love_rel_d${d}_intent`;
  recordChange('Bulgarian', tKey, pt.Bulgarian[tKey], bgLoveRel[d].t, 'Faithful translation matching EN skeleton');
  recordChange('Bulgarian', iKey, pt.Bulgarian[iKey], bgLoveRel[d].i, 'Faithful translation matching EN skeleton');
}

// Growth (All 30 Days)
const bgGrowth = {
  1: { t: 'Изречението', i: 'Запишете какво искате да бъде различно след 30 дни.' },
  2: { t: 'Вашият ден', i: 'Проследете къде реално отиват часовете ви.' },
  3: { t: 'Притеглянето', i: 'Към какво посягате, когато избягвате нещо?' },
  4: { t: 'Гласът', i: 'Запишете какво си казвате, когато се провалите.' },
  5: { t: 'Доказателствата', i: 'Три пъти, в които направихте нещо трудно.' },
  6: { t: 'Неизказаното желание', i: 'Какво искате, но не изричате на глас?' },
  7: { t: 'Седмичен обзор', i: 'Какъв модел се прояви?' },
  8: { t: 'Етикетът', i: 'Запишете етикета, който сами сте си поставили.' },
  9: { t: 'Откъде дойде', i: 'Кой го каза пръв?' },
  10: { t: 'Проверете го', i: 'Едно доказателство срещу този етикет.' },
  11: { t: 'Сравнението', i: 'С кого се сравнявате и защо точно с него?' },
  12: { t: 'Спрете едно', i: 'Посочете едно нещо, което ще спрете да правите тази седмица.' },
  13: { t: 'Простете си едно', i: 'Запишете едно нещо, за което ще спрете да се упреквате.' },
  14: { t: 'Седмичен обзор', i: 'Какво утихна?' },
  15: { t: 'Най-малката версия', i: 'Сведете целта от ден 1 до нещо, което можете да направите днес.' },
  16: { t: 'Направете го', i: 'Днес, в пиковия ви час.' },
  17: { t: 'Отново', i: 'Направете го отново.' },
  18: { t: 'Кажете на някого', i: 'Изречете целта на глас пред един човек.' },
  19: { t: 'Трудното', i: 'Направете това, което отлагате от седмици.' },
  20: { t: 'Осъзната почивка', i: 'Отделете един час без продуктивност, без вина.' },
  21: { t: 'Седмичен обзор', i: 'В колко дни се появихте за себе си?' },
  22: { t: 'Какво проработи', i: 'Кой ден беше най-лесен? Защо?' },
  23: { t: 'Котвата', i: 'Свържете навика с нещо, което вече правите ежедневно.' },
  24: { t: 'План при пропуск', i: 'Решете какво ще направите в деня след пропуск.' },
  25: { t: 'Вашите хора', i: 'Кой прави това по-лесно?' },
  26: { t: 'Следващото ниво', i: 'Коя е малко по-трудната версия на това?' },
  27: { t: 'Доказателството', i: 'Запишете какво реално направихте за 30 дни.' },
  28: { t: 'Новият етикет', i: 'Пренапишете изречението си от ден 8.' },
  29: { t: 'Прочетете отново ден 1', i: 'Колко близо сте?' },
  30: { t: 'Затворете кръга', i: 'Опишете следващите 30 дни в едно изречение.' }
};

for (let d = 1; d <= 30; d++) {
  const tKey = `path_growth_d${d}_title`;
  const iKey = `path_growth_d${d}_intent`;
  recordChange('Bulgarian', tKey, pt.Bulgarian[tKey], bgGrowth[d].t, 'Faithful translation matching EN skeleton');
  recordChange('Bulgarian', iKey, pt.Bulgarian[iKey], bgGrowth[d].i, 'Faithful translation matching EN skeleton');
}

// Wellness (Retranslations for divergent days, including food removal on d11)
const bgWellness = {
  1: { t: 'Източването', i: 'Посочете какво ви отнема най-много сили в момента.' },
  2: { t: 'Карта на енергията', i: 'Отбележете енергията си по скала от 1 до 5 в три момента днес.' },
  3: { t: 'Истината за съня', i: 'Запишете кога реално си лягате и кога искате.' },
  4: { t: 'Товарът', i: 'Избройте всичко, което носите в момента, на работа и у дома.' },
  5: { t: 'Презареждането', i: 'Какво наистина ви възстановява, а не какво смятате, че би трябвало.' },
  6: { t: 'Вашият сигнал', i: 'Как тялото ви казва, че сте прекрачили границата?' },
  7: { t: 'Седмичен обзор', i: 'Какъв модел се очерта в картата на енергията ви?' },
  8: { t: 'Задължението', i: 'Посочете едно нещо, което правите само защото смятате, че трябва.' },
  9: { t: 'Откажете се', i: 'Решете как ще спрете да го правите за един месец.' },
  10: { t: 'Винаги на линия', i: 'Къде никога не изключвате?' },
  11: { t: 'Една граница', i: 'Изберете един час или едно място, което остава недосегаемо.' },
  12: { t: 'Вината', i: 'Запишете от какво изпитвате вина, когато си почивате.' },
  13: { t: 'Кажете не веднъж', i: 'Откажете едно нещо тази седмица.' },
  14: { t: 'Седмичен обзор', i: 'Какво си върнахте?' },
  16: { t: 'Движение', i: 'Направете едно движение с тялото си днес, колкото и малко да е.' },
  20: { t: 'Не правете нищо', i: 'Отделете двадесет минути без никакви външни стимули.' },
  21: { t: 'Седмичен обзор', i: 'Кое от тях промени начина, по който се чувствахте?' },
  22: { t: 'Какво проработи', i: 'Коя практика беше най-лесна за поддържане?' },
  25: { t: 'Седмично сверяване', i: 'Изберете времето, в което да се вслушвате в себе си.' },
  27: { t: 'Поискайте го', i: 'Кажете на един човек от какво имате нужда от него.' },
  28: { t: 'Следващите 30 дни', i: 'Едно нещо, което ще защитавате.' },
  30: { t: 'Затворете кръга', i: 'Запишете как изглежда благополучието за вас.' }
};

for (const [d, obj] of Object.entries(bgWellness)) {
  const tKey = `path_wellness_d${d}_title`;
  const iKey = `path_wellness_d${d}_intent`;
  recordChange('Bulgarian', tKey, pt.Bulgarian[tKey], obj.t, 'Faithful translation matching EN skeleton (no food/diet)');
  recordChange('Bulgarian', iKey, pt.Bulgarian[iKey], obj.i, 'Faithful translation matching EN skeleton (no food/diet)');
}


// ----------------------------------------------------
// 3. GERMAN UPDATES
// ----------------------------------------------------
recordChange('German', 'path_career_d30_title', pt.German.path_career_d30_title, 'Schließe den Kreis', 'Faithful title');
recordChange('German', 'path_career_d30_intent', pt.German.path_career_d30_intent, 'Schreibe den Satz auf, den du dir an Tag 1 sagen würdest.', 'Changed "Ratschlag" (advice) to "Satz" (sentence)');

recordChange('German', 'path_growth_d28_title', pt.German.path_growth_d28_title, 'Das neue Etikett', 'Changed from "Das neue Selbstbild"');
recordChange('German', 'path_growth_d28_intent', pt.German.path_growth_d28_intent, 'Schreibe deinen Satz von Tag 8 neu.', 'Removed added fluff: "voller Selbstvertrauen und Stärke"');

recordChange('German', 'path_growth_d30_title', pt.German.path_growth_d30_title, 'Schließe den Kreis', 'Faithful title');
recordChange('German', 'path_growth_d30_intent', pt.German.path_growth_d30_intent, 'Schreibe die nächsten 30 Tage in einem Satz auf.', 'Removed added fluff: "kraftvollen"');

recordChange('German', 'path_wellness_d17_intent', pt.German.path_wellness_d17_intent, 'Verbringe heute Zeit im Freien.', 'Removed fluff: "an der frischen Luft und im Tageslicht"');
recordChange('German', 'path_wellness_d18_intent', pt.German.path_wellness_d18_intent, 'Tu vor dem Schlafen eine Sache ohne Bildschirm.', 'Removed fluff: "etwas Entspannendes"');

recordChange('German', 'path_wellness_d20_title', pt.German.path_wellness_d20_title, 'Tu nichts', 'Changed from "Reine Stille"');
recordChange('German', 'path_wellness_d20_intent', pt.German.path_wellness_d20_intent, 'Nimm dir zwanzig Minuten ganz ohne jeden Input.', 'Faithful translation: "Take twenty minutes with no input at all"');

recordChange('German', 'path_wellness_d21_intent', pt.German.path_wellness_d21_intent, 'Welche davon hat verändert, wie du dich fühlst?', 'Faithful translation: "Which one changed how you felt?"');
recordChange('German', 'path_wellness_d22_intent', pt.German.path_wellness_d22_intent, 'Welche Übung fiel dir am leichtesten beizubehalten?', 'Faithful translation: "Which practice was easiest to keep?"');

recordChange('German', 'path_wellness_d27_title', pt.German.path_wellness_d27_title, 'Bitte darum', 'Faithful title');
recordChange('German', 'path_wellness_d27_intent', pt.German.path_wellness_d27_intent, 'Sag einer Person, was du von ihr brauchst.', 'Removed added fluff: "um gesund zu bleiben"');

recordChange('German', 'path_wellness_d28_intent', pt.German.path_wellness_d28_intent, 'Eine Sache, die du schützen wirst.', 'Removed added fluff: "Eine wichtige Wohlfühl-Routine, die du felsenfest verteidigen wirst"');

recordChange('German', 'path_wellness_d30_intent', pt.German.path_wellness_d30_intent, 'Schreibe auf, wie Wohlbefinden für dich aussieht.', 'Faithful translation: "Write what well looks like for you"');


// ----------------------------------------------------
// 4. SPANISH UPDATES
// ----------------------------------------------------
recordChange('Spanish', 'path_career_d14_title', pt.Spanish.path_career_d14_title, 'Revisión semanal', 'Faithful title');
recordChange('Spanish', 'path_career_d14_intent', pt.Spanish.path_career_d14_intent, '¿Qué carga ya no estás llevando?', 'BANNED TERM REMOVAL: Replaced "peso" (weight)');

recordChange('Spanish', 'path_career_d24_intent', pt.Spanish.path_career_d24_intent, 'Escribe el único objetivo para el próximo mes.', 'Faithful translation: "Write the one goal for next month"');

recordChange('Spanish', 'path_growth_d28_title', pt.Spanish.path_growth_d28_title, 'La nueva etiqueta', 'Faithful title');
recordChange('Spanish', 'path_growth_d28_intent', pt.Spanish.path_growth_d28_intent, 'Reescribe tu frase del Día 8.', 'Removed added fluff: "desde tu verdadera fortaleza"');

recordChange('Spanish', 'path_growth_d30_intent', pt.Spanish.path_growth_d30_intent, 'Escribe los próximos 30 días en una sola frase.', 'Faithful translation');

recordChange('Spanish', 'path_wellness_d5_intent', pt.Spanish.path_wellness_d5_intent, 'Lo que te restaura de verdad, no lo que crees que debería.', 'Direct prompt without conversational interrogative');

recordChange('Spanish', 'path_wellness_d20_title', pt.Spanish.path_wellness_d20_title, 'No hagas nada', 'Changed from "Pausa en blanco"');
recordChange('Spanish', 'path_wellness_d20_intent', pt.Spanish.path_wellness_d20_intent, 'Tómate veinte minutos sin ningún tipo de estímulo.', 'Faithful translation: "Take twenty minutes with no input at all"');

recordChange('Spanish', 'path_wellness_d21_intent', pt.Spanish.path_wellness_d21_intent, '¿Cuál cambió cómo te sentías?', 'Faithful translation');
recordChange('Spanish', 'path_wellness_d22_intent', pt.Spanish.path_wellness_d22_intent, '¿Qué práctica fue más fácil de mantener?', 'Faithful translation');

recordChange('Spanish', 'path_wellness_d27_title', pt.Spanish.path_wellness_d27_title, 'Pídelo', 'Faithful title');
recordChange('Spanish', 'path_wellness_d27_intent', pt.Spanish.path_wellness_d27_intent, 'Dile a una persona qué necesitas de ella.', 'Removed added fluff: "para resguardar tu bienestar"');

recordChange('Spanish', 'path_wellness_d28_intent', pt.Spanish.path_wellness_d28_intent, 'Una cosa que vas a proteger.', 'Removed added fluff: "Una práctica esencial que vas a proteger firmemente"');

recordChange('Spanish', 'path_wellness_d30_intent', pt.Spanish.path_wellness_d30_intent, 'Escribe qué significa estar bien para ti.', 'Faithful translation: "Write what well looks like for you"');


// ----------------------------------------------------
// 5. PORTUGUESE UPDATES
// ----------------------------------------------------
recordChange('Portuguese', 'path_career_d14_intent', pt.Portuguese.path_career_d14_intent, 'O que você não está mais carregando?', 'Removed added "nas costas"');

recordChange('Portuguese', 'path_love_single_d8_title', pt.Portuguese.path_love_single_d8_title, 'O que ainda carrega', 'Replaced "pesa"');
recordChange('Portuguese', 'path_love_single_d8_intent', pt.Portuguese.path_love_single_d8_intent, 'Escreva o que você ainda não deixou para trás da última relação.', 'Faithful translation');

recordChange('Portuguese', 'path_growth_d28_intent', pt.Portuguese.path_growth_d28_intent, 'Reescreva a sua frase do Dia 8.', 'Removed added fluff: "a partir da sua força e verdade"');

recordChange('Portuguese', 'path_growth_d30_intent', pt.Portuguese.path_growth_d30_intent, 'Escreva os próximos 30 dias em uma única frase.', 'Removed added fluff: "inspiradora"');

recordChange('Portuguese', 'path_wellness_d20_title', pt.Portuguese.path_wellness_d20_title, 'Não faça nada', 'Changed from "Pausa total"');
recordChange('Portuguese', 'path_wellness_d20_intent', pt.Portuguese.path_wellness_d20_intent, 'Tire vinte minutos sem nenhum estímulo.', 'Faithful translation');

recordChange('Portuguese', 'path_wellness_d21_intent', pt.Portuguese.path_wellness_d21_intent, 'Qual delas mudou a forma como você se sentiu?', 'Faithful translation');
recordChange('Portuguese', 'path_wellness_d22_intent', pt.Portuguese.path_wellness_d22_intent, 'Qual prática foi a mais fácil de manter?', 'Faithful translation');

recordChange('Portuguese', 'path_wellness_d27_intent', pt.Portuguese.path_wellness_d27_intent, 'Diga a uma pessoa do que você precisa dela.', 'Faithful translation');
recordChange('Portuguese', 'path_wellness_d28_intent', pt.Portuguese.path_wellness_d28_intent, 'Uma coisa que você vai proteger.', 'Removed added fluff: "Uma prática de bem-estar inegociável que você vai blindar"');

recordChange('Portuguese', 'path_wellness_d30_intent', pt.Portuguese.path_wellness_d30_intent, 'Escreva o que significa estar bem para você.', 'Faithful translation');


// ----------------------------------------------------
// 6. FRENCH UPDATES
// ----------------------------------------------------
recordChange('French', 'path_career_d30_intent', pt.French.path_career_d30_intent, 'Écrivez la phrase que vous vous diriez au Jour 1.', 'Changed "conseil" to "phrase"');

recordChange('French', 'path_love_single_d8_title', pt.French.path_love_single_d8_title, 'Ce que vous portez encore', 'Replaced "pèse"');
recordChange('French', 'path_love_single_d8_intent', pt.French.path_love_single_d8_intent, 'Écrivez ce que vous n\'avez pas encore déposé de votre histoire passée.', 'Faithful translation');

recordChange('French', 'path_growth_d28_title', pt.French.path_growth_d28_title, 'La nouvelle étiquette', 'Faithful title');
recordChange('French', 'path_growth_d28_intent', pt.French.path_growth_d28_intent, 'Réécrivez votre phrase du Jour 8.', 'Removed added fluff: "avec fierté et vérité"');

recordChange('French', 'path_growth_d30_intent', pt.French.path_growth_d30_intent, 'Écrivez vos 30 prochains jours en une seule phrase.', 'Removed added fluff: "forte"');

recordChange('French', 'path_wellness_d20_title', pt.French.path_wellness_d20_title, 'Ne faites rien', 'Changed from "Silence complet"');
recordChange('French', 'path_wellness_d20_intent', pt.French.path_wellness_d20_intent, 'Prenez vingt minutes sans aucune sollicitation extérieure.', 'Faithful translation');

recordChange('French', 'path_wellness_d21_intent', pt.French.path_wellness_d21_intent, 'Laquelle a changé ce que vous ressentiez ?', 'Faithful translation');
recordChange('French', 'path_wellness_d22_intent', pt.French.path_wellness_d22_intent, 'Quelle pratique a été la plus facile à maintenir ?', 'Faithful translation');

recordChange('French', 'path_wellness_d27_intent', pt.French.path_wellness_d27_intent, 'Dites à une personne ce dont vous avez besoin de sa part.', 'Removed added fluff: "pour préserver votre énergie"');
recordChange('French', 'path_wellness_d28_intent', pt.French.path_wellness_d28_intent, 'Une chose à protéger.', 'Removed added fluff: "Un rituel de bien-être essentiel que vous protégerez sans faillir"');

recordChange('French', 'path_wellness_d30_intent', pt.French.path_wellness_d30_intent, 'Écrivez ce que « se sentir bien » signifie pour vous.', 'Faithful translation');


// ----------------------------------------------------
// 7. HEBREW UPDATES
// ----------------------------------------------------
// Career D14 (remove משקל and fix typos)
recordChange('Hebrew', 'path_career_d14_intent', pt.Hebrew.path_career_d14_intent, 'מה אתה כבר לא נושא?', 'Removed "על גבך"');
recordChange('Hebrew', 'path_career_d14_intent_masc', pt.Hebrew.path_career_d14_intent_masc, 'מה אתה כבר לא נושא?', 'Removed "על גבך"');
recordChange('Hebrew', 'path_career_d14_intent_fem', pt.Hebrew.path_career_d14_intent_fem, 'מה את כבר לא נושאת?', 'Fixed feminine form נושאת and removed "על גבך"');
recordChange('Hebrew', 'path_career_d14_intent_neutral', pt.Hebrew.path_career_d14_intent_neutral, 'איזה עומס כבר לא סוחבים?', 'BANNED TERM REMOVAL: Replaced "משקל" (weight)');

// Growth D28
recordChange('Hebrew', 'path_growth_d28_title', pt.Hebrew.path_growth_d28_title, 'התווית החדשה', 'Faithful title');
recordChange('Hebrew', 'path_growth_d28_intent', pt.Hebrew.path_growth_d28_intent, 'כתוב מחדש את המשפט שלך מיום 8.', 'Faithful translation');
if (pt.Hebrew.path_growth_d28_intent_masc) recordChange('Hebrew', 'path_growth_d28_intent_masc', pt.Hebrew.path_growth_d28_intent_masc, 'כתוב מחדש את המשפט שלך מיום 8.', 'Faithful translation');
if (pt.Hebrew.path_growth_d28_intent_fem) recordChange('Hebrew', 'path_growth_d28_intent_fem', pt.Hebrew.path_growth_d28_intent_fem, 'כתבי מחדש את המשפט שלך מיום 8.', 'Faithful translation');
if (pt.Hebrew.path_growth_d28_intent_neutral) recordChange('Hebrew', 'path_growth_d28_intent_neutral', pt.Hebrew.path_growth_d28_intent_neutral, 'לכתוב מחדש את המשפט מיום 8.', 'Faithful translation');

// Wellness D20
recordChange('Hebrew', 'path_wellness_d20_title', pt.Hebrew.path_wellness_d20_title, 'לא לעשות כלום', 'Faithful title');
recordChange('Hebrew', 'path_wellness_d20_intent', pt.Hebrew.path_wellness_d20_intent, 'קח עשרים דקות ללא שום קלט.', 'Faithful translation');
if (pt.Hebrew.path_wellness_d20_intent_masc) recordChange('Hebrew', 'path_wellness_d20_intent_masc', pt.Hebrew.path_wellness_d20_intent_masc, 'קח עשרים דקות ללא שום קלט.', 'Faithful translation');
if (pt.Hebrew.path_wellness_d20_intent_fem) recordChange('Hebrew', 'path_wellness_d20_intent_fem', pt.Hebrew.path_wellness_d20_intent_fem, 'קחי עשרים דקות ללא שום קלט.', 'Faithful translation');
if (pt.Hebrew.path_wellness_d20_intent_neutral) recordChange('Hebrew', 'path_wellness_d20_intent_neutral', pt.Hebrew.path_wellness_d20_intent_neutral, 'לקחת עשרים דקות ללא שום קלט.', 'Faithful translation');

// Wellness D21
recordChange('Hebrew', 'path_wellness_d21_intent', pt.Hebrew.path_wellness_d21_intent, 'איזה מהם שינה את איך שהרגשת?', 'Faithful translation');
if (pt.Hebrew.path_wellness_d21_intent_masc) recordChange('Hebrew', 'path_wellness_d21_intent_masc', pt.Hebrew.path_wellness_d21_intent_masc, 'איזה מהם שינה את איך שהרגשת?', 'Faithful translation');
if (pt.Hebrew.path_wellness_d21_intent_fem) recordChange('Hebrew', 'path_wellness_d21_intent_fem', pt.Hebrew.path_wellness_d21_intent_fem, 'איזה מהם שינה את איך שהרגשת?', 'Faithful translation');
if (pt.Hebrew.path_wellness_d21_intent_neutral) recordChange('Hebrew', 'path_wellness_d21_intent_neutral', pt.Hebrew.path_wellness_d21_intent_neutral, 'איזה מהם שינה את ההרגשה?', 'Faithful translation');

// Wellness D22
recordChange('Hebrew', 'path_wellness_d22_intent', pt.Hebrew.path_wellness_d22_intent, 'על איזה תרגול היה הכי קל לשמור?', 'Faithful translation');
if (pt.Hebrew.path_wellness_d22_intent_masc) recordChange('Hebrew', 'path_wellness_d22_intent_masc', pt.Hebrew.path_wellness_d22_intent_masc, 'על איזה תרגול היה הכי קל לשמור?', 'Faithful translation');
if (pt.Hebrew.path_wellness_d22_intent_fem) recordChange('Hebrew', 'path_wellness_d22_intent_fem', pt.Hebrew.path_wellness_d22_intent_fem, 'על איזה תרגול היה הכי קל לשמור?', 'Faithful translation');
if (pt.Hebrew.path_wellness_d22_intent_neutral) recordChange('Hebrew', 'path_wellness_d22_intent_neutral', pt.Hebrew.path_wellness_d22_intent_neutral, 'על איזה תרגול היה הכי קל לשמור?', 'Faithful translation');

// Wellness D27
recordChange('Hebrew', 'path_wellness_d27_intent', pt.Hebrew.path_wellness_d27_intent, 'ספר לאדם אחד למה אתה זקוק ממנו.', 'Removed "כדי לשמור על עצמך"');
if (pt.Hebrew.path_wellness_d27_intent_masc) recordChange('Hebrew', 'path_wellness_d27_intent_masc', pt.Hebrew.path_wellness_d27_intent_masc, 'ספר לאדם אחד למה אתה זקוק ממנו.', 'Faithful translation');
if (pt.Hebrew.path_wellness_d27_intent_fem) recordChange('Hebrew', 'path_wellness_d27_intent_fem', pt.Hebrew.path_wellness_d27_intent_fem, 'ספרי לאדם אחד למה את זקוקה ממנו.', 'Faithful translation');
if (pt.Hebrew.path_wellness_d27_intent_neutral) recordChange('Hebrew', 'path_wellness_d27_intent_neutral', pt.Hebrew.path_wellness_d27_intent_neutral, 'לומר לאדם אחד למה זקוקים ממנו.', 'Faithful translation');

// Wellness D28
recordChange('Hebrew', 'path_wellness_d28_intent', pt.Hebrew.path_wellness_d28_intent, 'דבר אחד לשמור עליו.', 'Faithful translation');
if (pt.Hebrew.path_wellness_d28_intent_masc) recordChange('Hebrew', 'path_wellness_d28_intent_masc', pt.Hebrew.path_wellness_d28_intent_masc, 'דבר אחד לשמור עליו.', 'Faithful translation');
if (pt.Hebrew.path_wellness_d28_intent_fem) recordChange('Hebrew', 'path_wellness_d28_intent_fem', pt.Hebrew.path_wellness_d28_intent_fem, 'דבר אחד לשמור עליו.', 'Faithful translation');
if (pt.Hebrew.path_wellness_d28_intent_neutral) recordChange('Hebrew', 'path_wellness_d28_intent_neutral', pt.Hebrew.path_wellness_d28_intent_neutral, 'דבר אחד לשמור עליו.', 'Faithful translation');

// Wellness D30
recordChange('Hebrew', 'path_wellness_d30_intent', pt.Hebrew.path_wellness_d30_intent, 'כתוב איך נראה \'להרגיש טוב\' עבורך.', 'Faithful translation');
if (pt.Hebrew.path_wellness_d30_intent_masc) recordChange('Hebrew', 'path_wellness_d30_intent_masc', pt.Hebrew.path_wellness_d30_intent_masc, 'כתוב איך נראה \'להרגיש טוב\' עבורך.', 'Faithful translation');
if (pt.Hebrew.path_wellness_d30_intent_fem) recordChange('Hebrew', 'path_wellness_d30_intent_fem', pt.Hebrew.path_wellness_d30_intent_fem, 'כתבי איך נראה \'להרגיש טוב\' עבורך.', 'Faithful translation');
if (pt.Hebrew.path_wellness_d30_intent_neutral) recordChange('Hebrew', 'path_wellness_d30_intent_neutral', pt.Hebrew.path_wellness_d30_intent_neutral, 'לכתוב איך נראה \'להרגיש טוב\'.', 'Faithful translation');


// ----------------------------------------------------
// 8. ARABIC UPDATES
// ----------------------------------------------------
// Career D30
recordChange('Arabic', 'path_career_d30_intent', pt.Arabic.path_career_d30_intent, 'اكتب الجملة التي كنت ستقولها لنفسك في اليوم الأول.', 'Changed advice to sentence');
if (pt.Arabic.path_career_d30_intent_masc) recordChange('Arabic', 'path_career_d30_intent_masc', pt.Arabic.path_career_d30_intent_masc, 'اكتب الجملة التي كنت ستقولها لنفسك في اليوم الأول.', 'Faithful translation');
if (pt.Arabic.path_career_d30_intent_fem) recordChange('Arabic', 'path_career_d30_intent_fem', pt.Arabic.path_career_d30_intent_fem, 'اكتبي الجملة التي كنتِ ستقولينها لنفسكِ في اليوم الأول.', 'Faithful translation');
if (pt.Arabic.path_career_d30_intent_neutral) recordChange('Arabic', 'path_career_d30_intent_neutral', pt.Arabic.path_career_d30_intent_neutral, 'كتابة الجملة التي كنت لتقولها لنفسك في اليوم الأول.', 'Faithful translation');

// Growth D28
recordChange('Arabic', 'path_growth_d28_title', pt.Arabic.path_growth_d28_title, 'الوصف الجديد', 'Faithful title');
recordChange('Arabic', 'path_growth_d28_intent', pt.Arabic.path_growth_d28_intent, 'أعد كتابة جملتك من اليوم 8.', 'Removed added fluff: "بما يعبر عن قوتك"');
if (pt.Arabic.path_growth_d28_intent_masc) recordChange('Arabic', 'path_growth_d28_intent_masc', pt.Arabic.path_growth_d28_intent_masc, 'أعد كتابة جملتك من اليوم 8.', 'Faithful translation');
if (pt.Arabic.path_growth_d28_intent_fem) recordChange('Arabic', 'path_growth_d28_intent_fem', pt.Arabic.path_growth_d28_intent_fem, 'أعيدي كتابة جملتكِ من اليوم 8.', 'Faithful translation');
if (pt.Arabic.path_growth_d28_intent_neutral) recordChange('Arabic', 'path_growth_d28_intent_neutral', pt.Arabic.path_growth_d28_intent_neutral, 'إعادة كتابة جملة اليوم 8.', 'Faithful translation');

// Growth D30
recordChange('Arabic', 'path_growth_d30_intent', pt.Arabic.path_growth_d30_intent, 'اكتب الـ 30 يوماً القادمة في جملة واحدة.', 'Faithful translation');
if (pt.Arabic.path_growth_d30_intent_masc) recordChange('Arabic', 'path_growth_d30_intent_masc', pt.Arabic.path_growth_d30_intent_masc, 'اكتب الـ 30 يوماً القادمة في جملة واحدة.', 'Faithful translation');
if (pt.Arabic.path_growth_d30_intent_fem) recordChange('Arabic', 'path_growth_d30_intent_fem', pt.Arabic.path_growth_d30_intent_fem, 'اكتبي الـ 30 يوماً القادمة في جملة واحدة.', 'Faithful translation');
if (pt.Arabic.path_growth_d30_intent_neutral) recordChange('Arabic', 'path_growth_d30_intent_neutral', pt.Arabic.path_growth_d30_intent_neutral, 'كتابة الـ 30 يوماً القادمة في جملة واحدة.', 'Faithful translation');

// Wellness D20
recordChange('Arabic', 'path_wellness_d20_title', pt.Arabic.path_wellness_d20_title, 'لا تفعل شيئاً', 'Changed from "سكون تام"');
recordChange('Arabic', 'path_wellness_d20_intent', pt.Arabic.path_wellness_d20_intent, 'خذ عشرين دقيقة دون أي مدخلات على الإطلاق.', 'Faithful translation');
if (pt.Arabic.path_wellness_d20_intent_masc) recordChange('Arabic', 'path_wellness_d20_intent_masc', pt.Arabic.path_wellness_d20_intent_masc, 'خذ عشرين دقيقة دون أي مدخلات على الإطلاق.', 'Faithful translation');
if (pt.Arabic.path_wellness_d20_intent_fem) recordChange('Arabic', 'path_wellness_d20_intent_fem', pt.Arabic.path_wellness_d20_intent_fem, 'خذي عشرين دقيقة دون أي مدخلات على الإطلاق.', 'Faithful translation');
if (pt.Arabic.path_wellness_d20_intent_neutral) recordChange('Arabic', 'path_wellness_d20_intent_neutral', pt.Arabic.path_wellness_d20_intent_neutral, 'قضاء عشرين دقيقة دون أي مدخلات على الإطلاق.', 'Faithful translation');

// Wellness D21
recordChange('Arabic', 'path_wellness_d21_intent', pt.Arabic.path_wellness_d21_intent, 'أي منها غيّر ما تشعر به؟', 'Faithful translation');
if (pt.Arabic.path_wellness_d21_intent_masc) recordChange('Arabic', 'path_wellness_d21_intent_masc', pt.Arabic.path_wellness_d21_intent_masc, 'أي منها غيّر ما تشعر به؟', 'Faithful translation');
if (pt.Arabic.path_wellness_d21_intent_fem) recordChange('Arabic', 'path_wellness_d21_intent_fem', pt.Arabic.path_wellness_d21_intent_fem, 'أي منها غيّر ما تشعرين به؟', 'Faithful translation');
if (pt.Arabic.path_wellness_d21_intent_neutral) recordChange('Arabic', 'path_wellness_d21_intent_neutral', pt.Arabic.path_wellness_d21_intent_neutral, 'أي منها غيّر ما يشعر به المرء؟', 'Faithful translation');

// Wellness D22
recordChange('Arabic', 'path_wellness_d22_intent', pt.Arabic.path_wellness_d22_intent, 'أي ممارسة كانت الأسهل في الحفاظ عليها؟', 'Faithful translation');
if (pt.Arabic.path_wellness_d22_intent_masc) recordChange('Arabic', 'path_wellness_d22_intent_masc', pt.Arabic.path_wellness_d22_intent_masc, 'أي ممارسة كانت الأسهل في الحفاظ عليها؟', 'Faithful translation');
if (pt.Arabic.path_wellness_d22_intent_fem) recordChange('Arabic', 'path_wellness_d22_intent_fem', pt.Arabic.path_wellness_d22_intent_fem, 'أي ممارسة كانت الأسهل في الحفاظ عليها؟', 'Faithful translation');
if (pt.Arabic.path_wellness_d22_intent_neutral) recordChange('Arabic', 'path_wellness_d22_intent_neutral', pt.Arabic.path_wellness_d22_intent_neutral, 'أي ممارسة كانت الأسهل في الحفاظ عليها؟', 'Faithful translation');

// Wellness D27
recordChange('Arabic', 'path_wellness_d27_title', pt.Arabic.path_wellness_d27_title, 'اطلب ذلك', 'Faithful title');
recordChange('Arabic', 'path_wellness_d27_intent', pt.Arabic.path_wellness_d27_intent, 'أخبر شخصاً واحداً بما تحتاجه منه.', 'Removed added fluff: "لتتمكن من الحفاظ على طاقتك"');
if (pt.Arabic.path_wellness_d27_intent_masc) recordChange('Arabic', 'path_wellness_d27_intent_masc', pt.Arabic.path_wellness_d27_intent_masc, 'أخبر شخصاً واحداً بما تحتاجه منه.', 'Faithful translation');
if (pt.Arabic.path_wellness_d27_intent_fem) recordChange('Arabic', 'path_wellness_d27_intent_fem', pt.Arabic.path_wellness_d27_intent_fem, 'أخبري شخصاً واحداً بما تحتاجينه منه.', 'Faithful translation');
if (pt.Arabic.path_wellness_d27_intent_neutral) recordChange('Arabic', 'path_wellness_d27_intent_neutral', pt.Arabic.path_wellness_d27_intent_neutral, 'إخبار شخص واحد بما يحتاجه المرء منه.', 'Faithful translation');

// Wellness D28
recordChange('Arabic', 'path_wellness_d28_intent', pt.Arabic.path_wellness_d28_intent, 'أمر واحد لحمايته.', 'Removed added fluff');
if (pt.Arabic.path_wellness_d28_intent_masc) recordChange('Arabic', 'path_wellness_d28_intent_masc', pt.Arabic.path_wellness_d28_intent_masc, 'أمر واحد لحمايته.', 'Faithful translation');
if (pt.Arabic.path_wellness_d28_intent_fem) recordChange('Arabic', 'path_wellness_d28_intent_fem', pt.Arabic.path_wellness_d28_intent_fem, 'أمر واحد لحمايته.', 'Faithful translation');
if (pt.Arabic.path_wellness_d28_intent_neutral) recordChange('Arabic', 'path_wellness_d28_intent_neutral', pt.Arabic.path_wellness_d28_intent_neutral, 'أمر واحد لحمايته.', 'Faithful translation');

// Wellness D30
recordChange('Arabic', 'path_wellness_d30_intent', pt.Arabic.path_wellness_d30_intent, 'اكتب كيف تبدو \'العافية\' بالنسبة لك.', 'Faithful translation');
if (pt.Arabic.path_wellness_d30_intent_masc) recordChange('Arabic', 'path_wellness_d30_intent_masc', pt.Arabic.path_wellness_d30_intent_masc, 'اكتب كيف تبدو \'العافية\' بالنسبة لك.', 'Faithful translation');
if (pt.Arabic.path_wellness_d30_intent_fem) recordChange('Arabic', 'path_wellness_d30_intent_fem', pt.Arabic.path_wellness_d30_intent_fem, 'اكتبي كيف تبدو \'العافية\' بالنسبة لكِ.', 'Faithful translation');
if (pt.Arabic.path_wellness_d30_intent_neutral) recordChange('Arabic', 'path_wellness_d30_intent_neutral', pt.Arabic.path_wellness_d30_intent_neutral, 'كتابة كيف تبدو \'العافية\' بالنسبة للمرء.', 'Faithful translation');

console.log(`Total changes applied: ${changesReport.length}`);

// Write updated pathTranslations.ts
let outputContent = `// Auto-generated 30-day path translations for all 9 languages\nexport type PathLanguage = 'English' | 'Spanish' | 'Portuguese' | 'French' | 'German' | 'Russian' | 'Arabic' | 'Hebrew' | 'Bulgarian';\n\nexport const pathTranslations: Record<PathLanguage, Record<string, string>> = {\n`;

const languages = ['English', 'Spanish', 'Portuguese', 'French', 'German', 'Russian', 'Arabic', 'Hebrew', 'Bulgarian'];

languages.forEach((lang, lIdx) => {
  outputContent += `  "${lang}": {\n`;
  const entries = Object.entries(pt[lang]);
  entries.forEach(([k, v], idx) => {
    // Safety check: ensure no em-dash or en-dash in any value
    let cleanVal = v.replace(/ — /g, ', ').replace(/—/g, ', ').replace(/ – /g, ', ').replace(/–/g, ', ');
    outputContent += `    "${k}": ${JSON.stringify(cleanVal)}${idx < entries.length - 1 ? ',' : ''}\n`;
  });
  outputContent += `  }${lIdx < languages.length - 1 ? ',' : ''}\n`;
});

outputContent += `};\n`;

fs.writeFileSync('src/data/pathTranslations.ts', outputContent, 'utf8');
fs.writeFileSync('scratch/audit_changes_report.json', JSON.stringify(changesReport, null, 2), 'utf8');
console.log('Successfully wrote src/data/pathTranslations.ts and scratch/audit_changes_report.json');
