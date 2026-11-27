import * as v from 'valibot';

/** Идентификатор курса, модуля или потока в адресах и выходах экранов желания и приглашения. */
export const WishTargetId = (description: string) =>
  v.pipe(v.string(), v.uuid(), v.description(description));

/** Состояние желания для текста: нет активного или статус активного желания. */
export const WishShownStatus = v.pipe(
  v.picklist(['none', 'expressed', 'pending', 'confirmed']),
  v.description('Текущее активное желание — для текста представления'),
);

/** Поля данных, общие у экранов желания курса и модуля. */
export const WishScreenFields = {
  title: v.pipe(v.string(), v.description('Название курса или модуля')),
  wish: WishShownStatus,
  canWant: v.pipe(
    v.boolean(),
    v.description('Активного желания нет — можно выразить'),
  ),
  canResume: v.pipe(
    v.boolean(),
    v.description('Желание ждёт анкету — можно продолжить'),
  ),
  canCancel: v.pipe(
    v.boolean(),
    v.description('Активное желание можно отменить'),
  ),
};
