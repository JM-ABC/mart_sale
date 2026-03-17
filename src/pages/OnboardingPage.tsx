import { useState } from 'react';
import type { KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { TextField, CTAButton } from '@toss/tds-mobile';
import { useNeighborhood } from '@/hooks/useNeighborhood';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const CTAButtonFC = CTAButton as any;

export default function OnboardingPage() {
  const [input, setInput] = useState('');
  const { setNeighborhood } = useNeighborhood();
  const navigate = useNavigate();

  const handleStart = () => {
    if (!input.trim()) return;
    setNeighborhood(input.trim());
    navigate('/feed');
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

      <div className="mb-4">
        <TextField
          variant="box"
          label="동네 이름"
          placeholder="예: 망월동, 상도동"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => e.key === 'Enter' && handleStart()}
        />
      </div>

      <CTAButtonFC
        onClick={handleStart}
        disabled={!input.trim()}
        disabledChildren="동네 이름을 입력해주세요"
      >
        세일 소식 받기 시작
      </CTAButtonFC>
    </div>
  );
}
