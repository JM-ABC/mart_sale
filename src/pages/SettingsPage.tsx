import { useState } from 'react';
import type { KeyboardEvent } from 'react';
import { TextField, CTAButton } from '@toss/tds-mobile';
import { useNeighborhood } from '@/hooks/useNeighborhood';
import BottomNav from '@/components/BottomNav';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const CTAButtonFC = CTAButton as any;

export default function SettingsPage() {
  const { neighborhood, setNeighborhood } = useNeighborhood();
  const [input, setInput] = useState(neighborhood ?? '');
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    if (!input.trim()) return;
    setNeighborhood(input.trim());
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="max-w-md mx-auto min-h-screen bg-gray-50 flex flex-col">
      <main className="flex-1 pb-28 p-5 space-y-6">
        <h2 className="text-2xl font-black text-gray-900">설정</h2>

        <div className="bg-white rounded-3xl p-6 shadow-sm border-2 border-gray-100 space-y-4">
          <p className="text-lg font-bold text-gray-800">동네 변경</p>
          <TextField
            variant="box"
            label="동네 이름"
            placeholder="예: 망월동, 상도동"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => e.key === 'Enter' && handleSave()}
          />
          <CTAButtonFC onClick={handleSave} disabled={!input.trim()}>
            {saved ? '저장됨!' : '저장하기'}
          </CTAButtonFC>
        </div>
      </main>

      <BottomNav />
    </div>
  );
}
