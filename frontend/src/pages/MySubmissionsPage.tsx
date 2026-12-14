import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type { Submission } from '../types';
import { SubmissionCard } from '../components/submission/SubmissionCard';

export function MySubmissionsPage() {
  const [items, setItems] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getMySubmissions().then(setItems).finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">My Portfolio</span>
      <h1 className="mt-1 text-3xl font-extrabold text-slate-900">내 제출물</h1>
      <p className="mt-1.5 text-sm text-slate-500">지금까지 제출한 과제와 강사 피드백 현황을 한눈에 확인하세요.</p>

      {loading ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => <div key={i} className="h-72 animate-pulse rounded-2xl bg-white" />)}
        </div>
      ) : items.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-dashed border-slate-200 bg-white py-20 text-center text-sm text-slate-500">
          아직 제출한 과제가 없습니다.
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((sub) => (
            <SubmissionCard key={sub.id} submission={sub} />
          ))}
        </div>
      )}
    </div>
  );
}