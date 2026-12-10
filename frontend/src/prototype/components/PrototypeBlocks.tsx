/**
 * Re-exports the promoted production visualization blocks so the isolated
 * Phase 1 prototype stays synchronized with zero duplicated chart code.
 */
export {
  ProbabilityMonolith,
  TokenBlockMatrix,
  TokenStripMatrix,
  TelemetryPulseScale,
  ConfidenceComparisonViz,
  LatencyComparisonViz,
  ModelLoadComparisonViz,
  TokenComparisonViz,
  type ComparisonMetricRow,
} from '../../components/visuals/StudioCharts';
