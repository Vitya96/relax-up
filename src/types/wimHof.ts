export type WimHofPhase =
  | 'idle'
  | 'introSpeaking'           // Voice intro before Round 1..N breathing starts
  | 'hyperventilation'        // 30 deep paced breaths
  | 'retentionIntroSpeaking'  // Voice cue after 30th exhale before hold timer starts
  | 'retention'               // Hold breath on exhale (countdown or stopwatch)
  | 'recoveryIntroSpeaking'   // Voice cue before 15s recovery inhale hold starts
  | 'recovery'                // 15s hold on full inhale (countdown 15 -> 0)
  | 'outroSpeaking'           // Completion voice cue before showing result modal
  | 'roundSummary'            // Rest & review retention time (5s auto or tap next)
  | 'sessionComplete';        // All rounds finished (displays SessionResultModal)

export type RetentionTarget = 60 | 90 | 120 | 150 | 180 | 240 | 300 | 0;

export interface RoundResult {
  roundNumber: number;
  retentionSeconds: number;
  targetSeconds: RetentionTarget;
}
