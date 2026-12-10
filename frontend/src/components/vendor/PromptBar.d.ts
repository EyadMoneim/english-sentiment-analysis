import type { ReactNode } from 'react';

export interface PromptBarSource {
  key: string;
  name: string;
  description?: string;
  icon?: ReactNode | unknown;
  attach?: boolean;
}

export interface PromptBarCommand {
  key: string;
  name: string;
  description?: string;
}

export interface PromptBarModel {
  key: string;
  name: string;
  tag?: string;
  description?: string;
  disabled?: boolean;
}

export interface PromptBarSendMeta {
  attachments: string[];
  model?: PromptBarModel;
  effort: string;
}

export interface PromptBarProps {
  placeholder?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  sources?: PromptBarSource[];
  commands?: PromptBarCommand[];
  models?: PromptBarModel[];
  defaultModel?: string;
  onModelChange?: (model: PromptBarModel) => void;
  efforts?: string[];
  defaultEffort?: string;
  onEffortChange?: (effort: string) => void;
  effortEnds?: [string, string];
  effortNote?: string;
  busy?: boolean;
  disableSend?: boolean;
  statusSlot?: ReactNode;
  onSend?: (text: string, meta: PromptBarSendMeta) => boolean | void;
  onStop?: () => void;
  onAttach?: () => Promise<string | string[] | null> | string | string[] | null;
  onDictate?: () => Promise<string | null> | string | null;
  background?: string;
  color?: string;
  menuBackground?: string;
  sparkColor?: string;
  sparkBoost?: number;
  width?: number;
  radius?: number;
  maxRows?: number;
  morphDuration?: number;
  squash?: number;
  tilt?: number;
  pressScale?: number;
  className?: string;
}

declare const PromptBar: (props: PromptBarProps) => JSX.Element;
export default PromptBar;
