import { F } from 'dmg-core';
import { fieldHint, fieldLong } from 'dmg-ui';
import * as v from 'valibot';

// Поля формы потока, общие для мастера «Новый поток» и правки на карточке:
// подпись, подсказка и пределы поля совпадают в обоих местах. День старта —
// строка `ГГГГ-ММ-ДД`, в момент его переводит домен по зоне школы.
// Кодовое слово — `F.sensitive` без `examples` и без пределов (UI-26).

/** Название потока; в мастере по умолчанию — название модуля. */
export const STREAM_TITLE_SCHEMA = v.pipe(
  v.string(),
  v.nonEmpty('Название не может быть пустым'),
  v.title('Название потока'),
  fieldHint('Так поток увидят студенты в каталоге'),
  v.examples(['Fullstack JavaScript — зима']),
  v.description('Название потока'),
);

/** День старта потока; формат даты показывает форма канала. */
export const STREAM_START_DAY_SCHEMA = v.pipe(
  v.string(),
  // biome-ignore lint/plugin: DOM-12: поле формы вида «дата» — ввод дня человеком, а не хранение; в момент день переводит домен
  v.isoDate('Дата старта: формат ДД.ММ.ГГГГ'),
  v.title('Дата старта'),
  fieldHint('День, когда начинается обучение'),
  v.examples(['05.12.2026']),
  v.description('День старта потока; домен переводит его в начало дня школы'),
);

/** Подсказка слова набора: кто его увидит и что значит пусто. */
const KEY_HINT =
  'Слово увидят менторы и организаторы школы на карточке потока. Пусто — запись без слова';

/** Кодовое слово в мастере: необязательное. */
export const STREAM_KEY_SCHEMA = v.pipe(
  v.optional(F.sensitive(v.string())),
  v.title('Кодовое слово'),
  fieldHint(KEY_HINT),
  v.description('Кодовое слово набора; пусто — свободная запись'),
);

/** Кодовое слово в правке: `null` («Очистить») убирает слово. */
export const STREAM_KEY_EDIT_SCHEMA = v.pipe(
  v.nullish(F.sensitive(v.string())),
  v.title('Кодовое слово'),
  fieldHint(KEY_HINT),
  v.description('Кодовое слово набора; пусто — свободная запись'),
);

/** Описание потока в правке: непустое. */
export const STREAM_DESCRIPTION_SCHEMA = v.pipe(
  v.string(),
  v.nonEmpty('Описание не может быть пустым'),
  v.title('Описание'),
  fieldHint('О чём поток и что в нём происходит'),
  fieldLong(),
  v.description('Описание потока'),
);

/** Необязательный текст потока в правке: `null` очищает. */
const optionalText = (title: string, hint: string, description: string) =>
  v.pipe(
    v.nullish(v.string()),
    v.title(title),
    fieldHint(hint),
    fieldLong(),
    v.description(description),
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
