import { useEffect, useRef } from 'react';

export default function BannerAd() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cleanup: (() => void) | undefined;

    (async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { TossAds } = await import('@apps-in-toss/web-framework') as any;
      if (TossAds?.isSupported?.() !== true) return;
      await TossAds.initialize();
      if (containerRef.current) {
        TossAds.attachBanner(containerRef.current);
        cleanup = () => TossAds.detachBanner?.();
      }
    })();

    return () => cleanup?.();
  }, []);

  return <div ref={containerRef} className="w-full" />;
}
