import { Link } from 'react-router-dom';
import { Award, Check, Columns2, FileStack, MessageSquare } from 'lucide-react';
import type { Submission } from '../../types';
import { useAppStore } from '../../store/useAppStore';
import { ReviewBadge } from '../feedback/ReviewBadge';

export function SubmissionCard({ submission }: { submission: Submission }) {
  const { compareList, toggleCompare } = useAppStore();
  const isSelected = compareList.some((c) => c.id === submission.id);

  return (
    <div
      className={`group relative flex flex-col overflow-hidden rounded-2xl border bg-white transition duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-900/5 ${
        submission.pinned
          ? 'border-amber-300/90 ring-1 ring-amber-200/70'
          : isSelected
          ? 'border-indigo-500 ring-2 ring-indigo-500/20'
          : 'border-slate-200/90'
      }`}
    >
      {/* 썸네일 영역 */}
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
        <Link to={`/submissions/${submission.id}`} className="block h-full w-full">
          {submission.thumbnailUrl ? (
            <img
              src={submission.thumbnailUrl}
              alt={submission.title}
              className="h-full w-full object-cover object-top transition duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-slate-400">
              <FileStack className="h-8 w-8 stroke-[1.5]" />
              <span className="text-xs font-medium">미리보기 준비 중</span>
            </div>
          )}
        </Link>

        {/* 좌상단 우수작 뱃지 */}
        {submission.pinned && (
          <div className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
            <Award className="h-3.5 w-3.5" />
            우수 과제
          </div>
        )}

        {/* 우상단 비교 담기 버튼 */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            toggleCompare(submission);
          }}
          className={`absolute right-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md transition ${
            isSelected
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-white/90 text-slate-700 ring-1 ring-slate-200 hover:bg-slate-900 hover:text-white'
          }`}
        >
          {isSelected ? <Check className="h-3 w-3" /> : <Columns2 className="h-3 w-3" />}
          {isSelected ? '비교 담김' : '비교 담기'}
        </button>

        {/* 우하단 파일 수 뱃지 */}
        <div className="absolute bottom-2.5 right-2.5 rounded-md bg-slate-900/75 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-xs">
          파일 {submission.fileCount}개
        </div>
      </div>

      {/* 본문 메타 영역 */}
      <Link to={`/submissions/${submission.id}`} className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-500">{submission.studentName}</span>
          <ReviewBadge status={submission.reviewStatus} />
        </div>

        <h3 className="mt-2 line-clamp-1 text-base font-bold text-slate-900 group-hover:text-indigo-600">
          {submission.title}
        </h3>
        <p className="mt-1 line-clamp-2 flex-1 text-xs leading-relaxed text-slate-500">
          {submission.summary || '제출 설명이 없습니다.'}
        </p>

        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-400">
          <span>{new Date(submission.createdAt).toLocaleDateString('ko-KR')}</span>
          <span className="inline-flex items-center gap-1">
            <MessageSquare className="h-3.5 w-3.5" />
            {submission.commentCount}
          </span>
        </div>
      </Link>
    </div>
  );
}