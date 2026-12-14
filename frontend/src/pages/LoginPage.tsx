import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Layers, Lock } from 'lucide-react';
import { api } from '../api/client';
import { useAppStore } from '../store/useAppStore';

export function LoginPage() {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [signupDoneMsg, setSignupDoneMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const { setUser, fetchCategories } = useAppStore();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSignupDoneMsg(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        const user = await api.login(email, password);
        setUser(user);
        await fetchCategories();
        navigate('/assignments');
      } else {
        const res = await api.signup(email, password, name);
        setSignupDoneMsg(res.message);
        setMode('login');
        setPassword('');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '요청 처리 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-64px)] items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-900/5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900">아틀리에 아카데미 과제실</h1>
            <p className="text-xs text-slate-500">승인된 수강생 및 강사 전용 공간입니다.</p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-sm font-semibold">
          <button
            type="button"
            onClick={() => { setMode('login'); setError(null); }}
            className={`rounded-lg py-2 transition ${mode === 'login' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}
          >
            로그인
          </button>
          <button
            type="button"
            onClick={() => { setMode('signup'); setError(null); setSignupDoneMsg(null); }}
            className={`rounded-lg py-2 transition ${mode === 'signup' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}
          >
            수강생 가입 신청
          </button>
        </div>

        {signupDoneMsg && (
          <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs leading-relaxed text-emerald-800">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <span>{signupDoneMsg}</span>
          </div>
        )}

        {error && (
          <div className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700">이름 (실명)</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="홍길동"
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700">이메일</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@academy.local"
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">비밀번호</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="6자 이상 입력"
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
          >
            <Lock className="h-4 w-4" />
            {loading ? '처리 중...' : mode === 'login' ? '과제실 로그인' : '가입 신청 (강사 승인 대기)'}
          </button>
        </form>

        <div className="mt-6 rounded-2xl border border-slate-200/80 bg-slate-50 p-3.5 text-[11px] leading-relaxed text-slate-500">
          <div className="font-semibold text-slate-700">데모 체험 계정 (초기 시드 데이터 기준)</div>
          <div className="mt-1">강사: <code className="text-slate-800">instructor@academy.local</code> / <code className="text-slate-800">instructor1234!</code></div>
          <div>수강생: <code className="text-slate-800">student1@academy.local</code> / <code className="text-slate-800">student1234!</code></div>
        </div>
      </div>
    </div>
  );
}