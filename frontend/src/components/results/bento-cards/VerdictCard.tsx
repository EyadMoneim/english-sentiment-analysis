import { useMemo, useState } from 'react';
import { Check, Copy, ThumbsDown, ThumbsUp } from 'lucide-react';
import type { PredictResponse } from '../../../types/sentiment';
import { AnimatedNumber } from '../../motion/AnimatedNumber';
import { EChartsRadialChart } from '../../evilcharts/charts/echarts-radial-chart';
import { buildVerdictConfidenceGauge } from '../../evilcharts/sentimentChartData';
import '../../evilcharts/evilcharts.css';

interface VerdictCardProps {
  prediction: PredictResponse;
  reviewText: string;
  animate?: boolean;
  animationKey?: string | number;
}

function getCertaintyBand(confidence: number): string {
  if (confidence >= 0.9) return 'Very high certainty';
  if (confidence >= 0.75) return 'High certainty';
  if (confidence >= 0.6) return 'Moderate certainty';
  return 'Borderline confidence';
}

export function VerdictCard({
  prediction,
  reviewText,
  animate = true,
  animationKey,
}: VerdictCardProps) {
  const [copied, setCopied] = useState(false);
  const isPositive = prediction.label === 'positive';
  const verdictLabel = isPositive ? 'Positive' : 'Negative';
  const { data: gaugeData, config: gaugeConfig, confidencePct } = useMemo(
    () => buildVerdictConfidenceGauge(prediction),
    [prediction],
  );
  const certaintyBand = getCertaintyBand(prediction.confidence);

  async function handleCopySummary() {
    const summary = [
      `Verdict: ${verdictLabel} (${confidencePct.toFixed(2)}% confidence)`,
      `Probabilities: Positive ${(prediction.probabilities.positive * 100).toFixed(2)}% | Negative ${(prediction.probabilities.negative * 100).toFixed(2)}%`,
      `Model: ${prediction.model_display_name} (${prediction.model_id}) on ${prediction.device.toUpperCase()}`,
      `Latency: ${prediction.inference_time_ms.toFixed(2)} ms | Tokens: ${prediction.token_count}/${prediction.max_length}${prediction.truncated ? ' (truncated)' : ''}`,
      `Review: "${reviewText.slice(0, 180)}${reviewText.length > 180 ? '…' : ''}"`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable in restricted contexts.
    }
  }

  return (
    <div className={`bento-card studio-verdict studio-verdict--${isPositive ? 'positive' : 'negative'}`}>
      <div className="bento-card__top">
        <span className="studio-card-heading">Sentiment verdict</span>
        <span className="studio-muted mono">
          Class {prediction.label_id} · {certaintyBand}
        </span>
      </div>

      <div key={animationKey} className="studio-verdict__body">
        <div
          className={`studio-verdict__identity${animate ? ' studio-verdict__identity--animate' : ''}`}
        >
          <span
            className={`studio-verdict__mark studio-verdict__mark--${
              isPositive ? 'positive' : 'negative'
            }${animate ? ' verdict-icon-tile--animate' : ''}`}
            aria-hidden="true"
          >
            {isPositive ? (
              <ThumbsUp size={26} strokeWidth={2} />
            ) : (
              <ThumbsDown size={26} strokeWidth={2} />
            )}
          </span>
          <div>
            <h2
              className={`studio-verdict__word studio-verdict__word--${
                isPositive ? 'positive' : 'negative'
              }`}
            >
              {verdictLabel}
            </h2>
            <p className="studio-verdict__sub">
              Local softmax classification on {prediction.model_display_name}
            </p>
          </div>
        </div>

        {/* EvilCharts Radial Confidence Gauge (0–100%, semantic Green/Red) */}
        <div
          className="ec-verdict-gauge"
          role="progressbar"
          aria-label="Prediction confidence"
          aria-valuenow={Number(confidencePct.toFixed(2))}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuetext={`${confidencePct.toFixed(2)}% confidence`}
        >
          <EChartsRadialChart
            key={animationKey}
            data={gaugeData}
            config={gaugeConfig}
            nameKey="key"
            max={100}
            innerRadius="72%"
            outerRadius="100%"
            className="h-full w-full"
          >
            <EChartsRadialChart.Tooltip />
            <EChartsRadialChart.RadialBar
              dataKey="value"
              barSize={10}
              cornerRadius={6}
              showBackground
            />
          </EChartsRadialChart>

          <div className="ec-verdict-gauge__center">
            <span className="ec-verdict-gauge__value">
              <AnimatedNumber
                value={confidencePct}
                format={(n) => `${n.toFixed(2)}%`}
                animate={animate}
                animationKey={animationKey}
                durationMs={700}
                delayMs={120}
              />
            </span>
            <span className="ec-verdict-gauge__label">Confidence</span>
          </div>
        </div>
      </div>

      <div className="verdict-footer">
        <span className="mono verdict-footer__meta">
          P(+) {(prediction.probabilities.positive * 100).toFixed(2)}% · P(−){' '}
          {(prediction.probabilities.negative * 100).toFixed(2)}%
        </span>
        <button
          type="button"
          className="studio-btn studio-btn--subtle"
          onClick={() => void handleCopySummary()}
        >
          {copied ? (
            <>
              <Check size={13} strokeWidth={2.2} aria-hidden="true" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy size={13} strokeWidth={1.9} aria-hidden="true" />
              <span>Copy summary</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
