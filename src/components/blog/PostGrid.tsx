import React from 'react';
import { BlogPost } from '../../types';
import { PostCard } from './PostCard';
import { Reveal } from '../common/MotionPrimitives';
import { FileText } from 'lucide-react';

interface PostGridProps {
  posts: BlogPost[];
  loading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
}

export const PostGrid: React.FC<PostGridProps> = ({
  posts,
  loading = false,
  emptyTitle = 'No posts found',
  emptyDescription = 'There are no articles matching your current search or filter criteria.',
}) => {
  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {[1, 2, 3, 4, 5, 6].map(n => (
          <div key={n} className="apple-card overflow-hidden h-96 flex flex-col justify-between p-4">
            <div className="w-full h-48 bg-slate-200 rounded-xl mb-4" />
            <div className="space-y-3">
              <div className="w-1/3 h-4 bg-slate-200 rounded-full" />
              <div className="w-full h-6 bg-slate-200 rounded-lg" />
              <div className="w-2/3 h-4 bg-slate-200 rounded-full" />
            </div>
            <div className="flex items-center justify-between pt-4 border-t border-slate-100">
              <div className="w-24 h-6 bg-slate-200 rounded-full" />
              <div className="w-12 h-4 bg-slate-200 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (posts.length === 0) {
    return (
      <div className="apple-card p-12 text-center max-w-lg mx-auto my-12">
        <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mx-auto mb-4">
          <FileText className="w-6 h-6" />
        </div>
        <h3 className="text-base font-semibold text-slate-900 mb-1">{emptyTitle}</h3>
        <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
          {emptyDescription}
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
      {posts.map((post, idx) => (
        <Reveal key={post.id} delayMs={Math.min(idx * 60, 300)} className="h-full">
          <PostCard post={post} />
        </Reveal>
      ))}
    </div>
  );
};
