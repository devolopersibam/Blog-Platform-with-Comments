import React, { useState } from 'react';
import { Download, Smartphone, Share, X } from 'lucide-react';
import { usePwaInstall } from '../../context/PwaInstallContext';

interface PwaInstallCardProps {
  variant?: 'banner' | 'section';
  onInstalled?: () => void;
}

/**
 * Renders a PWA install option on Dashboard and Profile pages.
 * Automatically hides itself when running in PWA standalone mode or after installation.
 */
export const PwaInstallCard: React.FC<PwaInstallCardProps> = ({
  variant = 'section',
  onInstalled,
}) => {
  const { isStandalone, isInstalled, canPromptInstall, isIos, promptInstall } = usePwaInstall();
  const [installing, setInstalling] = useState(false);
  const [showManualSteps, setShowManualSteps] = useState(false);

  // Hide completely in PWA app mode or once installed
  if (isStandalone || isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    if (canPromptInstall) {
      setInstalling(true);
      const outcome = await promptInstall();
      setInstalling(false);
      if (outcome === 'accepted') {
        onInstalled?.();
      }
      return;
    }
    setShowManualSteps((prev) => !prev);
  };

  if (variant === 'banner') {
    return (
      <div className="bg-white/90 border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <img
              src="/app-logo.png"
              alt="Journal app icon"
              className="w-11 h-11 rounded-xl object-cover shadow-sm shrink-0"
            />
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Install Journal App</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Add Journal to your home screen or desktop for faster access and a distraction-free app window.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleInstallClick}
            disabled={installing}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-slate-900 text-white text-xs font-medium hover:bg-black transition-colors shadow-sm disabled:opacity-50 shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {installing ? 'Installing...' : 'Install App'}
          </button>
        </div>

        {showManualSteps && (
          <div className="flex items-start justify-between gap-3 pt-2.5 border-t border-slate-100 text-xs text-slate-600">
            <p className="leading-relaxed">
              {isIos ? (
                <>
                  In Safari, tap the <Share className="w-3.5 h-3.5 inline mx-0.5 -mt-0.5 text-slate-700" />{' '}
                  <strong className="font-semibold text-slate-800">Share</strong> button, then choose{' '}
                  <strong className="font-semibold text-slate-800">Add to Home Screen</strong>.
                </>
              ) : (
                <>
                  Open your browser&apos;s address bar or menu and select{' '}
                  <strong className="font-semibold text-slate-800">Install Journal</strong> /{' '}
                  <strong className="font-semibold text-slate-800">Add to Home Screen</strong>.
                </>
              )}
            </p>
            <button
              type="button"
              onClick={() => setShowManualSteps(false)}
              aria-label="Dismiss install instructions"
              className="p-1 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="bg-white/80 backdrop-blur-md rounded-3xl border border-slate-200/70 shadow-sm p-6 sm:p-8 space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <img
            src="/app-logo.png"
            alt="Journal app icon"
            className="w-12 h-12 rounded-2xl object-cover shadow-sm shrink-0"
          />
          <div>
            <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-slate-500" />
              Install Journal App
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Install this web app on your device for one-tap launch and a standalone reading &amp; writing experience.
            </p>
          </div>
        </div>
      </div>

      {showManualSteps && (
        <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-4 py-3 text-xs text-slate-600 leading-relaxed flex items-start justify-between gap-3">
          <p>
            {isIos ? (
              <>
                In Safari, tap <Share className="w-3.5 h-3.5 inline mx-0.5 -mt-0.5 text-slate-700" />{' '}
                <strong className="font-semibold text-slate-800">Share</strong> and select{' '}
                <strong className="font-semibold text-slate-800">Add to Home Screen</strong>.
              </>
            ) : (
              <>
                Click the <strong className="font-semibold text-slate-800">Install</strong> icon in your browser&apos;s address bar, or open the browser menu and select{' '}
                <strong className="font-semibold text-slate-800">Install Journal</strong>.
              </>
            )}
          </p>
          <button
            type="button"
            onClick={() => setShowManualSteps(false)}
            aria-label="Close install instructions"
            className="p-1 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleInstallClick}
          disabled={installing}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-slate-900 text-white text-sm font-medium hover:bg-black transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          {installing ? 'Installing...' : 'Install App'}
        </button>
      </div>
    </div>
  );
};
