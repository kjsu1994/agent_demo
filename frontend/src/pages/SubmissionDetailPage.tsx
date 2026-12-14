import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  Columns2,
  MessageSquare,
  Send,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { api } from '../api/client';
import { useAppStore } from '../store/useAppStore';
import type { CommentItem, ReviewStatus, Submission } from '../types';
import { DocumentViewer } from '../components/viewer/DocumentViewer';
import { ReviewBadge } from '../components/feedback/ReviewBadge';

export function SubmissionDetailPage() {
  const { id } = useParams();
  const submissionId = Number(id);
  const navigate = useNavigate();
  const { user, toggleCompare } = useAppStore();

  const [submission, setSubmission] = useState<Submission | null>(null);
  const [siblings, setSiblings] = useState<Submission[]>([]);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [fbContent, setFbContent] = useState('');
  const [fbStatus, setFbStatus] = useState<ReviewStatus>('FEEDBACK_DONE');
  const [fbSaving, setFbSaving] = useState(false);

  const [commentText, setCommentText] = useState('');
  const [commentSaving, setCommentSaving] = useState(false);

  const isInstructor = user?.role === 'INSTRUCTOR' || user?.role === 'ADMIN';

  const loadAll = async () => {
    const [sub, cmts] = await Promise.all([
      api.getSubmission(submissionId),
      api.getComments(submissionId),
    ]);
    setSubmission(sub);
    setComments(cmts);
    setFbContent(sub.officialFeedback?.content || '');
    setFbStatus(sub.reviewStatus === 'PENDING' ? 'FEEDBACK_DONE' : sub.reviewStatus);

    const sibs = await api.getSubmissionsByAssignment(sub.assignmentId);
    setSiblings(sibs.filter((s) => s.id !== sub.id));
  };

  useEffect(() => {
    setLoading(true);
    loadAll().finally(() => setLoading(false));
  }, [submissionId]);

  useEffect(() => {
    if (!submission?.files.some((f) => f.previewStatus === 'PROCESSING')) return;
    const timer = setInterval(() => {
      api.getSubmission(submissionId).then(setSubmission).catch(() => {});
    }, 3000);
    return () => clearInterval(timer);
  }, [submission, submissionId]);

  const handleSaveFeedback = async (e: FormEvent) => {
    e.preventDefault();
    if (!fbContent.trim()) return;
    setFbSaving(true);
    try {
      await api.upsertFeedback(submissionId, { content: fbContent, reviewStatus: fbStatus });
      await loadAll();
    } finally {
      setFbSaving(false);
    }
  };

  const handleTogglePin = async () => {
    const updated = await api.togglePin(submissionId);
    setSubmission(updated);
  };

  const handleAddComment = async (e: FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setCommentSaving(true);
    try {
      const added = await api.addComment(submissionId, commentText);
      setComments((prev) => [...prev, added]);
      setCommentText('');
    } finally {
      setCommentSaving(false);
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    await api.deleteComment(submissionId, commentId);
    setComments((prev) => prev.filter((c) => c.id !== commentId));
  };

  const handleDeleteSubmission = async () => {
    if (!window.confirm('이 제출물을 삭제하시겠습니까?')) return;
    await api.deleteSubmission(submissionId);
    navigate(`/assignments/${submission?.assignmentId}`);
  };

  if (loading || !submission) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-96 animate-pulse rounded-3xl bg-white" />
      </div>
    );
  }

  const canDelete = isInstructor || user?.id === submission.studentId;
  const quickCompareTarget = siblings.find((s) => s.pinned) || siblings[0];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={`/assignments/${submission.assignmentId}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          {submission.assignmentTitle} 갤러리로 돌아가기
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {quickCompareTarget ? (
            <Link
              to={`/compare?ids=${submission.id},${quickCompareTarget.id}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-500"
            >
              <Columns2 className="h-3.5 w-3.5" />
              {quickCompareTarget.pinned ? '우수작과 나란히 비교' : '다른 학생과 비교'}
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => toggleCompare(submission)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Columns2 className="h-3.5 w-3.5" />
              비교함에 담기
            </button>
          )}

          {isInstructor && (
            <button
              type="button"
              onClick={handleTogglePin}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                submission.pinned
                  ? 'bg-amber-500 text-white hover:bg-amber-600'
                  : 'border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
              }`}
            >
              <Award className="h-3.5 w-3.5" />
              {submission.pinned ? '우수 과제 고정됨' : '우수 과제(Best) 고정'}
            </button>
          )}

          {canDelete && (
            <button
              type="button"
              onClick={handleDeleteSubmission}
              className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              삭제
            </button>
          )}
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                {submission.categoryName}
              </span>
              {submission.pinned && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-0.5 text-xs font-bold text-white">
                  <Award className="h-3 w-3" />
                  우수 과제
                </span>
              )}
              <ReviewBadge status={submission.reviewStatus} />
            </div>

            <h1 className="mt-3 text-2xl font-extrabold text-slate-900">{submission.title}</h1>
            <div className="mt-2 text-xs text-slate-400">
              작성자 <strong className="text-slate-700">{submission.studentName}</strong> ·{' '}
              {new Date(submission.createdAt).toLocaleString('ko-KR')}
            </div>

            {submission.summary && (
              <p className="mt-4 whitespace-pre-line rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
                {submission.summary}
              </p>
            )}
          </div>

          <DocumentViewer files={submission.files} />
        </div>

        <div className="space-y-6 lg:col-span-4">
          <section className="rounded-2xl border-2 border-indigo-200/80 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <h2 className="text-sm font-bold text-slate-900">강사 공식 피드백</h2>
              </div>
              <ReviewBadge status={submission.reviewStatus} />
            </div>

            {submission.officialFeedback ? (
              <div className="mt-4 rounded-xl bg-indigo-50/60 p-4">
                <div className="flex items-center justify-between text-xs text-indigo-900/70">
                  <span className="font-semibold text-indigo-900">
                    {submission.officialFeedback.instructorName} 강사
                  </span>
                  <span>{new Date(submission.officialFeedback.updatedAt).toLocaleDateString('ko-KR')}</span>
                </div>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-800">
                  {submission.officialFeedback.content}
                </p>
              </div>
            ) : (
              <p className="mt-4 rounded-xl bg-slate-50 p-4 text-xs text-slate-400">
                아직 강사 공식 피드백이 등록되지 않았습니다.
              </p>
            )}

            {isInstructor && (
              <form onSubmit={handleSaveFeedback} className="mt-4 space-y-3 border-t border-slate-100 pt-4">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">피드백 작성 / 수정</label>
                  <select
                    value={fbStatus}
                    onChange={(e) => setFbStatus(e.target.value as ReviewStatus)}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
                  >
                    <option value="FEEDBACK_DONE">피드백 완료</option>
                    <option value="NEEDS_REVISION">보완 필요</option>
                    <option value="PENDING">검토 대기</option>
                  </select>
                </div>
                <textarea
                  rows={4}
                  required
                  value={fbContent}
                  onChange={(e) => setFbContent(e.target.value)}
                  placeholder="구체적인 강점과 보완 포인트를 작성해 주세요."
                  className="w-full rounded-xl border border-slate-200 p-3 text-xs leading-relaxed outline-none focus:border-indigo-500"
                />
                <button
                  type="submit"
                  disabled={fbSaving}
                  className="w-full rounded-xl bg-indigo-600 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
                >
                  {fbSaving ? '저장 중...' : '공식 피드백 저장'}
                </button>
              </form>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-slate-500" />
              <h2 className="text-sm font-bold text-slate-900">
                일반 댓글 <span className="text-slate-400">({comments.length})</span>
              </h2>
            </div>

            <div className="mt-4 space-y-3">
              {comments.length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-400">
                  첫 댓글로 동료의 과제에 응원과 의견을 남겨 보세요.
                </p>
              ) : (
                comments.map((c) => (
                  <div key={c.id} className="rounded-xl bg-slate-50 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-slate-800">{c.authorName}</span>
                        {(c.authorRole === 'INSTRUCTOR' || c.authorRole === 'ADMIN') && (
                          <span className="rounded-full bg-indigo-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                            강사
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-slate-400">
                          {new Date(c.createdAt).toLocaleDateString('ko-KR')}
                        </span>
                        {(isInstructor || user?.id === c.authorId) && (
                          <button
                            type="button"
                            onClick={() => handleDeleteComment(c.id)}
                            className="text-slate-400 hover:text-rose-500"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-slate-700">
                      {c.content}
                    </p>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleAddComment} className="mt-4 flex gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="댓글을 입력하세요..."
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-slate-400"
              />
              <button
                type="submit"
                disabled={commentSaving || !commentText.trim()}
                className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}