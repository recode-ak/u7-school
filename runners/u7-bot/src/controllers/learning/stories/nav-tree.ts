import type { ContentSnapshot } from '@u7-scl/domain/course/contract';
import {
  GetStreamStepUcDef,
  GetStreamUcDef,
  GetStudentProgressUcDef,
  StreamModuleDef,
} from '@u7-scl/domain/stream/contract';
import type { U7BotActor } from '../../../core/u7-bot-app-meta';
import { U7BotUiStory } from '../../../core/u7-bot-ui-story';
import {
  type BotSession,
  type DialogResponse,
  parseNavAddress,
  presentNavLevel,
  type StepContentData,
} from '../../../legacy-ui';
import { md } from '../../../shared/markdown';
import {
  getStudentAndStream,
  loadStreamStepDescriptions,
  notEnrolled,
} from '../shared';
import {
  resolveStudentNavLevel,
  type StudentNavAddress,
} from '../student-nav-resolver';

/**
 * Дерево уроков студента с drill-down карточками (S05b).
 * Уровни навигации: модуль (root) → проект → урок → шаг.
 *
 * Drill-down внутри стори — тот же dialog.path: транспорт рендерит
 * ответ edit'ом на месте («владеешь экраном — обновляй»).
 */
export class NavTreeStory extends U7BotUiStory {
  readonly name = 'nav-tree';

  async handleCallback(
    action: string,
    actor: U7BotActor,
    session: BotSession,
  ): Promise<DialogResponse> {
    const { student, stream } = await getStudentAndStream(
      (command) => this.dispatchUc(StreamModuleDef, command, actor),
      actor,
      async (streamId) => {
        const loaded = await this.dispatchUc(
          StreamModuleDef,
          GetStreamUcDef.command({ streamId }),
          actor,
        );
        return loaded.ok ? loaded.value : undefined;
      },
    );
    if (!student || !stream) {
      return notEnrolled();
    }

    const navAddress = this.#parseAddress(action, stream.contentSnapshot);
    if (!navAddress) {
      return this.unknownCommand(action, actor, session);
    }

    // Собираем описания шагов и контент (если уровень step)
    const stepDescriptions: Record<string, string> = {};
    let stepContent: StepContentData | undefined;

    // Названия шагов нужны только на уровне урока и шага.
    if (navAddress.level === 'lesson' && navAddress.targetId) {
      const byLesson = await loadStreamStepDescriptions(
        (command) => this.dispatchUc(StreamModuleDef, command, actor),
        student.streamId,
        [navAddress.targetId],
      );
      for (const steps of Object.values(byLesson)) {
        for (const s of steps) {
          stepDescriptions[s.uuid] = s.description;
        }
      }
    } else if (navAddress.level === 'step' && navAddress.targetId) {
      const loaded = await this.dispatchUc(
        StreamModuleDef,
        GetStreamStepUcDef.command({
          streamId: student.streamId,
          stepId: navAddress.targetId,
        }),
        actor,
      );
      if (loaded.ok) {
        stepDescriptions[navAddress.targetId] = loaded.value.description;
        stepContent = {
          kind: loaded.value.kind,
          code: loaded.value.kind === 'code' ? loaded.value.code : undefined,
          content: loaded.value.content,
        };
      }
    }

    const loadedProgress = await this.dispatchUc(
      StreamModuleDef,
      GetStudentProgressUcDef.command({ studentId: student.uuid }),
      actor,
    );
    const tree = loadedProgress.ok ? loadedProgress.value.progress?.tree : null;
    if (!tree) return notEnrolled();

    const navLevel = resolveStudentNavLevel({
      story: this.name,
      address: navAddress,
      snapshot: stream.contentSnapshot,
      tree,
      stepDescriptions,
      stepContent,
      backToHubCode: this.cbFor('hub', 'my-study'),
    });

    if (!navLevel) {
      return this.screen(md`⚠️ Шаг или уровень не найден или недоступен`);
    }

    const presented = presentNavLevel(navLevel);
    return this.screen(presented.text, presented.keyboard);
  }

  /**
   * Разбирает callback action в адрес навигации.
   * Поддерживает как канонические nav-tree адреса, так и legacy алиасы.
   */
  #parseAddress(
    action: string,
    snapshot: ContentSnapshot,
  ): StudentNavAddress | null {
    if (
      action === 'root' ||
      action === 'my-study:lessons' ||
      action === 'nav-tree:root'
    ) {
      return { level: 'root' };
    }

    const parsed = parseNavAddress(action);
    if (parsed) {
      if (parsed.level === 'root') {
        return { level: 'root' };
      }
      if (
        (parsed.level === 'project' ||
          parsed.level === 'lesson' ||
          parsed.level === 'step') &&
        parsed.id
      ) {
        return {
          level: parsed.level as 'project' | 'lesson' | 'step',
          targetId: parsed.id,
        };
      }
    }

    // Обратная совместимость legacy префиксов
    if (action.includes('my-study:project:')) {
      const param = action.split('my-study:project:')[1] ?? '';
      const numIndex = Number.parseInt(param, 10);
      if (!Number.isNaN(numIndex) && String(numIndex) === param) {
        const project = snapshot[numIndex - 1];
        if (project) {
          return { level: 'project', targetId: project.projectId };
        }
      }
      return { level: 'project', targetId: param };
    }

    if (action.includes('my-study:lesson:')) {
      const lessonId = action.split('my-study:lesson:')[1] ?? '';
      return { level: 'lesson', targetId: lessonId };
    }

    return null;
  }
}
