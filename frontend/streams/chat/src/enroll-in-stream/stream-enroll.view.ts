import { ENROLL_ATTEMPTS_LIMIT, StreamEnrollScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

/** Запрос слова: человек набирает его сообщением — так же, как в старом механизме. */
const KEY_PROMPT = '🔑 Введите кодовое слово для записи на поток:';
const EXHAUSTED = '❌ Попытки исчерпаны.';
const EXHAUSTED_HINT = 'Вернуться к потоку — нажмите кнопку ниже.';

/**
 * Запись на поток в беседе: название потока и состояние слова по счётчику из
 * данных. Кнопки способа записи, причины их отключения и «Назад» — варианты
 * вида; поле слова человек набирает сразу, поэтому вариант «Ввести слово» из
 * подсказок убран.
 */
export const StreamEnrollView = ScreenPresenter.of(StreamEnrollScreenDef, {
  render: ({ data }, kit) => {
    if (data === undefined) return kit.message(StreamEnrollScreenDef.label);
    const text = new TextBuilder().bold(`📝 Запись на поток «${data.title}»`);
    if (data.requiresEnrollmentKey) {
      text.paragraph();
      if (data.attempts >= ENROLL_ATTEMPTS_LIMIT) {
        text.text(EXHAUSTED).line().text(EXHAUSTED_HINT);
      } else if (data.attempts > 0) {
        text.text(
          `❌ Неверное слово. Осталось попыток: ${ENROLL_ATTEMPTS_LIMIT - data.attempts}`,
        );
      } else {
        text.text(KEY_PROMPT);
      }
    }
    const options = kit.options.filter(
      (option) => option.kind !== 'action' || option.name !== 'enterKey',
    );
    return kit.message(text.build(), options);
  },
});
