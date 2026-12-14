import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Award, Columns2, FileSearch, MessageSquareHeart, Sparkles } from 'lucide-react';
import { api } from '../api/client';
import type { PublicOverview } from '../types';
import { useAppStore } from '../store/useAppStore';

export function HomePage() {
  const { user } = useAppStore();
  const [overview, setOverview] = useState<PublicOverview | null>(null);

  useEffect(() => {
    api.getPublicOverview().then(setOverview).catch(() => {});
  }, []);

  return (
    <div className="bg-white">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-slate-50 via-white to-white">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 bg-indigo-50/80 px-3.5 py-1 text-xs font-semibold text-indigo-700">
              <Sparkles className="h-3.5 w-3.5" />
              실전 출제형 과제 · 즉시 문서 열람 · 동료 비교 학습
            </div>
            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-[54px] lg:leading-[1.12]">
              좋은 과제 하나가
              <br />
              <span className="text-indigo-600">모두의 기준</span>을 높입니다.
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-slate-600">
              {overview?.tagline ||
                '아틀리에 아카데미는 강사가 출제한 실전 과제를 수강생이 제출하고, 다운로드 없이 웹에서 바로 문서를 읽으며 강사의 공식 피드백과 우수 과제를 나란히 비교할 수 있는 학습 공간입니다.'}
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-3.5">
              <Link
                to={user ? '/assignments' : '/login'}
                className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
              >
                {user ? '과제실 입장하기' : '수강생 로그인 / 가입'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#curriculum"
                className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                커리큘럼 · 과제 분야 보기
              </a>
            </div>
          </div>

          {/* Stats Strip */}
          {overview && (
            <div className="mt-16 grid max-w-2xl grid-cols-3 gap-6 border-t border-slate-200/80 pt-8">
              <div>
                <div className="text-3xl font-extrabold text-slate-900">{overview.stats.categoryCount}</div>
                <div className="mt-1 text-xs font-medium text-slate-500">운영 중인 과제 분야</div>
              </div>
              <div>
                <div className="text-3xl font-extrabold text-slate-900">{overview.stats.assignmentCount}</div>
                <div className="mt-1 text-xs font-medium text-slate-500">출제된 실전 과제</div>
              </div>
              <div>
                <div className="text-3xl font-extrabold text-slate-900">{overview.stats.submissionCount}</div>
                <div className="mt-1 text-xs font-medium text-slate-500">공유된 수강생 결과물</div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Workflow Features */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">How We Learn</span>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            단순 제출을 넘어, 비교하고 성장하는 4단계 워크플로우
          </h2>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: FileSearch,
              title: '다운로드 없는 즉시 뷰어',
              desc: 'PDF, DOCX, PPTX, 이미지 등 다양한 다중 첨부파일을 업로드 즉시 웹 뷰어와 1페이지 썸네일로 변환합니다.',
            },
            {
              icon: MessageSquareHeart,
              title: '공식 피드백과 댓글 분리',
              desc: '강사의 공식 피드백(완료/보완 필요)은 상단 전용 카드에, 동료 수강생의 자유로운 소통은 댓글 영역에 분리됩니다.',
            },
            {
              icon: Award,
              title: '우수 과제(Best) 상단 고정',
              desc: '강사가 선정한 모범 답안을 갤러리 최상단에 고정하여 모든 수강생이 명확한 기준점을 참고할 수 있습니다.',
            },
            {
              icon: Columns2,
              title: '좌우 분할 나란히 비교',
              desc: '내 과제와 우수 과제 또는 다른 수강생의 결과물을 50:50 분할 화면으로 열어 페이지 단위로 비교할 수 있습니다.',
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-slate-200/90 bg-slate-50/50 p-6 transition hover:bg-white hover:shadow-md hover:shadow-slate-900/5"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-xs ring-1 ring-slate-200/80">
                <item.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-5 text-base font-bold text-slate-900">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Curriculum Categories */}
      <section id="curriculum" className="border-t border-slate-200/80 bg-slate-50/70 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">Curriculum</span>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                운영 중인 과제 중메뉴 분야
              </h2>
            </div>
            <p className="text-sm text-slate-500">
              과제 갤러리 및 제출물 열람은 승인된 수강생과 강사만 접근할 수 있습니다.
            </p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {(overview?.categories || []).map((cat, idx) => (
              <Link
                key={cat.slug}
                to={user ? `/assignments?category=${cat.slug}` : '/login'}
                className="group rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md"
              >
                <span className="text-xs font-bold text-slate-300">0{idx + 1}</span>
                <h3 className="mt-3 text-lg font-bold text-slate-900 group-hover:text-indigo-600">
                  {cat.name}
                </h3>
                <p className="mt-2 text-sm text-slate-500">{cat.description}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}