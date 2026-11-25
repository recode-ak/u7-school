import { getGlobalLogger } from '@u7-scl/assembly';
import type {
  Question,
  QuestionnaireActionResponse,
} from '@u7-scl/domain/questionnaire/contract';
import type { DomainError } from 'dmg-core';
import {
  btn,
  type DialogResponse,
  type KbButton,
  type KeyboardDescription,
  kb,
  screen,
  warn,
} from '../../../legacy-ui';
import {
  escapeMarkdown,
  type MdText,
  md,
  mdConcat,
  mdJoin,
  mdRaw,
} from '../../../shared/markdown';
import { buttons } from '../../shared/buttons';

/**
 * Общий рендер-слой questionnaire-контроллера: преобразует ответы
 * движка анкеты (QuestionnaireActionResponse) в декларативный
 * DialogResponse контракта «Диалог и Экран».
 *
 * Ответы стори несут маршруты БЕЗ префикса контроллера (его добавляет
 * контроллер при отправке); полные коды invite-канала (проактивы) —
 * только в Routes (канон кросс-адресов).
 *
 * Рендер-политика (§5 материнского дока):
 * - `wait_next` (тоггл мультивыбора) — только screen: транспорт владеет
 *   экраном и редактирует его на месте (маркеры обновляются, клавиатура жива);
 * - `stale_answer` — warn-реплика (notify), экран и ввод не трогаем:
 *   экран и так показывает актуальный вопрос (spec FR-1);
 * - `new_question` — finalize предыдущего вопроса (финальные маркеры,
 *   клавиатуру снимает транспорт) + screen нового;
 * - `completed` — finalize + финальный screen + release (ввод отпущен).
 */

/** Клавиатура приглашения S01 (обработчики в invite-стори). */
function inviteKeyboard(
  qId: string,
  whyText?: string,
): KeyboardDescription | undefined {
  const rows: KbButton[][] = [
    [btn('▶️ Начать заполнение', `invite:start:${qId}`)],
  ];

  if (whyText) {
    rows.push([btn('❔ Зачем это нужно?', `invite:why:${qId}`)]);
  }

  rows.push([btn('⏭️ Пропустить', `invite:decline:${qId}`)]);

  return kb(rows);
}

/**
 * Рендерит ответ движка анкеты в DialogResponse.
 */
export function renderActionResponse(
  response: QuestionnaireActionResponse,
): DialogResponse {
  if (response.type === 'wait_next') {
    return screen(
      formatQuestionMd(response.currentQuestion, {
        selected: response.selectedAnswers,
        progress: progressOf(response),
      }),
      getKeyboard(
        response.currentQuestion,
        response.questionnaireId,
        response.nextButton
          ? makeNextCode(response.questionnaireId, response.nextButton)
          : undefined,
      ),
    );
  }

  if (response.type === 'stale_answer') {
    // Реплика-подсказка по reason (spec FR-1), без перерисовки.
    const hint =
      response.reason === 'stale_button'
        ? '⚠️ Эта кнопка относится к предыдущему вопросу\\.'
        : '⚠️ Сначала выбери хотя бы один вариант\\.';
    return warn(mdRaw(hint));
  }

  if (response.type === 'new_question') {
    const result: DialogResponse = screen(
      formatQuestionMd(response.question, {
        selected: response.selectedAnswers ?? [],
        progress: progressOf(response),
        isFirstQuestion: response.previousQuestion === undefined,
      }),
      getKeyboard(response.question, response.questionnaireId),
    );
    if (response.previousQuestion) {
      result.finalize = {
        text: formatQuestionMd(response.previousQuestion, {
          selected: response.previousSelectedAnswers ?? [],
        }),
      };
    }
    return result;
  }

  if (response.type === 'completed') {
    const result: DialogResponse = {
      ...screen(
        // Шапка S04 по ui-spec + completionText пула (или fallback)
        mdRaw(
          `✅ *Анкета завершена*\n\n${escapeMarkdown(response.completionText ?? 'Спасибо! Твоя анкета принята.')}`,
        ),
        kb([[buttons.mainMenu()]]),
      ),
      release: true,
    };
    if (response.previousQuestion) {
      result.finalize = {
        text: formatQuestionMd(response.previousQuestion, {
          selected: response.previousSelectedAnswers ?? [],
        }),
      };
    }
    return result;
  }

  // invited — рендерим как приглашение
  return screen(
    mdRaw(
      `📋 *Анкета*\n\n${escapeMarkdown(response.inviteText ?? 'Заполните, пожалуйста, анкету.')}`,
    ),
    inviteKeyboard(response.questionnaireId, response.whyText),
  );
}

function makeNextCode(qId: string, nextButton: string): string {
  const questionCode = nextButton.startsWith('next:')
    ? nextButton.slice(5)
    : nextButton;
  return `fill:next:${qId}:${questionCode}`;
}

function formatQuestionMd(
  question: Question,
  options: {
    selected: string[];
    progress?: { questionIndex: number; poolSize: number };
    isFirstQuestion?: boolean;
  },
): MdText {
  const esc = (t: string) => t.replace(/[_*[\]()~`>#+\-=|{}.!]/g, '\\$&');

  const header = options.progress
    ? `*Вопрос ${options.progress.questionIndex} из ${options.progress.poolSize}*\n\n`
    : '';

  const cancelHint = options.isFirstQuestion
    ? '\n\nВ любой момент можно нажать /cancel — вернёшься в главное меню.'
    : '';

  if (question.type !== 'choice') {
    // Подсказка текстового ввода (ui-spec S03)
    return mdRaw(
      `${header}*${esc(question.question)}*\n\nВведите ваш ответ текстом\\.\\.\\.${esc(cancelHint)}`,
    );
  }

  const lines = [`${header}*${esc(question.question)}*`, ''];
  let idx = 0;
  for (const a of question.answers) {
    idx++;
    const checked = options.selected.includes(a.answerCode);
    const marker = question.multiple
      ? checked
        ? '*\\[x\\]*'
        : '\\[ \\]'
      : checked
        ? '*\\(x\\)*'
        : '\\( \\)';
    lines.push(`${idx}\\. ${marker} ${esc(a.answer)}`);
  }
  return mdRaw(`${lines.join('\n')}${esc(cancelHint)}`);
}

/** Достаёт прогресс из ответа UC (поля опциональны). */
function progressOf(response: {
  questionIndex?: number;
  poolSize?: number;
}): { questionIndex: number; poolSize: number } | undefined {
  if (response.questionIndex === undefined || response.poolSize === undefined) {
    return undefined;
  }
  return {
    questionIndex: response.questionIndex,
    poolSize: response.poolSize,
  };
}

function getKeyboard(
  question: Question,
  questionnaireId: string,
  nextButton?: string,
): KeyboardDescription | undefined {
  if (question.type !== 'choice') return undefined;

  // Код кнопки обязан нести questionnaireId: handle-action без него
  // не знает, к какой анкете относится выбор (см. fill-стори, 'answer:').
  const answerBtns = question.answers.map((a, i) =>
    btn(String(i + 1), `fill:answer:${questionnaireId}:${a.answerCode}`),
  );

  const rows = [answerBtns];
  if (nextButton) {
    rows.push([btn('Далее -->', nextButton)]);
  }

  // Мультивыбор — осознанный dynamic multiple (кнопки-тогглы)
  return kb(rows, { multiple: question.multiple });
}

/**
 * Экран отказа UC DMG для веток навигации по кнопкам: заменяет устаревшее
 * сообщение объяснением и кнопкой выхода в меню. Тексты — как у
 * `ucErrorNotify` базовой story; ветвление по `kind`, не по тексту.
 */
export function ucErrorScreen(error: DomainError): DialogResponse {
  const exit = kb([[buttons.mainMenu('⬅️ Меню')]]);

  switch (error.kind) {
    case 'validation': {
      const issues = issuesOf(error.payload);
      if (issues.length > 0) {
        const lines = issues.map((i) => md`• *${i.path}*: ${i.message}`);
        return screen(
          mdConcat(md`⚠️ *Ошибка валидации*\n\n`, mdJoin(lines)),
          exit,
        );
      }
      return screen(md`⚠️ *Ошибка валидации*\n\n${error.label}`, exit);
    }

    case 'access':
      return screen(md`⚠️ ${denyMessageOf(error.payload) ?? error.label}`, exit);

    case 'not_found':
    case 'conflict':
      return screen(md`⚠️ ${error.label}`, exit);

    case 'internal':
    case 'unauthorized':
      getGlobalLogger()?.error('bot', 'Отказ UC в story', {
        code: error.code,
        kind: error.kind,
        payload: error.payload,
      });
      return screen(
        md`⚠️ *Произошла внутренняя ошибка*\n\nПожалуйста, попробуйте позже или обратитесь к администратору\\.`,
        exit,
      );
  }
}

function issuesOf(
  payload: unknown,
): ReadonlyArray<{ path: string; message: string }> {
  if (typeof payload !== 'object' || payload === null) return [];
  if (!('issues' in payload) || !Array.isArray(payload.issues)) return [];
  return payload.issues;
}

function denyMessageOf(payload: unknown): string | undefined {
  return typeof payload === 'object' &&
    payload !== null &&
    'denyMessage' in payload &&
    typeof payload.denyMessage === 'string'
    ? payload.denyMessage
    : undefined;
}
