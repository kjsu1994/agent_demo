import { useNavigate } from 'react-router-dom';
import { Columns2, X } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';

export function CompareTray() {
  const { compareList, removeCompare, clearCompare } = useAppStore();
  const navigate = useNavigate();

  if (compareList.length === 0) return null;

  return (
    <div className="fixed bottom-5 left-1/2 z-50 w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-700/80 bg-slate-900/95 px-4 py-3 text-white shadow-2xl backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-300">
            <Columns2 className="h-4 w-4" />
            과제 비교 ({compareList.length}/2)
          </span>
          {compareList.map((item) => (
            <span
              key={item.id}
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-800 px-3 py-1 text-xs text-slate-200"
            >
              <span className="max-w-[120px] truncate">{item.studentName}: {item.title}</span>
              <button
                type="button"
                onClick={() => removeCompare(item.id)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={clearCompare}
            className="rounded-lg px-2.5 py-1.5 text-xs text-slate-400 hover:text-white"
          >
            초기화
          </button>
          <button
            type="button"
            disabled={compareList.length < 2}
            onClick={() => navigate(`/compare?ids=${compareList.map((c) => c.id).join(',')}`)}
            className="rounded-xl bg-indigo-500 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
          >
            나란히 비교하기
          </button>
        </div>
      </div>
    </div>
  );
}