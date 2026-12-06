import { type AnyStoryDef, StoryDef } from 'dmg-ui';
import { ViewStreamStoryDef } from '../view-stream/view-stream.story';
import { StreamNextScreenDef } from './stream-next.screen';
import { StreamNextChosenScreenDef } from './stream-next-chosen.screen';
// gen:imports

/**
 * «Что дальше?» выпускника: один экран, выбор остаётся на нём, возврат к
 * потоку — структурный переход, поэтому связь `leads` на `viewStream`. Входы —
 * действие карточки потока и адрес экрана для ссылки уведомления.
 */
export const ChooseNextStoryDef = StoryDef.define({
  name: 'chooseNext',
  label: 'Что дальше?',
  description:
    'Выпускник решает, что делать после потока: учиться дальше, повторить модуль или пока не решать, и возвращается к потоку.',
  hint: 'Скажи, что планируешь после потока',
  callers: ['user'],
  goal: 'чтобы решить, оставаться ли в группе студентов после потока',
  start: StreamNextScreenDef,
  screens: [
    StreamNextScreenDef,
    StreamNextChosenScreenDef,
    // gen:screens
  ],
  outcomes: {},
  leads: (): readonly AnyStoryDef[] => [ViewStreamStoryDef],
});
