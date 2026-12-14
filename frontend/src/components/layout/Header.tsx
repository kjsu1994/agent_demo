import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BookOpen, ChevronDown, FolderKanban, LogOut, ShieldCheck, Layers } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';

export function Header() {
  const { user, categories, logout } = useAppStore();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const isInstructor = user?.role === 'INSTRUCTOR' || user?.role === 'ADMIN';

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white shadow-xs">
              <Layers className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <span className="block text-sm font-bold tracking-tight text-slate-900">아틀리에 아카데미</span>
              <span className="block text-[11px] font-medium text-slate-400">ASSIGNMENT STUDIO</span>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            <Link
              to="/"
              className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                location.pathname === '/'
                  ? 'bg-slate-100 text-slate-900'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              학원 소개
            </Link>

            <div
              className="relative"
              onMouseEnter={() => setMenuOpen(true)}
              onMouseLeave={() => setMenuOpen(false)}
            >
              <Link
                to="/assignments"
                className={`inline-flex items-center gap-1 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                  location.pathname.startsWith('/assignments') || location.pathname.startsWith('/submissions') || location.pathname.startsWith('/compare')
                    ? 'bg-slate-100 text-slate-900'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <FolderKanban className="h-4 w-4 text-slate-400" />
                과제
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </Link>

              {menuOpen && user && categories.length > 0 && (
                <div className="absolute left-0 top-full w-64 pt-1.5">
                  <div className="rounded-2xl border border-slate-200 bg-white p-2 shadow-xl shadow-slate-900/5">
                    <Link
                      to="/assignments"
                      onClick={() => setMenuOpen(false)}
                      className="block rounded-xl px-3 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-50"
                    >
                      전체 과제 보기
                    </Link>
                    <div className="my-1.5 border-t border-slate-100" />
                    {categories.map((cat) => (
                      <Link
                        key={cat.id}
                        to={`/assignments?category=${cat.slug}`}
                        onClick={() => setMenuOpen(false)}
                        className="block rounded-xl px-3 py-2 transition hover:bg-indigo-50/70"
                      >
                        <div className="text-sm font-medium text-slate-800">{cat.name}</div>
                        {cat.description && (
                          <div className="truncate text-xs text-slate-400">{cat.description}</div>
                        )}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {user && (
              <Link
                to="/my-submissions"
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                  location.pathname === '/my-submissions'
                    ? 'bg-slate-100 text-slate-900'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <BookOpen className="h-4 w-4 text-slate-400" />
                내 제출물
              </Link>
            )}

            {isInstructor && (
              <Link
                to="/admin"
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                  location.pathname === '/admin'
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <ShieldCheck className="h-4 w-4 text-indigo-500" />
                강사 관리
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 sm:flex">
                <span className="text-xs font-semibold text-slate-800">{user.name}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    isInstructor
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {isInstructor ? '강사' : '수강생'}
                </span>
              </div>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
              >
                <LogOut className="h-3.5 w-3.5" />
                로그아웃
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-slate-800"
            >
              로그인 / 수강생 가입
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}