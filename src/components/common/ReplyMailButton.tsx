import React, { useEffect, useRef, useState } from 'react';
import { Mail, ExternalLink, Copy, ChevronDown } from 'lucide-react';

interface ReplyMailButtonProps {
  email: string;
  subject: string;
  body?: string;
  onCopied?: (message: string) => void;
}

export const ReplyMailButton: React.FC<ReplyMailButtonProps> = ({
  email,
  subject,
  body = '',
  onCopied,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const cleanEmail = email.trim();
  const mailtoUrl = `mailto:${cleanEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(cleanEmail)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  const handleCopy = async () => {
    const textToCopy = body.trim() ? `${cleanEmail}\n\n${body.trim()}` : cleanEmail;
    try {
      await navigator.clipboard.writeText(textToCopy);
      onCopied?.(
        body.trim()
          ? `Copied ${cleanEmail} and reply text`
          : `Copied ${cleanEmail}`
      );
    } catch {
      onCopied?.(`Email: ${cleanEmail}`);
    }
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-full transition-colors cursor-pointer"
      >
        <Mail className="w-3.5 h-3.5" strokeWidth={1.75} />
        <span>Reply Mail</span>
        <ChevronDown
          className={`w-3 h-3 text-slate-500 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-1.5 w-52 rounded-xl bg-white/95 backdrop-blur-xl border border-slate-200/80 shadow-lg p-1.5 z-30 origin-top-right journal-modal-enter"
        >
          <a
            href={gmailUrl}
            target="_blank"
            rel="noopener noreferrer"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center justify-between gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <span className="flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 text-slate-500" strokeWidth={1.5} />
              <span>Open in Gmail</span>
            </span>
            <ExternalLink className="w-3 h-3 text-slate-400" strokeWidth={1.5} />
          </a>

          <a
            href={mailtoUrl}
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <Mail className="w-3.5 h-3.5 text-slate-500" strokeWidth={1.5} />
            <span>Open Mail App</span>
          </a>

          <button
            type="button"
            role="menuitem"
            onClick={handleCopy}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors text-left cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5 text-slate-500" strokeWidth={1.5} />
            <span>{body.trim() ? 'Copy Email & Reply' : 'Copy Email'}</span>
          </button>
        </div>
      )}
    </div>
  );
};
