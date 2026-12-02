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
