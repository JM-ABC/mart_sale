import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useUpdateNeighborhood } from '@/hooks/useUser';

interface Props {
  isSetup?: boolean;
}

export default function OnboardingPage({ isSetup: _isSetup = false }: Props) {
  const [neighborhood, setNeighborhood] = useState('');
  const [loading, setLoading] = useState(false);
  const { user, signIn } = useAuth();
  const updateNeighborhood = useUpdateNeighborhood();
  const navigate = useNavigate();

  const handleStart = async () => {
    if (!neighborhood.trim()) return;
    setLoading(true);
    try {
      let currentUser = user;
      if (!currentUser) {
        await signIn();
        currentUser = user;
      }
      if (currentUser) {
        await updateNeighborhood.mutateAsync({
          userId: currentUser.id,
          neighborhood: neighborhood.trim(),
        });
      }
      navigate('/feed');
    } catch {
      // alert 금지 — 추후 TDS 모달로 교체 예정
      console.error('동네 설정 오류');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto min-h-screen bg-gray-50 flex flex-col justify-center p-6">
      <div className="text-center mb-10">
        <div className="bg-orange-100 w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-4">
          <MapPin className="text-orange-500 w-10 h-10" />
        </div>
        <h1 className="text-3xl font-black text-gray-900 mb-2">우리 동네는?</h1>
        <p className="text-gray-500 font-medium">
          동네 이름을 입력하면<br />근처 마트 세일 소식을 알려드려요
        </p>
      </div>

      <input
        type="text"
        value={neighborhood}
        onChange={(e) => setNeighborhood(e.target.value)}
        placeholder="예: 망월동, 상도동"
        className="w-full p-4 bg-white border-2 border-gray-200 rounded-2xl text-xl font-bold text-gray-900 focus:border-orange-500 focus:ring-4 focus:ring-orange-100 outline-none transition-all mb-4"
        onKeyDown={(e) => e.key === 'Enter' && handleStart()}
      />

      <button
        onClick={handleStart}
        disabled={!neighborhood.trim() || loading}
        className="w-full py-5 bg-orange-600 text-white text-2xl font-black rounded-2xl disabled:opacity-40 disabled:bg-gray-300 transition-all"
      >
        {loading ? '설정 중...' : '세일 소식 받기 시작'}
      </button>
    </div>
  );
}
