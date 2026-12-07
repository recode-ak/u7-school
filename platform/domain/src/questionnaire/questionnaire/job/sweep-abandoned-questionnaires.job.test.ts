import { describe, expect, it } from 'bun:test';
import { SweepAbandonedQuestionnairesJobDef } from './sweep-abandoned-questionnaires.job';

// Def Job (MAN-04/05/13): обход раз в 5 минут — ступени простоя (3/6/9 ч)
// срабатывают с точностью до 5 минут, а `/clock` тестового мира виден сразу.

const MINUTE = 60 * 1000;

describe('SweepAbandonedQuestionnairesJobDef', () => {
  it('имя и расписание — интервал раз в 5 минут', () => {
    expect(SweepAbandonedQuestionnairesJobDef.name).toBe(
      'sweepAbandonedQuestionnaires',
    );
    expect(SweepAbandonedQuestionnairesJobDef.schedule).toEqual({
      kind: 'interval',
      intervalMs: 5 * MINUTE,
    });
  });
});
