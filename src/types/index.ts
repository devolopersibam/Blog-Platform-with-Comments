export interface User {
  id: string;
  email: string;
  user_metadata?: {
    display_name?: string;
    avatar_url?: string;
  };
}

export type UserRole = 'admin' | 'author';

export interface Profile {
  id: string;
  email?: string;
  display_name: string;
  avatar_url?: string;
  bio?: string;
  linkedin_url?: string;
  role?: UserRole;
  blocked?: boolean;
  blocked_reason?: string;
  comment_blocked?: boolean;
  consent_accepted_at?: string;
  consent_version?: string;
  created_at: string;
  updated_at?: string;
}

export const BLOG_CATEGORIES = [
  'Design',
  'Technology',
  'Engineering',
  'Productivity',
  'Tutorials',
  'AI & Data',
  'Science',
  'Culture',
  'Business',
  'Career',
  'Opinion',
  'General',
] as const;

export type Category = (typeof BLOG_CATEGORIES)[number];

export type ModerationStatus = 'draft' | 'pending' | 'approved' | 'rejected';

export type PostVisibility = 'public' | 'unlisted' | 'private';

export type CodeBlockStyle =
  | 'obsidian'
  | 'github-light'
  | 'monokai'
  | 'nord'
  | 'solarized'
  | 'terminal';

export interface CodeBlockCustomColors {
  bg?: string;
  headerBg?: string;
  text?: string;
  headerText?: string;
  border?: string;
  accent?: string;
}

export interface BlogPost {
  id: string;
  author_id: string;
  author?: Profile;
  title: string;
  slug: string;
  excerpt: string;
  excerpt_editor_state?: string;
  content: string;
  editor_state?: string;
  code_block_style?: CodeBlockStyle;
  code_block_colors?: CodeBlockCustomColors | null;
  cover_image: string;
  category: Category;
  published: boolean;
  visibility?: PostVisibility;
  ever_published?: boolean;
  deleted_by_author?: boolean;
  deleted_at?: string;
  purge_after?: string;
  moderation_status?: ModerationStatus;
  rejection_reason?: string;
  rejected_at?: string;
  read_time_minutes: number;
  created_at: string;
  updated_at: string;
  comments_count?: number;
}

export interface Comment {
  id: string;
  post_id: string;
  user_id: string;
  user?: Profile;
  content: string;
  blocked?: boolean;
  blocked_reason?: string;
  pinned?: boolean;
  pinned_at?: string;
  created_at: string;
  updated_at?: string;
}

export interface PlatformSettings {
  require_post_approval: boolean;
  allow_comments: boolean;
  allow_registrations: boolean;
  maintenance_notice: string;
  maintenance_notice_enabled?: boolean;
  updated_at?: string;
}

export type ReportTargetType = 'post' | 'comment' | 'publisher';
export type ReportStatus = 'open' | 'resolved' | 'dismissed';

export interface Report {
  id: string;
  target_type: ReportTargetType;
  target_id: string;
  target_label: string;
  post_id?: string;
  post_slug?: string;
  reporter_id: string;
  reporter_email: string;
  reporter_name: string;
  reason: string;
  details: string;
  status: ReportStatus;
  resolution_note?: string;
  email_notification_status?: 'sent' | 'queued' | 'manual_mailto';
  created_at: string;
  resolved_at?: string;
  resolved_by?: string;
}

export interface UnsubscribeRecord {
  id: string;
  email: string;
  reason?: string;
  source: string;
  created_at: string;
}

export interface FilterOptions {
  searchQuery: string;
  category: string;
  status: 'all' | 'published' | 'draft';
  sortBy: 'latest' | 'oldest' | 'popular';
  authorId?: string;
}

export interface DashboardStats {
  totalPosts: number;
  publishedPosts: number;
  draftPosts: number;
  totalComments: number;
  estimatedViews: number;
}

export interface AuthState {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
}

export interface SiteNotification {
  id: string;
  title: string;
  message: string;
  link?: string;
  created_by: string;
  created_at: string;
}

export type TicketProblemTag =
  | 'Account & Login'
  | 'Article & Publishing'
  | 'Comments & Moderation'
  | 'Bug & Technical'
  | 'Billing & Support'
  | 'Other';

export type TicketStatus = 'open' | 'in_progress' | 'solved';

export interface SupportTicket {
  id: string;
  ticket_number: string;
  name: string;
  email: string;
  user_id?: string;
  problem_tag: TicketProblemTag;
  subject: string;
  message: string;
  status: TicketStatus;
  admin_reply?: string;
  solved_at?: string;
  created_at: string;
  updated_at?: string;
}

export type ContactMessageStatus = 'unread' | 'replied';

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  user_id?: string;
  subject: string;
  message: string;
  status: ContactMessageStatus;
  admin_reply?: string;
  replied_at?: string;
  created_at: string;
  updated_at?: string;
}
