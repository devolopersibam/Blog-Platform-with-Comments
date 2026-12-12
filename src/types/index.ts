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
  role?: UserRole;
  blocked?: boolean;
  blocked_reason?: string;
  comment_blocked?: boolean;
  created_at: string;
  updated_at?: string;
}

export type Category = 
  | 'Technology' 
  | 'Design' 
  | 'Engineering' 
  | 'Productivity' 
  | 'Tutorials' 
  | 'General';

export type ModerationStatus = 'draft' | 'pending' | 'approved' | 'rejected';

export interface BlogPost {
  id: string;
  author_id: string;
  author?: Profile;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  cover_image: string;
  category: Category;
  published: boolean;
  moderation_status?: ModerationStatus;
  rejection_reason?: string;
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
  created_at: string;
  updated_at?: string;
}

export interface PlatformSettings {
  require_post_approval: boolean;
  allow_comments: boolean;
  allow_registrations: boolean;
  maintenance_notice: string;
  updated_at?: string;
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
