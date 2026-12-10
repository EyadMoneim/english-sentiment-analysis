import { useEffect } from 'react';
import { X } from 'lucide-react';
import type { ModelInfo } from '../types/sentiment';
import { ModelSpecsView } from './ModelSpecsView';

interface ModelSpecsModalProps {
  isOpen: boolean;
  onClose: () => void;
  backendModels?: ModelInfo[];
}

export function ModelSpecsModal({ isOpen, onClose, backendModels = [] }: ModelSpecsModalProps) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="model-specs-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="modal-panel">
        <div className="modal-header">
          <h2 id="model-specs-modal-title" className="modal-title">
            Model Evaluation &amp; Team Registry
          </h2>
          <button
            type="button"
            className="chrome-btn chrome-btn--icon"
            onClick={onClose}
            aria-label="Close model specifications"
          >
            <X size={15} strokeWidth={1.9} aria-hidden="true" />
          </button>
        </div>

        <div className="modal-body">
          <ModelSpecsView backendModels={backendModels} />
        </div>
      </div>
    </div>
  );
}
