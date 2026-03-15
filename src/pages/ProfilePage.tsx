import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { useAuth } from '@/context/AuthContext';
import { useUser } from '@/hooks/useUser';
import BottomNav from '@/components/BottomNav';

export default function ProfilePage() {
  const { user } = useAuth();
  const { data: userData } = useUser(user?.id);
  const pointRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!userData || !pointRef.current) return;
    const obj = { val: 0 };
    gsap.to(obj, {
      val: userData.points,
      duration: 1.2,
      ease: 'power3.out',
      roundProps: 'val',
      onUpdate: () => {
        if (pointRef.current) pointRef.current.textContent = obj.val.toLocaleString();
      },
    });
  }, [userData?.points]);

  return (
    <div className="max-w-md mx-auto min-h-screen bg-gray-50 flex flex-col">
      <header className="bg-white px-5 pt-6 pb-4 border-b border-gray-200">
        <h1 className="text-2xl font-black text-gray-900">내 정보</h1>
      </header>

      <main className="flex-1 pb-28 p-5 space-y-4">
        <div className="bg-white rounded-3xl p-6 shadow-sm border-2 border-gray-100">
          <p className="text-gray-500 font-medium mb-1">현재 포인트</p>
          <div className="flex items-end gap-1">
            <span ref={pointRef} className="text-4xl font-black text-orange-600">0</span>
            <span className="text-orange-600 font-bold text-2xl mb-1">P</span>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 shadow-sm border-2 border-gray-100">
          <p className="text-gray-500 font-medium mb-1">동네</p>
          <p className="text-2xl font-black text-gray-900">{userData?.neighborhood ?? '-'}</p>
        </div>
      </main>

      <BottomNav />
    </div>
  );
}
