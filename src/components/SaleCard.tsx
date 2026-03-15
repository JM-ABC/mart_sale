import { MapPin, Clock, Package } from 'lucide-react';
import type { Sale } from '@/types';

interface Props {
  sale: Sale;
  onVerify: (type: 'available' | 'soldout') => void;
  isSoldout: boolean;
}

export default function SaleCard({ sale, onVerify, isSoldout }: Props) {
  return (
    <div
      id={`sale-card-${sale.id}`}
      className={`bg-white rounded-3xl p-5 shadow-sm border-2 border-gray-100 relative overflow-hidden ${isSoldout ? 'grayscale opacity-60' : ''}`}
    >
      {isSoldout && (
        <div className="absolute inset-0 bg-white/40 z-10 flex items-center justify-center pointer-events-none">
          <span className="bg-gray-800 text-white px-6 py-2 rounded-full font-bold text-xl tracking-widest shadow-lg -rotate-12">
            품절 완료
          </span>
        </div>
      )}

      <div className="flex justify-between items-start mb-3">
        <div className="flex items-center gap-2">
          <MapPin className="text-orange-500 w-5 h-5" />
          <span className="font-bold text-gray-600 text-lg">{sale.mart_name}</span>
        </div>
        {sale.is_urgent && (
          <span className="bg-red-100 text-red-700 px-3 py-1 rounded-lg text-sm font-bold flex items-center gap-1">
            <Clock className="w-4 h-4" /> 오늘마감
          </span>
        )}
      </div>

      <div className="flex gap-4 mb-5 items-center">
        <div className="w-20 h-20 bg-orange-50 rounded-2xl flex items-center justify-center border border-orange-100 shrink-0">
          {sale.image_url
            ? <img src={sale.image_url} alt={sale.item_name} className="w-full h-full object-cover rounded-2xl" />
            : <Package className="text-orange-400 w-10 h-10" />
          }
        </div>
        <div>
          <h3 className="text-2xl font-black text-gray-900 leading-tight mb-1">{sale.item_name}</h3>
          <p className="text-2xl font-extrabold text-orange-600">{sale.price.toLocaleString()}원</p>
        </div>
      </div>

      <div className="bg-gray-50 rounded-xl p-3 mb-4 flex justify-between items-center">
        <span className="text-gray-600 font-medium">행사 기간</span>
        <span className="text-gray-900 font-bold">{sale.end_date}</span>
      </div>

      <div className="flex gap-3 mt-4">
        <button
          onClick={() => onVerify('available')}
          disabled={isSoldout}
          className="flex-1 bg-white border-2 border-green-500 text-green-700 py-3.5 rounded-2xl font-bold text-lg hover:bg-green-50 transition-colors disabled:opacity-50"
        >
          아직 있어요 (10P)
        </button>
        <button
          onClick={() => onVerify('soldout')}
          disabled={isSoldout}
          className="flex-1 bg-gray-800 text-white py-3.5 rounded-2xl font-bold text-lg hover:bg-gray-700 transition-colors shadow-md disabled:opacity-50"
        >
          품절됐어요 (50P)
        </button>
      </div>
    </div>
  );
}
