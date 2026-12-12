import React from 'react';
import { profile } from '../../config/profile';
import type { VfsPath } from '@/shell/vfs';

interface PromptLineProps {
  cwd: VfsPath;
  command: string;
  status?: 'ok' | 'error' | 'interrupted';
}

function renderCommandTokens(command: string) {
  const parts = command.split(/(\s+)/);
  return parts.map((part, idx) => {
    if (part.startsWith('-')) {
      return (
        <span key={idx} className="prompt-cmd-flag">
          {part}
        </span>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const PromptLine: React.FC<PromptLineProps> = ({ cwd, command, status = 'ok' }) => {
  return (
    <div className="prompt-line">
      <span className="prompt-user">
        {profile.handle}@{profile.host}
      </span>
      <span className="prompt-sep">:</span>
      <span className="prompt-cwd">{cwd}</span>
      <span className="prompt-sigil">$</span>
      <span className="prompt-cmd">{renderCommandTokens(command)}</span>
      {status === 'error' && <span className="prompt-status-err">exit 1</span>}
      {status === 'interrupted' && <span className="prompt-status-err">^C</span>}
    </div>
  );
};
