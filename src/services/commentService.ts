import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { Comment, Profile } from '../types';
import { INITIAL_COMMENTS } from '../data/demoData';

const DEMO_COMMENTS_KEY = 'blog_demo_comments_v2';

const getInitialDemoComments = (): Comment[] => {
  const stored = localStorage.getItem(DEMO_COMMENTS_KEY);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch (e) {
      console.error('Failed to parse stored demo comments');
    }
  }
  localStorage.setItem(DEMO_COMMENTS_KEY, JSON.stringify(INITIAL_COMMENTS));
  return INITIAL_COMMENTS;
};

const saveDemoComments = (comments: Comment[]) => {
  localStorage.setItem(DEMO_COMMENTS_KEY, JSON.stringify(comments));
};

export const commentService = {
  // Get comments for a post
  async getCommentsByPostId(postId: string, appMode: 'demo' | 'production'): Promise<Comment[]> {
    if (appMode === 'production' && supabase && isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from('comments')
        .select(`
          *,
          user:profiles(*)
        `)
        .eq('post_id', postId)
        .order('created_at', { ascending: true });

      if (error) {
        console.error('Supabase getComments error:', error);
        return [];
      }
      return data || [];
    }

    const comments = getInitialDemoComments();
    return comments.filter(c => c.post_id === postId);
  },

  // Add a comment
  async addComment(
    postId: string,
    userId: string,
    content: string,
    userProfile: Profile,
    appMode: 'demo' | 'production'
  ): Promise<Comment> {
    const trimmed = content.trim();
    if (!trimmed) throw new Error('Comment content cannot be empty');

    const now = new Date().toISOString();

    if (appMode === 'production' && supabase && isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from('comments')
        .insert({
          post_id: postId,
          user_id: userId,
          content: trimmed,
          created_at: now,
        })
        .select(`*, user:profiles(*)`)
        .single();

      if (error) throw new Error(error.message);
      return data;
    }

    // Demo Mode Add Comment
    const newComment: Comment = {
      id: `comment-${Date.now()}`,
      post_id: postId,
      user_id: userId,
      user: userProfile,
      content: trimmed,
      created_at: now,
    };

    const comments = getInitialDemoComments();
    comments.push(newComment);
    saveDemoComments(comments);

    return newComment;
  },

  // Delete a comment
  async deleteComment(commentId: string, appMode: 'demo' | 'production'): Promise<void> {
    if (appMode === 'production' && supabase && isSupabaseConfigured()) {
      const { error } = await supabase
        .from('comments')
        .delete()
        .eq('id', commentId);

      if (error) throw new Error(error.message);
      return;
    }

    const comments = getInitialDemoComments();
    const filtered = comments.filter(c => c.id !== commentId);
    saveDemoComments(filtered);
  }
};
