import * as v from 'valibot';

/** Вид цели желания: курс или модуль. */
export const InviteTargetKind = v.pipe(
  v.picklist(['course', 'module']),
  v.description('Вид цели желания — курс или модуль'),
);

/** Старт потока: момент в миллисекундах; зону человека применяет экран. */
export const StreamStart = v.pipe(
  v.number(),
  v.integer(),
  v.minValue(0),
  v.description('Старт потока, момент в миллисекундах'),
);
