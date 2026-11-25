import * as React from 'react';
import type { RequestComment } from '../types/request.types';
import { Button } from '@/shared/ui/button';
import { Textarea } from '@/shared/ui/textarea';
import { Checkbox } from '@/shared/ui/checkbox';
import { Badge } from '@/shared/ui/badge';
import { Skeleton } from '@/shared/ui/skeleton';
import { formatDate } from '@/shared/lib/format';

export interface RequestCommentsProps {
  comments: RequestComment[];
  isLoading: boolean;
  onAddComment: (data: { body: string; is_internal?: boolean }) => Promise<void> | void;
  isAdding: boolean;
  addError?: string | null;
  isStaff: boolean;
}

export const RequestComments: React.FC<RequestCommentsProps> = ({
  comments,
  isLoading,
  onAddComment,
  isAdding,
  addError,
  isStaff,
}) => {
  const [body, setBody] = React.useState('');
  const [isInternal, setIsInternal] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;

    await onAddComment({
      body: body.trim(),
      is_internal: isStaff ? isInternal : false,
    });
    setBody('');
    setIsInternal(false);
  };

  return (
    <div className="space-y-6">
      {/* Comments List */}
      <div className="space-y-3">
        {isLoading ? (
          <div className="space-y-3 py-2">
            {[1, 2].map((i) => (
              <div key={i} className="p-3 rounded-lg border border-border bg-surface-raised space-y-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-10 w-full" />
              </div>
            ))}
          </div>
        ) : comments.length === 0 ? (
          <p className="text-xs text-text-muted py-6 text-center">
            Belum ada komentar atau diskusi pada request ini.
          </p>
        ) : (
          comments.map((comment) => (
            <div
              key={comment.id}
              className={`p-3.5 rounded-lg border text-sm transition-colors ${
                comment.is_internal
                  ? 'bg-warning-subtle/30 border-warning/30 text-text'
                  : 'bg-surface-raised border-border text-text'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-xs text-text">{comment.author_name}</span>
                  {comment.is_internal && (
                    <Badge variant="warning" size="sm">
                      Catatan Internal Staf
                    </Badge>
                  )}
                </div>
                <span className="text-xs text-text-muted">{formatDate(comment.created_at)}</span>
              </div>
              <p className="text-xs sm:text-sm text-text whitespace-pre-wrap leading-relaxed">
                {comment.body}
              </p>
            </div>
          ))
        )}
      </div>

      {/* Add Comment Form */}
      <form onSubmit={handleSubmit} className="space-y-3 pt-4 border-t border-border">
        {addError && (
          <div
            role="alert"
            className="p-2.5 text-xs rounded-md bg-danger-subtle text-danger border border-danger/20"
          >
            {addError}
          </div>
        )}

        <Textarea
          rows={3}
          placeholder="Tulis pesan atau catatan diskusi di sini..."
          value={body}
          onChange={(e) => setBody(e.target.value)}
          disabled={isAdding}
          aria-label="Isi komentar"
        />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {isStaff ? (
            <Checkbox
              label="Catatan internal"
              description="Hanya terlihat oleh staf engineering GiLabs"
              checked={isInternal}
              onChange={(e) => setIsInternal(e.target.checked)}
              disabled={isAdding}
            />
          ) : (
            <span />
          )}

          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={!body.trim() || isAdding}
            isLoading={isAdding}
            loadingText="Mengirim..."
            className="cursor-pointer self-end sm:self-auto"
          >
            Kirim Komentar
          </Button>
        </div>
      </form>
    </div>
  );
};
