import { ScreenDef } from 'dmg-ui';
import * as v from 'valibot';

/**
 * Хаб «Моя учёба»: корень модуля `learning` без состояний и действий — делает
 * модуль разделом приложения (UI-37).
 */
export const StudyHubScreenDef = ScreenDef.define({
  name: 'studyHub',
  label: '🎓 Моя учёба',
  description: 'Хаб учёбы студента: пока пустой экран без данных и действий.',
  hint: 'Твоя учёба',
  reads: [],
  data: v.object({}),
  examples: {
    hub: {
      label: 'Хаб учёбы',
      description: 'Хаб без данных.',
      params: {},
      data: {},
    },
  },
});
