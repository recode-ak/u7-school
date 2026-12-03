import type {
  AlumniCandidate,
  GroupBasisFacts,
  GroupParticipantAr,
  GroupPersonFacts,
  StudentAr,
  TopicLeaverCandidate,
} from '@u7-scl/domain/stream';
import type { ReadonlyAr } from 'dmg-core';
import type { StreamDeps } from '../stream.module';
import { GroupParticipantId } from './group-participant-id';

/** Что нужно сборщику из резолвера модуля. */
export type GroupFactsDeps = Pick<
  StreamDeps,
  'schoolId' | 'school' | 'streams' | 'students' | 'participants'
>;

/**
 * Сборщик фактов человека группы студентов (Ф6, В7): единственное место
 * прикладного слоя, где из портов собираются роли школы, потоки с удалённой
 * темой и решение организатора о заявке. Шесть UC и query исключения по потоку
 * берут факты здесь; основания по ним решает `GroupBasesDqs` (Р-10).
 *
 * Потоки с удалённой темой — только у выпускников: идущему студенту тема не
 * основание. Один запрос на все потоки человека (`findByIds`): размеры — десятки.
 *
 * @see group-participant/group-facts.collector.test.ts — ветки сборки
 */
export class GroupFactsCollector {
  constructor(private readonly deps: GroupFactsDeps) {}

  /**
   * Факты человека, которых нет в его записях студента. `userId` нет — у записи
   * нет человека: ролей и потоков тоже нет.
   */
  async person(
    userId: string | undefined,
    records: readonly ReadonlyAr<StudentAr>[],
  ): Promise<GroupPersonFacts> {
    return {
      schoolRoles: userId === undefined ? [] : this.deps.school.rolesOf(userId),
      removedTopicStreamIds: await this.removedTopicStreamIds(records),
    };
  }

  /** Все факты оснований: факты человека и решение организатора о заявке. */
  async basis(
    userId: string | undefined,
    records: readonly ReadonlyAr<StudentAr>[],
    participant: ReadonlyAr<GroupParticipantAr> | undefined,
  ): Promise<GroupBasisFacts> {
    return {
      ...(await this.person(userId, records)),
      admittedByOrganizer: participant?.isAdmittedByOrganizer() === true,
    };
  }

  /**
   * Кандидаты на исключение после удаления темы потока: его выпускники — по
   * одному на человека, со всеми его записями и фактами.
   */
  async leaverCandidates(streamId: string): Promise<TopicLeaverCandidate[]> {
    const graduates = (await this.deps.students.findByStream(streamId)).filter(
      (record) => record.isGraduate(),
    );
    const userIds = [...new Set(graduates.map((r) => r.view().userId))];
    const candidates: TopicLeaverCandidate[] = [];
    for (const userId of userIds) {
      const records = await this.deps.students.findByUser(userId);
      candidates.push({
        userId,
        records,
        facts: await this.basis(
          userId,
          records,
          await this.participantOf(userId),
        ),
      });
    }
    return candidates;
  }

  /**
   * Кандидаты на пересмотр выпускников (Ф7, В5): все завершённые записи — по
   * одному кандидату на человека, со всеми его записями и фактами. Запрос на
   * каждого — N+1: выпускников десятки–сотни, как у кандидатов темы.
   */
  async alumniCandidates(): Promise<AlumniCandidate[]> {
    const graduates = await this.deps.students.findGraduates();
    const userIds = [...new Set(graduates.map((r) => r.view().userId))];
    const candidates: AlumniCandidate[] = [];
    for (const userId of userIds) {
      const records = await this.deps.students.findByUser(userId);
      candidates.push({
        userId,
        records,
        facts: await this.basis(
          userId,
          records,
          await this.participantOf(userId),
        ),
      });
    }
    return candidates;
  }

  /** Потоки, тему которых удалил бот, — среди потоков выпускника. */
  private async removedTopicStreamIds(
    records: readonly ReadonlyAr<StudentAr>[],
  ): Promise<ReadonlySet<string>> {
    const ids = new Set(
      records
        .filter((record) => record.isGraduate())
        .map((record) => record.view().streamId),
    );
    if (ids.size === 0) return new Set();
    const streams = await this.deps.streams.findByIds([...ids]);
    return new Set(
      streams.filter((stream) => stream.isTopicRemoved()).map((s) => s.uuid),
    );
  }

  private participantOf(
    userId: string,
  ): Promise<GroupParticipantAr | undefined> {
    return this.deps.participants.findById(
      GroupParticipantId.of(this.deps.schoolId, userId),
    );
  }
}
