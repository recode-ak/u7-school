import { F } from 'dmg-core';
import { fieldLong } from 'dmg-ui';
import * as v from 'valibot';

// Поля формы потока, общие для мастера «Новый поток» и правки на карточке:
// подпись, подсказка и пределы поля совпадают в обоих местах. Старт — дата и
// время: человек вводит их по зоне места (у бота — зона школы, форма называет
// её в строке формата), значение поля — момент UTC строкой ISO; в число его
// переводит код экрана. Кодовое слово — `F.sensitive` без `examples` и без
// пределов (UI-26).

/** Название потока; в мастере по умолчанию — «{модуль} - {номер}». */
export const STREAM_TITLE_SCHEMA = F.meaning(
  v.pipe(
    v.string(),
    v.nonEmpty('Название не может быть пустым'),
    v.title('Название потока'),
    v.examples(['Fullstack JavaScript — зима']),
    v.description('Название потока'),
  ),
  { hint: 'Так поток увидят студенты в каталоге' },
);

/**
 * Старт потока — дата и время первого занятия; формат и зону ввода
 * показывает форма канала.
 */
export const STREAM_START_SCHEMA = F.meaning(
  v.pipe(
    v.string(),
    // biome-ignore lint/plugin: DOM-12: поле формы вида «дата и время» — ввод человека по зоне места; в число момент переводит код экрана
    v.isoTimestamp('Дата и время старта: формат ДД.ММ.ГГГГ ЧЧ:ММ'),
    v.title('Дата и время старта'),
    v.examples(['05.12.2026 19:00']),
    v.description('Момент старта потока: дата и время первого занятия'),
  ),
  { hint: 'Когда первое занятие — по времени школы' },
);

/** Подсказка места: что писать и где его увидят. */
const VENUE_HINT =
  'Адрес или ссылка на встречу. Увидят студенты при записи и в теме потока';

/** Место встречи в мастере: необязательное. */
export const STREAM_VENUE_SCHEMA = F.meaning(
  v.pipe(
    v.optional(v.string()),
    v.title('Место'),
    v.examples(['ул. Щукина, 5']),
    v.description('Место встречи потока: адрес или ссылка; пусто — не указано'),
  ),
  { hint: VENUE_HINT },
);

/** Место встречи в правке: `null` («Очистить») убирает место. */
export const STREAM_VENUE_EDIT_SCHEMA = F.meaning(
  v.pipe(
    v.nullish(v.string()),
    v.title('Место'),
    v.examples(['ул. Щукина, 5']),
    v.description('Место встречи потока: адрес или ссылка; пусто — не указано'),
  ),
  { hint: VENUE_HINT },
);

/** Подсказка слова набора: кто его увидит и что значит пусто. */
const KEY_HINT =
  'Слово увидят менторы и организаторы школы на карточке потока. Пусто — запись без слова';

/** Кодовое слово в мастере: необязательное. */
export const STREAM_KEY_SCHEMA = F.meaning(
  v.pipe(
    v.optional(F.sensitive(v.string())),
    v.title('Кодовое слово'),
    v.description('Кодовое слово набора; пусто — свободная запись'),
  ),
  { hint: KEY_HINT },
);

/** Кодовое слово в правке: `null` («Очистить») убирает слово. */
export const STREAM_KEY_EDIT_SCHEMA = F.meaning(
  v.pipe(
    v.nullish(F.sensitive(v.string())),
    v.title('Кодовое слово'),
    v.description('Кодовое слово набора; пусто — свободная запись'),
  ),
  { hint: KEY_HINT },
);

/** Описание потока в правке: непустое. */
export const STREAM_DESCRIPTION_SCHEMA = F.meaning(
  v.pipe(
    v.string(),
    v.nonEmpty('Описание не может быть пустым'),
    v.title('Описание'),
    fieldLong(),
    v.description('Описание потока'),
  ),
  { hint: 'О чём поток и что в нём происходит' },
);

/** Необязательный текст потока в правке: `null` очищает. */
const optionalText = (title: string, hint: string, description: string) =>
  F.meaning(
    v.pipe(
      v.nullish(v.string()),
      v.title(title),
      fieldLong(),
      v.description(description),
    ),
    { hint: hint },
  );

/** Цель обучения. */
export const STREAM_GOAL_SCHEMA = optionalText(
  'Цель',
  'Чего достигнет студент',
  'Цель обучения',
);
/** Результат обучения. */
export const STREAM_RESULT_SCHEMA = optionalText(
  'Результат',
  'Что студент получит на выходе',
  'Результат обучения',
);
/** Правила прохождения. */
export const STREAM_RULES_SCHEMA = optionalText(
  'Правила',
  'Как проходит обучение',
  'Правила прохождения',
);
/** Целевая аудитория. */
export const STREAM_AUDIENCE_SCHEMA = optionalText(
  'Аудитория',
  'Для кого поток',
  'Целевая аудитория',
);
/** Дополнительная информация. */
export const STREAM_ADDITIONAL_SCHEMA = optionalText(
  'Дополнительно',
  'Всё, что не вошло выше',
  'Дополнительные материалы',
);
