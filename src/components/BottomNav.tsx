import { useNavigate, useLocation } from 'react-router-dom';
import { Home, PlusSquare, User } from 'lucide-react';

export default function BottomNav() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  return (
    <nav className="fixed bottom-0 w-full max-w-md bg-white border-t border-gray-200 px-6 py-4 z-40 flex justify-between items-center">
      <button
        onClick={() => navigate('/feed')}
        className={`flex flex-col items-center gap-1 ${pathname === '/feed' ? 'text-gray-900' : 'text-gray-400'}`}
      >
        <Home className="w-7 h-7" strokeWidth={2.5} />
        <span className="text-sm font-bold">동네세일</span>
      </button>

      <button
        onClick={() => navigate('/report')}
        className="flex flex-col items-center justify-center transform -translate-y-6"
      >
        <div className="bg-orange-600 text-white p-4 rounded-full shadow-lg shadow-orange-200 active:scale-90 transition-transform">
          <PlusSquare className="w-8 h-8" strokeWidth={2.5} />
        </div>
        <span className="text-orange-700 font-black mt-1 text-sm">제보하기</span>
      </button>

      <button
        onClick={() => navigate('/settings')}
        className={`flex flex-col items-center gap-1 ${pathname === '/settings' ? 'text-gray-900' : 'text-gray-400'}`}
      >
        <User className="w-7 h-7" strokeWidth={2} />
        <span className="text-sm font-bold">설정</span>
      </button>
    </nav>
  );
}
