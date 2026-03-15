import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { Check } from 'lucide-react';

interface Props {
  msg: string;
  amount: number;
}

export default function PointToast({ msg, amount }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    gsap.fromTo(ref.current,
      { y: 50, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.4, ease: 'back.out(1.5)' }
    );
  }, []);

  return (
    <div
      ref={ref}
      className="fixed bottom-28 left-1/2 -translate-x-1/2 w-11/12 max-w-sm bg-gray-900 text-white p-4 rounded-2xl shadow-2xl flex items-center justify-between z-50"
    >
      <div className="flex items-center gap-3">
        <div className="bg-green-500 rounded-full p-1">
          <Check className="text-white w-5 h-5" />
        </div>
        <span className="font-bold text-lg">{msg}</span>
      </div>
      {amount > 0 && <span className="text-yellow-400 font-black text-xl">+{amount}P</span>}
    </div>
  );
}
