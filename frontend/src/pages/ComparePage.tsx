import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Award, Columns2, ShieldCheck } from 'lucide-react';
import { api } from '../api/client';
import type { Submission } from '../types';
import { DocumentViewer } from '../components/viewer/DocumentViewer';
import { ReviewBadge } from '../components/feedback/ReviewBadge';

export function ComparePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const idsParam = searchParams.get('ids') || '';
  const ids = idsParam
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((n) => !Number.isNaN(n) && n > 0);

  const [items, setItems] = useState<Submission[]>([]);
  const [siblings, setSiblings] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (ids.length === 0) {
      setLoading(false);
      return;
    }
    setLoading(true);
    api
      .compareSubmissions(ids)
      .then(async (res) => {
        setItems(res);
        if (res[0]) {
          const sibs = await api.getSubmissionsByAssignment(res[0].assignmentId);
          setSiblings(sibs);
        }
      })
      .finally(() => setLoading(false));
  }, [idsParam]);

  const swapPanel = (panelIdx: number, newId: number) => {
    const next = [...ids];
    next[panelIdx] = newId;
    setSearchParams({ ids: next.join(',') });
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-[1600px] px-4 py-10">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="h-[600px] animate-pulse rounded-3xl bg-white" />
          <div className="h-[600px] animate-pulse rounded-3xl bg-white" />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to={items[0] ? `/assignments/${items[0].assignmentId}` : '/assignments'}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            갤러리로
          </Link>
          <div className="flex items-center gap-2">
            <Columns2 className="h-5 w-5 text-indigo-600" />
            <h1 className="text-lg font-extrabold text-slate-900">과제 좌우 분할 비교</h1>
          </div>
        </div>
        {items[0] && (
          <span className="text-xs font-medium text-slate-500">{items[0].assignmentTitle}</span>
        )}
      </div>

      {items.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-dashed border-slate-200 bg-white py-24 text-center text-sm text-slate-500">
          비교할 과제를 선택해 주세요.
        </div>
      ) : (
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          {items.map((sub, idx) => (
            <div key={`${sub.id}-${idx}`} className="flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-white">
                    {idx === 0 ? 'LEFT' : 'RIGHT'}
                  </span>
                  {sub.pinned && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2 py-0.5 text-[11px] font-bold text-white">
                      <Award className="h-3 w-3" />
                      우수작
                    </span>
                  )}
                  <ReviewBadge status={sub.reviewStatus} />
                </div>

                {siblings.length > 1 && (
                  <select
                    value={sub.id}
                    onChange={(e) => swapPanel(idx, Number(e.target.value))}
                    className="max-w-[240px] rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                  >
                    {siblings.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.pinned ? '★ [우수작] ' : ''}
                        {s.studentName} — {s.title}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <Link to={`/submissions/${sub.id}`} className="text-base font-bold text-slate-900 hover:text-indigo-600">
                  {sub.title}
                </Link>
                <div className="mt-0.5 text-xs text-slate-400">
                  {sub.studentName} · {new Date(sub.createdAt).toLocaleDateString('ko-KR')}
                </div>
              </div>

              <DocumentViewer files={sub.files} compact />

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <div className="text-[11px] font-bold text-slate-500">학생 요약</div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-700">
                    {sub.summary || '작성된 요약이 없습니다.'}
                  </p>
                </div>
                <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-3.5">
                  <div className="flex items-center gap-1 text-[11px] font-bold text-indigo-700">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    강사 공식 피드백
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-700">
                    {sub.officialFeedback?.content || '등록된 공식 피드백이 아직 없습니다.'}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}