import type { ChallengeRuleProfileSource } from '../lib/challengeService';

/** Challenge rule profiles from /api/catalog; null while the bundled data is in use. */
let remoteProfiles: ChallengeRuleProfileSource[] | null = null;

export function setRemoteProfiles(profiles: ChallengeRuleProfileSource[] | null): void {
  remoteProfiles = profiles;
}

export function getRemoteProfiles(): ChallengeRuleProfileSource[] | null {
  return remoteProfiles;
}
