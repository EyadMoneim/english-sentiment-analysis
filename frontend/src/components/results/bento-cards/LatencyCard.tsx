import { Cpu } from 'lucide-react';
import type { PredictResponse } from '../../../types/sentiment';

interface LatencyCardProps {
  prediction: PredictResponse;
}

export function LatencyCard({ prediction }: LatencyCardProps) {
  const isCached = prediction.model_load_time_ms === 0;
  const loadDisplay = isCached ? 'Cached (0.0 ms)' : `${prediction.model_load_time_ms.toFixed(1)} ms`;

  return (
    <div className="bento-card">
      <div className="bento-card__top">
        <span className="bento-card__label">Inference Telemetry</span>
        <span className="tag-pill">
          <Cpu size={11} strokeWidth={1.9} aria-hidden="true" />
          <span>{prediction.device.toUpperCase()}</span>
        </span>
      </div>

      <div>
        <div className="kpi-hero">
          {prediction.inference_time_ms.toFixed(2)}
          <span className="kpi-hero__unit">ms</span>
        </div>
        <div className="verdict-kpi__sub">Backend forward-pass latency</div>
      </div>

      <dl className="meta-kv-list">
        <div className="meta-kv">
          <dt>Model load</dt>
          <dd>{loadDisplay}</dd>
        </div>
        <div className="meta-kv">
          <dt>Execution</dt>
          <dd>{isCached ? 'Warm cache' : 'Cold load'}</dd>
        </div>
        <div className="meta-kv">
          <dt>Compute device</dt>
          <dd>{prediction.device.toUpperCase()}</dd>
        </div>
      </dl>
    </div>
  );
}
