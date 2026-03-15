import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Calendar } from 'lucide-react';
import { TextField, CTAButton, PointToast } from '@toss/tds-mobile';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const CTAButtonFC = CTAButton as any;
import { useAuth } from '@/context/AuthContext';
import { useUser } from '@/hooks/useUser';
import { useReport } from '@/hooks/useReport';
import BottomNav from '@/components/BottomNav';

const DATE_OPTIONS = [
  { label: '오늘 마감', value: '오늘 마감', urgent: true },
  { label: '내일 마감', value: '내일 마감', urgent: false },
  { label: '이번 주말', value: '이번 주말까지', urgent: false },
];

export default function ReportPage() {
  const { user } = useAuth();
  const { data: userData } = useUser(user?.id);
  const report = useReport(user?.id, userData?.neighborhood);
  const navigate = useNavigate();
  const formRef = useRef<HTMLDivElement>(null);

  const [martName, setMartName] = useState('');
  const [itemName, setItemName] = useState('');
  const [price, setPrice] = useState('');
  const [endDate, setEndDate] = useState(DATE_OPTIONS[0]);
  const [imageFile, setImageFile] = useState<File | undefined>();
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [showToast, setShowToast] = useState(false);

  const isValid = martName.trim() && itemName.trim() && price.trim();

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleSubmit = async () => {
    if (!isValid) return;
    await report.mutateAsync({
      mart_name: martName,
      item_name: itemName,
      price: parseInt(price, 10),
      end_date: endDate.value,
      is_urgent: endDate.urgent,
      image_file: imageFile,
    });
    setShowToast(true);
    setTimeout(() => navigate('/feed'), 2000);
  };

  return (
    <div className="max-w-md mx-auto min-h-screen bg-gray-50 flex flex-col">
      <main className="flex-1 pb-28 p-5" ref={formRef}>
        <h2 className="text-2xl font-black text-gray-900 mb-6">새로운 세일 소식 알리기</h2>

        <div className="space-y-6">
          <section>
            <label className="text-lg font-bold text-gray-800 flex items-center gap-2 mb-2">
              <Camera className="text-orange-500 w-5 h-5" /> 세일 사진
            </label>
            <label className="w-full h-48 bg-gray-50 rounded-3xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center cursor-pointer overflow-hidden">
              {imagePreview
                ? <img src={imagePreview} alt="preview" className="w-full h-full object-cover" />
                : <>
                    <Camera className="text-gray-400 w-10 h-10 mb-3" />
                    <p className="text-gray-500 font-bold">사진을 추가하세요 (선택)</p>
                  </>
              }
              <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleImageChange} />
            </label>
          </section>

          <TextField
            variant="box"
            label="마트 이름"
            placeholder="예: 우리동네 홈마트"
            value={martName}
            onChange={e => setMartName(e.target.value)}
          />

          <TextField
            variant="box"
            label="상품 이름"
            placeholder="예: 특란 30구"
            value={itemName}
            onChange={e => setItemName(e.target.value)}
          />

          <TextField
            variant="box"
            label="세일 가격"
            placeholder="예: 4500"
            type="number"
            suffix="원"
            value={price}
            onChange={e => setPrice(e.target.value)}
          />

          <section>
            <label className="text-lg font-bold text-gray-800 flex items-center gap-2 mb-3">
              <Calendar className="text-orange-500 w-5 h-5" /> 언제까지 세일?
            </label>
            <div className="grid grid-cols-3 gap-2">
              {DATE_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  onClick={() => setEndDate(opt)}
                  className={`p-3 rounded-2xl text-lg font-bold border-2 transition-all ${
                    endDate.value === opt.value
                      ? 'bg-orange-50 border-orange-500 text-orange-700 shadow-sm'
                      : 'bg-white border-gray-200 text-gray-500'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </section>

          <CTAButtonFC
            onClick={handleSubmit}
            disabled={!isValid || report.isPending}
          >
            {report.isPending ? '등록 중...' : '이웃에게 알리고 100P 받기'}
          </CTAButtonFC>
        </div>
      </main>

      <PointToast
        open={showToast}
        text="새로운 세일 제보 완료! +100P"
        onClose={() => setShowToast(false)}
        duration={2000}
      />
      <BottomNav />
    </div>
  );
}
