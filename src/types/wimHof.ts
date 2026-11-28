export type WimHofPhase =
  | 'idle'
  | 'hyperventilation' // 30 deep paced breaths
  | 'retention'        // Hold breath on exhale (countdown or stopwatch)
  | 'recovery'         // 15s hold on full inhale (countdown 15 -> 0)
  | 'roundSummary'     // Rest & review retention time (5s auto or tap next)
  | 'sessionComplete'; // All rounds finished

export type RetentionTarget = 60 | 90 | 120 | 150 | 180 | 240 | 300 | 0;

export interface RoundResult {
  roundNumber: number;
  retentionSeconds: number;
  targetSeconds: RetentionTarget;
}
