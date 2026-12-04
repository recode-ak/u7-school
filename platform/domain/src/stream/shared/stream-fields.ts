import { F } from 'dmg-core';
import * as v from 'valibot';

/**
 * Кодовое слово потока: пустая строка — не «слова нет», а ошибка (иначе
 * зачисление по `''` ведёт себя как слово). Поле секретное — в журналах и
 * ответах его не видно (`F.sensitive`).
 */
export const EnrollmentKeyVo = v.pipe(
  v.string(),
  v.nonEmpty('Кодовое слово не может быть пустым'),
);

/**
 * Место встречи потока: адрес или ссылка свободным текстом; края обрезаются,
 * пустое — ошибка (нет места — поля нет). Описание стоит до преобразования:
 * JSON Schema обрывается на первом `transform`.
 */
export const VenueVo = v.pipe(
  v.string(),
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
