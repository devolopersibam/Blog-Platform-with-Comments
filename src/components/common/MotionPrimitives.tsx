import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

interface RevealProps {
  children: React.ReactNode;
  delayMs?: number;
  className?: string;
  immediate?: boolean;
}

/**
 * Scroll-triggered or immediate entrance reveal using the unified editorial curve.
 * Only animates transform and opacity; collapses to a short fade under reduced motion.
 */
export const Reveal: React.FC<RevealProps> = ({
  children,
  delayMs = 0,
  className = '',
  immediate = false,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState<boolean>(immediate);

  useEffect(() => {
    if (immediate || visible) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -32px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [immediate, visible]);

  return (
    <div
      ref={ref}
      style={delayMs > 0 ? { transitionDelay: `${delayMs}ms`, animationDelay: `${delayMs}ms` } : undefined}
      className={`${
        immediate
          ? 'journal-reveal-immediate'
          : visible
            ? 'journal-reveal-visible'
            : 'journal-reveal-hidden'
      } ${className}`}
    >
      {children}
    </div>
  );
};

interface PageTransitionProps {
  children: React.ReactNode;
}

/**
 * Route-level entrance wrapper keyed by pathname so every page transition
 * shares one calm, consistent arrival curve.
 */
export const PageTransition: React.FC<PageTransitionProps> = ({ children }) => {
  const { pathname } = useLocation();
  return (
    <div key={pathname} className="journal-page-enter">
      {children}
    </div>
  );
};
