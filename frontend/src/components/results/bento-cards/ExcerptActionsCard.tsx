import { useState } from 'react';
import { BarChart3, PencilLine, Plus } from 'lucide-react';

interface ExcerptActionsCardProps {
  reviewText: string;
  timestamp: string;
  isSelectedForCompare: boolean;
  onToggleCompare: () => void;
  onEditAndRerun: () => void;
  onNewAnalysis: () => void;
  animate?: boolean;
  animationKey?: string | number;
}

export function ExcerptActionsCard({
  reviewText,
  timestamp,
  isSelectedForCompare,
  onToggleCompare,
  onEditAndRerun,
  onNewAnalysis,
  animate = true,
  animationKey,
}: ExcerptActionsCardProps) {
  const [expanded, setExpanded] = useState(false);
  const needsToggle = reviewText.length > 260;
  const wordCount = reviewText.trim() ? reviewText.trim().split(/\s+/).length : 0;

  return (
    <div className="bento-card">
      <div className="bento-card__top">
        <span className="studio-card-heading">Analyzed review</span>
        <div className="excerpt-meta mono">
          <span>{wordCount.toLocaleString()} words</span>
          <span aria-hidden="true">·</span>
          <span>{reviewText.length.toLocaleString()} chars</span>
          <span aria-hidden="true">·</span>
          <span>{timestamp}</span>
        </div>
      </div>

      <blockquote
        key={animationKey}
        className={`excerpt-quote${animate ? ' excerpt-quote--animate' : ''}`}
      >
        <p className={`excerpt-text${!expanded && needsToggle ? ' excerpt-text--clamped' : ''}`}>
          “{reviewText}”
        </p>
      </blockquote>

      {needsToggle ? (
        <button
          type="button"
          className="excerpt-toggle"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
        >
          {expanded ? 'Show less' : 'Read full review'}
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
