import { useState } from 'react';
import { BarChart3, PencilLine, Plus } from 'lucide-react';

interface ExcerptActionsCardProps {
  reviewText: string;
  timestamp: string;
  isSelectedForCompare: boolean;
  onToggleCompare: () => void;
  onEditAndRerun: () => void;
  onNewAnalysis: () => void;
}

export function ExcerptActionsCard({
  reviewText,
  timestamp,
  isSelectedForCompare,
  onToggleCompare,
  onEditAndRerun,
  onNewAnalysis,
}: ExcerptActionsCardProps) {
  const [expanded, setExpanded] = useState(false);
  const needsToggle = reviewText.length > 220;

  return (
    <div className="bento-card">
      <div className="bento-card__top">
        <span className="bento-card__label">Analyzed Review Excerpt</span>
        <span className="mono" style={{ fontSize: '11.5px', color: 'var(--text-tertiary)' }}>
          {timestamp}
        </span>
      </div>

      <p className={`excerpt-text${!expanded && needsToggle ? ' excerpt-text--clamped' : ''}`}>
        {reviewText}
      </p>

      {needsToggle ? (
        <button
          type="button"
          className="excerpt-toggle"
          onClick={() => setExpanded((prev) => !prev)}
        >
          {expanded ? 'Show less' : 'Expand full review'}
        </button>
      ) : null}

      <div className="excerpt-actions">
        <button type="button" className="studio-btn studio-btn--subtle" onClick={onEditAndRerun}>
          <PencilLine size={13} strokeWidth={1.9} aria-hidden="true" />
          <span>Edit &amp; Re-run</span>
        </button>

        <button
          type="button"
          className={`studio-btn studio-btn--subtle${isSelectedForCompare ? ' studio-btn--primary' : ''}`}
          onClick={onToggleCompare}
        >
          <BarChart3 size={13} strokeWidth={1.9} aria-hidden="true" />
          <span>{isSelectedForCompare ? 'In Comparison' : 'Add to Compare'}</span>
        </button>

        <button type="button" className="studio-btn studio-btn--subtle" onClick={onNewAnalysis}>
          <Plus size={13} strokeWidth={2} aria-hidden="true" />
          <span>New Analysis</span>
        </button>
      </div>
    </div>
  );
}
