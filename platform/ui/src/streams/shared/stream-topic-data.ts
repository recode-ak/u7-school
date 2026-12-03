import * as v from 'valibot';

/**
 * День удаления темы потока в зоне школы, `ГГГГ-ММ-ДД`: его называет домен
 * (`getStream`), представление только переформатирует в `ДД.ММ.ГГГГ`.
 */
export const TopicRemovalDay = v.pipe(
  v.string(),
  v.regex(/^\d{4}-\d{2}-\d{2}$/),
  v.description('День удаления темы потока, ГГГГ-ММ-ДД, по зоне школы'),
);

/** Идентификаторы и значения примеров двух уведомлений о завершении потока. */
export const STREAM_TOPIC_EXAMPLE = {
  streamId: 'e1a2b3c4-8888-4a5b-8c6d-7e8f90a1b208',
  streamTitle: 'Fullstack JavaScript — осень',
  topicRemovalDay: '2026-12-09',
} as const;

/** Название потока со спецсимволами MarkdownV2 — проверка экранирования. */
export const MARKDOWN_STREAM_TITLE = 'JS_Core*осень [2026] (вечер)';
