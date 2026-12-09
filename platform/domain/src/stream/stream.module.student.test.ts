import { describe, expect, it } from 'bun:test';
import * as contract from './contract';
import {
  ContinueSessionUcDef,
  EndSessionUcDef,
  GetGroupInviteUcDef,
  GetGroupJoinRequestUcDef,
  GetNextStreamNumberUcDef,
  ListGroupOutsidersUcDef,
  ReturnSessionUcDef,
  StartSessionUcDef,
} from './contract';

describe('StreamModuleDef — свойства Def', () => {
  it('чтения экранов видны UI (UI-11): заявка и список посторонних, ссылка в группу, номер потока', () => {
    expect(GetGroupJoinRequestUcDef.visible).toBe(true);
    expect(ListGroupOutsidersUcDef.visible).toBe(true);
    expect(GetGroupInviteUcDef.visible).toBe(true);
    expect(GetNextStreamNumberUcDef.visible).toBe(true);
  });

  it('список студентов потока и история шагов видны UI (UI-11) — их читают экраны; оба открыты гостю и пользователю и оба — чтения', () => {
    const { GetStreamProgressUcDef, GetStudentHistoryUcDef } = contract;
    expect(GetStreamProgressUcDef).toMatchObject({
      type: 'query',
      callers: ['user', 'guest'],
      visible: true,
    });
    expect(GetStudentHistoryUcDef).toMatchObject({
      type: 'query',
      callers: ['user', 'guest'],
      visible: true,
    });
  });

  it('решение по заявке: approve и decline — команды пользователя, запрос заявок — чтение; все три видны UI (UI-11) — их вызывают экран заявки и действие уведомления', () => {
    expect(contract.ApproveEnrollmentRequestUcDef).toMatchObject({
      type: 'command',
      callers: ['user'],
      visible: true,
    });
    expect(contract.DeclineEnrollmentRequestUcDef).toMatchObject({
      type: 'command',
      callers: ['user'],
      visible: true,
    });
    expect(contract.ListEnrollmentRequestsUcDef).toMatchObject({
      type: 'query',
      visible: true,
    });
  });

  it('возврат выбывшего: команда пользователя, видна UI (UI-11) — её вызывает кнопка «Вернуть в поток» на «Студентах потока»', () => {
    expect(contract.ReinstateStudentUcDef).toMatchObject({
      type: 'command',
      callers: ['user'],
      visible: true,
    });
  });

  it('команды занятия видны UI (UI-11, UI-12): экраны учёбы и действия уведомлений вызывают их от имени человека', () => {
    expect(StartSessionUcDef.visible).toBe(true);
    expect(ContinueSessionUcDef.visible).toBe(true);
    expect(EndSessionUcDef.visible).toBe(true);
    expect(ReturnSessionUcDef.visible).toBe(true);
  });

  it('контракт не экспортирует классы и DQS (D-45)', () => {
    for (const name of [
      'StudentAr',
      'StreamAr',
      'StudentProgressDqs',
      'StreamMembersDqs',
      'StreamProgressDqs',
      'StreamLaunchDcs',
      'StepCompletionDcs',
      'StreamContentSyncDcs',
      'SnapshotDiffDqs',
      'GroupBasesDqs',
      'StreamTopicLeaversDqs',
      'OwnStudentDqs',
      'EnrollmentAttemptAr',
      'GroupParticipantAr',
      'GroupReviewAr',
      'GroupParticipantArDef',
      'GroupParticipantState',
      'GroupReviewArDef',
      'GroupReviewState',
      'StreamNumeratorAr',
      'StreamNumeratorArDef',
      'StreamNumeratorState',
      'GroupAdmissionDcs',
      'GroupOutsidersDqs',
      'AlumniReviewDqs',
      'SessionSwitchDcs',
      'SchoolStudentDqs',
    ]) {
      expect(name in contract).toBe(false);
    }
  });
});
