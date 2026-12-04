import { StudyHubScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

/** Хаб учёбы в беседе: заготовка Ф1 — заголовок и пояснение. */
export const StudyHubView = ScreenPresenter.of(StudyHubScreenDef, {
  render: (_view, kit) =>
    kit.message(
      new TextBuilder()
        .bold('🎓 Моя учёба')
        .paragraph()
        .text('Здесь появится твоя учёба.')
        .build(),
    ),
});
