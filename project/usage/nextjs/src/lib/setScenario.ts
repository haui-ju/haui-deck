'use server';

import { backendState, configure } from '@lib/backend';

export async function setScenario(scenario: string) {
  configure({ scenario });
  return backendState().scenario;
}
