import { type AnyStoryDef, StoryDef } from 'dmg-ui';
import { ViewStreamStoryDef } from '../view-stream/view-stream.story';
import { StreamCatalogScreenDef } from './stream-catalog.screen';

/**
 * Каталог потоков школы: строка списка открывает карточку — связь `leads` на
 * `viewStream`. Переход в главное меню — выход; вход из хаба школы даёт
 * автокнопку «Назад».
 */
export const BrowseStreamsStoryDef = StoryDef.define({
  name: 'browseStreams',
  label: 'Каталог потоков',
  description:
    'Человек смотрит потоки школы по статусам — набор, идущие, завершённые и архивные — и открывает карточку потока.',
  hint: 'Смотри, какие потоки идут в школе, и выбери свой',
  callers: ['user'],
  goal: 'чтобы найти поток, на который хочется записаться',
  start: StreamCatalogScreenDef,
  screens: [StreamCatalogScreenDef],
  outcomes: {
    mainMenu: {
      label: 'В главное меню',
      description: 'Человек открывает главное меню из каталога потоков.',
      exits: [StreamCatalogScreenDef.exits.mainMenu],
      after: 'home',
    },
  },
  leads: (): readonly AnyStoryDef[] => [ViewStreamStoryDef],
});
