import { useEffect, useRef } from 'react';

export default function BannerAd() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cleanup: (() => void) | undefined;

    (async () => {
      const { TossAds } = await import('@apps-in-toss/web-bridge');
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if ((TossAds as any).initialize?.isSupported?.() !== true) return;
      TossAds.initialize({});
      if (containerRef.current) {
        cleanup = TossAds.attachBanner('mart-sale-banner', containerRef.current)?.destroy;
      }
    })();

    return () => cleanup?.();
  }, []);

  return <div ref={containerRef} className="w-full" />;
}
