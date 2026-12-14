import { CheckCircle2, AlertCircle, Clock } from 'lucide-react';
import type { ReviewStatus } from '../../types';

export function ReviewBadge({ status }: { status: ReviewStatus }) {
  if (status === 'FEEDBACK_DONE') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200/80">
        <CheckCircle2 className="h-3.5 w-3.5" />
        피드백 완료
      </span>
    );
  }
  if (status === 'NEEDS_REVISION') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-amber-200/80">
        <AlertCircle className="h-3.5 w-3.5" />
        보완 필요
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 ring-1 ring-slate-200/80">
      <Clock className="h-3.5 w-3.5" />
      검토 대기
    </span>
  );
}