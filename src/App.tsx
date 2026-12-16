import { BIOMECHANICS } from './ble/gattCodec';
import { DetailedDataView } from './components/DetailedDataView';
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

  return (
    <>
      <div className="screen-only">
        <div className="stage-canvas" data-ambient={ambientState}>
          <div className="stage-shell">
        {/* Floating Glass Command Header */}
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
              <rect width="32" height="32" rx="9" fill="#131A2A" stroke="rgba(255,255,255,0.12)" />
              <circle cx="16" cy="16" r="10" stroke="#00e5a0" strokeWidth="2.2" strokeOpacity="0.3" />
              <path
                d="M7.5 16.5h4l2.2-6 3.6 11 2.6-7 2 2h2.6"
                stroke="#22d3ee"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="brand-title">{t.appName}</span>
            <span className={`conn-chip ${connClass}`}>
              <span className="conn-dot" />
              {connLabel}
            </span>
          </div>

          <div className="header-switcher-slot">
            <div className="view-switcher" role="tablist" aria-label="Dashboard View Mode">
              <div className={`view-switcher-thumb ${viewMode === 'detailed' ? 'detailed' : ''}`} />
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'simple'}
                className={`view-pill-btn ${viewMode === 'simple' ? 'active' : ''}`}
                onClick={() => setViewMode('simple')}
              >
                {t.tabSimple}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'detailed'}
                className={`view-pill-btn ${viewMode === 'detailed' ? 'active' : ''}`}
                onClick={() => setViewMode('detailed')}
              >
                {t.tabDetailed}
              </button>
            </div>
          </div>

          <div className="header-actions">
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
              title={t.drawerTitle}
              onClick={() => setDrawerOpen(!drawerOpen)}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.82 1 1.48 1.04H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
            </button>
          </div>
        </header>

        {/* Non-Blocking Offline Fail-Safe Strip */}
        {connectionStatus === 'OFFLINE_FAILSAFE' && (
          <div className="failsafe-banner">
            <span className="tabular">
              ⚠ {t.failSafePrefix} ({reconnectSecondsLeft}s) · {t.failSafeMiddle} · {bufferedFlashCount}/10 {t.failSafeFlashUnit}
            </span>
          </div>
        )}

            {/* Active Bento Stage */}
            <main>
              {viewMode === 'simple' ? (
                <SimpleVisualView store={store} />
              ) : (
                <DetailedDataView store={store} />
              )}
            </main>
          </div>
        </div>

        {/* Slide-Over Settings, 20 Hz Simulator & Raw GATT Drawer */}
        <SettingsDrawer store={store} />
      </div>

      {/* Dedicated A4 Light-Theme Publication Report (Active Only During Print / PDF Export) */}
      <PrintableReport store={store} />
    </>
  );
}
