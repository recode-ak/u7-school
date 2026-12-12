import { OpenSchoolAppDef } from '@o-scl/domain';
import type { GraphApp } from 'dmg-core/graph';
import { OpenSchoolBotGraph } from '../runners/bot/src/ui/open-school-bot.graph';

/** Вход команды `dmg-core graph` (D-96) и конфига проверок (D-97): домен и UI платформы. */
export const OpenSchoolGraph: GraphApp = {
  def: OpenSchoolAppDef,
  providers: OpenSchoolBotGraph.providers(),
};

export default OpenSchoolGraph;
