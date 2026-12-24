import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Globe, Link2, Lock } from 'lucide-react';
import { PostVisibility } from '../../types';

interface VisibilityDropdownProps {
  value: PostVisibility;
  onChange: (next: PostVisibility) => void;
  disabled?: boolean;
}

const VISIBILITY_OPTIONS: Array<{
  id: PostVisibility;
  label: string;
  description: string;
  icon: typeof Globe;
}> = [
  {
    id: 'public',
    label: 'Public',
    description: 'Visible to everyone',
    icon: Globe,
  },
  {
    id: 'unlisted',
    label: 'Unlisted',
    description: 'Anyone with the link',
    icon: Link2,
  },
  {
    id: 'private',
    label: 'Private',
    description: 'Only visible to you',
    icon: Lock,
  },
];

export const VisibilityDropdown: React.FC<VisibilityDropdownProps> = ({
  value,
  onChange,
  disabled = false,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const currentOption =
    VISIBILITY_OPTIONS.find((opt) => opt.id === value) || VISIBILITY_OPTIONS[0];
  const CurrentIcon = currentOption.icon;

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative inline-block text-left">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Article visibility: ${currentOption.label}`}
        className="inline-flex items-center gap-2 h-8 px-3 rounded-lg bg-white border border-slate-200/80 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-slate-900/10 disabled:opacity-50 cursor-pointer"
      >
        <CurrentIcon className="w-4 h-4 text-slate-500 shrink-0" strokeWidth={1.5} />
        <span>{currentOption.label}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
          strokeWidth={1.5}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Article visibility options"
          className="absolute right-0 mt-1.5 w-56 rounded-xl bg-white border border-slate-200/80 shadow-lg p-1.5 z-30"
        >
          {VISIBILITY_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const selected = opt.id === value;
            return (
              <button
                key={opt.id}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => {
                  setOpen(false);
                  if (opt.id !== value) {
                    onChange(opt.id);
                  }
                }}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition-colors duration-150 cursor-pointer ${
                  selected
                    ? 'bg-slate-100/90 text-slate-900'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${selected ? 'text-slate-800' : 'text-slate-400'}`}
                  strokeWidth={1.5}
                />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-medium leading-tight">{opt.label}</div>
                  <div className="text-[11px] text-slate-500 leading-tight mt-0.5">
                    {opt.description}
                  </div>
                </div>
                {selected && (
                  <Check className="w-4 h-4 text-slate-700 shrink-0" strokeWidth={1.5} />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
