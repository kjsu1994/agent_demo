import { FormEvent, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, FolderPlus, PlusCircle, Trash2, UserCheck, X } from 'lucide-react';
import { api } from '../api/client';
import { useAppStore } from '../store/useAppStore';
import type { Category, User } from '../types';

export function AdminPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'users';
  const { fetchCategories } = useAppStore();

  const [users, setUsers] = useState<User[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  const [catName, setCatName] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catOrder, setCatOrder] = useState(1);

  const [assignCatId, setAssignCatId] = useState<number>(0);
  const [assignTitle, setAssignTitle] = useState('');
  const [assignDesc, setAssignDesc] = useState('');
  const [assignDue, setAssignDue] = useState('');
  const [assignFiles, setAssignFiles] = useState<File[]>([]);

  const loadAdminData = async () => {
    const [u, c] = await Promise.all([api.getUsers(), api.getCategories(true)]);
    setUsers(u);
    setCategories(c);
    if (c.length > 0 && assignCatId === 0) setAssignCatId(c[0].id);
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const handleApprove = async (userId: number, status: 'APPROVED' | 'REJECTED') => {
    await api.updateUserStatus(userId, status);
    setNotice(status === 'APPROVED' ? '수강생 가입을 승인했습니다.' : '가입 신청을 반려했습니다.');
    await loadAdminData();
  };

  const handleCreateCategory = async (e: FormEvent) => {
    e.preventDefault();
    await api.createCategory({ name: catName, slug: catSlug, description: catDesc, displayOrder: catOrder });
    setCatName('');
    setCatSlug('');
    setCatDesc('');
    setNotice('새 과제 중메뉴가 추가되었습니다.');
    await loadAdminData();
    await fetchCategories();
  };

  const handleDeleteCategory = async (id: number) => {
    if (!window.confirm('이 중메뉴를 삭제하시겠습니까?')) return;
    await api.deleteCategory(id);
    await loadAdminData();
    await fetchCategories();
  };

  const handleCreateAssignment = async (e: FormEvent) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append('categoryId', String(assignCatId));
    fd.append('title', assignTitle);
    fd.append('description', assignDesc);
    if (assignDue) {
      fd.append('dueAt', new Date(assignDue).toISOString());
    }
    assignFiles.forEach((f) => fd.append('files', f));
    await api.createAssignment(fd);
    setAssignTitle('');
    setAssignDesc('');
    setAssignDue('');
    setAssignFiles([]);
    setNotice('새 과제가 성공적으로 출제되었습니다.');
  };

  const pendingCount = users.filter((u) => u.approvalStatus === 'PENDING').length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">Instructor Console</span>
      <h1 className="mt-1 text-3xl font-extrabold text-slate-900">강사 관리 콘솔</h1>

      {notice && (
        <div className="mt-5 flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)}><X className="h-4 w-4" /></button>
        </div>
      )}

      <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setSearchParams({ tab: 'users' })}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === 'users' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          <UserCheck className="h-4 w-4" />
          회원 승인 관리
          {pendingCount > 0 && (
            <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[10px] text-white">{pendingCount}</span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setSearchParams({ tab: 'categories' })}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === 'categories' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          <FolderPlus className="h-4 w-4" />
          과제 중메뉴 관리
        </button>
        <button
          type="button"
          onClick={() => setSearchParams({ tab: 'assignments' })}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === 'assignments' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          <PlusCircle className="h-4 w-4" />
          새 과제 출제
        </button>
      </div>

      {activeTab === 'users' && (
        <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold text-slate-500">
              <tr>
                <th className="px-5 py-3.5">이름</th>
                <th className="px-5 py-3.5">이메일</th>
                <th className="px-5 py-3.5">역할</th>
                <th className="px-5 py-3.5">승인 상태</th>
                <th className="px-5 py-3.5 text-right">관리</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5 font-semibold text-slate-900">{u.name}</td>
                  <td className="px-5 py-3.5 text-slate-500">{u.email}</td>
                  <td className="px-5 py-3.5 text-xs font-medium text-slate-600">{u.role}</td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        u.approvalStatus === 'APPROVED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : u.approvalStatus === 'PENDING'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {u.approvalStatus === 'APPROVED' ? '승인됨' : u.approvalStatus === 'PENDING' ? '승인 대기' : '반려됨'}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    {u.approvalStatus !== 'APPROVED' && (
                      <button
                        type="button"
                        onClick={() => handleApprove(u.id, 'APPROVED')}
                        className="mr-1.5 inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                      >
                        <Check className="h-3.5 w-3.5" />
                        승인
                      </button>
                    )}
                    {u.approvalStatus === 'PENDING' && (
                      <button
                        type="button"
                        onClick={() => handleApprove(u.id, 'REJECTED')}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                      >
                        반려
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'categories' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <form onSubmit={handleCreateCategory} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
            <h2 className="text-base font-bold text-slate-900">과제 중메뉴 추가</h2>
            <div>
              <label className="block text-xs font-semibold text-slate-700">메뉴 이름</label>
              <input
                required
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="예: 영상 · 모션"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">URL 슬러그 (영문)</label>
              <input
                required
                value={catSlug}
                onChange={(e) => setCatSlug(e.target.value)}
                placeholder="예: motion"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">설명</label>
              <input
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                placeholder="간단한 메뉴 설명"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">정렬 순서</label>
              <input
                type="number"
                value={catOrder}
                onChange={(e) => setCatOrder(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <button type="submit" className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-800">
              중메뉴 등록
            </button>
          </form>

          <div className="space-y-3 lg:col-span-7">
            {categories.map((cat) => (
              <div key={cat.id} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900">{cat.name}</span>
                    <code className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-500">{cat.slug}</code>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{cat.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteCategory(cat.id)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'assignments' && (
        <form onSubmit={handleCreateAssignment} className="mt-6 max-w-2xl space-y-5 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-base font-bold text-slate-900">출제형 과제 등록</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">과제 중메뉴</label>
              <select
                value={assignCatId}
                onChange={(e) => setAssignCatId(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">마감일 (선택)</label>
              <input
                type="datetime-local"
                value={assignDue}
                onChange={(e) => setAssignDue(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">과제 제목</label>
            <input
              required
              value={assignTitle}
              onChange={(e) => setAssignTitle(e.target.value)}
              placeholder="예: [5주차] 브랜드 리뉴얼 발표자료 제작"
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">과제 안내 및 평가 기준</label>
            <textarea
              required
              rows={5}
              value={assignDesc}
              onChange={(e) => setAssignDesc(e.target.value)}
              placeholder="제출 형식, 권장 분량, 핵심 평가 포인트 등을 안내해 주세요."
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">참고자료 첨부 (선택, 다중 가능)</label>
            <input
              type="file"
              multiple
              onChange={(e) => setAssignFiles(Array.from(e.target.files || []))}
              className="mt-1.5 block w-full text-xs text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-slate-700 hover:file:bg-slate-200"
            />
          </div>

          <button type="submit" className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-500">
            과제 출제하기
          </button>
        </form>
      )}
    </div>
  );
}