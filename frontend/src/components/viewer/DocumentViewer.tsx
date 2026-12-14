import { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Image as ImageIcon,
  Loader2,
  ZoomIn,
  ZoomOut,
  FileWarning,
} from 'lucide-react';
import type { SubmissionFile } from '../../types';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

interface Props {
  files: SubmissionFile[];
  compact?: boolean;
}

export function DocumentViewer({ files, compact = false }: Props) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [pageNum, setPageNum] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [scale, setScale] = useState(compact ? 1.0 : 1.25);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);

  const activeFile = files[activeIndex] ?? files[0];

  useEffect(() => {
    setActiveIndex(0);
  }, [files.map((f) => f.id).join(',')]);

  useEffect(() => {
    let cancelled = false;
    setPageNum(1);
    setNumPages(0);
    setPdfError(null);
    pdfDocRef.current = null;

    if (!activeFile || activeFile.viewerType !== 'PDF' || !activeFile.previewUrl || activeFile.previewStatus === 'PROCESSING') {
      return;
    }

    setPdfLoading(true);
    const loadingTask = pdfjsLib.getDocument({
      url: activeFile.previewUrl,
      withCredentials: true,
    });

    loadingTask.promise
      .then((doc) => {
        if (cancelled) return;
        pdfDocRef.current = doc;
        setNumPages(doc.numPages);
        setPdfLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setPdfError('문서를 불러오지 못했습니다. 아래 다운로드 버튼을 이용해 주세요.');
        console.error(err);
        setPdfLoading(false);
      });

    return () => {
      cancelled = true;
      loadingTask.destroy();
    };
  }, [activeFile?.id, activeFile?.previewUrl, activeFile?.previewStatus]);

  useEffect(() => {
    const doc = pdfDocRef.current;
    const canvas = canvasRef.current;
    if (!doc || !canvas || numPages === 0) return;

    let renderTask: pdfjsLib.RenderTask | null = null;
    doc.getPage(pageNum).then((page) => {
      const viewport = page.getViewport({ scale });
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.floor(viewport.width * dpr);
      canvas.height = Math.floor(viewport.height * dpr);
      canvas.style.width = `${Math.floor(viewport.width)}px`;
      canvas.style.height = `${Math.floor(viewport.height)}px`;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderTask = page.render({ canvasContext: ctx, viewport });
    });

    return () => {
      if (renderTask) renderTask.cancel();
    };
  }, [pageNum, scale, numPages]);

  if (!activeFile) {
    return (
      <div className="flex h-80 items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 text-sm text-slate-400">
        첨부된 파일이 없습니다.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      {/* 다중 파일 탭 스트립 */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/80 px-3 py-2">
        <div className="flex flex-1 items-center gap-1.5 overflow-x-auto">
          {files.map((f, idx) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                idx === activeIndex
                  ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200'
                  : 'text-slate-500 hover:bg-slate-200/60 hover:text-slate-800'
              }`}
            >
              {f.viewerType === 'IMAGE' ? (
                <ImageIcon className="h-3.5 w-3.5 text-indigo-500" />
              ) : (
                <FileText className="h-3.5 w-3.5 text-rose-500" />
              )}
              <span className="max-w-[160px] truncate">{f.originalName}</span>
            </button>
          ))}
        </div>

        <a
          href={activeFile.downloadUrl}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
        >
          <Download className="h-3.5 w-3.5" />
          원본
        </a>
      </div>

      {/* PDF 컨트롤 바 */}
      {activeFile.viewerType === 'PDF' && numPages > 0 && (
        <div className="flex items-center justify-between border-b border-slate-100 bg-white px-4 py-2 text-xs text-slate-600">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={pageNum <= 1}
              onClick={() => setPageNum((p) => Math.max(1, p - 1))}
              className="rounded-md border border-slate-200 p-1 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-2 font-medium text-slate-800">
              {pageNum} / {numPages}
            </span>
            <button
              type="button"
              disabled={pageNum >= numPages}
              onClick={() => setPageNum((p) => Math.min(numPages, p + 1))}
              className="rounded-md border border-slate-200 p-1 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setScale((s) => Math.max(0.6, +(s - 0.15).toFixed(2)))}
              className="rounded-md border border-slate-200 p-1 hover:bg-slate-50"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <span className="w-12 text-center font-medium">{Math.round(scale * 100)}%</span>
            <button
              type="button"
              onClick={() => setScale((s) => Math.min(2.2, +(s + 0.15).toFixed(2)))}
              className="rounded-md border border-slate-200 p-1 hover:bg-slate-50"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* 뷰어 본문 */}
      <div
        className={`flex items-start justify-center overflow-auto bg-slate-100/70 p-4 ${
          compact ? 'min-h-[460px] max-h-[68vh]' : 'min-h-[540px] max-h-[75vh]'
        }`}
      >
        {activeFile.previewStatus === 'PROCESSING' ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
            <p className="mt-3 text-sm font-medium text-slate-700">웹 미리보기 문서를 변환하고 있습니다...</p>
            <p className="mt-1 text-xs text-slate-400">잠시 후 자동으로 표시됩니다.</p>
          </div>
        ) : activeFile.viewerType === 'IMAGE' && activeFile.previewUrl ? (
          <img
            src={activeFile.previewUrl}
            alt={activeFile.originalName}
            className="max-w-full rounded-xl bg-white shadow-sm"
          />
        ) : activeFile.viewerType === 'PDF' && activeFile.previewUrl ? (
          pdfLoading ? (
            <div className="flex flex-col items-center justify-center py-24">
              <Loader2 className="h-7 w-7 animate-spin text-slate-400" />
              <p className="mt-2 text-xs text-slate-500">PDF 렌더링 중...</p>
            </div>
          ) : pdfError ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <FileWarning className="h-8 w-8 text-amber-500" />
              <p className="mt-2 text-sm text-slate-600">{pdfError}</p>
            </div>
          ) : (
            <canvas ref={canvasRef} className="rounded-lg bg-white shadow-md" />
          )
        ) : (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <FileText className="h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm font-medium text-slate-700">{activeFile.originalName}</p>
            <p className="mt-1 text-xs text-slate-400">
              이 파일 형식은 즉시 미리보기를 지원하지 않거나 변환 서버(Gotenberg)가 비활성 상태입니다.
            </p>
            <a
              href={activeFile.downloadUrl}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" />
              파일 다운로드
            </a>
          </div>
        )}
      </div>
    </div>
  );
}