import { useId, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { BIOMECHANICS } from '../ble/gattCodec';
import {
  formatShortDate,
  translateExercise,
  TRANSLATIONS,
} from '../i18n/translations';
import type { WorkoutStore } from '../store/useWorkoutStore';
import {
  downloadBackupJson,
  parseAndValidateBackupJson,
  serializeBackupPayload,
  shareBackupToCloudDrive,
  type BackupImportParseResult,
} from '../utils/backupJson';
import {
  AlertTriangleIcon,
  BatteryIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  CloudIcon,
  DownloadIcon,
  ExternalLinkIcon,
  LayersIcon,
  RefreshCwIcon,
  TrashIcon,
  UploadIcon,
} from './Icons';

type BackupFeedbackState =
  | { kind: 'shared'; showCloudLinks: false }
  | { kind: 'downloaded'; filename: string; showCloudLinks: boolean }
  | { kind: 'imported'; added: number; skipped: number; showCloudLinks: false }
  | { kind: 'all_dup'; showCloudLinks: false }
  | {
      kind: 'error';
      errorCode: NonNullable<BackupImportParseResult['errorCode']>;
      showCloudLinks: false;
    };

interface SyncDevicesTabProps {
  store: WorkoutStore;
  onSelectSetForAnalytics: () => void;
}

export function SyncDevicesTab({
  store,
  onSelectSetForAnalytics,
}: SyncDevicesTabProps) {
  const {
    language,
    connectionStatus,
    latestFrame,
    activeMode,
    bufferedFlashCount,
    workoutHistory,
    lastBackupIso,
    selectedSet,
    setSelectedSetId,
    actions,
  } = store;

  const t = TRANSLATIONS[language];
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cloudPanelId = useId();
  const [backupFeedback, setBackupFeedback] = useState<BackupFeedbackState | null>(null);
  const [isSharing, setIsSharing] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [cloudDrawerOpen, setCloudDrawerOpen] = useState(false);
  const [confirmingClear, setConfirmingClear] = useState(false);
  const [cacheClearedNotice, setCacheClearedNotice] = useState(false);
  const hasCachedRecords = workoutHistory.length > 0 || bufferedFlashCount > 0;

  const resolvedFeedback = useMemo(() => {
    if (!backupFeedback) return null;
    if (backupFeedback.kind === 'error') {
      const msg =
        backupFeedback.errorCode === 'FILE_TOO_LARGE'
          ? t.backupErrTooLarge
          : backupFeedback.errorCode === 'INVALID_SCHEMA'
          ? t.backupErrInvalidSchema
          : backupFeedback.errorCode === 'NO_VALID_SETS'
          ? t.backupErrNoSets
          : t.backupErrInvalidJson;
      return { tone: 'error' as const, message: msg, showCloudLinks: false };
    }
    if (backupFeedback.kind === 'shared') {
      return { tone: 'ok' as const, message: t.backupSharedSuccess, showCloudLinks: false };
    }
    if (backupFeedback.kind === 'downloaded') {
      return {
        tone: 'ok' as const,
        message: `${t.backupDownloadedSuccess}: ${backupFeedback.filename}`,
        showCloudLinks: backupFeedback.showCloudLinks,
      };
    }
    if (backupFeedback.kind === 'all_dup') {
      return { tone: 'ok' as const, message: t.backupImportAllDup, showCloudLinks: false };
    }
    const dupSuffix =
      backupFeedback.skipped > 0
        ? ` (${t.backupImportSkippedPrefix} ${backupFeedback.skipped} ${t.backupImportDupUnit})`
        : '';
    return {
      tone: 'ok' as const,
      message: `${t.backupImportMerged} ${backupFeedback.added} ${t.backupImportNewUnit}${dupSuffix}`,
      showCloudLinks: false,
    };
  }, [backupFeedback, t]);

  const backupSizeKb = useMemo(() => {
    const { byteLength } = serializeBackupPayload(workoutHistory, language);
    return Math.max(0.1, Math.round((byteLength / 1024) * 10) / 10).toFixed(1);
  }, [language, workoutHistory]);

  const formattedLastBackup = useMemo(() => {
    if (!lastBackupIso) return t.backupNever;
    const d = new Date(lastBackupIso);
    if (Number.isNaN(d.getTime())) return t.backupNever;
    const datePart = formatShortDate(lastBackupIso, lastBackupIso, language);
    const timePart = d.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    return `${datePart} ${timePart}`;
  }, [language, lastBackupIso, t.backupNever]);

  const handleShareToCloud = async () => {
    setIsSharing(true);
    try {
      const result = await shareBackupToCloudDrive(workoutHistory, language);
      if (result.method === 'cancelled') {
        return;
      }
      actions.recordBackupTimestamp();
      if (result.method === 'shared') {
        setBackupFeedback({ kind: 'shared', showCloudLinks: false });
      } else {
        setCloudDrawerOpen(true);
        setBackupFeedback({
          kind: 'downloaded',
          filename: result.filename,
          showCloudLinks: true,
        });
      }
    } finally {
      setIsSharing(false);
    }
  };

  const handleDownloadBackup = () => {
    const { filename } = downloadBackupJson(workoutHistory, language);
    actions.recordBackupTimestamp();
    setBackupFeedback({
      kind: 'downloaded',
      filename,
      showCloudLinks: false,
    });
  };

  const importFile = async (file: File) => {
    try {
      const rawText = await file.text();
      const parsed = parseAndValidateBackupJson(rawText);
      if (!parsed.ok) {
        setBackupFeedback({
          kind: 'error',
          errorCode: parsed.errorCode ?? 'INVALID_JSON',
          showCloudLinks: false,
        });
        return;
      }

      const mergeResult = actions.importWorkoutHistory(parsed.sets);
      if (mergeResult.added === 0) {
        setBackupFeedback({ kind: 'all_dup', showCloudLinks: false });
      } else {
        setBackupFeedback({
          kind: 'imported',
          added: mergeResult.added,
          skipped: mergeResult.skipped,
          showCloudLinks: false,
        });
      }
    } catch {
      setBackupFeedback({
        kind: 'error',
        errorCode: 'INVALID_JSON',
        showCloudLinks: false,
      });
    }
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await importFile(file);
  };

  const handleDragOver = (e: DragEvent<HTMLElement>) => {
    e.preventDefault();
    if (!isDragOver) setIsDragOver(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLElement>) => {
    if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
    setIsDragOver(false);
  };

  const handleDrop = (e: DragEvent<HTMLElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void importFile(file);
  };
  const isModeB = activeMode === 'B';
  const isStreaming = connectionStatus === 'BLE_LIVE' || connectionStatus === 'SIMULATOR';

  const hostBat = latestFrame ? latestFrame.batHostPct : isModeB ? 255 : 92;
  const leftBat = latestFrame ? latestFrame.batLeftPct : 84;
  const rightBat = latestFrame ? latestFrame.batRightPct : 77;

  const nodeBatteries = [
    {
      name: t.node1Pin,
      pct: hostBat === 255 ? null : hostBat,
      status:
        hostBat === 255 ? t.statusAbsentModeB : isStreaming ? t.statusMaster : t.statusStandby,
    },
    {
      name: t.node2LeftGlove,
      pct: leftBat,
      status: isModeB ? t.statusAutoHost : t.statusSlave,
    },
    {
      name: t.node3RightGlove,
      pct: rightBat,
      status: t.statusSlave,
    },
  ];

  return (
    <div className="bento-detailed">
      {/* 3-Node Battery Status Details */}
      <section className="bento-card span-5">
        <div className="card-kicker-row">
          <h2 className="card-kicker">
            <BatteryIcon size={14} />
            <span>{t.gearStatus}</span>
          </h2>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>3 × 500 mAh LiPo</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {nodeBatteries.map((node) => {
            const lowBat = node.pct !== null && node.pct <= BIOMECHANICS.LOW_BAT_THRESHOLD_PCT;
            const fillPct = node.pct !== null ? Math.max(4, Math.min(100, node.pct)) : 0;
            return (
              <div
                key={node.name}
                style={{
                  padding: '14px',
                  borderRadius: '14px',
                  background: 'var(--surface-inset)',
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  opacity: node.pct === null ? 0.55 : 1,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px' }}>
                  <div>
                    <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{node.name}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{node.status}</div>
                  </div>
                  {node.pct === null ? (
                    <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)' }}>
                      {t.absentShort}
                    </span>
                  ) : (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                      {lowBat && (
                        <span
                          style={{
                            fontSize: '10px',
                            fontWeight: 700,
                            padding: '2px 7px',
                            borderRadius: '999px',
                            background: 'var(--accent-orange-soft)',
                            color: '#FDBA74',
                            border: '1px solid var(--accent-orange-border)',
                          }}
                        >
                          &lt;3.4V
                        </span>
                      )}
                      <span
                        className="display-num"
                        style={{
                          fontSize: '20px',
                          fontWeight: 800,
                          color: lowBat ? '#FDBA74' : '#4ADE80',
                        }}
                      >
                        {node.pct}%
                      </span>
                    </div>
                  )}
                </div>

                {node.pct !== null && (
                  <div
                    style={{
                      height: '6px',
                      borderRadius: '999px',
                      background: 'rgba(148, 163, 184, 0.14)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${fillPct}%`,
                        height: '100%',
                        borderRadius: '999px',
                        background: lowBat ? 'var(--accent-orange)' : 'var(--accent-green)',
                        transition: 'width 200ms ease-out',
                      }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 10-Set Offline Flash Cache Sync Log */}
      <section className="bento-card span-7">
        <div className="card-kicker-row">
          <h2 className="card-kicker">
            <LayersIcon size={14} />
            <span>{t.flashSyncCardTitle}</span>
          </h2>
          <span
            className="tabular"
            style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 700, whiteSpace: 'nowrap' }}
          >
            {bufferedFlashCount}/10 {t.bufferedSuffix}
          </span>
        </div>

        <div
          className="flash-dots"
          role="img"
          aria-label={`${t.flashSyncCardTitle}: ${bufferedFlashCount}/10 ${t.bufferedSuffix}`}
        >
          {Array.from({ length: 10 }, (_, i) => (
            <div key={i} className={`flash-dot ${i < bufferedFlashCount ? 'filled' : ''}`} />
          ))}
        </div>

        <div className="cache-toolbar">
          <span className="cache-count-meta tabular">
            {workoutHistory.length} {t.setsLoggedSuffix}
          </span>
          <button
            type="button"
            className="btn btn-danger-subtle btn-compact"
            disabled={!hasCachedRecords}
            onClick={() => {
              setCacheClearedNotice(false);
              setConfirmingClear(true);
            }}
          >
            <TrashIcon size={14} />
            <span>{t.clearCacheBtn}</span>
          </button>
        </div>

        {confirmingClear && hasCachedRecords && (
          <div className="cache-confirm-bar disclosure-enter" role="alertdialog" aria-label={t.clearCacheBtn}>
            <span className="cache-confirm-text">{t.clearCacheConfirmPrompt}</span>
            <div className="cache-confirm-actions">
              <button
                type="button"
                className="btn btn-surface btn-compact"
                onClick={() => setConfirmingClear(false)}
              >
                {t.cancel}
              </button>
              <button
                type="button"
                className="btn btn-danger-solid btn-compact"
                onClick={() => {
                  actions.clearCachedHistory();
                  setConfirmingClear(false);
                  setCacheClearedNotice(true);
                }}
              >
                <TrashIcon size={14} />
                <span>{t.clearCacheConfirmBtn}</span>
              </button>
            </div>
          </div>
        )}

        {cacheClearedNotice && workoutHistory.length === 0 && (
          <div role="status" aria-live="polite" className="cache-cleared-status">
            <CheckCircleIcon size={15} />
            <span>{t.clearCacheSuccess}</span>
          </div>
        )}

        <div className="history-list">
          {workoutHistory.length === 0 ? (
            <div className="history-empty-state">
              <div className="history-empty-title">{t.cachedRecordsEmptyTitle}</div>
              <div className="history-empty-sub">{t.cachedRecordsEmptySub}</div>
              <button
                type="button"
                className="btn btn-surface btn-compact"
                onClick={() => {
                  setCacheClearedNotice(false);
                  setConfirmingClear(false);
                  actions.resetDemoHistory();
                }}
              >
                <RefreshCwIcon size={14} />
                <span>{t.restoreDemoHistoryBtn}</span>
              </button>
            </div>
          ) : (
            workoutHistory.map((item) => {
            const parsedDate = new Date(item.dateIso);
            const timeLabel = Number.isNaN(parsedDate.getTime())
              ? ''
              : parsedDate.toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                  hour12: false,
                });
            const isSelected = item.id === selectedSet.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`history-row ${isSelected ? 'selected' : ''}`}
                onClick={() => {
                  setSelectedSetId(item.id);
                  onSelectSetForAnalytics();
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {formatShortDate(item.dateIso, item.displayDate, language)}
                    {timeLabel ? ` · ${timeLabel}` : ''} · {translateExercise(item.exerciseName, language)}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '3px', flexWrap: 'wrap' }}>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        color: item.mode === 'B' ? '#DDD6FE' : '#7DD3FC',
                      }}
                    >
                      {language === 'zh-Hant' ? `模式 ${item.mode}` : `Mode ${item.mode}`}
                    </span>
                    <span className="tabular" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                      · {item.repsCompleted} {t.repsUnit}
                    </span>
                    <span
                      style={{
                        fontSize: '10.5px',
                        fontWeight: 700,
                        padding: '1px 7px',
                        borderRadius: '999px',
                        background:
                          item.syncSource === 'FLASH_SYNC'
                            ? 'var(--accent-orange-soft)'
                            : 'var(--accent-green-soft)',
                        color: item.syncSource === 'FLASH_SYNC' ? '#FDBA74' : '#86EFAC',
                      }}
                    >
                      {item.syncSource === 'FLASH_SYNC' ? t.syncFlashBadge : t.syncLiveBadge}
                    </span>
                  </div>
                </div>
                <div className="tabular" style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div
                    className="display-num"
                    style={{
                      fontSize: '18px',
                      fontWeight: 800,
                      color: item.avgAsiPct > 15 ? '#FDA4AF' : '#4ADE80',
                    }}
                  >
                    {item.avgAsiPct.toFixed(1)}%
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{t.asiShort}</div>
                </div>
              </button>
            );
          })
          )}
        </div>
      </section>

      {/* JSON Backup & Cloud Drive Share (Google Drive / Dropbox / iCloud / Samsung Cloud) */}
      <section
        className={`bento-card span-12 backup-card ${isDragOver ? 'drag-over' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div className="card-kicker-row" style={{ flexWrap: 'wrap' }}>
          <h2 className="card-kicker">
            <CloudIcon size={14} />
            <span>{t.backupCardTitle}</span>
          </h2>
          <span
            className="tabular"
            style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 700, whiteSpace: 'nowrap' }}
          >
            {workoutHistory.length} {t.setsLoggedSuffix} · {backupSizeKb} KB
          </span>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
            padding: '11px 13px',
            borderRadius: '13px',
            background: 'var(--surface-inset)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap', fontSize: '12px' }}>
            <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>{t.backupLastLabel}</span>
            <strong className="tabular" style={{ color: lastBackupIso ? '#86EFAC' : 'var(--text-secondary)' }}>
              {formattedLastBackup}
            </strong>
          </div>
          <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.5 }}>
            {t.backupSubtitle}
          </p>
        </div>

        <div className={`backup-drop-hint ${isDragOver ? 'active' : ''}`}>
          {isDragOver ? t.backupDropActive : t.backupDropHint}
        </div>

        <div className="backup-actions-grid">
          <button
            type="button"
            className="btn btn-connect backup-primary-btn"
            disabled={isSharing}
            onClick={() => void handleShareToCloud()}
          >
            <CloudIcon size={16} />
            <span>{t.backupShareCloudBtn}</span>
          </button>

          <button
            type="button"
            className="btn btn-surface"
            onClick={handleDownloadBackup}
          >
            <DownloadIcon size={15} />
            <span>{t.backupDownloadBtn}</span>
          </button>

          <button
            type="button"
            className="btn btn-surface"
            onClick={() => fileInputRef.current?.click()}
          >
            <UploadIcon size={15} />
            <span>{t.backupImportBtn}</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="visually-hidden"
            aria-label={t.backupImportInputAria}
            onChange={(e) => void handleImportFile(e)}
          />
        </div>

        {resolvedFeedback && (
          <div
            role="status"
            aria-live="polite"
            className={`backup-feedback ${resolvedFeedback.tone}`}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
              <span style={{ flexShrink: 0, marginTop: '1px', display: 'inline-flex' }}>
                {resolvedFeedback.tone === 'ok' ? (
                  <CheckCircleIcon size={15} />
                ) : (
                  <AlertTriangleIcon size={15} />
                )}
              </span>
              <span style={{ wordBreak: 'break-word' }}>{resolvedFeedback.message}</span>
            </div>
            {resolvedFeedback.showCloudLinks && (
              <span style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                {t.backupCloudFallbackHint}
              </span>
            )}
          </div>
        )}

        <button
          type="button"
          className="accordion-toggle"
          aria-expanded={cloudDrawerOpen}
          aria-controls={cloudPanelId}
          onClick={() => setCloudDrawerOpen((prev) => !prev)}
        >
          <span>{cloudDrawerOpen ? t.backupCloudToggleClose : t.backupCloudToggleOpen}</span>
          <span className={`accordion-chevron ${cloudDrawerOpen ? 'open' : ''}`}>
            <ChevronDownIcon size={16} />
          </span>
        </button>

        {cloudDrawerOpen && (
          <div id={cloudPanelId} className="backup-cloud-links">
            <div className="backup-cloud-grid">
              <a
                href="https://drive.google.com/drive/my-drive"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-surface backup-cloud-btn"
              >
                <ExternalLinkIcon size={13} />
                <span>{t.backupOpenGDrive}</span>
              </a>
              <a
                href="https://www.dropbox.com/home"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-surface backup-cloud-btn"
              >
                <ExternalLinkIcon size={13} />
                <span>{t.backupOpenDropbox}</span>
              </a>
              <a
                href="https://www.icloud.com/iclouddrive/"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-surface backup-cloud-btn"
              >
                <ExternalLinkIcon size={13} />
                <span>{t.backupOpenICloud}</span>
              </a>
              <a
                href="https://support.samsungcloud.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-surface backup-cloud-btn"
              >
                <ExternalLinkIcon size={13} />
                <span>{t.backupOpenSamsungCloud}</span>
              </a>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
