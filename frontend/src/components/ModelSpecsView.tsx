import { useMemo } from 'react';
import { AlertTriangle, CheckCircle2, Clock, Cpu, Database, HardDrive, Layers } from 'lucide-react';
import { DISTILBERT_EVAL, TEAM_MODEL_REGISTRY } from '../data/modelSpecs';
import type { ModelInfo } from '../types/sentiment';
import { EChartsBudgetRadialChart } from './evilcharts/blocks/budget-echarts-radial-chart';
import { EChartsMarketSharePieChart } from './evilcharts/blocks/market-share-echarts-pie-chart';
import {
  buildConfusionMatrixPie,
  buildVerifiedEvalBudgets,
} from './evilcharts/sentimentChartData';

function pct(value: number): string {
  return `${(value * 100).toFixed(2)}%`;
}

interface ModelSpecsViewProps {
  backendModels?: ModelInfo[];
}

export function ModelSpecsView({ backendModels = [] }: ModelSpecsViewProps) {
  const { confusionMatrix, dataset, hardware, epochs } = DISTILBERT_EVAL;
  const backendById = new Map(backendModels.map((item) => [item.id, item]));

  const evalBudgets = useMemo(() => buildVerifiedEvalBudgets(DISTILBERT_EVAL), []);
  const confusionPie = useMemo(() => buildConfusionMatrixPie(DISTILBERT_EVAL), []);

  return (
    <div className="specs-layout">
      <section className="panel specs-hero-panel" aria-labelledby="specs-heading">
        <div className="specs-header">
          <div>
            <h1 id="specs-heading" className="workspace-title">
              DistilBERT Evaluation &amp; Model Registry
            </h1>
            <p className="workspace-subtitle">
              Verified offline benchmark metrics from{' '}
              <code>results/metrics/distilbert_metrics.json</code> evaluated on the shared{' '}
              {dataset.test.toLocaleString()}-review IMDB test split.
            </p>
          </div>
          <div className="specs-pill-row">
            <span className="spec-tag">
              <Database size={13} strokeWidth={1.75} aria-hidden="true" />
              IMDB 50k Cleaned Split
            </span>
            <span className="spec-tag">
              <HardDrive size={13} strokeWidth={1.75} aria-hidden="true" />
              {DISTILBERT_EVAL.exportSizeMb} MB local export
            </span>
          </div>
        </div>

        {/* Verified Benchmark Metrics rendered with EvilCharts Budget Radial Gauges */}
        <div className="specs-eval-gauges" aria-label="Verified test metrics">
          <EChartsBudgetRadialChart
            items={evalBudgets}
            gaugeSize={88}
            barSize={9}
            showBreakdown={false}
          />
          <div className="specs-eval-foot mono">
            <span>
              Avg GPU Latency: <strong style={{ color: 'var(--text-primary)' }}>{hardware.avgInferenceMs.toFixed(2)} ms</strong>
            </span>
            <span>
              Throughput: <strong style={{ color: 'var(--text-primary)' }}>{hardware.throughputPerSec.toFixed(1)} reviews/s</strong>
            </span>
            <span>
              Macro F1: <strong style={{ color: 'var(--accent-purple-ink)' }}>{pct(DISTILBERT_EVAL.testMetrics.macroF1)}</strong>
            </span>
          </div>
        </div>
      </section>

      <div className="specs-columns">
        <section className="panel" aria-labelledby="confusion-heading">
          <h2 id="confusion-heading" className="section-heading">
            Test Confusion Matrix
          </h2>
          <p className="section-caption">
            {confusionPie.total.toLocaleString()} held-out movie reviews scored at 128-token cutoff.
          </p>

          <div className="matrix-grid" role="table" aria-label="Confusion matrix">
            <div className="matrix-corner" role="columnheader">
              Actual / Pred
            </div>
            <div className="matrix-col-head" role="columnheader">
              Pred Negative
            </div>
            <div className="matrix-col-head" role="columnheader">
              Pred Positive
            </div>

            <div className="matrix-row-head" role="rowheader">
              Actual Negative
            </div>
            <div className="matrix-cell matrix-cell--correct" role="cell">
              <span className="matrix-num">{confusionMatrix.tn.toLocaleString()}</span>
              <span className="matrix-tag">True Negative</span>
            </div>
            <div className="matrix-cell matrix-cell--error" role="cell">
              <span className="matrix-num">{confusionMatrix.fp.toLocaleString()}</span>
              <span className="matrix-tag">False Positive</span>
            </div>

            <div className="matrix-row-head" role="rowheader">
              Actual Positive
            </div>
            <div className="matrix-cell matrix-cell--error" role="cell">
              <span className="matrix-num">{confusionMatrix.fn.toLocaleString()}</span>
              <span className="matrix-tag">False Negative</span>
            </div>
            <div className="matrix-cell matrix-cell--correct" role="cell">
              <span className="matrix-num">{confusionMatrix.tp.toLocaleString()}</span>
              <span className="matrix-tag">True Positive</span>
            </div>
          </div>

          {/* EvilCharts Market Share Pie Chart for Verified Test Outcome Breakdown */}
          <div className="specs-confusion-pie">
            <EChartsMarketSharePieChart
              slices={confusionPie.slices}
              centerValue={confusionPie.total.toLocaleString()}
              centerLabel="Test reviews"
              centerAccent="purple"
              layout="stacked"
              legendColumns={2}
            />
          </div>

          <div className="epochs-block">
            <h3 className="subsection-heading">Training Progression (3 Epochs)</h3>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Epoch</th>
                    <th scope="col">Train Acc</th>
                    <th scope="col">Val Acc</th>
                    <th scope="col">Val F1</th>
                    <th scope="col">Val Loss</th>
                  </tr>
                </thead>
                <tbody>
                  {epochs.map((ep) => (
                    <tr key={ep.epoch}>
                      <td className="mono">Epoch {ep.epoch}</td>
                      <td className="mono">{pct(ep.trainAccuracy)}</td>
                      <td className="mono">{pct(ep.valAccuracy)}</td>
                      <td className="mono">{pct(ep.valF1)}</td>
                      <td className="mono">{ep.valLoss.toFixed(3)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section className="panel" aria-labelledby="registry-heading">
          <div className="registry-head">
            <div>
              <h2 id="registry-heading" className="section-heading">
                Team Model Registry
              </h2>
              <p className="section-caption">
                Registered checkpoints in <code>config/models_registry.json</code>. Only exported
                local checkpoints run inference.
              </p>
            </div>
          </div>

          <ul className="registry-list" role="list">
            {TEAM_MODEL_REGISTRY.map((model) => {
              const live = backendById.get(model.id);
              const isReady = live ? live.enabled && live.available : model.status === 'active';
              const isUnavailable = live ? live.enabled && !live.available : false;
              return (
                <li
                  key={model.id}
                  className={`registry-item${isReady ? ' is-active' : ''}`}
                >
                  <div className="registry-main">
                    <div className="registry-name-row">
                      <span className="registry-name">{model.displayName}</span>
                      <span className="registry-owner">{model.owner}</span>
                    </div>
                    <span className="registry-checkpoint">{model.baseCheckpoint}</span>
                  </div>

                  {isReady ? (
                    <span className="registry-status registry-status--active">
                      <CheckCircle2 size={13} strokeWidth={2} aria-hidden="true" />
                      <span>{live?.loaded ? 'Loaded locally' : 'Active locally'}</span>
                    </span>
                  ) : isUnavailable ? (
                    <span
                      className="registry-status registry-status--planned"
                      title={live?.error ?? 'Local checkpoint has not been exported yet.'}
                    >
                      <AlertTriangle size={12} strokeWidth={1.8} aria-hidden="true" />
                      <span>Checkpoint missing</span>
                    </span>
                  ) : (
                    <span className="registry-status registry-status--planned">
                      <Clock size={12} strokeWidth={1.8} aria-hidden="true" />
                      <span>Pending export</span>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>

          <dl className="runtime-footnotes">
            <div>
              <dt>
                <Cpu size={13} strokeWidth={1.75} aria-hidden="true" />
                Training hardware
              </dt>
              <dd>
                {hardware.gpu} · {hardware.precision}
              </dd>
            </div>
            <div>
              <dt>
                <Layers size={13} strokeWidth={1.75} aria-hidden="true" />
                Split counts
              </dt>
              <dd>
                {dataset.train.toLocaleString()} train / {dataset.validation.toLocaleString()} val /{' '}
                {dataset.test.toLocaleString()} test
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
}
