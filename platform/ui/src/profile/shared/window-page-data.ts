import * as v from 'valibot';

/** Номер карточки окна достижения в адресе, с нуля; больше последней — последняя. */
export const WindowPageParam = v.pipe(
  v.number(),
  v.integer(),
  v.minValue(0),
  v.description('Номер карточки окна, с нуля'),
);

/** Фактический номер показанной карточки окна, с нуля. */
export const WindowIndexVo = v.pipe(
  v.number(),
  v.integer(),
  v.minValue(0),
  v.description('Фактический номер показанной карточки, с нуля'),
);
