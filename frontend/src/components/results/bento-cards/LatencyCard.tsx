import { Cpu, Flame, Zap } from 'lucide-react';
import type { PredictResponse } from '../../../types/sentiment';
import { AnimatedNumber } from '../../motion/AnimatedNumber';
import { TelemetryPulseScale } from '../../visuals/StudioCharts';

interface LatencyCardProps {
  prediction: PredictResponse;
  animate?: boolean;
  animationKey?: string | number;
}

export function LatencyCard({ prediction, animate = true, animationKey }: LatencyCardProps) {
  const isCached = prediction.model_load_time_ms === 0;
  const deviceLabel = prediction.device.toUpperCase();

  return (
    <div className="bento-card studio-telemetry">
      <div className="bento-card__top">
        <span className="studio-card-heading">Inference telemetry</span>
        <span className="studio-device-inline mono">
          <Cpu size={12} strokeWidth={1.9} aria-hidden="true" />
          <span>{deviceLabel}</span>
        </span>
      </div>

      <div className="studio-telemetry__hero">
        <div>
          <div className="studio-big-num mono">
            <AnimatedNumber
              value={prediction.inference_time_ms}
              format={(n) => n.toFixed(2)}
              animate={animate}
              animationKey={animationKey}
              durationMs={640}
              delayMs={160}
            />
            <span className="studio-big-num__unit">ms</span>
          </div>
          <span className="studio-sub-caption">Forward-pass execution time</span>
        </div>

        <TelemetryPulseScale
          inferenceMs={prediction.inference_time_ms}
          animate={animate}
          animationKey={animationKey}
        />
      </div>

      <div className="studio-telemetry__split">
        <div className="studio-telemetry__cell">
          <span className="studio-kv-label">Model load time</span>
          <span className="studio-kv-val mono">
            {isCached ? (
              <span className="studio-state-tag studio-state-tag--warm">
                <Zap size={11} strokeWidth={2.2} aria-hidden="true" />
                <span>0.0 ms</span>
              </span>
            ) : (
              <span className="studio-state-tag studio-state-tag--cold">
                <Flame size={11} strokeWidth={2.2} aria-hidden="true" />
                <AnimatedNumber
                  value={prediction.model_load_time_ms}
                  format={(n) => `${n.toFixed(1)} ms`}
                  animate={animate}
                  animationKey={animationKey}
                  durationMs={620}
                  delayMs={240}
                />
              </span>
            )}
          </span>
        </div>

        <div className="studio-telemetry__cell">
          <span className="studio-kv-label">Execution state</span>
          <span className="studio-kv-val">
            {isCached ? 'Warm resident cache' : 'Cold weight load'}
          </span>
        </div>
      </div>
    </div>
  );
}
