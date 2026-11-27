import { ENROLL_ATTEMPTS_LIMIT, StreamEnrollScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

/** Запрос слова: человек набирает его сообщением — так же, как в старом механизме. */
const KEY_PROMPT = '🔑 Введите кодовое слово для записи на поток:';
const EXHAUSTED = '❌ Попытки исчерпаны.';
const EXHAUSTED_HINT = 'Вернуться к потоку — нажмите кнопку ниже.';
const ENROLLED_HERE = '✅ Вы уже записаны на этот поток.';

/**
 * Запись на поток в беседе: название потока, своя живая запись этого потока
 * или состояние слова по счётчику из данных. Кнопки способа записи, причины
 * их отключения и «Назад» — варианты вида; поле слова человек набирает сразу,
 * поэтому вариант «Ввести слово» из подсказок убран. Запрос слова — только
 * когда его вообще можно ввести: набор идёт и живой записи нет.
 */
export const StreamEnrollView = ScreenPresenter.of(StreamEnrollScreenDef, {
  render: ({ data }, kit) => {
    if (data === undefined) return kit.message(StreamEnrollScreenDef.label);
    const text = new TextBuilder().bold(`📝 Запись на поток «${data.title}»`);
    if (data.enrolledHere) {
      text.paragraph().text(ENROLLED_HERE);
    } else if (data.requiresEnrollmentKey) {
      if (data.attempts >= ENROLL_ATTEMPTS_LIMIT) {
        text.paragraph().text(EXHAUSTED).line().text(EXHAUSTED_HINT);
      } else if (data.attempts > 0) {
        text
          .paragraph()
          .text(
            `❌ Неверное слово. Осталось попыток: ${ENROLL_ATTEMPTS_LIMIT - data.attempts}`,
          );
      } else if (data.isEnrolling && !data.hasLiveEnrollment) {
        text.paragraph().text(KEY_PROMPT);
      }
    }
    const options = kit.options.filter(
      (option) => option.kind !== 'action' || option.name !== 'enterKey',
    );
    return kit.message(text.build(), options);
  },
});
