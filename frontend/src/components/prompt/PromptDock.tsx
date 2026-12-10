import { useMemo, type CSSProperties } from 'react';
import { AlertCircle, AlertTriangle } from 'lucide-react';
import PromptBar, { type PromptBarModel } from '../vendor/PromptBar';
import { TEAM_MODEL_REGISTRY } from '../../data/modelSpecs';
import type { ThemeMode } from '../../hooks/useTheme';
import {
  MAX_REVIEW_CHARS,
  VISUAL_EFFORT_CONFIG,
  VISUAL_EFFORT_FROM_LABEL,
  VISUAL_EFFORT_LABELS,
  type HealthResponse,
  type ModelInfo,
  type VisualEffort,
  type VisualEffortLabel,
} from '../../types/sentiment';

const EFFORT_OPTIONS: VisualEffortLabel[] = ['Low', 'High', 'Extra Max'];
const DEFAULT_MAX_TOKENS = 128;

interface PromptDockProps {
  value: string;
  onChange: (value: string) => void;
  selectedModelId: string;
  onSelectModel: (modelId: string) => void;
  visualEffort: VisualEffort;
  onChangeVisualEffort: (effort: VisualEffort) => void;
  onSubmit: (text: string) => boolean;
  isSqueezing: boolean;
  isBusy: boolean;
  onCancel?: () => void;
  errorMessage: string | null;
  health: HealthResponse | null;
  backendModels: ModelInfo[];
  healthError: string | null;
  onRetryHealth: () => void;
  theme: ThemeMode;
  sticky?: boolean;
}

function estimateTokens(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  const words = trimmed.split(/\s+/).length;
  return Math.max(1, Math.round(words * 1.3));
}

export function PromptDock({
  value,
  onChange,
  selectedModelId,
  onSelectModel,
  visualEffort,
  onChangeVisualEffort,
  onSubmit,
  isSqueezing,
  isBusy,
  onCancel,
  errorMessage,
  health,
  backendModels,
  healthError,
  onRetryHealth,
  theme,
  sticky = false,
}: PromptDockProps) {
  const charCount = value.length;
  const estTokens = useMemo(() => estimateTokens(value), [value]);
  const isOverCharLimit = charCount > MAX_REVIEW_CHARS;

  const selectedBackendModel = useMemo(
    () => backendModels.find((m) => m.id === selectedModelId) ?? null,
    [backendModels, selectedModelId],
  );
  const selectedRegistryModel = useMemo(
    () => TEAM_MODEL_REGISTRY.find((m) => m.id === selectedModelId) ?? null,
    [selectedModelId],
  );
  const selectedModelName =
    selectedBackendModel?.display_name ?? selectedRegistryModel?.displayName ?? 'Model';
  const maxTokens = selectedBackendModel?.max_length ?? DEFAULT_MAX_TOKENS;
  const isLikelyTruncated = estTokens > maxTokens;

  const models = useMemo<PromptBarModel[]>(() => {
    const deviceTag = health?.device ? health.device.toUpperCase() : 'Local';

    if (backendModels.length > 0) {
      // Surface enabled local models (DistilBERT, RoBERTa-base) first, preserving registry order within each group.
      const ordered = [...backendModels].sort((a, b) => {
        if (a.enabled !== b.enabled) return a.enabled ? -1 : 1;
        return 0;
      });
      return ordered.map((entry) => {
        const isExecutable = Boolean(entry.enabled && entry.available && !healthError);
        const tag = isExecutable
          ? deviceTag
          : entry.enabled
            ? 'Unavailable'
            : 'Pending export';
        return {
          key: entry.id,
          name: entry.display_name,
          description: entry.owner,
          tag,
          disabled: !isExecutable,
        };
      });
    }

    const activeId = health?.default_model_id ?? 'distilbert';
    const defaultAvailable = health ? health.model_available : false;

    return TEAM_MODEL_REGISTRY.map((entry) => {
      const isExecutable =
        Boolean(health && !healthError) &&
        entry.id === activeId &&
        entry.status === 'active' &&
        defaultAvailable;
      return {
        key: entry.id,
        name: entry.displayName,
        description: entry.owner,
        tag: isExecutable
          ? deviceTag
          : entry.id === activeId && health && !defaultAvailable
            ? 'Unavailable'
            : 'Pending export',
        disabled: !isExecutable,
      };
    });
  }, [backendModels, health, healthError]);

  const effortConfig = VISUAL_EFFORT_CONFIG[visualEffort];

  const barPalette =
    theme === 'dark'
      ? {
          background: '#141418',
          color: '#F4F4F6',
          menuBackground: '#1B1B21',
          sparkColor: '#8B5CF6',
        }
      : {
          background: '#FFFFFF',
          color: '#111114',
          menuBackground: '#FFFFFF',
          sparkColor: '#7C3AED',
        };

  const tokenMeterClass = isOverCharLimit
    ? 'prompt-token-meter prompt-token-meter--error'
    : isLikelyTruncated
      ? 'prompt-token-meter prompt-token-meter--warn'
      : 'prompt-token-meter';

  const tokenStatusSlot =
    charCount > 0 ? (
      <span
        className={tokenMeterClass}
        title={
          isOverCharLimit
            ? `Exceeds maximum ${MAX_REVIEW_CHARS.toLocaleString()} characters`
            : isLikelyTruncated
              ? `Estimated ~${estTokens} tokens — ${selectedModelName} truncates after ${maxTokens} tokens`
              : `${charCount.toLocaleString()} chars · ~${estTokens} / ${maxTokens} tokens`
        }
      >
        {isOverCharLimit
          ? `${charCount.toLocaleString()} / ${MAX_REVIEW_CHARS.toLocaleString()} chars`
          : `~${estTokens} / ${maxTokens} tok`}
      </span>
    ) : null;

  const degradedNotice =
    !errorMessage && health && (health.status !== 'ok' || !health.model_available)
      ? health.model_error || 'Local default model checkpoint is unavailable.'
      : null;

  const offlineNotice = !errorMessage && !degradedNotice ? healthError : null;

  const squeezeStyle = {
    '--squeeze-duration': `${effortConfig.squeezeMs}ms`,
  } as CSSProperties;

  return (
    <div className={`prompt-dock-wrap${sticky ? ' prompt-dock-wrap--sticky' : ''}`}>
      {errorMessage ? (
        <div className="inline-notice inline-notice--error" role="alert">
          <div className="inline-notice__body">
            <AlertCircle size={16} strokeWidth={1.9} className="inline-notice__icon" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
          {healthError ? (
            <div className="inline-notice__actions">
              <button type="button" className="notice-action-btn" onClick={onRetryHealth}>
                Retry
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {degradedNotice ? (
        <div className="inline-notice inline-notice--warn" role="status">
          <div className="inline-notice__body">
            <AlertTriangle size={16} strokeWidth={1.9} className="inline-notice__icon" aria-hidden="true" />
            <span>{degradedNotice}</span>
          </div>
          <div className="inline-notice__actions">
            <button type="button" className="notice-action-btn" onClick={onRetryHealth}>
              Refresh
            </button>
          </div>
        </div>
      ) : null}

      {offlineNotice ? (
        <div className="inline-notice inline-notice--error" role="status">
          <div className="inline-notice__body">
            <AlertCircle size={16} strokeWidth={1.9} className="inline-notice__icon" aria-hidden="true" />
            <span>{offlineNotice}</span>
          </div>
          <div className="inline-notice__actions">
            <button type="button" className="notice-action-btn" onClick={onRetryHealth}>
              Retry
            </button>
          </div>
        </div>
      ) : null}

      <div
        className={`prompt-dock-shell${isSqueezing ? ' prompt-dock-shell--squeezing' : ''}`}
        style={squeezeStyle}
      >
        <PromptBar
          className="studio-prompt-bar"
          placeholder="Paste or write an English movie review…"
          value={value}
          onValueChange={onChange}
          sources={[]}
          commands={[]}
          models={models}
          defaultModel={selectedModelId}
          onModelChange={(model) => {
            if (!model.disabled) {
              onSelectModel(model.key);
            }
          }}
          efforts={EFFORT_OPTIONS}
          defaultEffort={VISUAL_EFFORT_LABELS[visualEffort]}
          onEffortChange={(label) => {
            const mapped = VISUAL_EFFORT_FROM_LABEL[label as VisualEffortLabel];
            if (mapped) {
              onChangeVisualEffort(mapped);
            }
          }}
          effortEnds={['Minimal', 'Maximum']}
          effortNote="Frontend visual intensity only — does not affect local model inference."
          busy={isBusy}
          disableSend={isOverCharLimit}
          statusSlot={tokenStatusSlot}
          onSend={(submittedText) => onSubmit(submittedText)}
          onStop={onCancel}
          background={barPalette.background}
          color={barPalette.color}
          menuBackground={barPalette.menuBackground}
          sparkColor={barPalette.sparkColor}
          sparkBoost={effortConfig.sparkBoost}
          width={720}
          radius={24}
          maxRows={6}
        />
      </div>
    </div>
  );
}
