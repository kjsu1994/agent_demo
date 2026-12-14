export type UserRole = 'STUDENT' | 'INSTRUCTOR' | 'ADMIN';
export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type AssignmentStatus = 'OPEN' | 'CLOSED';
export type ReviewStatus = 'PENDING' | 'FEEDBACK_DONE' | 'NEEDS_REVISION';
export type PreviewStatus = 'PROCESSING' | 'READY' | 'FAILED' | 'UNSUPPORTED';

export interface User {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  approvalStatus: ApprovalStatus;
  createdAt: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  displayOrder: number;
  active: boolean;
}

export interface AssignmentAttachment {
  id: number;
  originalName: string;
  contentType: string;
  fileSize: number;
  downloadUrl: string;
}

export interface Assignment {
  id: number;
  categoryId: number;
  categoryName: string;
  categorySlug: string;
  authorName: string;
  title: string;
  description: string;
  dueAt: string | null;
  status: AssignmentStatus;
  createdAt: string;
  submissionCount: number;
  mySubmitted: boolean;
  attachments: AssignmentAttachment[];
}

export interface SubmissionFile {
  id: number;
  originalName: string;
  contentType: string;
  fileSize: number;
  previewStatus: PreviewStatus;
  viewerType: 'IMAGE' | 'PDF' | 'DOWNLOAD_ONLY';
  previewUrl: string | null;
  thumbnailUrl: string | null;
  downloadUrl: string;
}

export interface OfficialFeedback {
  id: number;
  instructorName: string;
  content: string;
  updatedAt: string;
}

export interface Submission {
  id: number;
  assignmentId: number;
  assignmentTitle: string;
  categoryName: string;
  studentId: number;
  studentName: string;
  title: string;
  summary: string;
  pinned: boolean;
  reviewStatus: ReviewStatus;
  thumbnailUrl: string | null;
  fileCount: number;
  commentCount: number;
  createdAt: string;
  updatedAt: string;
  officialFeedback: OfficialFeedback | null;
  files: SubmissionFile[];
}

export interface CommentItem {
  id: number;
  authorId: number;
  authorName: string;
  authorRole: UserRole;
  content: string;
  createdAt: string;
}

export interface PublicOverview {
  academyName: string;
  tagline: string;
  stats: {
    categoryCount: number;
    assignmentCount: number;
    submissionCount: number;
  };
  categories: Array<{ name: string; slug: string; description: string }>;
}