import type { TextBuilder } from 'dmg-ui/chat-ui';

/** Тело шага вида `data.step.body` экрана `programStep`. */
export type StepBodyData =
  | { readonly kind: 'text'; readonly text: string }
  | { readonly kind: 'code'; readonly code: string; readonly language?: string }
  | { readonly kind: 'file'; readonly fileName: string };

/** Предел тела в знаках: больше не влезает в сообщение канала вместе с крошками. */
const LIMIT = 3100;

/** Пометка после обрезанного тела: полный текст — на платформе. */
const NOTE = '⚠️ Контент сокращён: полный текст доступен на платформе';

/** Ограждение блока кода: строка с меткой языка и закрывающие кавычки. */
const FENCE = /```[^\n]*\n([\s\S]*?)```/g;

/** Заголовок разметки: решётки и текст строки. */
const HEADING = /^#{1,6}\s+(.*)$/;

/** Строчная разметка: код в кавычках и жирный звёздочками; `__…__` — имя в коде, не разметка. */
const INLINE = /`([^`]+)`|\*\*([^*]+)\*\*/g;

/**
 * Тело шага в беседе (П-9, П-10): разбор малой разметки текста — заголовки,
 * жирный, строчный код и блоки кода в тройных кавычках — и обрезка по лимиту
 * знаков. Код идёт одним блоком без ограждений, файл — строкой «📎 имя».
 * Обрезка считает видимые знаки: блок после неё закрыт, пометка стоит после
 * тела и вне блока, поэтому крошки, тело и пометка укладываются в лимит
 * сообщения канала (CH-01).
 *
 * @see ./step-body.test.ts
 */
export class StepBody {
  private constructor(private readonly body: StepBodyData) {}

  /** Тело по виду шага. */
  static of(body: StepBodyData): StepBody {
    return new StepBody(body);
  }

  /** Тело пусто: пустой текст или пустой код — тогда не пишется и абзац под ним. */
  get empty(): boolean {
    return this.body.kind === 'text'
      ? this.body.text.trim() === ''
      : this.body.kind === 'code' && this.body.code.trim() === '';
  }

  /** Записывает тело в текст. */
  write(text: TextBuilder): TextBuilder {
    const write = new BodyWrite(text);
    switch (this.body.kind) {
      case 'text':
        write.markup(this.body.text);
        break;
      case 'code':
        write.block(this.body.code);
        break;
      case 'file':
        write.plain(`📎 ${this.body.fileName}`);
        break;
    }
    return write.build();
  }
}

/**
 * Запись тела по частям: у каждой части свой вид, а лимит знаков общий на
 * тело и считается по видимому тексту.
 */
class BodyWrite {
  /** Сколько видимых знаков ещё можно записать. */
  private left = LIMIT;

  /** Что-то не записалось: после тела нужна пометка. */
  private truncated = false;

  constructor(private readonly out: TextBuilder) {}

  /** Строка как есть. */
  plain(value: string): void {
    const kept = this.take(value);
    if (kept.length > 0) this.out.text(kept);
  }

  /** Блок кода: режется по знакам тела, как и текст; пустой не пишется. */
  block(value: string): void {
    const kept = this.take(value);
    if (kept.trim().length > 0) this.out.codeBlock(kept);
  }

  /** Текст с разметкой: блоки кода отделяются от строк. */
  markup(value: string): void {
    FENCE.lastIndex = 0;
    let rest = 0;
    let fence = FENCE.exec(value);
    while (fence !== null) {
      this.lines(value.slice(rest, fence.index));
      this.block(fence[1] ?? '');
      rest = FENCE.lastIndex;
      fence = FENCE.exec(value);
    }
    this.lines(value.slice(rest));
  }

  /** Завершает тело: пометка после обрезанного текста, вне блока кода. */
  build(): TextBuilder {
    if (this.truncated) this.out.line().text(NOTE);
    return this.out;
  }

  private lines(value: string): void {
    if (this.left <= 0) {
      if (value.length > 0) this.truncated = true;
      return;
    }
    value.split('\n').forEach((line, index) => {
      if (index > 0) this.breakLine();
      this.line(line);
    });
  }

  /** Перевод строки — знак тела: за исчерпанным лимитом не пишется. */
  private breakLine(): void {
    if (this.left <= 0) {
      this.truncated = true;
      return;
    }
    this.left -= 1;
    this.out.line();
  }

  private line(value: string): void {
    const heading = HEADING.exec(value);
    if (heading !== null) {
      this.styled('bold', heading[1] ?? '');
      return;
    }
    INLINE.lastIndex = 0;
    let rest = 0;
    let inline = INLINE.exec(value);
    while (inline !== null) {
      this.plain(value.slice(rest, inline.index));
      const [, code, bold] = inline;
      if (code !== undefined) this.styled('code', code);
      else this.styled('bold', bold ?? '');
      rest = inline.index + inline[0].length;
      inline = INLINE.exec(value);
    }
    this.plain(value.slice(rest));
  }

  private styled(style: 'bold' | 'code', value: string): void {
    const kept = this.take(value);
    if (kept.length === 0) return;
    if (style === 'bold') this.out.bold(kept);
    else this.out.code(kept);
  }

  private take(value: string): string {
    if (this.left <= 0) {
      if (value.length > 0) this.truncated = true;
      return '';
    }
    if (value.length <= this.left) {
      this.left -= value.length;
      return value;
    }
    this.truncated = true;
    const kept = value.slice(0, this.left);
    this.left = 0;
    return kept;
  }
}
