import { FormEvent, useEffect, useState } from 'react';
import { API_BASE_URL, ApiRequestError, fetchHealth, predictSentiment } from './api/sentimentApi';
import type { HealthResponse, PredictResponse } from './types/sentiment';

const MAX_REVIEW_CHARS = 10_000;

const SAMPLE_REVIEWS = {
  positive:
    'An extraordinary film with brilliant acting, heartfelt writing, and unforgettable cinematography. Every scene felt purposeful and earned.',
  negative:
    'A painfully dull waste of two hours with wooden performances, clumsy pacing, and a completely broken plot that never went anywhere.',
} as const;

function formatPercent(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

export default function App() {
  const [reviewText, setReviewText] = useState('');
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [isLoadingHealth, setIsLoadingHealth] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [prediction, setPrediction] = useState<PredictResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadHealth() {
      setIsLoadingHealth(true);
      try {
        const snapshot = await fetchHealth(controller.signal);
        setHealth(snapshot);
        setHealthError(null);
      } catch (err) {
        if (controller.signal.aborted) {
          return;
        }
        setHealth(null);
        setHealthError(
          err instanceof Error ? err.message : 'Unable to reach the local backend service.',
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingHealth(false);
        }
      }
    }

    void loadHealth();
    return () => controller.abort();
  }, []);

  const charCount = reviewText.length;
  const isOverLimit = charCount > MAX_REVIEW_CHARS;
  const isEmpty = reviewText.trim().length === 0;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (isEmpty) {
      setErrorMessage('Please enter an English movie review before submitting.');
      return;
    }

    if (isOverLimit) {
      setErrorMessage(
        `Review exceeds the ${MAX_REVIEW_CHARS.toLocaleString()} character limit. Please shorten your review and try again.`,
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await predictSentiment(reviewText);
      setPrediction(result);
      setHealth((prev) =>
        prev
          ? {
              ...prev,
              status: 'ok',
              device: result.device,
              model_available: true,
              model_loaded: true,
              loaded_models: [result.model_id],
              model_error: null,
            }
          : prev,
      );
      setHealthError(null);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('An unexpected error occurred while requesting a prediction.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleClear() {
    setReviewText('');
    setPrediction(null);
    setErrorMessage(null);
  }

  function handleSampleFill(kind: keyof typeof SAMPLE_REVIEWS) {
    setReviewText(SAMPLE_REVIEWS[kind]);
    setErrorMessage(null);
  }

  let statusClass = 'status-pill';
  let statusText = 'Checking local backend...';
  if (!isLoadingHealth) {
    if (healthError) {
      statusClass = 'status-pill status-pill--offline';
      statusText = 'Backend unreachable';
    } else if (health && health.status === 'ok') {
      statusClass = 'status-pill status-pill--ok';
      statusText = health.model_loaded
        ? `DistilBERT loaded (${health.device.toUpperCase()})`
        : `DistilBERT ready · lazy (${health.device.toUpperCase()})`;
    } else {
      statusClass = 'status-pill status-pill--degraded';
      statusText = 'Model artifacts missing';
    }
  }

  return (
    <div className="page-shell">
      <header className="page-header">
        <div>
          <p className="eyebrow">Local Offline Inference</p>
          <h1>English Movie Review Sentiment</h1>
          <p className="subtitle">
            Classify one English movie review locally using Eyad&apos;s fine-tuned DistilBERT
            checkpoint.
          </p>
        </div>

        <div className={statusClass} aria-live="polite">
          <span className="status-dot" aria-hidden="true" />
          <span>{statusText}</span>
        </div>
      </header>

      <main>
        {healthError && (
          <div className="alert alert--error" role="alert">
            <span className="alert-title">Backend connection issue</span>
            {healthError}
          </div>
        )}

        {health && !health.model_available && health.model_error && (
          <div className="alert alert--warning" role="alert">
            <span className="alert-title">Local model unavailable</span>
            {health.model_error}
          </div>
        )}

        <section className="card" aria-labelledby="review-form-heading">
          <form onSubmit={handleSubmit} aria-busy={isSubmitting} noValidate>
            <div className="form-header">
              <label id="review-form-heading" className="field-label" htmlFor="review-input">
                Movie Review Text
              </label>

              <div className="sample-actions" aria-label="Sample reviews">
                <span className="sample-label">Try sample:</span>
                <button
                  type="button"
                  className="btn btn--chip"
                  onClick={() => handleSampleFill('positive')}
                  disabled={isSubmitting}
                >
                  Positive sample
                </button>
                <button
                  type="button"
                  className="btn btn--chip"
                  onClick={() => handleSampleFill('negative')}
                  disabled={isSubmitting}
                >
                  Negative sample
                </button>
              </div>
            </div>

            <textarea
              id="review-input"
              name="review"
              className={`review-textarea${isOverLimit ? ' review-textarea--overlimit' : ''}`}
              value={reviewText}
              onChange={(event) => {
                setReviewText(event.target.value);
                if (errorMessage) {
                  setErrorMessage(null);
                }
              }}
              placeholder="Paste or type an English movie review here..."
              rows={6}
              disabled={isSubmitting}
              aria-describedby="review-hint review-char-count"
              aria-invalid={isOverLimit || Boolean(errorMessage)}
            />

            <div className="field-meta">
              <span id="review-hint">
                Model evaluates up to 128 tokens locally (no network calls).
              </span>
              <span
                id="review-char-count"
                className={`char-count${isOverLimit ? ' char-count--overlimit' : ''}`}
              >
                {charCount.toLocaleString()} / {MAX_REVIEW_CHARS.toLocaleString()} characters
              </span>
            </div>

            <div className="action-row">
              <button
                type="submit"
                className="btn btn--primary"
                disabled={isSubmitting || isOverLimit}
              >
                {isSubmitting && <span className="spinner" aria-hidden="true" />}
                <span>{isSubmitting ? 'Analyzing review...' : 'Analyze Sentiment'}</span>
              </button>

              <button
                type="button"
                className="btn btn--secondary"
                onClick={handleClear}
                disabled={isSubmitting || (!reviewText && !prediction && !errorMessage)}
              >
                Clear
              </button>

              {isSubmitting && health && !health.model_loaded && (
                <span className="loading-note" aria-live="polite">
                  Loading local DistilBERT weights for the first prediction...
                </span>
              )}
            </div>

            {errorMessage && (
              <div className="alert alert--error" role="alert">
                <span className="alert-title">Prediction error</span>
                {errorMessage}
              </div>
            )}
          </form>
        </section>

        <section
          className="result-region"
          aria-live="polite"
          aria-busy={isSubmitting}
          aria-label="Prediction result"
        >
          {prediction && (
            <div className="card">
              <div className="result-header">
                <div>
                  <p className="result-heading">Predicted Sentiment</p>
                  <span className={`sentiment-badge sentiment-badge--${prediction.label}`}>
                    {prediction.label}
                  </span>
                </div>

                <div className="confidence-box">
                  <div className="confidence-value">{formatPercent(prediction.confidence)}</div>
                  <div className="confidence-label">Confidence</div>
                </div>
              </div>

              <div className="prob-section" aria-label="Class probabilities">
                <div className="prob-row">
                  <div className="prob-row-head">
                    <span>Positive</span>
                    <span>{formatPercent(prediction.probabilities.positive)}</span>
                  </div>
                  <div
                    className="prob-track"
                    role="progressbar"
                    aria-label="Positive sentiment probability"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(prediction.probabilities.positive * 100)}
                  >
                    <div
                      className="prob-fill prob-fill--positive"
                      style={{ width: `${(prediction.probabilities.positive * 100).toFixed(2)}%` }}
                    />
                  </div>
                </div>

                <div className="prob-row">
                  <div className="prob-row-head">
                    <span>Negative</span>
                    <span>{formatPercent(prediction.probabilities.negative)}</span>
                  </div>
                  <div
                    className="prob-track"
                    role="progressbar"
                    aria-label="Negative sentiment probability"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(prediction.probabilities.negative * 100)}
                  >
                    <div
                      className="prob-fill prob-fill--negative"
                      style={{ width: `${(prediction.probabilities.negative * 100).toFixed(2)}%` }}
                    />
                  </div>
                </div>
              </div>

              {prediction.truncated && (
                <div className="alert alert--warning" role="status">
                  <span className="alert-title">Review truncated to model limit</span>
                  This review exceeded {prediction.max_length} tokens, so only the first{' '}
                  {prediction.max_length} tokens were scored.
                </div>
              )}

              <dl className="metrics-grid">
                <div className="metric-item">
                  <dt>Inference Time</dt>
                  <dd>{prediction.inference_time_ms.toFixed(2)} ms</dd>
                </div>
                <div className="metric-item">
                  <dt>Model Load</dt>
                  <dd>
                    {prediction.model_load_time_ms > 0
                      ? `${prediction.model_load_time_ms.toFixed(2)} ms (cold)`
                      : 'Cached (0 ms)'}
                  </dd>
                </div>
                <div className="metric-item">
                  <dt>Device</dt>
                  <dd>{prediction.device.toUpperCase()}</dd>
                </div>
                <div className="metric-item">
                  <dt>Tokens Scored</dt>
                  <dd>
                    {prediction.token_count} / {prediction.max_length}
                  </dd>
                </div>
              </dl>
            </div>
          )}
        </section>
      </main>

      <footer className="page-footer">
        <span>Model: DistilBERT (local export)</span>
        <span>Backend: {API_BASE_URL}</span>
      </footer>
    </div>
  );
}
