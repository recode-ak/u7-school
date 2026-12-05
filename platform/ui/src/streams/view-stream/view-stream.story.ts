import { type AnyStoryDef, StoryDef } from 'dmg-ui';
import { ViewProgramStoryDef } from '../../learning/view-program/view-program.story';
import { ReadScopeReviewsStoryDef } from '../../peer-review/read-scope-reviews/read-scope-reviews.story';
import { ChooseNextStoryDef } from '../choose-next/choose-next.story';
import { EnrollInStreamStoryDef } from '../enroll-in-stream/enroll-in-stream.story';
import { StreamCardScreenDef } from './stream-card.screen';
import { StreamDetailsScreenDef } from './stream-details.screen';
import { StreamEditScreenDef } from './stream-edit.screen';
import { StreamLeftScreenDef } from './stream-left.screen';
// gen:imports

/**
 * Карточка потока и его детали. Программа модуля — соседняя сторис
 * `viewProgram` (модуль `learning`). Выходы «Студенты», «Мои потоки» и
 * «Главное меню» принимает мост старого механизма — исходы объявлены здесь. Запись, отзывы потока, «Что дальше?» и уход — переходы:
 * «Записаться» ведёт в сторис записи, «Покинуть учёбу» — на экран прощания
 * этой сторис, отзывы — на `readScopeReviews`, выбор выпускника — на
 * `chooseNext`, программа — на `viewProgram`; потому связи `leads`.
 */
export const ViewStreamStoryDef = StoryDef.define({
  name: 'viewStream',
  label: 'Поток',
  description:
    'Человек смотрит поток: описание, ментора, старт, студентов, отзывы и программу модуля; записывается, покидает учёбу, переходит к программе, а ментор запускает поток, завершает его и отправляет в архив.',
  hint: 'Узнай о потоке всё и запишись на него',
  callers: ['user'],
  goal: 'чтобы решить, идти ли на поток, или управлять своим потоком',
  start: StreamCardScreenDef,
  screens: [
    StreamCardScreenDef,
    StreamDetailsScreenDef,
    StreamLeftScreenDef,
    StreamEditScreenDef,
    // gen:screens
  ],
  outcomes: {
    students: {
      label: 'К студентам',
      description: 'Человек пошёл смотреть публичный список студентов потока.',
      exits: [StreamCardScreenDef.exits.students],
    },
    myStreams: {
      label: 'К моим потокам',
      description: 'Ментор пошёл к списку своих потоков.',
      exits: [StreamCardScreenDef.exits.myStreams],
    },
    mainMenu: {
      label: 'В главное меню',
      description:
        'Человек вернулся в главное меню из карточки потока или после ухода из него.',
      exits: [
        StreamCardScreenDef.exits.mainMenu,
        StreamLeftScreenDef.exits.mainMenu,
      ],
    },
  },
  leads: (): readonly AnyStoryDef[] => [
    ReadScopeReviewsStoryDef,
    EnrollInStreamStoryDef,
    ChooseNextStoryDef,
    ViewProgramStoryDef,
  ],
});
