import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Calendar, CheckCircle2, FileText, Plus, Users } from 'lucide-react';
import { api } from '../api/client';
import { useAppStore } from '../store/useAppStore';
import type { Assignment } from '../types';

export function AssignmentsPage() {
  const { categories, user } = useAppStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeSlug = searchParams.get('category') || '';
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);

  const isInstructor = user?.role === 'INSTRUCTOR' || user?.role === 'ADMIN';

  useEffect(() => {
    setLoading(true);
    api
      .getAssignments(activeSlug || undefined)
      .then(setAssignments)
      .finally(() => setLoading(false));
  }, [activeSlug]);

  const formatDday = (dueAt: string | null) => {
    if (!dueAt) return '상시 제출';
    const diff = Math.ceil((new Date(dueAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    if (diff < 0) return '마감';
    if (diff === 0) return 'D-Day';
    return `D-${diff}`;
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">Assignments</span>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">과제 갤러리</h1>
          <p className="mt-1.5 text-sm text-slate-500">
            과제를 선택해 제출하고, 우수 과제 및 다른 수강생의 결과물과 나란히 비교해 보세요.
          </p>
        </div>

        {isInstructor && (
          <Link
            to="/admin?tab=assignments"
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" />
            새 과제 출제
          </Link>
        )}
      </div>

      {/* 중메뉴 카테고리 필터 탭 */}
      <div className="mt-8 flex items-center gap-2 overflow-x-auto pb-2">
        <button
          type="button"
          onClick={() => setSearchParams({})}
          className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${
            !activeSlug
              ? 'bg-slate-900 text-white shadow-xs'
              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          전체 과제
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSearchParams({ category: cat.slug })}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${
              activeSlug === cat.slug
                ? 'bg-slate-900 text-white shadow-xs'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* 과제 카드 목록 */}
      {loading ? (
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : assignments.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-dashed border-slate-200 bg-white py-20 text-center">
          <FileText className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-medium text-slate-500">해당 카테고리에 출제된 과제가 아직 없습니다.</p>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {assignments.map((a) => (
            <Link
              key={a.id}
              to={`/assignments/${a.id}`}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 transition duration-200 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-lg hover:shadow-slate-900/5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                    {a.categoryName}
                  </span>
                  <div className="flex items-center gap-2">
                    {a.mySubmitted && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        제출 완료
                      </span>
                    )}
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                      {formatDday(a.dueAt)}
                    </span>
                  </div>
                </div>

                <h2 className="mt-4 text-lg font-bold text-slate-900 group-hover:text-indigo-600">
                  {a.title}
                </h2>
                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-500">
                  {a.description}
                </p>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" />
                  출제: {a.authorName} · {new Date(a.createdAt).toLocaleDateString('ko-KR')}
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                  <Users className="h-3.5 w-3.5 text-indigo-500" />
                  제출물 {a.submissionCount}건
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}