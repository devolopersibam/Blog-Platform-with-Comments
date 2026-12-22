import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

/**
 * Displays a top warning banner whenever the device loses network connectivity.
 */
export const OfflineBanner: React.FC = () => {
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  useEffect(() => {
    const handleOffline = () => setIsOffline(true);
    const handleOnline = () => setIsOffline(false);

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);

    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  if (!isOffline) return null;

  return (
    <div
      role="status"
      aria-live="assertive"
      className="w-full bg-amber-50 text-amber-950 border-b border-amber-200/80 px-4 py-2 text-xs sm:text-sm"
    >
      <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 text-center">
        <WifiOff className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
        <p className="font-medium leading-snug">
          You are offline — cached articles remain readable and changes will sync when reconnected
        </p>
      </div>
    </div>
  );
};
