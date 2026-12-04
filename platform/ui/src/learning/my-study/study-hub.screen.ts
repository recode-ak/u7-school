import { ScreenDef } from 'dmg-ui';
import * as v from 'valibot';

/**
 * Хаб «Моя учёба» (спайк Ф1): корень модуля `learning` без состояний — делает
 * модуль разделом для UI-37; Ф4 достраивает место студента и вход в программу.
 */
export const StudyHubScreenDef = ScreenDef.define({
  name: 'studyHub',
  label: '🎓 Моя учёба',
  description:
    'Хаб учёбы студента: заготовка корня модуля, место и вход в программу появятся с учебным путём.',
  hint: 'Твоя учёба: поток и программа',
  reads: [],
  data: v.object({}),
  examples: {
    hub: {
      label: 'Хаб учёбы',
      description: 'Заготовка хаба без данных.',
      params: {},
      data: {},
    },
  },
});
