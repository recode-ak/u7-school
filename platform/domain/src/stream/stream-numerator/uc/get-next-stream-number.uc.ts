import { allowAll, F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { StreamNumeratorArDef } from '../stream-numerator.ar';

/**
 * Номер следующего потока школы (Ф7а, В4) — для умолчания названия в мастере.
 * Номер не секрет, а право создавать поток исполняет `createStream` на
 * отправке, поэтому политика `allowAll`: иначе отказ переехал бы на открытие
 * формы. Спроса не расходует: выдаёт номер запись, а не вопрос.
 */
export const GetNextStreamNumberUcDef = UseCaseDef.define({
  name: 'getNextStreamNumber',
  label: 'Номер следующего потока',
  description:
    'Какой номер школа выдаст следующему потоку: последний выданный + 1, а пока выдачи не было — основание нумерации + 1.',
  type: 'query',
  aggregate: StreamNumeratorArDef,
  callers: ['user'],
  visible: true,
  policy: allowAll,
  input: v.object({}),
  output: v.object({ number: F.int('номера следующего потока школы') }),
  errors: [],
});
