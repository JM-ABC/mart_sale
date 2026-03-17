import { useEffect, useRef } from 'react';

export default function BannerAd() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cleanup: (() => void) | undefined;

    (async () => {
      const { TossAds } = await import('@apps-in-toss/web-framework');
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if ((TossAds as any).isSupported?.() !== true) return;
      await TossAds.initialize();
      if (containerRef.current) {
        TossAds.attachBanner(containerRef.current);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        cleanup = () => (TossAds as any).detachBanner?.();
      }
    })();

    return () => cleanup?.();
  }, []);

  return <div ref={containerRef} className="w-full" />;
}
