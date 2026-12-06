import { F } from 'dmg-core';
import * as v from 'valibot';

/**
 * Общая часть подсказок места: сущность показывает её целиком, вход правки
 * дописывает, как убрать место (D-119) — одно значение на два места.
 */
const VENUE_HINT =
  'Адрес или ссылка на встречу. Увидят студенты при записи и в теме потока';

/**
 * Общая часть подсказок кодового слова: сущность дописывает «пусто — запись
 * без слова», вход правки — «пусто — убрать слово» (D-119).
 */
const KEY_HINT =
  'Слово увидят менторы и организаторы школы на карточке потока.';

/**
 * Подсказки входа правки: `null` очищает поле. Наружу модуля (в `contract.ts`)
 * не выходят — нужны только входам правки.
 */
export const venueChangeHint = `${VENUE_HINT}. Пусто — убрать место`;
export const enrollmentKeyChangeHint = `${KEY_HINT} Пусто — убрать слово: запись станет свободной`;

/**
 * Смысл кодового слова для человека (D-119): одно значение на поле сущности,
 * входы создания и правки и ввод слова при записи. Примера нет — поле
 * чувствительное.
 */
export const ENROLLMENT_KEY_MEANING = {
  label: 'Кодовое слово',
  hint: `${KEY_HINT} Пусто — запись без слова`,
};

/**
 * Кодовое слово потока: пустая строка — не «слова нет», а ошибка (иначе
 * зачисление по `''` ведёт себя как слово). Поле секретное — в журналах и
 * ответах его не видно (`F.sensitive`).
 */
export const EnrollmentKeyVo = v.pipe(
  F.meaning(v.string(), ENROLLMENT_KEY_MEANING),
  v.nonEmpty('Кодовое слово не может быть пустым'),
);

/**
 * Место встречи потока: адрес или ссылка свободным текстом; края обрезаются,
 * пустое — ошибка (нет места — поля нет). Смысл и описание стоят до
 * преобразования: JSON Schema обрывается на первом `transform`.
 */
export const VenueVo = v.pipe(
  F.meaning(v.string(), {
    label: 'Место',
    hint: VENUE_HINT,
    example: 'ул. Щукина, 5',
  }),
  v.description('Место встречи потока: адрес или ссылка'),
  v.transform((value) => value.trim()),
  v.nonEmpty('Место не может быть пустым'),
);

/** Место во входе правки: `null` — убрать место, не прислано — не менять. */
export const venueChange = v.pipe(
  v.nullish(VenueVo),
  v.description('Место встречи потока; null — убрать'),
);

/** Слово во входе создания: не задано — запись свободная. */
export const enrollmentKeyInput = v.pipe(
  v.optional(F.sensitive(EnrollmentKeyVo)),
  v.description('Кодовое слово для зачисления; не задано — запись свободная'),
);

/** Слово во входе правки: `null` — убрать слово, не прислано — не менять. */
export const enrollmentKeyChange = v.pipe(
  v.nullish(F.sensitive(EnrollmentKeyVo)),
  v.description('Кодовое слово для зачисления; null — убрать'),
);

/**
 * Свободный текст карточки потока со смыслом для человека; обязательность и
 * описание задаёт место использования (state, вход правки). Общий
 * конструктор пяти текстов: один владелец смысла на state и входы.
 */
const textVo = (label: string, hint: string) =>
  F.meaning(v.string(), { label, hint });

export const GoalVo = textVo('Цель', 'Чего достигнет студент');
export const ResultVo = textVo('Результат', 'Что студент получит на выходе');
export const RulesVo = textVo('Правила', 'Как проходит обучение');
export const TargetAudienceVo = textVo('Аудитория', 'Для кого поток');
export const AdditionalVo = textVo('Дополнительно', 'Всё, что не вошло выше');
