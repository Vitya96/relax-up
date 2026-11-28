export type WimHofPhase =
  | 'idle'
  | 'hyperventilation' // 30 deep paced breaths
  | 'retention'        // Hold breath on exhale (stopwatch counting up)
  | 'recovery'         // 15s hold on full inhale (countdown 15 -> 0)
  | 'roundSummary'     // Rest & review retention time (5s auto or tap next)
  | 'sessionComplete'; // All rounds finished

export interface RoundResult {
  roundNumber: number;
  retentionSeconds: number;
}
