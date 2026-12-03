import { LocalZone } from '@u7-scl/kernel';
import { StreamEnrollScreenDef } from '@u7-scl/ui';
import { ScreenPresenter, TextBuilder } from 'dmg-ui/chat-ui';

/** Запрос слова: человек набирает его сообщением — так же, как в старом механизме. */
const KEY_PROMPT = '🔑 Введи кодовое слово для записи на поток:';
const LIMIT_NOTE = 'Три неверных слова закроют запись на 15 минут.';
const LOCKED = '❌ Слишком много неверных слов — запись закрыта на 15 минут.';
/** Всего попыток до блокировки: отличает «ещё не пробовал» от «уже ошибался»; сам счёт — в домене. */
const ENROLL_ATTEMPTS = 3;
const ENROLLED_HERE = '✅ Ты уже записан на этот поток.';

/**
 * Запись на поток в беседе: название потока, своя живая запись этого потока
 * или состояние слова по остатку и блокировке из данных. Кнопки способа записи, причины
 * их отключения и «Назад» — варианты вида; поле слова человек набирает сразу,
 * поэтому вариант «Ввести слово» из подсказок убран. Запрос слова — только
 * когда его вообще можно ввести: набор идёт и живой записи нет.
 */
export const StreamEnrollView = ScreenPresenter.of(StreamEnrollScreenDef, {
  render: ({ data, context }, kit) => {
    if (data === undefined) return kit.message(StreamEnrollScreenDef.label);
    const text = new TextBuilder().bold(`📝 Запись на поток «${data.title}»`);
    if (data.enrolledHere) {
      text.paragraph().text(ENROLLED_HERE);
    } else if (data.requiresEnrollmentKey) {
      if (data.lockedUntil !== undefined) {
        const zone = LocalZone.of(context.timeZone);
        text
          .paragraph()
          .text(LOCKED)
          .line()
          .text(
            `⏳ Попробуй снова после ${zone.formatTime(data.lockedUntil)} по времени школы.`,
          );
      } else if (data.attemptsLeft < ENROLL_ATTEMPTS) {
        text
          .paragraph()
          .text(
            `❌ Неверное кодовое слово. Осталось попыток: ${data.attemptsLeft}`,
          );
      } else if (data.isEnrolling && !data.hasLiveEnrollment) {
        text.paragraph().text(KEY_PROMPT).line().text(LIMIT_NOTE);
      }
    }
    const options = kit.options.filter(
      (option) => option.kind !== 'action' || option.name !== 'enterKey',
    );
    return kit.message(text.build(), options);
  },
});
