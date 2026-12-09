import { mock } from 'bun:test';
import {
  PlainText,
  TextBuilder,
  type ViewKit,
  type ViewMessage,
  type ViewOption,
} from 'dmg-ui/chat-ui';

// Прогон вида профиля без канала: набор показа подставной, зона места —
// Уральск (UTC+5), возможности канала не нужны.

/** Вид, у которого есть `render`: любой `ScreenPresenter` модуля. */
type Rendering = { readonly render: (input: never, kit: never) => unknown };

/** Кнопка-действие с именем: как её отдаёт набор вариантов экрана. */
export const action = (name: string): ViewOption => ({
  kind: 'action',
  name,
  label: name,
});

/** Сообщение вида по данным; `options` — варианты экрана, которые вид получает в `kit.options`. */
export const messageOf = (
  view: Rendering,
  data: unknown,
  options: readonly ViewOption[] = [],
): ViewMessage => {
  const link = mock<ViewKit['link']>((label, url) => ({ label, url }));
  const message = mock<ViewKit['message']>((text, shown = [], links = []) => ({
    kind: 'text',
    text: typeof text === 'string' ? TextBuilder.of(text) : text,
    options: shown,
    ...(links.length === 0 ? {} : { links }),
  }));
  return view.render(
    { data, actions: [], context: { timeZone: 'Asia/Oral' } } as never,
    { link, message, options } as never,
  ) as ViewMessage;
};

/** Непустые строки текста вида: места пустых строк решает вид. */
export const linesOf = (
  view: Rendering,
  data: unknown,
  options: readonly ViewOption[] = [],
): string[] =>
  PlainText.of(messageOf(view, data, options).text)
    .split('\n')
    .filter((line) => line.trim() !== '');
