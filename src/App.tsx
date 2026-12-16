import { useState } from 'react';
import { BIOMECHANICS } from './ble/gattCodec';
import { DetailedDataView } from './components/DetailedDataView';
import type { DetailedSubTab } from './components/DetailedDataView';
import { ExercisePresetModal } from './components/ExercisePresetModal';
import { HardwareStatusDrawer } from './components/HardwareStatusDrawer';
import {
  AlertTriangleIcon,
  BarChartIcon,
  ChevronDownIcon,
  GaugeIcon,
  SlidersIcon,
} from './components/Icons';
import { PrintableReport } from './components/PrintableReport';
import { SettingsDrawer } from './components/SettingsDrawer';
import { SimpleVisualView } from './components/SimpleVisualView';
import { TRANSLATIONS } from './i18n/translations';
import { useWorkoutStore } from './store/useWorkoutStore';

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

  const [detailedTab, setDetailedTab] = useState<DetailedSubTab>('live');
  const [hardwareDrawerOpen, setHardwareDrawerOpen] = useState(false);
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

  const connClass =
    connectionStatus === 'BLE_LIVE'
      ? 'live'
      : connectionStatus === 'SIMULATOR'
      ? 'sim'
      : connectionStatus === 'OFFLINE_FAILSAFE'
      ? 'failsafe'
      : 'offline';

  const connLabel =
    connectionStatus === 'BLE_LIVE'
      ? t.connLive
      : connectionStatus === 'SIMULATOR'
      ? t.connSim
      : connectionStatus === 'OFFLINE_FAILSAFE'
      ? t.connFailSafe
      : connectionStatus === 'CONNECTING'
      ? t.connPairing
      : t.connOffline;

  // Compact Top Hardware Pill summary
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

  const hwPillFullLabel = `${nodeCount} ${isStreaming ? t.nodesOnlineShort : t.nodesStandbyShort} · ${avgBatPct}%`;
  const hwPillShortLabel =
    language === 'zh-Hant' ? hwPillFullLabel : `${nodeCount} Nodes · ${avgBatPct}%`;

  return (
    <>
      <div className="screen-only">
        <div className="stage-canvas" data-ambient={ambientState}>
          <div className="stage-shell">
            {/* Floating OLED Command Header */}
            <header className="stage-header">
              <div className="brand-lockup">
                <svg
                  width="28"
                  height="28"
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
                    stroke="#22C55E"
                    strokeWidth="2.2"
                    strokeOpacity="0.38"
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
                  <span className={`conn-inline ${connClass}`}>
                    <span className="conn-dot" />
                    <span>{connLabel}</span>
                  </span>
                </div>
              </div>

              <div className="header-switcher-slot">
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

              <div className="header-actions">
                <button
                  type="button"
                  className={`hw-pill-btn ${hardwareDrawerOpen ? 'active' : ''}`}
                  aria-label={`${t.openHardwareAria} (${hwPillFullLabel})`}
                  aria-expanded={hardwareDrawerOpen}
                  title={hwPillFullLabel}
                  onClick={() => {
                    setDrawerOpen(false);
                    setHardwareDrawerOpen((prev) => !prev);
                  }}
                >
                  <span className={`hw-pill-dot ${hwDotClass}`} aria-hidden="true" />
                  <span className="tabular">{hwPillShortLabel}</span>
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

                <button
                  type="button"
                  className={`icon-gear-btn ${drawerOpen ? 'active' : ''}`}
                  aria-label={t.openSettingsAria}
                  aria-expanded={drawerOpen}
                  title={t.drawerTitle}
                  onClick={() => {
                    setHardwareDrawerOpen(false);
                    setDrawerOpen(!drawerOpen);
                  }}
                >
                  <SlidersIcon size={18} />
                  {isStreaming && <span className="gear-active-dot" aria-hidden="true" />}
                </button>
              </div>
            </header>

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

            {/* Active Responsive OLED Stage */}
            <main>
              {viewMode === 'simple' ? (
                <SimpleVisualView
                  store={store}
                  onOpenPresetModal={() => setPresetModalOpen(true)}
                />
              ) : (
                <DetailedDataView
                  store={store}
                  activeTab={detailedTab}
                  onTabChange={setDetailedTab}
                  onOpenPresetModal={() => setPresetModalOpen(true)}
                />
              )}
            </main>
          </div>
        </div>

        {/* Interactive Exercise Preset Selector Modal */}
        <ExercisePresetModal
          store={store}
          open={presetModalOpen}
          onClose={() => setPresetModalOpen(false)}
        />

        {/* Top Header Quick 3-Node Battery Drawer */}
        <HardwareStatusDrawer
          store={store}
          open={hardwareDrawerOpen}
          onClose={() => setHardwareDrawerOpen(false)}
          onOpenDevicesTab={() => {
            setHardwareDrawerOpen(false);
            setViewMode('detailed');
            setDetailedTab('devices');
          }}
          onOpenSettings={() => {
            setHardwareDrawerOpen(false);
            setDrawerOpen(true);
          }}
        />

        {/* Slide-Over Settings, 20 Hz Simulator & Raw GATT Drawer */}
        <SettingsDrawer store={store} />
      </div>

      {/* Dedicated A4 Light-Theme Publication Report (Active Only During Print / PDF Export) */}
      <PrintableReport store={store} />
    </>
  );
}
