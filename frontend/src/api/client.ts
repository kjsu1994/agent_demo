import type {
  Assignment,
  Category,
  CommentItem,
  PublicOverview,
  ReviewStatus,
  Submission,
  User,
  ApprovalStatus,
} from '../types';

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    ...init,
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const text = await res.text();
  const data = text ? JSON.parse(text) : null;

  if (!res.ok) {
    throw new Error(data?.message || `요청에 실패했습니다. (${res.status})`);
  }
  return data as T;
}

export const api = {
  // Public
  getPublicOverview: () => request<PublicOverview>('/api/public/overview'),

  // Auth
  me: () => request<User>('/api/auth/me'),
  login: (email: string, password: string) =>
    request<User>('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    }),
  signup: (email: string, password: string, name: string) =>
    request<{ message: string; user: User }>('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, name }),
    }),
  logout: () => request<{ message: string }>('/api/auth/logout', { method: 'POST' }),

  // Categories
  getCategories: (includeInactive = false) =>
    request<Category[]>(`/api/categories?includeInactive=${includeInactive}`),
  createCategory: (payload: { name: string; slug: string; description: string; displayOrder: number }) =>
    request<Category>('/api/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  deleteCategory: (id: number) => request<void>(`/api/categories/${id}`, { method: 'DELETE' }),

  // Assignments
  getAssignments: (categorySlug?: string) =>
    request<Assignment[]>(categorySlug ? `/api/assignments?category=${encodeURIComponent(categorySlug)}` : '/api/assignments'),
  getAssignment: (id: number) => request<Assignment>(`/api/assignments/${id}`),
  createAssignment: (formData: FormData) =>
    request<Assignment>('/api/assignments', {
      method: 'POST',
      body: formData,
    }),

  // Submissions
  getSubmissionsByAssignment: (assignmentId: number) =>
    request<Submission[]>(`/api/assignments/${assignmentId}/submissions`),
  getMySubmissions: () => request<Submission[]>('/api/submissions/mine'),
  getSubmission: (id: number) => request<Submission>(`/api/submissions/${id}`),
  compareSubmissions: (ids: number[]) =>
    request<Submission[]>(`/api/submissions/compare?ids=${ids.join(',')}`),
  createSubmission: (assignmentId: number, formData: FormData) =>
    request<Submission>(`/api/assignments/${assignmentId}/submissions`, {
      method: 'POST',
      body: formData,
    }),
  togglePin: (submissionId: number) =>
    request<Submission>(`/api/submissions/${submissionId}/pin`, { method: 'PATCH' }),
  deleteSubmission: (submissionId: number) =>
    request<void>(`/api/submissions/${submissionId}`, { method: 'DELETE' }),

  // Official Feedback & Peer Comments
  upsertFeedback: (submissionId: number, payload: { content: string; reviewStatus: ReviewStatus; pinned?: boolean }) =>
    request('/api/submissions/' + submissionId + '/feedback', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  getComments: (submissionId: number) =>
    request<CommentItem[]>(`/api/submissions/${submissionId}/comments`),
  addComment: (submissionId: number, content: string) =>
    request<CommentItem>(`/api/submissions/${submissionId}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content }),
    }),
  deleteComment: (submissionId: number, commentId: number) =>
    request<void>(`/api/submissions/${submissionId}/comments/${commentId}`, { method: 'DELETE' }),

  // Admin Users
  getUsers: (status?: ApprovalStatus) =>
    request<User[]>(status ? `/api/admin/users?status=${status}` : '/api/admin/users'),
  updateUserStatus: (userId: number, approvalStatus: ApprovalStatus) =>
    request<User>(`/api/admin/users/${userId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ approvalStatus }),
    }),
};