import { FormEvent, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Award, Download, Paperclip, Upload, X, FileUp } from 'lucide-react';
import { api } from '../api/client';
import type { Assignment, Submission } from '../types';
import { SubmissionCard } from '../components/submission/SubmissionCard';

export function AssignmentDetailPage() {
  const { id } = useParams();
  const assignmentId = Number(id);

  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);

  // 제출 모달 상태
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    const [a, subs] = await Promise.all([
      api.getAssignment(assignmentId),
      api.getSubmissionsByAssignment(assignmentId),
    ]);
    setAssignment(a);
    setSubmissions(subs);
  };

  useEffect(() => {
    setLoading(true);
    loadData().finally(() => setLoading(false));
  }, [assignmentId]);

  // 미리보기 변환 중인 파일이 있으면 3초마다 상태 갱신
  useEffect(() => {
    const hasProcessing = submissions.some((s) =>
      s.files.some((f) => f.previewStatus === 'PROCESSING')
    );
    if (!hasProcessing) return;
    const timer = setInterval(() => {
      api.getSubmissionsByAssignment(assignmentId).then(setSubmissions).catch(() => {});
    }, 3000);
    return () => clearInterval(timer);
  }, [submissions, assignmentId]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (files.length === 0) {
      setError('최소 1개 이상의 파일을 첨부해 주세요.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append('title', title);
      fd.append('summary', summary);
      files.forEach((f) => fd.append('files', f));
      await api.createSubmission(assignmentId, fd);
      setModalOpen(false);
      setTitle('');
      setSummary('');
      setFiles([]);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : '과제 제출에 실패했습니다.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !assignment) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-48 animate-pulse rounded-3xl bg-white" />
      </div>
    );
  }

  const pinnedSubmissions = submissions.filter((s) => s.pinned);
  const regularSubmissions = submissions.filter((s) => !s.pinned);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to={`/assignments?category=${assignment.categorySlug}`}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        {assignment.categoryName} 목록으로
      </Link>

      {/* 출제 브리프 카드 */}
      <div className="mt-4 rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              {assignment.categoryName}
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {assignment.title}
            </h1>
            <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-600">
              {assignment.description}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500"
          >
            <Upload className="h-4 w-4" />
            과제 제출하기
          </button>
        </div>

        {assignment.attachments.length > 0 && (
          <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
              <Paperclip className="h-3.5 w-3.5" />
              강사 참고자료:
            </span>
            {assignment.attachments.map((att) => (
              <a
                key={att.id}
                href={att.downloadUrl}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                <Download className="h-3.5 w-3.5 text-slate-400" />
                {att.originalName}
              </a>
            ))}
          </div>
        )}
      </div>

      {/* 우수 과제 (Best / Pin) 상단 고정 섹션 */}
      {pinnedSubmissions.length > 0 && (
        <section className="mt-10">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-amber-500" />
            <h2 className="text-lg font-bold text-slate-900">강사 추천 우수 과제 (Best / Pin)</h2>
            <span className="text-xs text-slate-400">기준점으로 참고하고 내 과제와 비교해 보세요</span>
          </div>
          <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {pinnedSubmissions.map((sub) => (
              <SubmissionCard key={sub.id} submission={sub} />
            ))}
          </div>
        </section>
      )}

      {/* 전체 제출물 갤러리 */}
      <section className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            수강생 제출물 갤러리 <span className="text-indigo-600">{submissions.length}</span>
          </h2>
          <span className="text-xs text-slate-400">
            카드의 &lsquo;비교 담기&rsquo;를 눌러 2개의 과제를 나란히 비교할 수 있습니다.
          </span>
        </div>

        {submissions.length === 0 ? (
          <div className="mt-4 rounded-3xl border border-dashed border-slate-200 bg-white py-20 text-center">
            <p className="text-sm font-medium text-slate-500">아직 제출된 과제가 없습니다. 첫 번째로 제출해 보세요!</p>
          </div>
        ) : (
          <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {regularSubmissions.map((sub) => (
              <SubmissionCard key={sub.id} submission={sub} />
            ))}
          </div>
        )}
      </section>

      {/* 다중 파일 과제 제출 모달 */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl sm:p-7">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">과제 제출 (다중 파일 업로드)</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            {error && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">제출 제목</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="예: 캠퍼스 식권 사전주문 서비스 기획안"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">핵심 요약 / 작업 의도</label>
                <textarea
                  rows={3}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="강사와 동료 수강생이 볼 때 참고할 포인트를 간단히 적어주세요."
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  첨부파일 (PDF, DOCX, PPTX, XLSX, PNG/JPG 다중 선택 가능)
                </label>
                <label className="mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 px-4 py-7 text-center transition hover:border-indigo-400 hover:bg-indigo-50/30">
                  <FileUp className="h-7 w-7 text-indigo-500" />
                  <span className="mt-2 text-xs font-semibold text-slate-700">클릭하여 파일 선택 (여러 개 가능)</span>
                  <span className="mt-1 text-[11px] text-slate-400">업로드 시 자동으로 1페이지 썸네일과 웹 뷰어가 생성됩니다.</span>
                  <input
                    type="file"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      const selected = Array.from(e.target.files || []);
                      setFiles((prev) => [...prev, ...selected]);
                    }}
                  />
                </label>

                {files.length > 0 && (
                  <ul className="mt-3 max-h-32 space-y-1.5 overflow-y-auto">
                    {files.map((f, i) => (
                      <li key={`${f.name}-${i}`} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5 text-xs">
                        <span className="truncate font-medium text-slate-700">{f.name}</span>
                        <button
                          type="button"
                          onClick={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))}
                          className="ml-2 text-slate-400 hover:text-rose-500"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  취소
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {submitting ? '업로드 중...' : '제출 완료'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}