import { EXERCISE_PRESETS } from '../data/exercisePresets';
import type { Language } from '../types/telemetry';

export interface TranslationStrings {
  appName: string;
  connLive: string;
  connSim: string;
  connFailSafe: string;
  connPairing: string;
  connOffline: string;
  openSettingsAria: string;
  switchLangAria: string;
  tabSimple: string;
  tabDetailed: string;
  failSafePrefix: string;
  failSafeMiddle: string;
  failSafeFlashUnit: string;

  // Mode Badges
  modeACable: string;
  modeBSmith: string;
  modeAPinlessNo: string;
  modeBPinless: string;
  glovesOnly: string;
  phaseIdle: string;
  phaseConcentric: string;
  phaseEccentric: string;
  gearStatus: string;
  gearAllReady: string;
  gearModeBReady: string;
  gearStandby: string;
  pinShort: string;
  leftGloveShort: string;
  rightGloveShort: string;
  stackColumnLabel: string;
  totalForceLabel: string;

  // Simple Visual View
  iosHandoffTitle: string;
  browserHandoffTitle: string;
  iosHandoffDesc: string;
  browserHandoffDesc: string;
  openInBluefy: string;
  copyHttpsLink: string;
  linkCopiedShort: string;
  linkCopiedToast: string;
  ofRepsPrefix: string;
  repsUnit: string;
  openSetLabel: string;
  pauseSet: string;
  resumeSet: string;
  bilateralBalance: string;
  wristCueActive: string;
  inZone: string;
  standby: string;
  readyHeadline: string;
  readySubStreaming: string;
  readySubIdle: string;
  balancedHeadline: string;
  balancedSub: string;
  leftBehindHeadline: string;
  leftBehindSub: string;
  rightBehindHeadline: string;
  rightBehindSub: string;
  gloveLeftShort: string;
  gloveRightShort: string;
  loweringTempo: string;
  brakeAlert: string;
  smooth: string;
  tempoLift: string;
  tempoControlled: string;
  tempoTooFast: string;
  controlledTempoOk: string;
  loweringTooFastMsg: string;
  setComplete: string;
  latestSetRecap: string;
  setPrefix: string;
  takeawayGreat: string;
  takeawaySlowDrop: string;
  takeawayFocusLeft: string;
  takeawayFocusRight: string;
  weeklyConsistency: string;
  setsLoggedSuffix: string;
  weekDays: readonly [string, string, string, string, string, string, string];
  connectGripPulse: string;
  scanningGripPulse: string;
  openInBluefyConnect: string;
  tryDemoWorkout: string;
  startSet: string;
  finishSet: string;

  // Detailed Data View
  printTitle: string;
  printSub: string;
  bilateralForceHeading: string;
  crcOk: string;
  leftForce: string;
  rightForce: string;
  signedAsi: string;
  hapticTriggeredBanner: string;
  hapticLeftBadge: string;
  hapticRightBadge: string;
  limit15Label: string;
  zoneAPull: string;
  zoneBPush: string;
  modeAKinematicsHeading: string;
  heightLabel: string;
  vHandleLabel: string;
  pRelLabel: string;
  brakeActiveBanner: string;
  modeBTelemetryHeading: string;
  modeBNotice: string;
  perRepForceHeading: string;
  exportPdf: string;
  scoreLabel: string;
  tutLabel: string;
  avgAsiLabel: string;
  brakeCuesLabel: string;
  repShort: string;
  peakPrelLabel: string;
  asiTrendHeading: string;
  limit15Text: string;
  nodeBatteriesHeading: string;
  bufferedSuffix: string;
  node1Pin: string;
  node2LeftGlove: string;
  node3RightGlove: string;
  statusAbsentModeB: string;
  statusMaster: string;
  statusStandby: string;
  statusAutoHost: string;
  statusSlave: string;
  absentShort: string;
  syncFlashBadge: string;
  syncLiveBadge: string;
  asiShort: string;
  printPerRepTitle: string;
  colRep: string;
  colLeftN: string;
  colRightN: string;
  colAvgAsi: string;
  colEccSec: string;
  colBrake: string;
  yes: string;

  // Publication PDF Report
  pdfReportSubtitle: string;
  pdfFilenameLabel: string;
  pdfGeneratedAt: string;
  pdfRatingExcellent: string;
  pdfRatingGood: string;
  pdfRatingFocus: string;
  pdfPeakLR: string;
  pdfStatusCol: string;
  pdfStatusOk: string;
  pdfStatusAsym: string;
  pdfStatusBrake: string;
  pdfRecentSetsTitle: string;
  pdfHardwareSnapshot: string;
  pdfDisclaimer: string;
  exportPdfShort: string;

  // Charts
  chartNoReps: string;
  chartLeftLegend: string;
  chartRightLegend: string;
  chartAsiOverLegend: string;
  chartNoHistory: string;
  chartNow: string;

  tierElite: string;
  tierSolid: string;
  tierFocus: string;
  streakLabel: string;
  streakUnit: string;
  openDrawerLabel: string;
  closeDrawerAria: string;

  // Visual-First Upgrade Keys
  appSubtitle: string;
  navLive: string;
  navAnalytics: string;
  navSync: string;
  tapToSwitchPreset: string;
  setupGuideTitle: string;
  setupCollapse: string;
  setupExpand: string;
  setupStep1Title: string;
  setupStep1Sub: string;
  setupStep2Title: string;
  setupStep2SubModeA: string;
  setupStep2SubModeB: string;
  setupStep3Title: string;
  setupStep3Sub: string;
  setupRetareBtn: string;
  setStatusActive: string;
  setStatusPaused: string;
  setStatusReady: string;
  avatarBalancedTitle: string;
  avatarBalancedPushTitle: string;
  avatarBalancedSub: string;
  avatarLeftLagTitle: string;
  avatarRightLagTitle: string;
  tempoStableTitle: string;
  tempoFastAlertTitle: string;
  finishSetAndAnalyze: string;
  connectBleBtn: string;
  expandAdvParams: string;
  collapseAdvParams: string;

  // 3-Tab Sub-Navigation, Hardware Pill Drawer, Accordions & PDF Modal
  tabLiveTraining: string;
  tabAnalysis: string;
  tabDevicesSync: string;
  flashSyncCardTitle: string;
  clearCacheBtn: string;
  clearCacheConfirmPrompt: string;
  clearCacheConfirmBtn: string;
  clearCacheSuccess: string;
  cachedRecordsEmptyTitle: string;
  cachedRecordsEmptySub: string;
  restoreDemoHistoryBtn: string;
  analyticsNoRecords: string;
  nodesOnlineShort: string;
  nodesStandbyShort: string;
  openHardwareAria: string;
  hwDrawerKicker: string;
  hwDrawerTitle: string;
  goToDevicesTab: string;
  openConsoleBtn: string;
  expandAdvDist: string;
  collapseAdvDist: string;
  expandAdvKinematics: string;
  collapseAdvKinematics: string;
  brakeBreakdownLabel: string;
  noBrakeEvents: string;
  tLeadThresholdLabel: string;
  pdfModalKicker: string;
  pdfModalTitle: string;
  pdfModalSelectSet: string;
  pdfModalPreviewNote: string;
  pdfModalConfirm: string;
  cancel: string;

  // Exercise Preset Selector
  presetModalKicker: string;
  presetModalTitle: string;
  presetGroupModeA: string;
  presetGroupModeB: string;
  presetGroupModeASub: string;
  presetGroupModeBSub: string;
  primaryZonePrefix: string;
  changeExerciseAria: string;
  targetShort: string;

  // Settings Drawer
  drawerKicker: string;
  drawerTitle: string;
  done: string;
  languageLabel: string;
  webBleTitle: string;
  iosBluefyDrawerTip: string;
  browserNoBleDrawerTip: string;
  disconnectBle: string;
  connectEsp32: string;
  scanningShort: string;
  stopSim: string;
  startSim: string;
  simScenariosTitle: string;
  idle: string;
  presetBalanced: string;
  presetAsymRight: string;
  presetEccDrop: string;
  presetModeB: string;
  simBleDropBtn: string;
  lowBatOn: string;
  simLowBat: string;
  skipFatigue: string;
  injectBadCrc: string;
  resetHistory: string;
  rxLabel: string;
  dropLabel: string;
  crcErrLabel: string;
  calibrationTitle: string;
  taringProgress: string;
  tareLocked: string;
  tareOpen: string;
  holdGripTaring: string;
  retareBtn: string;
  exerciseLabel: string;
  pulleyRatioLabel: string;
  modeAOnly: string;
  midRepPolicyLabel: string;
  autoPauseShort: string;
  live20HzShort: string;
  tLeadLabel: string;
  targetRepsLabel: string;
  rawGattTitle: string;
  crcPassShort: string;
  notifyTitle: string;
  waitingNotify: string;
  discardedCrc: string;
  writeTitle: string;
  noWritesYet: string;

  // Accessibility & Localized Vector Graphic Strings
  viewModeSwitcherAria: string;
  primaryNavAria: string;
  repGaugeAria: string;
  vectorModeA: string;
  vectorModeB: string;
  vectorPrimarySensor: string;

  // JSON Backup & Cloud Drive Share
  backupCardTitle: string;
  backupSubtitle: string;
  backupLastLabel: string;
  backupNever: string;
  backupShareCloudBtn: string;
  backupDownloadBtn: string;
  backupImportBtn: string;
  backupImportInputAria: string;
  backupDropHint: string;
  backupDropActive: string;
  backupCloudToggleOpen: string;
  backupCloudToggleClose: string;
  backupSharedSuccess: string;
  backupDownloadedSuccess: string;
  backupCloudFallbackHint: string;
  backupOpenGDrive: string;
  backupOpenDropbox: string;
  backupOpenICloud: string;
  backupOpenSamsungCloud: string;
  backupImportMerged: string;
  backupImportNewUnit: string;
  backupImportSkippedPrefix: string;
  backupImportDupUnit: string;
  backupImportAllDup: string;
  backupErrInvalidJson: string;
  backupErrInvalidSchema: string;
  backupErrTooLarge: string;
  backupErrNoSets: string;

  // Plain-Language Chart Explanations
  chartHelpBtn: string;
  chartHelpClose: string;
  chartHelpTakeawayBadge: string;
  repChartHelpIntro: string;
  repChartHelpBars: string;
  repChartHelpAlert: string;
  repChartHelpModeA: string;
  trendChartHelpIntro: string;
  trendChartHelpLower: string;
  trendChartHelpLimit: string;
  trendChartHelpTap: string;

  // Inline Set/Rep Planner & Auto Rest Timer
  planSetsLabel: string;
  planRepsLabel: string;
  planRestLabel: string;
  setsUnit: string;
  openPlanShort: string;
  decreaseSetsAria: string;
  increaseSetsAria: string;
  decreaseRepsAria: string;
  increaseRepsAria: string;
  restCountdownLabel: string;
  restMinus15: string;
  restPlus15: string;
  restSkip: string;
  restDoneMsg: string;
  restDismiss: string;
  restCustomBtn: string;
  restMinutesLabel: string;
  restSecondsLabel: string;
  restMinUnit: string;
  restSecUnit: string;
  restOffShort: string;
  restRangeHint: string;
  planCardHeading: string;
  roundCompleteBadge: string;
  startNewRound: string;
  wheelSwipeHint: string;
  restQuickLabel: string;
  restMaxLockedNote: string;

  // Flexible PDF Period & Exercise Filter
  pdfRangeLabel: string;
  pdfRangeSingleSet: string;
  pdfRange1Day: string;
  pdfRange1Week: string;
  pdfRange1Month: string;
  pdfAnchorDateLabel: string;
  pdfJumpLatestDate: string;
  pdfExerciseScopeLabel: string;
  pdfScopeAll: string;
  pdfScopeSingle: string;
  pdfScopeMulti: string;
  pdfSelectAllExercises: string;
  pdfClearExercises: string;
  pdfMatchedSummaryPrefix: string;
  pdfExercisesUnit: string;
  pdfNoMatchedSets: string;
  pdfPeriod1DayTitle: string;
  pdfPeriod1WeekTitle: string;
  pdfPeriod1MonthTitle: string;
  pdfAllExercisesLabel: string;
  pdfExerciseSeriesLabel: string;
  pdfKpiAvgScore: string;
  pdfKpiPeriodAsi: string;
  pdfKpiTotalVolume: string;
  pdfKpiBalancedSets: string;
  pdfChartByExercise: string;
  pdfChartBySet: string;
  pdfChartPeriodTrend: string;
  pdfExerciseBreakdownTitle: string;
  pdfSessionLogTitle: string;
  pdfColDate: string;
  pdfColExercise: string;
  pdfColMode: string;
  pdfColSets: string;
  pdfColTotalReps: string;
  pdfColAvgLR: string;
  pdfColScore: string;
  pdfColSync: string;
}

const EXERCISE_ZH_MAP: Record<string, string> = {
  ...Object.fromEntries(EXERCISE_PRESETS.map((p) => [p.enName, p.zhName])),
  'Cable Tricep Pushdown': '三頭肌繩索下壓',
  'Smith Shoulder Press': '史密斯機肩推',
  'Smith Squat': '史密斯深蹲',
};

export function translateExercise(name: string, lang: Language): string {
  if (lang === 'en') return name;
  return EXERCISE_ZH_MAP[name] ?? name;
}

export function formatShortDate(dateIso: string, fallback: string, lang: Language): string {
  const d = new Date(dateIso);
  if (Number.isNaN(d.getTime())) return fallback;
  if (lang === 'zh-Hant') {
    return `${d.getMonth() + 1}月${d.getDate()}日`;
  }
  return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
}

export function formatSetTimer(tutSec: number): string {
  const total = Math.max(0, Math.floor(tutSec));
  const mins = Math.floor(total / 60);
  const secs = String(total % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

export const TRANSLATIONS: Record<Language, TranslationStrings> = {
  en: {
    appName: 'GripPulse',
    connLive: 'Connected',
    connSim: 'Demo 20Hz',
    connFailSafe: 'Fail-Safe',
    connPairing: 'Pairing...',
    connOffline: 'Offline',
    openSettingsAria: 'Open Settings and Simulator Drawer',
    switchLangAria: 'Switch language to Traditional Chinese',
    tabSimple: 'Simple Visual',
    tabDetailed: 'Detailed Data',
    failSafePrefix: 'BLE Lost',
    failSafeMiddle: 'Local Haptics ON',
    failSafeFlashUnit: 'Flash',

    modeACable: 'Cable Stack',
    modeBSmith: 'Smith Machine',
    modeAPinlessNo: 'Mode A',
    modeBPinless: 'Mode B · Pinless',
    glovesOnly: 'Gloves Only',
    phaseIdle: 'Ready',
    phaseConcentric: 'Pulling',
    phaseEccentric: 'Lowering',
    gearStatus: 'Hardware',
    gearAllReady: '3 Nodes Ready',
    gearModeBReady: '2 Gloves Ready',
    gearStandby: 'Standby',
    pinShort: 'Pin',
    leftGloveShort: 'L-Glove',
    rightGloveShort: 'R-Glove',
    stackColumnLabel: 'Stack Travel',
    totalForceLabel: 'Total Load',

    iosHandoffTitle: 'Open in Bluefy for Bluetooth Pairing',
    browserHandoffTitle: 'Web Bluetooth Unavailable in This Browser',
    iosHandoffDesc:
      'Apple Safari omits Web Bluetooth. Open this link in Bluefy – Web BLE Browser to connect hardware, or try Demo Mode below.',
    browserHandoffDesc:
      'Use Chrome/Edge on Android or Desktop for hardware pairing, or try Demo Mode below.',
    openInBluefy: 'Open in Bluefy App',
    copyHttpsLink: 'Copy HTTPS Link',
    linkCopiedShort: 'Link Copied',
    linkCopiedToast: 'HTTPS link copied — paste into Bluefy or Chrome/Edge',
    ofRepsPrefix: 'of',
    repsUnit: 'reps',
    openSetLabel: 'OPEN',
    pauseSet: 'Pause Set',
    resumeSet: 'Resume Set',
    bilateralBalance: 'Bilateral Balance',
    wristCueActive: 'Wrist Cue Active',
    inZone: 'In Zone',
    standby: 'Standby',
    readyHeadline: 'Ready When You Are',
    readySubStreaming: 'Grip the handle to track live left/right balance',
    readySubIdle: 'Connect GripPulse or try Demo Mode below',
    balancedHeadline: 'Balanced Pull — Keep Going!',
    balancedSub: 'Smooth, even power on both hands',
    leftBehindHeadline: 'Left Side Falling Behind — Squeeze Left!',
    leftBehindSub: 'Gentle left wrist pulse guiding symmetry',
    rightBehindHeadline: 'Right Side Falling Behind — Squeeze Right!',
    rightBehindSub: 'Gentle right wrist pulse guiding symmetry',
    gloveLeftShort: 'L',
    gloveRightShort: 'R',
    loweringTempo: 'Lowering Tempo',
    brakeAlert: 'Brake Alert',
    smooth: 'Smooth',
    tempoLift: 'Lift',
    tempoControlled: 'Controlled',
    tempoTooFast: 'Too Fast',
    controlledTempoOk: 'Controlled Tempo',
    loweringTooFastMsg: 'Lowering Too Fast — Control the Drop!',
    setComplete: 'Set Complete',
    latestSetRecap: 'Latest Set Recap',
    setPrefix: 'Set',
    takeawayGreat: 'Great Control!',
    takeawaySlowDrop: 'Slow Down the Lowering Phase Next Set',
    takeawayFocusLeft: 'Focus on Left Symmetry Next Set',
    takeawayFocusRight: 'Focus on Right Symmetry Next Set',
    weeklyConsistency: 'Weekly Consistency',
    setsLoggedSuffix: 'sets logged',
    weekDays: ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
    connectGripPulse: 'Connect GripPulse',
    scanningGripPulse: 'Scanning for GripPulse...',
    openInBluefyConnect: 'Open in Bluefy to Connect',
    tryDemoWorkout: 'Try 20 Hz Demo Workout',
    startSet: 'Start Set',
    finishSet: 'Finish Set',

    printTitle: 'GripPulse Biomechanical Diagnostic Report',
    printSub: 'HKU SPACE CCIT4080 · Class CL02, Group 09 · Non-Clinical Companion Telemetry',
    bilateralForceHeading: 'Bilateral Force & Asymmetry',
    crcOk: 'CRC-8 OK',
    leftForce: 'Left Force',
    rightForce: 'Right Force',
    signedAsi: 'Signed ASI',
    hapticTriggeredBanner: 'ESP-NOW Wrist Haptic Triggered (>15% ASI)',
    hapticLeftBadge: 'HAPTIC: L-WRIST',
    hapticRightBadge: 'HAPTIC: R-WRIST',
    limit15Label: '15% LIMIT',
    zoneAPull: 'Zone A (Pull)',
    zoneBPush: 'Zone B (Push)',
    modeAKinematicsHeading: 'Mode A Cable-Stack Kinematics',
    heightLabel: 'Height h(t)',
    vHandleLabel: 'v_handle',
    pRelLabel: 'P_rel (L / R)',
    brakeActiveBanner: 'ECCENTRIC BRAKE CUE ACTIVE',
    modeBTelemetryHeading: 'Mode B Pinless Telemetry',
    modeBNotice:
      'Mode B: No laser pin required — uses dual gloves only to measure L/R force and ASI %.',
    perRepForceHeading: 'Per-Rep Force',
    exportPdf: 'Export PDF',
    scoreLabel: 'Score',
    tutLabel: 'TUT',
    avgAsiLabel: 'Avg ASI',
    brakeCuesLabel: 'Brake Cues',
    repShort: 'Rep',
    peakPrelLabel: 'Peak P_rel Index',
    asiTrendHeading: '4-Week Bilateral ASI % Trend',
    limit15Text: '15% Limit',
    nodeBatteriesHeading: 'Node Batteries & 10-Set Flash Cache',
    bufferedSuffix: 'Buffered',
    node1Pin: 'Node 1 · Laser Pin',
    node2LeftGlove: 'Node 2 · Left Glove',
    node3RightGlove: 'Node 3 · Right Glove',
    statusAbsentModeB: 'ABSENT (Mode B)',
    statusMaster: 'Master',
    statusStandby: 'Standby',
    statusAutoHost: 'Auto-Host',
    statusSlave: 'Slave',
    absentShort: 'Absent',
    syncFlashBadge: 'Flash Sync · 0xA4',
    syncLiveBadge: 'Live',
    asiShort: 'ASI',
    printPerRepTitle: 'Per-Rep Table',
    colRep: 'Rep',
    colLeftN: 'Left (N)',
    colRightN: 'Right (N)',
    colAvgAsi: 'Avg ASI',
    colEccSec: 'Ecc (s)',
    colBrake: 'Brake',
    yes: 'YES',

    pdfReportSubtitle: 'Bilateral Resistance Training Diagnostic Summary',
    pdfFilenameLabel: 'File ID',
    pdfGeneratedAt: 'Generated',
    pdfRatingExcellent: 'Excellent',
    pdfRatingGood: 'Good',
    pdfRatingFocus: 'Needs Focus',
    pdfPeakLR: 'Peak L / R (N)',
    pdfStatusCol: 'Status',
    pdfStatusOk: 'Balanced',
    pdfStatusAsym: 'ASI > 15%',
    pdfStatusBrake: 'Brake',
    pdfRecentSetsTitle: 'Recent Synced Sessions (Last 5)',
    pdfHardwareSnapshot: 'Hardware & Sync Snapshot',
    pdfDisclaimer:
      'Non-clinical biofeedback prototype report. Gloves measure relative palmar contact force (20 kg RP-C30-ST); P_rel is a unitless relative unilateral index, not absolute Watts.',
    exportPdfShort: 'PDF',

    chartNoReps:
      'No completed reps recorded in this set yet. Run at least 1 rep to inspect per-rep L/R force.',
    chartLeftLegend: 'Left (N)',
    chartRightLegend: 'Right (N)',
    chartAsiOverLegend: 'ASI > 15%',
    chartNoHistory: 'No historical sets logged yet.',
    chartNow: 'Now',

    tierElite: 'S-TIER',
    tierSolid: 'A-TIER',
    tierFocus: 'B-TIER',
    streakLabel: 'Balanced Streak',
    streakUnit: 'sets',
    openDrawerLabel: 'Hardware & Sim',
    closeDrawerAria: 'Close settings drawer',

    appSubtitle: 'CCIT4080 CL02 Group 09',
    navLive: 'Live HUD',
    navAnalytics: 'Analytics',
    navSync: 'Sync',
    tapToSwitchPreset: 'Tap to switch exercise',
    setupGuideTitle: 'Hardware Setup Guide',
    setupCollapse: 'Collapse',
    setupExpand: 'Expand',
    setupStep1Title: '1. Wear Gloves',
    setupStep1Sub: 'Zone A Pull · Zone B Push',
    setupStep2Title: '2. Laser Pin',
    setupStep2SubModeA: 'Insert into weight stack',
    setupStep2SubModeB: 'Not needed in Mode B',
    setupStep3Title: '3. 2s Tare',
    setupStep3Sub: 'Hold bar steady 2s',
    setupRetareBtn: 'Re-Tare (2s Tare)',
    setStatusActive: 'In Progress',
    setStatusPaused: 'Paused',
    setStatusReady: 'Ready',
    avatarBalancedTitle: 'Balanced Pull — Keep Rhythm',
    avatarBalancedPushTitle: 'Balanced Push — Keep Rhythm',
    avatarBalancedSub: 'Even bilateral output — no haptic cue needed',
    avatarLeftLagTitle: 'Left Side Lagging — Left Wrist Pulsing, Squeeze Left!',
    avatarRightLagTitle: 'Right Side Lagging — Right Wrist Pulsing, Squeeze Right!',
    tempoStableTitle: 'Lowering Control: Stable',
    tempoFastAlertTitle: 'Lowering Too Fast — Control the Stack!',
    finishSetAndAnalyze: 'Finish Set & Analyze',
    connectBleBtn: 'Connect GripPulse BLE',
    expandAdvParams: 'Advanced Parameters',
    collapseAdvParams: 'Hide Advanced Parameters',

    tabLiveTraining: 'Live Training',
    tabAnalysis: 'Analysis',
    tabDevicesSync: 'Devices & Sync',
    flashSyncCardTitle: '10-Set Offline Flash Cache Sync Log',
    clearCacheBtn: 'Clear Cached Records',
    clearCacheConfirmPrompt: 'Clear all locally cached workout and flash sync records?',
    clearCacheConfirmBtn: 'Confirm Clear',
    clearCacheSuccess: 'All cached records cleared.',
    cachedRecordsEmptyTitle: 'No cached workout records',
    cachedRecordsEmptySub: 'Completed sets and flash-synced records will appear here.',
    restoreDemoHistoryBtn: 'Load Demo Records',
    analyticsNoRecords: 'No cached records yet',
    nodesOnlineShort: 'Nodes Online',
    nodesStandbyShort: 'Nodes Ready',
    openHardwareAria: 'Open 3-node hardware battery drawer',
    hwDrawerKicker: '3-Node Wearable Status',
    hwDrawerTitle: 'Hardware & Battery',
    goToDevicesTab: 'Open Devices & Sync Tab',
    openConsoleBtn: 'Hardware & Sim Settings',
    expandAdvDist: 'Advanced Distribution',
    collapseAdvDist: 'Hide Advanced Distribution',
    expandAdvKinematics: 'Advanced Kinematics',
    collapseAdvKinematics: 'Hide Advanced Kinematics',
    brakeBreakdownLabel: 'Eccentric Brake Rep Breakdown',
    noBrakeEvents: 'No eccentric brake cues in selected set',
    tLeadThresholdLabel: 'Lead Time T_lead',
    pdfModalKicker: 'A4 White-Theme Report',
    pdfModalTitle: 'Export PDF Report',
    pdfModalSelectSet: 'Selected Set',
    pdfModalPreviewNote:
      'Includes 4-KPI summary, per-rep force bar chart, 4-week ASI trend chart, rep-by-rep table, and hardware snapshot.',
    pdfModalConfirm: 'Print / Save PDF',
    cancel: 'Cancel',

    presetModalKicker: 'Exercise Preset',
    presetModalTitle: 'Select Exercise Preset',
    presetGroupModeA: 'Mode A (Pin-Loaded Cable Machines)',
    presetGroupModeB: 'Mode B (Smith Machine / Free Weights)',
    presetGroupModeASub: '3-Node Full Telemetry',
    presetGroupModeBSub: '2-Node Gloves Only',
    primaryZonePrefix: 'Primary',
    changeExerciseAria: 'Change exercise preset',
    targetShort: 'Target',

    drawerKicker: 'Settings & Telemetry Console',
    drawerTitle: 'Hardware, Sim & GATT',
    done: 'Done',
    languageLabel: 'Language / 語言',
    webBleTitle: 'Web Bluetooth 5.0',
    iosBluefyDrawerTip: 'iOS Safari lacks Web Bluetooth — use Bluefy',
    browserNoBleDrawerTip: 'Web Bluetooth unavailable in this browser',
    disconnectBle: 'Disconnect BLE',
    connectEsp32: 'Connect ESP32-C3',
    scanningShort: 'Scanning...',
    stopSim: 'Stop 20 Hz Sim',
    startSim: 'Start 20 Hz Sim',
    simScenariosTitle: '20 Hz Simulator Scenarios',
    idle: 'IDLE',
    presetBalanced: 'Mode A — Balanced Control (ASI ~3–5%, 2.8 s eccentric)',
    presetAsymRight: 'Mode A — Late-Set Right Compensation (Reps 7–12 ramp ASI > 15%)',
    presetEccDrop: 'Mode A — Fast Eccentric Drop (v_stack = -0.54 m/s Brake Cue)',
    presetModeB: 'Mode B — Pinless Smith Machine (h(t)=0, v=0, ASI % only)',
    simBleDropBtn: 'Simulate BLE Drop + 3-Set Flash Sync',
    lowBatOn: 'Low-Bat Node 3: ON',
    simLowBat: 'Sim Low-Bat (<3.4V)',
    skipFatigue: 'Skip to Rep 7 Fatigue',
    injectBadCrc: 'Inject Bad CRC-8',
    resetHistory: 'Reset History',
    rxLabel: 'RX',
    dropLabel: 'Drop',
    crcErrLabel: 'CRC Err',
    calibrationTitle: 'Calibration & Config (0xA1–0xA5)',
    taringProgress: 'Taring',
    tareLocked: 'Tare Locked',
    tareOpen: 'Tare Open',
    holdGripTaring: 'Hold Steady Grip',
    retareBtn: 'RE-TARE 2s Steady-Grip (0xA1)',
    exerciseLabel: 'Exercise',
    pulleyRatioLabel: 'Pulley Ratio (0xA2)',
    modeAOnly: 'Mode A Only',
    midRepPolicyLabel: 'Mid-Rep BLE Policy (0xA3)',
    autoPauseShort: 'Auto-Pause (<10 ms)',
    live20HzShort: 'Live 20 Hz (<15 ms)',
    tLeadLabel: 'Eccentric T_lead (0xA5)',
    targetRepsLabel: 'Target Reps',
    rawGattTitle: 'Raw GATT Hex Inspector',
    crcPassShort: 'CRC-8 PASS',
    notifyTitle: '16-Byte Notify (beb5483e)',
    waitingNotify: 'Waiting for 16-Byte Notify stream...',
    discardedCrc: 'Discarded CRC Fail:',
    writeTitle: '6-Byte Write Commands (1c95d5e3)',
    noWritesYet: 'No outgoing GATT writes yet.',

    viewModeSwitcherAria: 'Dashboard view mode',
    primaryNavAria: 'Primary',
    repGaugeAria: 'Workout repetition gauge',
    vectorModeA: 'Mode A · Cable / Pin Stack',
    vectorModeB: 'Mode B · Free / Smith Bar',
    vectorPrimarySensor: 'Primary Sensor',

    backupCardTitle: 'JSON & Cloud Drive Backup',
    backupSubtitle:
      'Share directly to Google Drive, Dropbox, iCloud, or Samsung Cloud on mobile; import merges safely without overwriting existing sets.',
    backupLastLabel: 'Last backup',
    backupNever: 'Not backed up yet',
    backupShareCloudBtn: 'Save to Cloud Drive',
    backupDownloadBtn: 'Download JSON',
    backupImportBtn: 'Import / Cloud',
    backupImportInputAria: 'Select GripPulse JSON backup file to import',
    backupDropHint:
      'Drag & drop a .json backup here, or tap Import to pick from iCloud, Google Drive, Dropbox, or Samsung My Files.',
    backupDropActive: 'Drop .json backup file to import & merge',
    backupCloudToggleOpen: 'Open Cloud Drives (Upload / Download)',
    backupCloudToggleClose: 'Hide Cloud Drives',
    backupSharedSuccess:
      'Backup shared via system menu — save to Google Drive, Dropbox, iCloud, or Samsung Cloud.',
    backupDownloadedSuccess: 'Saved JSON backup',
    backupCloudFallbackHint: 'JSON downloaded — upload it to your cloud drive:',
    backupOpenGDrive: 'Open Google Drive',
    backupOpenDropbox: 'Open Dropbox',
    backupOpenICloud: 'Open iCloud',
    backupOpenSamsungCloud: 'Open Samsung Cloud',
    backupImportMerged: 'Imported',
    backupImportNewUnit: 'new sets',
    backupImportSkippedPrefix: 'skipped',
    backupImportDupUnit: 'duplicates',
    backupImportAllDup: 'All sets in this backup already exist locally (0 new sets added).',
    backupErrInvalidJson:
      'Could not parse JSON file. Please select a valid GripPulse .json backup.',
    backupErrInvalidSchema: 'File format mismatch: not a recognized GripPulse backup file.',
    backupErrTooLarge: 'Backup file exceeds 5 MB limit.',
    backupErrNoSets: 'No valid workout sets were found inside this JSON file.',

    chartHelpBtn: 'How to read',
    chartHelpClose: 'Hide guide',
    chartHelpTakeawayBadge: 'Your current summary',
    repChartHelpIntro:
      'This chart checks whether your left and right hands pushed or pulled evenly on every single rep.',
    repChartHelpBars:
      'Blue = Left hand, Orange = Right hand: taller bars mean more force; matching bar heights mean balanced effort.',
    repChartHelpAlert:
      'Red highlight (ASI > 15%): left/right force differed by over 15% on that rep. Tap any bar pair to inspect exact numbers.',
    repChartHelpModeA:
      'Eccentric & orange triangle: Ecc (s) is how slowly you lowered the stack (~2–3 s is ideal); an orange triangle means you dropped too fast. Higher Peak P_rel means stronger, smoother drive.',
    trendChartHelpIntro:
      'This chart tracks whether your left/right force imbalance is improving across your recent workouts.',
    trendChartHelpLower:
      'Lower is better: ASI % measures the gap between both hands — closer to 0% means better symmetry.',
    trendChartHelpLimit:
      'Red dashed line (15% limit) & dots: 15% is the balance threshold — green dots are balanced sets, red dots are uneven. Staying below the red line means steady progress.',
    trendChartHelpTap:
      'Tap any dot on the line to see that session’s exercise and average imbalance.',

    planSetsLabel: 'Target Sets',
    planRepsLabel: 'Target Reps',
    planRestLabel: 'Auto Rest',
    setsUnit: 'sets',
    openPlanShort: 'Open',
    decreaseSetsAria: 'Decrease target sets',
    increaseSetsAria: 'Increase target sets',
    decreaseRepsAria: 'Decrease target reps',
    increaseRepsAria: 'Increase target reps',
    restCountdownLabel: 'Resting',
    restMinus15: '-15s',
    restPlus15: '+15s',
    restSkip: 'Skip',
    restDoneMsg: 'Rest complete — ready for next set!',
    restDismiss: 'OK',
    restCustomBtn: 'Custom',
    restMinutesLabel: 'Minutes (0–10)',
    restSecondsLabel: 'Seconds (0–59)',
    restMinUnit: 'min',
    restSecUnit: 'sec',
    restOffShort: 'Off',
    restRangeHint: 'Range: 0:00 (Off) – 10:00 max',
    planCardHeading: 'Set, Rep & Rest Plan',
    roundCompleteBadge: 'Round complete!',
    startNewRound: 'Start New Round',
    wheelSwipeHint: 'Swipe or tap',
    restQuickLabel: 'Quick',
    restMaxLockedNote: 'Max 10:00',

    pdfRangeLabel: 'Report Period',
    pdfRangeSingleSet: '1 Set',
    pdfRange1Day: '1 Day',
    pdfRange1Week: '1 Week',
    pdfRange1Month: '1 Month',
    pdfAnchorDateLabel: 'End Date',
    pdfJumpLatestDate: 'Latest Workout Date',
    pdfExerciseScopeLabel: 'Exercise Filter',
    pdfScopeAll: 'All',
    pdfScopeSingle: 'Single',
    pdfScopeMulti: 'Series',
    pdfSelectAllExercises: 'Select All',
    pdfClearExercises: 'Clear',
    pdfMatchedSummaryPrefix: 'Included',
    pdfExercisesUnit: 'exercises',
    pdfNoMatchedSets:
      'No workout sets match this period and exercise selection. Pick another date or exercise.',
    pdfPeriod1DayTitle: 'Daily Workout Diagnostic Report (1 Day)',
    pdfPeriod1WeekTitle: 'Weekly Workout Diagnostic Report (7 Days)',
    pdfPeriod1MonthTitle: 'Monthly Workout Diagnostic Report (30 Days)',
    pdfAllExercisesLabel: 'All Exercises',
    pdfExerciseSeriesLabel: 'Selected Series',
    pdfKpiAvgScore: 'Avg Execution Score',
    pdfKpiPeriodAsi: 'Period Avg ASI',
    pdfKpiTotalVolume: 'Total Volume',
    pdfKpiBalancedSets: 'Balanced Sets',
    pdfChartByExercise: 'Avg L/R Force by Exercise (N)',
    pdfChartBySet: 'Avg L/R Force by Set (N)',
    pdfChartPeriodTrend: 'Period Bilateral ASI % Trend',
    pdfExerciseBreakdownTitle: 'Exercise Series Summary',
    pdfSessionLogTitle: 'Matched Workout Sets Log',
    pdfColDate: 'Date',
    pdfColExercise: 'Exercise',
    pdfColMode: 'Mode',
    pdfColSets: 'Sets',
    pdfColTotalReps: 'Reps',
    pdfColAvgLR: 'Avg L / R (N)',
    pdfColScore: 'Score',
    pdfColSync: 'Sync',
  },
  'zh-Hant': {
    appName: 'GripPulse',
    connLive: '已連線',
    connSim: '20Hz 模擬',
    connFailSafe: '離線保護',
    connPairing: '配對中...',
    connOffline: '未連線',
    openSettingsAria: '開啟設定與模擬器抽屜',
    switchLangAria: '切換介面語言為英文',
    tabSimple: '簡單圖像版',
    tabDetailed: '詳細數據版',
    failSafePrefix: '藍牙中斷',
    failSafeMiddle: '手腕觸覺運作中',
    failSafeFlashUnit: '快閃緩存',

    modeACable: '鋼索配重',
    modeBSmith: '史密斯機',
    modeAPinlessNo: '模式 A',
    modeBPinless: '模式 B · 無插銷',
    glovesOnly: '雙手套模式',
    phaseIdle: '準備中',
    phaseConcentric: '發力上拉',
    phaseEccentric: '離心下放',
    gearStatus: '裝置狀態',
    gearAllReady: '三節點就緒',
    gearModeBReady: '雙手套就緒',
    gearStandby: '待機中',
    pinShort: '插銷',
    leftGloveShort: '左套',
    rightGloveShort: '右套',
    stackColumnLabel: '配重行程',
    totalForceLabel: '總接觸力',

    iosHandoffTitle: '請使用 Bluefy 開啟藍牙配對',
    browserHandoffTitle: '此瀏覽器不支援 Web Bluetooth',
    iosHandoffDesc:
      'Apple Safari 未支援網頁藍牙。請點擊下方以 Bluefy – Web BLE 瀏覽器開啟連接硬件，或直接啟動 20 Hz 模擬體驗。',
    browserHandoffDesc:
      '請使用 Android / 桌面版 Chrome 或 Edge 連接真實硬件，或直接於下方試用 20 Hz 模擬模式。',
    openInBluefy: '於 Bluefy App 開啟',
    copyHttpsLink: '複製 HTTPS 連結',
    linkCopiedShort: '已複製連結',
    linkCopiedToast: '已複製 HTTPS 連結 — 請貼上至 Bluefy 或 Chrome/Edge',
    ofRepsPrefix: '目標',
    repsUnit: '下',
    openSetLabel: '自由組',
    pauseSet: '暫停本組',
    resumeSet: '繼續訓練',
    bilateralBalance: '左右發力平衡',
    wristCueActive: '腕部提示觸發中',
    inZone: '平衡區間',
    standby: '待機中',
    readyHeadline: '準備就緒，隨時開始',
    readySubStreaming: '握緊手把即可即時追蹤雙手發力平衡',
    readySubIdle: '請連接 GripPulse 裝置或先試用模擬訓練',
    balancedHeadline: '左右發力平衡 — 繼續保持！',
    balancedSub: '雙手輸出穩定均勻，動作流暢',
    leftBehindHeadline: '左側發力落後 — 左手再發力！',
    leftBehindSub: '左腕震動提示已觸發，引導雙側對稱',
    rightBehindHeadline: '右側發力落後 — 右手再發力！',
    rightBehindSub: '右腕震動提示已觸發，引導雙側對稱',
    gloveLeftShort: '左',
    gloveRightShort: '右',
    loweringTempo: '下放離心節奏',
    brakeAlert: '剎車警告',
    smooth: '穩定受控',
    tempoLift: '發力拉起',
    tempoControlled: '受控下放',
    tempoTooFast: '下放過快',
    controlledTempoOk: '節奏穩定受控',
    loweringTooFastMsg: '下放過快 — 請控制下放速度！',
    setComplete: '本組完成',
    latestSetRecap: '最近一組回顧',
    setPrefix: '第',
    takeawayGreat: '控制極佳！',
    takeawaySlowDrop: '下一組請放慢離心下放速度',
    takeawayFocusLeft: '下一組專注強化左側對稱發力',
    takeawayFocusRight: '下一組專注強化右側對稱發力',
    weeklyConsistency: '每週訓練紀錄',
    setsLoggedSuffix: '組已記錄',
    weekDays: ['一', '二', '三', '四', '五', '六', '日'],
    connectGripPulse: '連接 GripPulse',
    scanningGripPulse: '正在搜尋 GripPulse...',
    openInBluefyConnect: '於 Bluefy 開啟並連接',
    tryDemoWorkout: '試用 20 Hz 模擬訓練',
    startSet: '開始訓練組',
    finishSet: '完成本組',

    printTitle: 'GripPulse 生物力學訓練診斷報告',
    printSub: 'HKU SPACE CCIT4080 · CL02 班第 09 組 · 非醫療輔助遙測報告',
    bilateralForceHeading: '雙側力量與不對稱指數',
    crcOk: 'CRC-8 校驗通過',
    leftForce: '左側力量',
    rightForce: '右側力量',
    signedAsi: '有向 ASI',
    hapticTriggeredBanner: 'ESP-NOW 手腕觸覺提示已觸發 (>15% ASI)',
    hapticLeftBadge: '觸覺：左腕',
    hapticRightBadge: '觸覺：右腕',
    limit15Label: '15% 上限',
    zoneAPull: 'A 區（指根拉力）',
    zoneBPush: 'B 區（掌跟推力）',
    modeAKinematicsHeading: '模式 A 鋼索配重運動學',
    heightLabel: '高度 h(t)',
    vHandleLabel: '手把速度',
    pRelLabel: 'P_rel (左/右)',
    brakeActiveBanner: '離心剎車警告觸發',
    modeBTelemetryHeading: '模式 B 無插銷遙測',
    modeBNotice:
      '模式 B：無需插入雷射插銷，僅使用雙手套量度左右力量與 ASI %',
    perRepForceHeading: '每下動作力量分析',
    exportPdf: '匯出 PDF',
    scoreLabel: '執行評分',
    tutLabel: '受張時間',
    avgAsiLabel: '平均 ASI',
    brakeCuesLabel: '離心剎車',
    repShort: '第',
    peakPrelLabel: '峰值 P_rel 指數',
    asiTrendHeading: '四週雙側 ASI % 趨勢',
    limit15Text: '15% 上限',
    nodeBatteriesHeading: '三節點電量與 10 組離線快閃緩存',
    bufferedSuffix: '組待同步',
    node1Pin: '節點 1 · 智能雷射插銷',
    node2LeftGlove: '節點 2 · 左手智能手套',
    node3RightGlove: '節點 3 · 右手智能手套',
    statusAbsentModeB: '未檢測（模式 B）',
    statusMaster: '主控端',
    statusStandby: '待機',
    statusAutoHost: '自動主控',
    statusSlave: '從屬端',
    absentShort: '未連接',
    syncFlashBadge: '快閃同步 · 0xA4',
    syncLiveBadge: '即時串流',
    asiShort: 'ASI',
    printPerRepTitle: '每下動作詳細數據表',
    colRep: '次數',
    colLeftN: '左側 (N)',
    colRightN: '右側 (N)',
    colAvgAsi: '平均 ASI',
    colEccSec: '離心 (秒)',
    colBrake: '剎車',
    yes: '是',

    pdfReportSubtitle: '雙側阻力訓練生物力學診斷摘要',
    pdfFilenameLabel: '報告檔名',
    pdfGeneratedAt: '生成時間',
    pdfRatingExcellent: '極佳',
    pdfRatingGood: '良好',
    pdfRatingFocus: '需加強對稱',
    pdfPeakLR: '峰值 左/右 (N)',
    pdfStatusCol: '狀態',
    pdfStatusOk: '平衡',
    pdfStatusAsym: '失衡 >15%',
    pdfStatusBrake: '剎車警示',
    pdfRecentSetsTitle: '近期訓練紀錄（最近 5 組）',
    pdfHardwareSnapshot: '裝置電量與同步狀態',
    pdfDisclaimer:
      '非醫療用途訓練回饋報告。手套量測為相對掌面接觸力（20 kg RP-C30-ST）；P_rel 為無單位相對單側功率指數，並非絕對瓦特數。',
    exportPdfShort: 'PDF',

    chartNoReps: '此組尚未記錄完整動作次數，請至少完成 1 下以檢視雙側力量分佈。',
    chartLeftLegend: '左側 (N)',
    chartRightLegend: '右側 (N)',
    chartAsiOverLegend: 'ASI > 15%',
    chartNoHistory: '暫無歷史訓練紀錄。',
    chartNow: '最新',

    tierElite: 'S 級',
    tierSolid: 'A 級',
    tierFocus: 'B 級',
    streakLabel: '平衡連勝',
    streakUnit: '組',
    openDrawerLabel: '硬件與模擬',
    closeDrawerAria: '關閉設定抽屜',

    appSubtitle: 'CCIT4080 CL02 Group 09',
    navLive: '即時訓練',
    navAnalytics: '數據分析',
    navSync: '裝置與同步',
    tapToSwitchPreset: '點擊切換動作',
    setupGuideTitle: '硬體安裝與校準提醒',
    setupCollapse: '點擊收起',
    setupExpand: '點擊展開',
    setupStep1Title: '1. 戴妥雙手套',
    setupStep1Sub: 'A 區指根 · B 區掌跟',
    setupStep2Title: '2. 插上雷射插銷',
    setupStep2SubModeA: '插入配重插銷孔',
    setupStep2SubModeB: '模式 B 無需插銷',
    setupStep3Title: '3. 靜止 2s 校準',
    setupStep3Sub: '雙手靜握 2 秒歸零',
    setupRetareBtn: '重設校準 (2s Tare)',
    setStatusActive: '進行中',
    setStatusPaused: '已暫停',
    setStatusReady: '準備中',
    avatarBalancedTitle: '雙側拉力平衡・保持節奏',
    avatarBalancedPushTitle: '雙側推力平衡・保持節奏',
    avatarBalancedSub: '兩手發力均勻，無需震動提示',
    avatarLeftLagTitle: '左側發力落後 — 左手腕已震動，請左手補力！',
    avatarRightLagTitle: '右側發力落後 — 右手腕已震動，請右手補力！',
    tempoStableTitle: '下放控制：穩定',
    tempoFastAlertTitle: '下放過快 — 請減慢控制落餅！',
    finishSetAndAnalyze: '完成本組並分析',
    connectBleBtn: '連接 GripPulse 藍牙',
    expandAdvParams: '展開進階參數',
    collapseAdvParams: '收起進階參數',

    tabLiveTraining: '即時訓練',
    tabAnalysis: '數據分析',
    tabDevicesSync: '裝置與同步',
    flashSyncCardTitle: '10 組離線快閃緩存同步紀錄',
    clearCacheBtn: '清除緩存紀錄',
    clearCacheConfirmPrompt: '確定清除全部本機緩存與快閃同步紀錄？',
    clearCacheConfirmBtn: '確認清除',
    clearCacheSuccess: '已清除全部緩存紀錄。',
    cachedRecordsEmptyTitle: '目前沒有緩存紀錄',
    cachedRecordsEmptySub: '完成的訓練組別與快閃同步紀錄會顯示於此處。',
    restoreDemoHistoryBtn: '載入示範紀錄',
    analyticsNoRecords: '尚無訓練紀錄',
    nodesOnlineShort: '節點在線',
    nodesStandbyShort: '節點待機',
    openHardwareAria: '開啟三節點裝置與電量面板',
    hwDrawerKicker: '三節點穿戴裝置狀態',
    hwDrawerTitle: '裝置電量總覽',
    goToDevicesTab: '前往裝置與同步分頁',
    openConsoleBtn: '硬件與模擬器設定',
    expandAdvDist: '展開進階分佈',
    collapseAdvDist: '收起進階分佈',
    expandAdvKinematics: '展開進階運動學',
    collapseAdvKinematics: '收起進階運動學',
    brakeBreakdownLabel: '離心剎車次數明細',
    noBrakeEvents: '目前選取組別未觸發離心剎車',
    tLeadThresholdLabel: '離心提前時間',
    pdfModalKicker: 'A4 專業白底診斷報告',
    pdfModalTitle: '匯出 PDF 診斷報告',
    pdfModalSelectSet: '匯出組別',
    pdfModalPreviewNote:
      '報告將自動套用標準化檔名，包含 4 格 KPI 摘要、雙側力量柱狀圖、四週 ASI 趨勢圖與逐下動作數據表。',
    pdfModalConfirm: '立即匯出 PDF',
    cancel: '取消',

    presetModalKicker: '訓練動作預設',
    presetModalTitle: '選擇訓練動作',
    presetGroupModeA: '模式 A（配重插銷器械）',
    presetGroupModeB: '模式 B（史密斯機 / 自由重量）',
    presetGroupModeASub: '三節點完整遙測',
    presetGroupModeBSub: '雙手套模式（隱藏高度與速度）',
    primaryZonePrefix: '主受力',
    changeExerciseAria: '切換訓練動作預設',
    targetShort: '目標',

    drawerKicker: '設定與遙測主控台',
    drawerTitle: '硬件、模擬與 GATT',
    done: '完成',
    languageLabel: '介面語言 / Language',
    webBleTitle: 'Web Bluetooth 5.0 連線',
    iosBluefyDrawerTip: 'iOS Safari 不支援網頁藍牙 — 請改用 Bluefy',
    browserNoBleDrawerTip: '此瀏覽器未啟用 Web Bluetooth',
    disconnectBle: '中斷藍牙連線',
    connectEsp32: '連接 ESP32-C3',
    scanningShort: '搜尋中...',
    stopSim: '停止 20 Hz 模擬',
    startSim: '啟動 20 Hz 模擬',
    simScenariosTitle: '20 Hz 預設模擬情境',
    idle: '待機',
    presetBalanced: '模式 A — 平衡控制（ASI ~3–5%，2.8 秒受控離心）',
    presetAsymRight: '模式 A — 組末右側代償（第 7–12 下 ASI 攀升 > 15%）',
    presetEccDrop: '模式 A — 快速離心墜落（v_stack = -0.54 m/s 觸發剎車）',
    presetModeB: '模式 B — 無插銷史密斯機（無高度/速度，僅顯示 ASI %）',
    simBleDropBtn: '模擬藍牙斷線 + 3 組快閃自動補傳',
    lowBatOn: '節點 3 低電量模擬：開啟',
    simLowBat: '模擬低電量 (<3.4V)',
    skipFatigue: '跳至第 7 下疲勞代償',
    injectBadCrc: '注入錯誤 CRC-8 封包',
    resetHistory: '重設示範紀錄',
    rxLabel: '已接收',
    dropLabel: '遺失',
    crcErrLabel: 'CRC 錯誤',
    calibrationTitle: '校準與參數寫入 (0xA1–0xA5)',
    taringProgress: '歸零校準中',
    tareLocked: '已鎖定基準',
    tareOpen: '未鎖定',
    holdGripTaring: '請保持輕握歸零',
    retareBtn: '2 秒穩握歸零校準 (0xA1)',
    exerciseLabel: '訓練動作',
    pulleyRatioLabel: '滑輪比縮放 (0xA2)',
    modeAOnly: '僅限模式 A',
    midRepPolicyLabel: '組中藍牙共存策略 (0xA3)',
    autoPauseShort: '組中暫停 (<10 ms)',
    live20HzShort: '持續 20 Hz (<15 ms)',
    tLeadLabel: '離心提前時間 T_lead (0xA5)',
    targetRepsLabel: '目標次數',
    rawGattTitle: '原始 GATT 十六進制監測',
    crcPassShort: 'CRC-8 通過',
    notifyTitle: '16 位元組通知封包 (beb5483e)',
    waitingNotify: '等待 16 位元組遙測串流...',
    discardedCrc: '已丟棄錯誤校驗封包：',
    writeTitle: '6 位元組寫入指令紀錄 (1c95d5e3)',
    noWritesYet: '尚未發送任何 GATT 寫入指令。',

    viewModeSwitcherAria: '儀表板顯示模式',
    primaryNavAria: '主功能',
    repGaugeAria: '訓練次數儀表',
    vectorModeA: '模式 A · 鋼索/插銷器械',
    vectorModeB: '模式 B · 自由/導軌器械',
    vectorPrimarySensor: '主導感測',

    backupCardTitle: 'JSON 備份與雲端硬碟',
    backupSubtitle:
      '手機可一鍵分享至 Google Drive / Dropbox / iCloud / Samsung Cloud；匯入採智慧合併去重，不會覆蓋現有紀錄。',
    backupLastLabel: '上次備份',
    backupNever: '尚未備份',
    backupShareCloudBtn: '存至雲端硬碟',
    backupDownloadBtn: '下載 JSON',
    backupImportBtn: '從本地／雲端匯入',
    backupImportInputAria: '選擇要匯入的 GripPulse JSON 備份檔',
    backupDropHint:
      '可直接拖放 .json 備份檔至此，或點「匯入」從手機 iCloud、Google Drive、Dropbox、Samsung 檔案選取。',
    backupDropActive: '放開即可匯入並智慧合併 JSON 備份',
    backupCloudToggleOpen: '展開四大雲端硬碟入口（上傳／下載）',
    backupCloudToggleClose: '收起雲端硬碟入口',
    backupSharedSuccess:
      '已開啟系統分享選單，可直接存入 Google Drive、Dropbox、iCloud 或 Samsung Cloud。',
    backupDownloadedSuccess: '已下載 JSON 備份',
    backupCloudFallbackHint: '已下載備份檔，可直接開啟雲端硬碟上傳保存：',
    backupOpenGDrive: '開啟 Google Drive',
    backupOpenDropbox: '開啟 Dropbox',
    backupOpenICloud: '開啟 iCloud',
    backupOpenSamsungCloud: '開啟 Samsung Cloud',
    backupImportMerged: '已匯入',
    backupImportNewUnit: '組新紀錄',
    backupImportSkippedPrefix: '略過',
    backupImportDupUnit: '組重複',
    backupImportAllDup: '此備份中的所有紀錄均已存在本地（新增 0 組）。',
    backupErrInvalidJson:
      '無法解析 JSON 檔案，請確認選擇的是有效的 GripPulse .json 備份檔。',
    backupErrInvalidSchema: '檔案格式不符：這不是有效的 GripPulse 訓練備份檔。',
    backupErrTooLarge: '備份檔案超過 5 MB 上限。',
    backupErrNoSets: '此備份檔中沒有包含有效的訓練組別資料。',

    chartHelpBtn: '怎麼看？',
    chartHelpClose: '收起說明',
    chartHelpTakeawayBadge: '目前白話解讀',
    repChartHelpIntro: '這張圖用來檢查你這組裡「每做一下，左右手出力有沒有一樣均勻」。',
    repChartHelpBars:
      '藍柱＝左手、橘柱＝右手：柱子越高代表用力越大；每組藍橘高度越接近，代表雙手發力越平衡。',
    repChartHelpAlert:
      '紅框／紅點（ASI > 15%）：代表那一下左右手出力差距超過 15%（容易練成大小邊），點一下柱子就能看該下詳細數字。',
    repChartHelpModeA:
      '離心與橘色三角形：離心秒數是「慢慢放回配重」的時間（約 2–3 秒最穩）；橘色三角形代表下放過快觸發剎車提醒。峰值 P_rel 越高，代表發力越乾脆有力。',
    trendChartHelpIntro:
      '這張圖追蹤你最近幾週下來，左右手「用力不平均」的情況有沒有慢慢變好。',
    trendChartHelpLower:
      '線條越低越好：ASI % 代表左右手出力差距百分比，越接近 0% 代表雙手越對稱。',
    trendChartHelpLimit:
      '紅色虛線（15% 上限）與圓點顏色：15% 是平衡警戒線——綠點代表合格平衡，紅點代表偏一邊太明顯。線條穩穩落在紅線下方就是進步！',
    trendChartHelpTap: '點擊任一圓點：可切換查看那一天的訓練動作與平均左右差距。',

    planSetsLabel: '目標組數',
    planRepsLabel: '目標次數',
    planRestLabel: '組間休息',
    setsUnit: '組',
    openPlanShort: '自由',
    decreaseSetsAria: '減少目標組數',
    increaseSetsAria: '增加目標組數',
    decreaseRepsAria: '減少目標次數',
    increaseRepsAria: '增加目標次數',
    restCountdownLabel: '組間休息',
    restMinus15: '-15秒',
    restPlus15: '+15秒',
    restSkip: '跳過',
    restDoneMsg: '休息結束 — 可以開始下一組！',
    restDismiss: '知道了',
    restCustomBtn: '自訂',
    restMinutesLabel: '分鐘 (0–10)',
    restSecondsLabel: '秒數 (0–59)',
    restMinUnit: '分',
    restSecUnit: '秒',
    restOffShort: '關閉',
    restRangeHint: '範圍：0:00（關閉）– 最長 10:00',
    planCardHeading: '訓練目標與組間休息',
    roundCompleteBadge: '本輪目標組數已完成！',
    startNewRound: '開始新一輪',
    wheelSwipeHint: '滑動或點選',
    restQuickLabel: '快速',
    restMaxLockedNote: '已達 10:00 上限',

    pdfRangeLabel: '報告時間範圍',
    pdfRangeSingleSet: '單組',
    pdfRange1Day: '一日',
    pdfRange1Week: '一週',
    pdfRange1Month: '一個月',
    pdfAnchorDateLabel: '截止日期',
    pdfJumpLatestDate: '跳至最近訓練日',
    pdfExerciseScopeLabel: '動作篩選範圍',
    pdfScopeAll: '全部動作',
    pdfScopeSingle: '單一動作',
    pdfScopeMulti: '自選系列',
    pdfSelectAllExercises: '全選',
    pdfClearExercises: '清除',
    pdfMatchedSummaryPrefix: '將匯出',
    pdfExercisesUnit: '項動作',
    pdfNoMatchedSets: '此時間範圍與動作條件內未找到訓練紀錄，請調整日期或動作。',
    pdfPeriod1DayTitle: 'GripPulse 一日訓練診斷報告',
    pdfPeriod1WeekTitle: 'GripPulse 一週訓練診斷報告（7 日）',
    pdfPeriod1MonthTitle: 'GripPulse 一個月訓練診斷報告（30 日）',
    pdfAllExercisesLabel: '全部動作',
    pdfExerciseSeriesLabel: '自選動作系列',
    pdfKpiAvgScore: '平均執行評分',
    pdfKpiPeriodAsi: '期間平均 ASI',
    pdfKpiTotalVolume: '總訓練量',
    pdfKpiBalancedSets: '平衡合格組數',
    pdfChartByExercise: '各動作平均左右力量 (N)',
    pdfChartBySet: '各組平均左右力量 (N)',
    pdfChartPeriodTrend: '期間雙側 ASI % 走勢',
    pdfExerciseBreakdownTitle: '動作系列彙總表',
    pdfSessionLogTitle: '期間符合條件之訓練明細',
    pdfColDate: '日期',
    pdfColExercise: '訓練動作',
    pdfColMode: '模式',
    pdfColSets: '組數',
    pdfColTotalReps: '總下數',
    pdfColAvgLR: '平均 左/右 (N)',
    pdfColScore: '評分',
    pdfColSync: '同步來源',
  },
};
