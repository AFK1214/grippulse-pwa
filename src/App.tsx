import { useState } from 'react';
import { BIOMECHANICS } from './ble/gattCodec';
import { AnalyticsTab } from './components/AnalyticsTab';
import { ExercisePresetModal } from './components/ExercisePresetModal';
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
import { SettingsDrawer } from './components/SettingsDrawer';
import { SyncDevicesTab } from './components/SyncDevicesTab';
import { TRANSLATIONS } from './i18n/translations';
import { useWorkoutStore } from './store/useWorkoutStore';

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
  } = store;

  const [activeTab, setActiveTab] = useState<BottomNavTab>('live');
  const [presetModalOpen, setPresetModalOpen] = useState(false);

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
                  <span className="brand-title">{t.appName}</span>
                  <span className="brand-course-sub">{t.appSubtitle}</span>
                </div>
              </div>

              <div className="header-actions">
                <button
                  type="button"
                  className={`hw-pill-btn ${drawerOpen ? 'active' : ''}`}
                  aria-label={`${t.openSettingsAria} (${hwPillLabel})`}
                  aria-expanded={drawerOpen}
                  title={t.drawerTitle}
                  onClick={() => setDrawerOpen(!drawerOpen)}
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

            {/* Prominent One-Tap Dual-View Switcher Pill Directly Below Header */}
            <div className="dual-switcher-bar">
              <div
                className="view-switcher"
                role="tablist"
                aria-label="Dashboard View Mode"
                data-view-switcher="true"
              >
                <div
                  className={`view-switcher-thumb ${viewMode === 'detailed' ? 'detailed' : ''}`}
                />
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === 'simple'}
                  className={`view-pill-btn ${viewMode === 'simple' ? 'active' : ''}`}
                  onClick={() => setViewMode('simple')}
                >
                  <GaugeIcon size={15} />
                  <span>{t.tabSimple}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === 'detailed'}
                  className={`view-pill-btn ${viewMode === 'detailed' ? 'active' : ''}`}
                  onClick={() => setViewMode('detailed')}
                >
                  <BarChartIcon size={15} />
                  <span>{t.tabDetailed}</span>
                </button>
              </div>
            </div>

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
              {activeTab === 'live' && (
                <LiveTrainingTab
                  store={store}
                  onOpenPresetModal={() => setPresetModalOpen(true)}
                  onFinishToAnalytics={() => setActiveTab('analytics')}
                />
              )}
              {activeTab === 'analytics' && <AnalyticsTab store={store} />}
              {activeTab === 'sync' && (
                <SyncDevicesTab
                  store={store}
                  onSelectSetForAnalytics={() => setActiveTab('analytics')}
                />
              )}
            </main>
          </div>
        </div>

        {/* Fixed 3-Tab Bottom Navigation Bar */}
        <div className="bottom-nav-wrap">
          <nav
            className="bottom-nav"
            role="tablist"
            aria-label="Primary navigation"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'live'}
              className={`bottom-nav-btn ${activeTab === 'live' ? 'active' : ''}`}
              onClick={() => setActiveTab('live')}
            >
              <ActivityIcon size={19} />
              <span>{t.navLive}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'analytics'}
              className={`bottom-nav-btn ${activeTab === 'analytics' ? 'active' : ''}`}
              onClick={() => setActiveTab('analytics')}
            >
              <BarChartIcon size={19} />
              <span>{t.navAnalytics}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'sync'}
              className={`bottom-nav-btn ${activeTab === 'sync' ? 'active' : ''}`}
              onClick={() => setActiveTab('sync')}
            >
              <BatteryIcon size={19} />
              <span>{t.navSync}</span>
            </button>
          </nav>
        </div>

        {/* Interactive Exercise Preset Selector Modal */}
        <ExercisePresetModal
          store={store}
          open={presetModalOpen}
          onClose={() => setPresetModalOpen(false)}
        />

        {/* Slide-Over Hardware Batteries, 20 Hz Simulator & Raw GATT Drawer */}
        <SettingsDrawer store={store} />
      </div>

      {/* Dedicated A4 Light-Theme Publication Report (Active Only During Print / PDF Export) */}
      <PrintableReport store={store} />
    </>
  );
}
