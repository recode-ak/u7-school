import { OpenSchoolAppDef } from '@u7-scl/domain';
import type { GraphApp } from 'dmg-core/graph';
import { OpenSchoolUiGraph } from './open-school-ui.graph';

/** Вход команды `dmg-core graph` (D-96) и конфига проверок (D-97): домен и UI платформы. */
export const OpenSchoolGraph: GraphApp = {
  def: OpenSchoolAppDef,
  providers: OpenSchoolUiGraph.providers(),
};

export default OpenSchoolGraph;
