import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ChevronRight } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useSales } from '@/hooks/useSales';
import { useVerify } from '@/hooks/useVerify';
import { useUser } from '@/hooks/useUser';
import SaleCard from '@/components/SaleCard';
import BottomNav from '@/components/BottomNav';
import { PointToast } from '@toss/tds-mobile';

export default function FeedPage() {
  const { user } = useAuth();
  const { data: userData } = useUser(user?.id);
  const { data: sales = [], isLoading } = useSales(userData?.neighborhood);
  const { mutate: verify, toastInfo } = useVerify(user?.id);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isLoading && sales.length > 0 && listRef.current) {
      gsap.fromTo(
        listRef.current.children,
        { opacity: 0, y: 30, scale: 0.95 },
        { opacity: 1, y: 0, scale: 1, stagger: 0.1, duration: 0.6, ease: 'back.out(1.2)' }
      );
    }
  }, [isLoading, sales.length]);

  return (
    <div className="max-w-md mx-auto min-h-screen bg-gray-50 shadow-2xl flex flex-col">
      <main className="flex-1 pb-28 p-4">
        <div className="flex justify-between items-center mb-1 pt-2">
          <div className="flex items-center gap-1.5 text-gray-900">
            <h1 className="text-2xl font-black">{userData?.neighborhood ?? '우리동네'}</h1>
            <ChevronRight className="text-gray-400 w-6 h-6" />
          </div>
          <div className="bg-orange-50 px-4 py-2 rounded-full flex items-center gap-2 border border-orange-100">
            <span className="text-orange-800 font-bold text-sm">내 포인트</span>
            <span className="font-extrabold text-orange-600 text-2xl">
              {(userData?.points ?? 0).toLocaleString()}
            </span>
            <span className="text-orange-600 font-bold">P</span>
          </div>
        </div>
        <p className="text-gray-500 font-medium mb-4">우리동네 마감 세일, 놓치지 마세요!</p>
        {isLoading && (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-white rounded-3xl h-48 animate-pulse" />
            ))}
          </div>
        )}
        <div ref={listRef} className="space-y-4">
          {sales.map(sale => (
            <SaleCard
              key={sale.id}
              sale={sale}
              isSoldout={sale.status === 'soldout'}
              onVerify={(type) => verify({ saleId: sale.id, type })}
            />
          ))}
        </div>
        {!isLoading && sales.length === 0 && (
          <div className="text-center py-20 text-gray-400">
            <p className="text-lg font-bold">아직 세일 정보가 없어요</p>
            <p className="text-sm mt-1">첫 번째로 제보해보세요!</p>
          </div>
        )}
      </main>

      <PointToast
        open={!!toastInfo}
        text={toastInfo ? `${toastInfo.text}${toastInfo.amount > 0 ? ` +${toastInfo.amount}P` : ''}` : ''}
        onClose={() => {/* useVerify의 setTimeout이 처리 */}}
        duration={3500}
      />
      <BottomNav />
    </div>
  );
}
