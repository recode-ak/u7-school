import { now } from '@u7-scl/assembly';
import {
  CourseModuleDef,
  GetModuleUcDef,
  ListModulesUcDef,
  type ModuleView,
} from '@u7-scl/domain/course/contract';
import {
  CreateStreamUcDef,
  StreamModuleDef,
} from '@u7-scl/domain/stream/contract';
import type { InputOf } from 'dmg-core';
import type { U7BotActor } from '../../../core/u7-bot-app-meta';
import { U7BotUiStory } from '../../../core/u7-bot-ui-story';
import type {
  BotSession,
  CommandReaction,
  CommandUpdate,
  DialogResponse,
  KbButton,
  MessageUpdate,
} from '../../../legacy-ui';
import {
  type MdText,
  md,
  mdConcat,
  mdInlineCode,
  mdJoin,
} from '../../../shared/markdown';

/** Контекст wizard-а создания потока (живёт в dialog.input.context) */
interface CreateStreamWizardContext {
  step: number;
  moduleId: string;
  title: string;
  description: string;
  startDate: string;
  telegramGroupId: string;
  telegramGroupInvite: string;
  // Реальные значения для потока
  goal: string;
  result: string;
  rules: string;
  targetAudience: string;
  additional: string;
  enrollmentKey: string;
  // Кэш значений из модуля (для подсказок «По умолчанию»)
  moduleGoal: string;
  moduleResult: string;
  moduleRules: string;
  moduleTargetAudience: string;
  moduleAdditional: string;
}

/** Минимум полей модуля, которые wizard забирает в подсказки */
type ModuleRow = Pick<
  ModuleView,
  | 'title'
  | 'description'
  | 'goal'
  | 'result'
  | 'rules'
  | 'targetAudience'
  | 'additional'
>;

/** Описание одного необязательного поля */
interface OptionalFieldConfig {
  fieldName: 'goal' | 'result' | 'rules' | 'targetAudience' | 'additional';
  label: string;
  moduleKey:
    | 'moduleGoal'
    | 'moduleResult'
    | 'moduleRules'
    | 'moduleTargetAudience'
    | 'moduleAdditional';
  nextStep: number;
}

const OPTIONAL_FIELDS: OptionalFieldConfig[] = [
  { fieldName: 'goal', label: 'Цель', moduleKey: 'moduleGoal', nextStep: 5 },
  {
    fieldName: 'result',
    label: 'Результат',
    moduleKey: 'moduleResult',
    nextStep: 6,
  },
  {
    fieldName: 'rules',
    label: 'Правила',
    moduleKey: 'moduleRules',
    nextStep: 7,
  },
  {
    fieldName: 'targetAudience',
    label: 'Целевая аудитория',
    moduleKey: 'moduleTargetAudience',
    nextStep: 8,
  },
  {
    fieldName: 'additional',
    label: 'Дополнительно',
    moduleKey: 'moduleAdditional',
    nextStep: 9,
  },
];

/**
 * US-6: Пошаговый wizard создания потока.
 * Шаг 0: выбор модуля (реальный список через appApi)
 * Шаг 1: название потока (текст, предзаполнено из модуля)
 * Шаг 2: описание (текст, предзаполнено из модуля)
 * Шаг 3: дата старта (текст, YYYY-MM-DD)
 * Шаг 4: цель (goal) — из модуля или ввод
 * Шаг 5: результат (result)
 * Шаг 6: правила (rules)
 * Шаг 7: целевая аудитория (targetAudience)
 * Шаг 8: дополнительно (additional)
 * Шаг 9: ID/username Telegram-группы (необязательно)
 * Шаг 10: инвайт-ссылка на группу (необязательно)
 * Шаг 11: кодовое слово (необязательно)
 * Шаг 12: превью и подтверждение
 */
export class CreateStreamStory extends U7BotUiStory {
  readonly name = 'create-stream';

  async handleCallback(
    action: string,
    actor: U7BotActor,
    session: BotSession,
  ): Promise<DialogResponse> {
    // Старт wizard-а
    if (action === 'start') {
      return this.#startWizard(actor);
    }

    // Клик по кнопке выбора модуля: module:<moduleId>
    if (action.startsWith('module:')) {
      return this.#onModuleSelected(action, session, actor);
    }

    // Подтверждение создания на шаге превью
    if (action === 'confirm') {
      return this.#handleConfirm(actor, session);
    }

    // Пропуск кодового слова
    if (action === 'skip-key') {
      return this.#handleSkipEnrollmentKey(session);
    }

    // Оставить дефолтную инвайт-ссылку группы школы
    if (action === 'accept-invite') {
      return this.#handleAcceptInvite(session);
    }

    // Пропуск инвайт-ссылки
    if (action === 'skip-invite') {
      return this.#handleSkipInvite(session);
    }

    // Оставить дефолтный ID группы школы
    if (action === 'accept-group') {
      return this.#handleAcceptGroup(session);
    }

    // Пропуск необязательного поля (группа)
    if (action === 'skip-group') {
      return this.#handleSkipGroup(session);
    }

    // Обработчики «Принять» / «Пропустить» для необязательных полей модуля
    for (const field of OPTIONAL_FIELDS) {
      if (action === `accept-${field.fieldName}`) {
        return this.#handleAcceptField(field, session);
      }
      if (action === `skip-${field.fieldName}`) {
        return this.#handleSkipField(field, session);
      }
    }

    // Кнопка «Принять» для названия потока (шаг 1)
    if (action === 'accept-title') {
      return this.#handleAcceptTitle(session);
    }

    // Кнопка «Принять» для описания потока (шаг 2)
    if (action === 'accept-description') {
      return this.#handleAcceptDescription(session);
    }

    return this.unknownCommand(action, actor, session);
  }

  override async handleMessage(
    update: MessageUpdate,
    actor: U7BotActor,
    session: BotSession,
  ): Promise<DialogResponse> {
    if (update.type !== 'text') {
      // Wizard ждёт текст: документ/фото/войс — переспрос, ввод живёт
      return this.warn(md`⚠️ Ожидалось текстовое сообщение\\.`);
    }

    const context = session.dialog?.input?.context as
      | CreateStreamWizardContext
      | undefined;
    if (!context) {
      return {
        ...this.warn(md`⚠️ Контекст wizard\\-а потерян\\.`),
        release: true,
      };
    }

    // Шаги 4-8: необязательные поля модуля
    const field = OPTIONAL_FIELDS.find(
      (f) => f.fieldName === this.#stepToField(context.step),
    );
    if (field) {
      return this.#handleOptionalFieldInput(field, context, update.text);
    }

    switch (context.step) {
      case 0:
        return this.#handleModuleMessage(context, actor);
      case 1:
        return this.#handleTitleInput(context, update.text);
      case 2:
        return this.#handleDescriptionInput(context, update.text);
      case 3:
        return this.#handleDateInput(context, update.text);
      case 9:
        return this.#handleGroupInput(context, update.text);
      case 10:
        return this.#handleInviteInput(context, update.text);
      case 11:
        return this.#handleEnrollmentKeyInput(context, update.text);
      case 12:
        return this.notify(
          md`👆 Используйте кнопки выше для подтверждения или изменения\\.`,
        );
      default:
        return this.warn(md`⚠️ Неизвестный шаг wizard\\-а\\.`);
    }
  }

  /** /cancel: активный wizard — сброс с репликой; неактивный — pass. */
  override async handleCommand(
    update: CommandUpdate,
    _actor: U7BotActor,
    session: BotSession,
  ): Promise<CommandReaction> {
    if (update.command === 'cancel' && this.isActive(session)) {
      this.reset();
      return {
        reaction: 'stop',
        response: {
          ...this.warn(md`🚫 Создание потока отменено\\.`),
          release: true,
        },
      };
    }
    return super.handleCommand(update, _actor, session);
  }

  // ── Приватные шаги wizard-а ──

  async #startWizard(actor: U7BotActor): Promise<DialogResponse> {
    return this.#handleModuleMessage(this.#emptyCtx(), actor);
  }

  async #handleModuleMessage(
    ctx: CreateStreamWizardContext,
    actor: U7BotActor,
  ): Promise<DialogResponse> {
    const listed = await this.dispatchUc(
      CourseModuleDef,
      ListModulesUcDef.command({ status: 'published' }),
      actor,
    );
    if (!listed.ok) return this.ucErrorNotify(listed.error);
    const modules = listed.value;

    if (modules.length === 0) {
      return this.ask(
        md`📦 *Нет доступных модулей*\n\nУ вас нет опубликованных модулей\\. Создайте модуль в конструкторе курсов\\.`,
        ctx,
        this.kb([[this.btn('🔄 Обновить список', this.cb('start'))]]),
      );
    }

    const rows = modules.map((m) => [
      this.btn(m.title, this.cb('module', m.uuid)),
    ]);

    return this.ask(md`📦 *Выберите модуль курса\\:*`, ctx, this.kb(rows));
  }

  async #onModuleSelected(
    action: string,
    session: BotSession,
    actor: U7BotActor,
  ): Promise<DialogResponse> {
    const moduleId = action.split(':')[1];
    if (!moduleId) {
      return this.unknownCommand(action);
    }

    // Загружаем данные модуля через appApi
    let moduleTitle = '';
    let moduleDescription = '';
    let moduleGoal = '';
    let moduleResult = '';
    let moduleRules = '';
    let moduleTargetAudience = '';
    let moduleAdditional = '';

    // Отказ модуля курсов не ломает wizard: подсказки остаются пустыми
    const loaded = await this.dispatchUc(
      CourseModuleDef,
      GetModuleUcDef.command({ moduleId }),
      actor,
    );
    if (loaded.ok) {
      const module: ModuleRow = loaded.value;
      moduleTitle = module.title ?? '';
      moduleDescription = module.description ?? '';
      moduleGoal = module.goal ?? '';
      moduleResult = module.result ?? '';
      moduleRules = module.rules ?? '';
      moduleTargetAudience = module.targetAudience ?? '';
      moduleAdditional = module.additional ?? '';
    }

    const existingCtx =
      (session.dialog?.input?.context as
        | CreateStreamWizardContext
        | undefined) ?? this.#emptyCtx();

    const ctx: CreateStreamWizardContext = {
      ...existingCtx,
      step: 1,
      moduleId,
      title: moduleTitle,
      description: moduleDescription,
      moduleGoal,
      moduleResult,
      moduleRules,
      moduleTargetAudience,
      moduleAdditional,
    };

    // Сообщение с подсказкой о предзаполненном названии
    const lines: MdText[] = [md`📝 Введите название потока\\:`];
    if (moduleTitle) {
      lines.push(md`_По умолчанию: «${moduleTitle}»_`);
    }

    const buttons: KbButton[] = [];
    if (moduleTitle) {
      buttons.push(this.btn('✅ Принять', this.cb('accept-title')));
    }

    return this.ask(
      mdJoin(lines),
      ctx,
      buttons.length > 0 ? this.kb([buttons]) : undefined,
    );
  }

  #handleTitleInput(
    ctx: CreateStreamWizardContext,
    text: string,
  ): DialogResponse {
    const lines: MdText[] = [md`📄 Введите описание потока\\:`];
    if (ctx.description) {
      lines.push(md`_По умолчанию: «${ctx.description}»_`);
    }

    const buttons: KbButton[] = [];
    if (ctx.description) {
      buttons.push(this.btn('✅ Принять', this.cb('accept-description')));
    }

    return this.ask(
      mdJoin(lines),
      { ...ctx, step: 2, title: text },
      buttons.length > 0 ? this.kb([buttons]) : undefined,
    );
  }

  #handleDescriptionInput(
    ctx: CreateStreamWizardContext,
    text: string,
  ): DialogResponse {
    const exampleStr = mdInlineCode(this.#exampleDate());
    const offset = this.zone.offsetLabel(now().getTime());

    return this.ask(
      // Композиция MdText — через mdConcat: интерполяция готового MdText
      // в md-шаблон экранирует его повторно. Внутри инлайн-кода дефисы
      // и двоеточия не экранируются — по правилам Telegram внутри code
      // обязательны к экранированию только ` и \
      mdConcat(
        md`📅 Введите дату старта в формате \`YYYY-MM-DD\` или дату время \`YYYY-MM-DDTHH:MM\` в зоне школы \\(${offset}\\)\\.\nНапример: `,
        exampleStr,
        md`\\.`,
      ),
      { ...ctx, step: 3, description: text },
    );
  }

  /** Пример ввода: сегодня + 5 дней, 10:00 в зоне школы. */
  #exampleDate(): string {
    const inFiveDays = this.zone.formatInput(
      now().getTime() + 5 * 24 * 60 * 60 * 1000,
    );
    return `${inFiveDays.slice(0, 10)}T10:00`;
  }

  #handleDateInput(
    ctx: CreateStreamWizardContext,
    text: string,
  ): DialogResponse {
    // Контекст хранит дату как местное время зоны школы; UTC-метка — в confirm
    if (this.zone.parseLocal(text) === undefined) {
      return this.ask(
        mdConcat(
          md`⚠️ Некорректная дата\\. Введите \`YYYY-MM-DD\` или \`YYYY-MM-DDTHH:MM\` в зоне школы \\(${this.zone.offsetLabel(now().getTime())}\\)\\.\nНапример: `,
          mdInlineCode(this.#exampleDate()),
          md`\\.`,
        ),
        ctx,
      );
    }
    const normalizedDate = text.includes('T') ? text : `${text}T00:00`;

    // OPTIONAL_FIELDS всегда непустой
    const firstField = OPTIONAL_FIELDS[0] as OptionalFieldConfig;
    return this.#showOptionalFieldStep(
      { ...ctx, step: 4, startDate: normalizedDate },
      firstField,
    );
  }

  // ── Общий механизм для необязательных полей ──

  /** Показывает шаг для необязательного поля */
  #showOptionalFieldStep(
    ctx: CreateStreamWizardContext,
    field: OptionalFieldConfig,
  ): DialogResponse {
    const moduleValue: string = ctx[field.moduleKey] || '';
    const lines: MdText[] = [md`📝 *${field.label}*`];

    const buttons: KbButton[] = [];

    if (moduleValue) {
      lines.push(md`_По умолчанию: «${moduleValue}»_`);
      buttons.push(
        this.btn('✅ Принять', this.cb(`accept-${field.fieldName}`)),
      );
    }

    buttons.push(this.btn('⏭️ Пропустить', this.cb(`skip-${field.fieldName}`)));

    return this.ask(mdJoin(lines), ctx, this.kb([buttons]));
  }

  /** Обработчик ввода текста для необязательного поля */
  #handleOptionalFieldInput(
    field: OptionalFieldConfig,
    ctx: CreateStreamWizardContext,
    text: string,
  ): DialogResponse {
    const nextCtx: CreateStreamWizardContext = {
      ...ctx,
      step: field.nextStep,
      [field.fieldName]: text,
    };

    const nextField = OPTIONAL_FIELDS.find(
      (f) => f.fieldName === this.#stepToField(field.nextStep),
    );
    if (nextField) {
      return this.#showOptionalFieldStep(nextCtx, nextField);
    }

    // После последнего необязательного поля (additional → шаг 9: группа)
    return this.#showGroupStep(nextCtx);
  }

  /** Обработчик кнопки «Принять» */
  #handleAcceptField(
    field: OptionalFieldConfig,
    session: BotSession,
  ): DialogResponse {
    const ctx = session.dialog?.input?.context as
      | CreateStreamWizardContext
      | undefined;
    if (!ctx) return this.#lostContext();

    const moduleValue: string = ctx[field.moduleKey] || '';
    const nextCtx: CreateStreamWizardContext = {
      ...ctx,
      step: field.nextStep,
      [field.fieldName]: moduleValue,
    };

    const nextField = OPTIONAL_FIELDS.find(
      (f) => f.fieldName === this.#stepToField(field.nextStep),
    );
    if (nextField) {
      return this.#showOptionalFieldStep(nextCtx, nextField);
    }

    // Переход к группе
    return this.#showGroupStep(nextCtx);
  }

  /** Обработчик кнопки «Пропустить» */
  #handleSkipField(
    field: OptionalFieldConfig,
    session: BotSession,
  ): DialogResponse {
    const ctx = session.dialog?.input?.context as
      | CreateStreamWizardContext
      | undefined;
    if (!ctx) return this.#lostContext();

    const nextCtx: CreateStreamWizardContext = {
      ...ctx,
      step: field.nextStep,
      [field.fieldName]: '',
    };

    const nextField = OPTIONAL_FIELDS.find(
      (f) => f.fieldName === this.#stepToField(field.nextStep),
    );
    if (nextField) {
      return this.#showOptionalFieldStep(nextCtx, nextField);
    }

    // Переход к группе
    return this.#showGroupStep(nextCtx);
  }

  #handleAcceptTitle(session: BotSession): DialogResponse {
    const ctx = session.dialog?.input?.context as
      | CreateStreamWizardContext
      | undefined;
    if (!ctx) return this.#lostContext();

    // Берём название из уже загруженного контекста (title заполнен в #onModuleSelected)
    const title = ctx.title || ctx.moduleId;
    const lines: MdText[] = [md`📄 Введите описание потока\\:`];
    if (ctx.description) {
      lines.push(md`_По умолчанию: «${ctx.description}»_`);
    }

    const buttons: KbButton[] = [];
    if (ctx.description) {
      buttons.push(this.btn('✅ Принять', this.cb('accept-description')));
    }

    return this.ask(
      mdJoin(lines),
      { ...ctx, step: 2, title },
      buttons.length > 0 ? this.kb([buttons]) : undefined,
    );
  }

  #handleAcceptDescription(session: BotSession): DialogResponse {
    const ctx = session.dialog?.input?.context as
      | CreateStreamWizardContext
      | undefined;
    if (!ctx) return this.#lostContext();

    return this.#handleDescriptionInput(ctx, ctx.description);
  }

  #stepToField(step: number): string | undefined {
    const found = OPTIONAL_FIELDS.find((_f, idx) => idx + 4 === step);
    return found?.fieldName;
  }

  // ── Группа и превью ──

  async #handleGroupInput(
    ctx: CreateStreamWizardContext,
    text: string,
  ): Promise<DialogResponse> {
    const nextCtx: CreateStreamWizardContext = {
      ...ctx,
      step: 10,
      telegramGroupId: text,
    };

    return this.#showInviteStep(nextCtx);
  }

  #handleSkipGroup(session: BotSession): DialogResponse {
    const ctx = session.dialog?.input?.context as
      | CreateStreamWizardContext
      | undefined;
    if (!ctx) return this.#lostContext();
    const nextCtx: CreateStreamWizardContext = {
      ...ctx,
      step: 10,
      telegramGroupId: '',
    };
    return this.#showInviteStep(nextCtx);
  }

  // ── Группа: показ шагов и инвайт-ссылка ──

  #showGroupStep(ctx: CreateStreamWizardContext): DialogResponse {
    const defaultGroup = this.resolve?.school?.studentGroup;
    const defaultId = defaultGroup ? String(defaultGroup.id) : undefined;
    const lines: MdText[] = [
      md`🔗 Введите ID или username Telegram\\-группы потока — по нему бот сможет исключать \\(кикать\\) студентов \\(необязательно\\)\\:`,
    ];
    const buttons: KbButton[] = [];
    if (defaultId) {
      lines.push(
        md`\n_По умолчанию \\(студенческая группа школы\\)\\:_ ${mdInlineCode(defaultId)}`,
      );
      buttons.push(this.btn('✅ Оставить', this.cb('accept-group')));
    }
    buttons.push(this.btn('⏭️ Пропустить', this.cb('skip-group')));

    return this.ask(mdJoin(lines), ctx, this.kb([buttons]));
  }

  #handleAcceptGroup(session: BotSession): DialogResponse {
    const ctx = session.dialog?.input?.context as
      | CreateStreamWizardContext
      | undefined;
    if (!ctx) return this.#lostContext();
    const defaultGroup = this.resolve?.school?.studentGroup;
    const telegramGroupId = defaultGroup ? String(defaultGroup.id) : '';
    const nextCtx: CreateStreamWizardContext = {
      ...ctx,
      step: 10,
      telegramGroupId,
    };
    return this.#showInviteStep(nextCtx);
  }

  #showInviteStep(ctx: CreateStreamWizardContext): DialogResponse {
    const defaultGroup = this.resolve?.school?.studentGroup;
    const defaultInvite = defaultGroup?.inviteUrl;
    const lines: MdText[] = [
      md`🔗 Введите инвайт\\-ссылку на группу потока — по ней студенты попадут в группу \\(необязательно\\)\\:`,
    ];
    const buttons: KbButton[] = [];
    if (defaultInvite) {
      lines.push(
        md`\n_По умолчанию \\(студенческая группа школы\\)\\:_ ${defaultInvite}`,
      );
      buttons.push(this.btn('✅ Оставить', this.cb('accept-invite')));
    }
    buttons.push(this.btn('⏭️ Пропустить', this.cb('skip-invite')));

    return this.ask(mdJoin(lines), ctx, this.kb([buttons]));
  }

  #handleAcceptInvite(session: BotSession): DialogResponse {
    const ctx = session.dialog?.input?.context as
      | CreateStreamWizardContext
      | undefined;
    if (!ctx) return this.#lostContext();
    const defaultGroup = this.resolve?.school?.studentGroup;
    const telegramGroupInvite = defaultGroup?.inviteUrl ?? '';
    return this.#showEnrollmentKeyStep({
      ...ctx,
      step: 11,
      telegramGroupInvite,
    });
  }

  #handleInviteInput(
    ctx: CreateStreamWizardContext,
    text: string,
  ): DialogResponse {
    return this.#showEnrollmentKeyStep({
      ...ctx,
      step: 11,
      telegramGroupInvite: text,
    });
  }

  #handleSkipInvite(session: BotSession): DialogResponse {
    const ctx = session.dialog?.input?.context as
      | CreateStreamWizardContext
      | undefined;
    if (!ctx) return this.#lostContext();
    return this.#showEnrollmentKeyStep({
      ...ctx,
      step: 11,
      telegramGroupInvite: '',
    });
  }

  // ── Кодовое слово ──

  #showEnrollmentKeyStep(ctx: CreateStreamWizardContext): DialogResponse {
    return this.ask(
      md`🔑 Введите кодовое слово для записи на поток \\(необязательно\\)\\. Оставьте пустым для свободной записи\\.`,
      ctx,
      this.kb([[this.btn('⏭️ Пропустить', this.cb('skip-key'))]]),
    );
  }

  #handleEnrollmentKeyInput(
    ctx: CreateStreamWizardContext,
    text: string,
  ): DialogResponse {
    return this.#showPreview({
      ...ctx,
      step: 12,
      enrollmentKey: text,
    });
  }

  #handleSkipEnrollmentKey(session: BotSession): DialogResponse {
    const ctx = session.dialog?.input?.context as
      | CreateStreamWizardContext
      | undefined;
    if (!ctx) return this.#lostContext();
    return this.#showPreview({
      ...ctx,
      step: 12,
      enrollmentKey: '',
    });
  }

  // ── Шаг превью ──

  #showPreview(ctx: CreateStreamWizardContext): DialogResponse {
    // Дата в контексте — ввод в зоне школы; показываем её с подписью смещения
    const startAt = this.zone.parseLocal(ctx.startDate);
    const startText =
      startAt === undefined
        ? ctx.startDate
        : `${this.formatDate(startAt)}, ${this.formatTime(startAt)}`;
    const lines: MdText[] = [
      md`📋 *Превью потока*`,
      md``,
      md`*Название\\:* ${ctx.title}`,
      md`*Описание\\:* ${ctx.description}`,
      md`*Дата старта\\:* ${startText}`,
    ];

    if (ctx.telegramGroupId)
      lines.push(md`*ID группы\\:* ${ctx.telegramGroupId}`);
    if (ctx.telegramGroupInvite)
      lines.push(md`*Ссылка для студентов\\:* ${ctx.telegramGroupInvite}`);

    if (ctx.goal) lines.push(md`*Цель\\:* ${ctx.goal}`);
    if (ctx.result) lines.push(md`*Результат\\:* ${ctx.result}`);
    if (ctx.rules) lines.push(md`*Правила\\:* ${ctx.rules}`);
    if (ctx.targetAudience)
      lines.push(md`*Аудитория\\:* ${ctx.targetAudience}`);
    if (ctx.additional) lines.push(md`*Дополнительно\\:* ${ctx.additional}`);

    if (ctx.enrollmentKey)
      lines.push(md`*Кодовое слово\\:* ${ctx.enrollmentKey}`);

    lines.push(md``, md`Всё верно\\?`);

    return this.ask(
      mdJoin(lines),
      ctx,
      this.kb([
        [
          this.btn('✅ Создать', this.cb('confirm')),
          this.btn('⬅️ Изменить', this.cb('start')),
        ],
      ]),
    );
  }

  async #handleConfirm(
    actor: U7BotActor,
    session: BotSession,
  ): Promise<DialogResponse> {
    const context = session.dialog?.input?.context as
      | CreateStreamWizardContext
      | undefined;
    if (!context) {
      return {
        ...this.warn(md`⚠️ Контекст wizard\\-а потерян\\. Начните заново\\.`),
        release: true,
      };
    }

    const startDate = this.zone.parseLocal(context.startDate);
    if (startDate === undefined) {
      return {
        ...this.warn(
          md`⚠️ Дата старта потеряна или некорректна\\. Начните заново\\.`,
        ),
        release: true,
      };
    }
    const cmd: InputOf<typeof CreateStreamUcDef> = {
      title: context.title,
      description: context.description,
      moduleId: context.moduleId,
      startDate,
      telegramGroupId: context.telegramGroupId,
    };

    // Добавляем необязательные поля, если они заданы
    if (context.goal) cmd.goal = context.goal;
    if (context.result) cmd.result = context.result;
    if (context.rules) cmd.rules = context.rules;
    if (context.targetAudience) cmd.targetAudience = context.targetAudience;
    if (context.additional) cmd.additional = context.additional;
    if (context.enrollmentKey) cmd.enrollmentKey = context.enrollmentKey;
    if (context.telegramGroupInvite)
      cmd.telegramGroupInvite = context.telegramGroupInvite;

    const created = await this.dispatchUc(
      StreamModuleDef,
      CreateStreamUcDef.command(cmd),
      actor,
    );
    if (!created.ok) return this.ucErrorNotify(created.error);

    return {
      release: true,
      ...this.screen(md`✅ *Поток успешно создан\\!*`),
    };
  }

  // ── Вспомогательные ──

  /** Реплика о потере контекста wizard-а: ввод не держится мёртвым. */
  #lostContext(): DialogResponse {
    return {
      ...this.warn(md`⚠️ Контекст wizard\\-а потерян\\.`),
      release: true,
    };
  }

  #emptyCtx(): CreateStreamWizardContext {
    return {
      step: 0,
      moduleId: '',
      title: '',
      description: '',
      startDate: '',
      telegramGroupId: '',
      telegramGroupInvite: '',
      goal: '',
      result: '',
      rules: '',
      targetAudience: '',
      additional: '',
      enrollmentKey: '',
      moduleGoal: '',
      moduleResult: '',
      moduleRules: '',
      moduleTargetAudience: '',
      moduleAdditional: '',
    };
  }
}
