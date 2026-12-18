import { lazy, Suspense, useCallback, useState } from 'react';
import { BIOMECHANICS } from './ble/gattCodec';
import {
  ActivityIcon,
  AlertTriangleIcon,
  BarChartIcon,
  BatteryIcon,
  ChevronDownIcon,
  GaugeIcon,
} from './components/Icons';
import { LiveTrainingTab } from './components/LiveTrainingTab';
import { PrintableReport } from './components/PrintableReport';
import { TRANSLATIONS } from './i18n/translations';
import { useWorkoutStore } from './store/useWorkoutStore';
import { getDefaultAnchorDate, type PdfReportConfig } from './utils/pdfExport';

const AnalyticsTab = lazy(() =>
  import('./components/AnalyticsTab').then((m) => ({ default: m.AnalyticsTab }))
);
const SyncDevicesTab = lazy(() =>
  import('./components/SyncDevicesTab').then((m) => ({ default: m.SyncDevicesTab }))
);
const ExercisePresetModal = lazy(() =>
  import('./components/ExercisePresetModal').then((m) => ({
    default: m.ExercisePresetModal,
  }))
);
const SettingsDrawer = lazy(() =>
  import('./components/SettingsDrawer').then((m) => ({ default: m.SettingsDrawer }))
);
const PdfExportModal = lazy(() =>
  import('./components/PdfExportModal').then((m) => ({ default: m.PdfExportModal }))
);

type BottomNavTab = 'live' | 'analytics' | 'sync';

export default function App() {
  const store = useWorkoutStore();
  const {
    language,
    toggleLanguage,
    viewMode,
    setViewMode,
    drawerOpen,
    setDrawerOpen,
    connectionStatus,
    reconnectSecondsLeft,
    bufferedFlashCount,
    latestFrame,
    activeMode,
    selectedSet,
    workoutHistory,
  } = store;

  const [activeTab, setActiveTab] = useState<BottomNavTab>('live');
  const [presetModalOpen, setPresetModalOpen] = useState(false);
  const [presetEverOpened, setPresetEverOpened] = useState(false);
  const [drawerEverOpened, setDrawerEverOpened] = useState(false);
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [pdfModalEverOpened, setPdfModalEverOpened] = useState(false);
  const [pdfReportConfig, setPdfReportConfig] = useState<PdfReportConfig>(() => ({
    timeRange: 'single_set',
    anchorDate: getDefaultAnchorDate(workoutHistory),
    selectedSetId: selectedSet.id,
    exerciseScope: 'all',
    selectedExercises: [],
  }));

  const handleOpenPdfModal = useCallback(
    (presetSetId?: string) => {
      setPdfModalEverOpened(true);
      setPdfReportConfig((prev) => ({
        ...prev,
        selectedSetId: presetSetId ?? selectedSet.id,
        anchorDate:
          prev.timeRange === 'single_set'
            ? getDefaultAnchorDate(workoutHistory)
            : prev.anchorDate || getDefaultAnchorDate(workoutHistory),
      }));
      setPdfModalOpen(true);
    },
    [selectedSet.id, workoutHistory]
  );

  const t = TRANSLATIONS[language];
  const isStreaming = connectionStatus === 'BLE_LIVE' || connectionStatus === 'SIMULATOR';

  let ambientState: 'idle' | 'balanced' | 'alert' | 'brake' = 'idle';
  if (isStreaming && latestFrame) {
    const maxF = Math.max(latestFrame.forceLeftN, latestFrame.forceRightN);
    if (maxF >= BIOMECHANICS.FORCE_DEADBAND_N) {
      if (activeMode === 'A' && latestFrame.brakeCue) {
        ambientState = 'brake';
      } else if (
        latestFrame.hapticLeft ||
        latestFrame.hapticRight ||
        Math.abs(latestFrame.asiPct) > BIOMECHANICS.ASI_THRESHOLD_PCT
      ) {
        ambientState = 'alert';
      } else {
        ambientState = 'balanced';
      }
    }
  }

  // Top Hardware Pill summary
  const hostBat = latestFrame ? latestFrame.batHostPct : activeMode === 'B' ? 255 : 92;
  const leftBat = latestFrame ? latestFrame.batLeftPct : 84;
  const rightBat = latestFrame ? latestFrame.batRightPct : 77;
  const activeBatteries = hostBat === 255 ? [leftBat, rightBat] : [hostBat, leftBat, rightBat];
  const nodeCount = activeBatteries.length;
  const avgBatPct = Math.round(
    activeBatteries.reduce((sum, val) => sum + val, 0) / nodeCount
  );
  const hasLowBat = activeBatteries.some((pct) => pct <= BIOMECHANICS.LOW_BAT_THRESHOLD_PCT);

  const hwDotClass =
    hasLowBat || connectionStatus === 'OFFLINE_FAILSAFE'
      ? 'warn'
      : isStreaming
      ? 'online'
      : 'standby';

  const hwPillLabel =
    connectionStatus === 'SIMULATOR'
      ? language === 'zh-Hant'
        ? `${nodeCount} 節點 · SIM ${avgBatPct}%`
        : `SIMULATOR · ${avgBatPct}%`
      : connectionStatus === 'BLE_LIVE'
      ? language === 'zh-Hant'
        ? `${nodeCount} 節點在線 · ${avgBatPct}%`
        : `${nodeCount} Nodes · ${avgBatPct}%`
      : connectionStatus === 'OFFLINE_FAILSAFE'
      ? t.connFailSafe
      : 'OFFLINE';

  return (
    <>
      <div className="screen-only">
        <div className="stage-canvas" data-ambient={ambientState}>
          <div className="stage-shell">
            {/* Minimal Top Status Bar */}
            <header className="stage-header">
              <div className="brand-lockup">
                <svg
                  width="30"
                  height="30"
                  viewBox="0 0 32 32"
                  fill="none"
                  aria-hidden="true"
                  style={{ flexShrink: 0 }}
                >
                  <rect
                    width="32"
                    height="32"
                    rx="9"
                    fill="#0F172A"
                    stroke="rgba(148, 163, 184, 0.25)"
                  />
                  <circle
                    cx="16"
                    cy="16"
                    r="10"
                    stroke="#10B981"
                    strokeWidth="2.2"
                    strokeOpacity="0.45"
                  />
                  <path
                    d="M7.5 16.5h4l2.2-6 3.6 11 2.6-7 2 2h2.6"
                    stroke="#38BDF8"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <div className="brand-stack">
                  <h1 className="brand-title">{t.appName}</h1>
                  <span className="brand-course-sub">{t.appSubtitle}</span>
                </div>
              </div>

              <div className="header-actions">
                <button
                  type="button"
                  className={`hw-pill-btn ${drawerOpen ? 'active' : ''}`}
                  aria-label={`${hwPillLabel} — ${t.openSettingsAria}`}
                  aria-controls="settings-drawer-dialog"
                  aria-expanded={drawerOpen}
                  title={t.drawerTitle}
                  onClick={() => {
                    if (!drawerOpen) setDrawerEverOpened(true);
                    setDrawerOpen(!drawerOpen);
                  }}
                >
                  <span className={`hw-pill-dot ${hwDotClass}`} aria-hidden="true" />
                  <span className="tabular">{hwPillLabel}</span>
                  <ChevronDownIcon size={13} />
                </button>

                <button
                  type="button"
                  className="lang-toggle-btn"
                  aria-label={t.switchLangAria}
                  title="English / 繁體中文"
                  onClick={toggleLanguage}
                >
                  {language === 'en' ? '繁' : 'EN'}
                </button>
              </div>
            </header>

            {/* Prominent One-Tap Dual-View Switcher Pill (Active Only on Live Training Tab) */}
            {activeTab === 'live' && (
              <div className="dual-switcher-bar">
                <div
                  className="view-switcher"
                  role="group"
                  aria-label={t.viewModeSwitcherAria}
                  data-view-switcher="true"
                >
                  <div
                    className={`view-switcher-thumb ${viewMode === 'detailed' ? 'detailed' : ''}`}
                  />
                  <button
                    type="button"
                    aria-pressed={viewMode === 'simple'}
                    className={`view-pill-btn ${viewMode === 'simple' ? 'active' : ''}`}
                    onClick={() => setViewMode('simple')}
                  >
                    <GaugeIcon size={15} />
                    <span>{t.tabSimple}</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={viewMode === 'detailed'}
                    className={`view-pill-btn ${viewMode === 'detailed' ? 'active' : ''}`}
                    onClick={() => setViewMode('detailed')}
                  >
                    <BarChartIcon size={15} />
                    <span>{t.tabDetailed}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Non-Blocking Offline Fail-Safe Strip */}
            {connectionStatus === 'OFFLINE_FAILSAFE' && (
              <div className="failsafe-banner" role="status" aria-live="polite">
                <AlertTriangleIcon size={17} />
                <span className="tabular">
                  {t.failSafePrefix} ({reconnectSecondsLeft}s) · {t.failSafeMiddle} ·{' '}
                  {bufferedFlashCount}/10 {t.failSafeFlashUnit}
                </span>
              </div>
            )}

            {/* Active 3-Tab Content Stage */}
            <main>
              <div key={activeTab} className="tab-stage-enter">
                {activeTab === 'live' && (
                  <LiveTrainingTab
                    store={store}
                    onOpenPresetModal={() => {
                      setPresetEverOpened(true);
                      setPresetModalOpen(true);
                    }}
                    onOpenPdfModal={handleOpenPdfModal}
                    onFinishToAnalytics={() => setActiveTab('analytics')}
                  />
                )}
                {activeTab !== 'live' && (
                  <Suspense fallback={null}>
                    {activeTab === 'analytics' && (
                      <AnalyticsTab store={store} onOpenPdfModal={handleOpenPdfModal} />
                    )}
                    {activeTab === 'sync' && (
                      <SyncDevicesTab
                        store={store}
                        onSelectSetForAnalytics={() => setActiveTab('analytics')}
                      />
                    )}
                  </Suspense>
                )}
              </div>
            </main>
          </div>
        </div>

        {/* Fixed 3-Tab Bottom Navigation Bar */}
        <div className="bottom-nav-wrap">
          <nav
            className="bottom-nav"
            aria-label={t.primaryNavAria}
          >
            <button
              type="button"
              aria-current={activeTab === 'live' ? 'page' : undefined}
              className={`bottom-nav-btn ${activeTab === 'live' ? 'active' : ''}`}
              onClick={() => setActiveTab('live')}
            >
              <ActivityIcon size={19} />
              <span>{t.navLive}</span>
            </button>

            <button
              type="button"
              aria-current={activeTab === 'analytics' ? 'page' : undefined}
              className={`bottom-nav-btn ${activeTab === 'analytics' ? 'active' : ''}`}
              onClick={() => setActiveTab('analytics')}
            >
              <BarChartIcon size={19} />
              <span>{t.navAnalytics}</span>
            </button>

            <button
              type="button"
              aria-current={activeTab === 'sync' ? 'page' : undefined}
              className={`bottom-nav-btn ${activeTab === 'sync' ? 'active' : ''}`}
              onClick={() => setActiveTab('sync')}
            >
              <BatteryIcon size={19} />
              <span>{t.navSync}</span>
            </button>
          </nav>
        </div>

        {/* Interactive Exercise Preset Selector Modal (Native <dialog> lazy-mounted on first open) */}
        {presetEverOpened && (
          <Suspense fallback={null}>
            <ExercisePresetModal
              store={store}
              open={presetModalOpen}
              onClose={() => setPresetModalOpen(false)}
            />
          </Suspense>
        )}

        {/* Slide-Over Hardware Batteries, 20 Hz Simulator & Raw GATT Drawer (Native <dialog>) */}
        {drawerEverOpened && (
          <Suspense fallback={null}>
            <SettingsDrawer store={store} />
          </Suspense>
        )}

        {/* Flexible PDF Export Options Modal (Native <dialog>) */}
        {pdfModalEverOpened && (
          <Suspense fallback={null}>
            <PdfExportModal
              store={store}
              open={pdfModalOpen}
              config={pdfReportConfig}
              onChangeConfig={setPdfReportConfig}
              onClose={() => setPdfModalOpen(false)}
            />
          </Suspense>
        )}
      </div>

      {/* Dedicated A4 Light-Theme Publication Report (Memoized to avoid 20 Hz re-renders) */}
      <PrintableReport
        language={language}
        selectedSet={selectedSet}
        workoutHistory={workoutHistory}
        reportConfig={pdfReportConfig}
        hostBat={
          selectedSet.mode === 'B'
            ? 255
            : latestFrame && latestFrame.mode === 'A'
            ? latestFrame.batHostPct
            : 92
        }
        leftBat={leftBat}
        rightBat={rightBat}
        bufferedFlashCount={bufferedFlashCount}
      />
    </>
  );
}
