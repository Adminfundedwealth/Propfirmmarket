import type { ChallengeRuleProfileSource } from '../lib/challengeService';

/** Challenge rule profiles from /api/catalog; null while the bundled data is in use. */
let remoteProfiles: ChallengeRuleProfileSource[] | null = null;

export function setRemoteProfiles(profiles: ChallengeRuleProfileSource[] | null): void {
  remoteProfiles = profiles;
}

export function getRemoteProfiles(): ChallengeRuleProfileSource[] | null {
  return remoteProfiles;
}

export type CatalogMode = 'remote' | 'fallback';

/** Result of hydrateCatalog(): 'remote' once /api/catalog loaded, else the bundled data is in use. */
let catalogMode: CatalogMode = 'fallback';

export function setCatalogMode(mode: CatalogMode): void {
  catalogMode = mode;
}

export function getCatalogMode(): CatalogMode {
  return catalogMode;
}
