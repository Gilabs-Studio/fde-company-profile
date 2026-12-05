import * as React from "react";
import { ExternalLink, FileText, Link2, RotateCcw, Send } from "lucide-react";
import { Link } from "@/i18n/routing";
import { Modal } from "@/components/ui/modal";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateID } from "@/shared/lib/format";
import type { CommentItem, RequestItem } from "../types/request.types";

export interface RequestDetailModalProps {
  request: RequestItem | null;
  onClose: () => void;
  comments?: CommentItem[];
  isCommentsLoading?: boolean;
  isCommentsError?: boolean;
  onRetryComments?: () => void;
  onAddComment?: (body: string) => Promise<unknown> | void;
  isAddingComment?: boolean;
  addCommentError?: string | null;
}

export function RequestDetailModal({
  request,
  onClose,
  comments = [],
  isCommentsLoading = false,
  isCommentsError = false,
  onRetryComments,
  onAddComment,
  isAddingComment = false,
  addCommentError = null,
}: RequestDetailModalProps) {
  const [commentBody, setCommentBody] = React.useState("");
  const [validationError, setValidationError] = React.useState<string | null>(null);

  React.useEffect(() => {
    setCommentBody("");
    setValidationError(null);
  }, [request?.id]);

  if (!request) return null;

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddComment) return;

    const trimmed = commentBody.trim();
    if (!trimmed) {
      setValidationError("Isi komentar tidak boleh kosong.");
      return;
    }

    setValidationError(null);
    try {
      await onAddComment(trimmed);
      setCommentBody("");
    } catch {
      // Error surfaced via addCommentError prop
    }
  };

  return (
    <Modal
      isOpen={Boolean(request)}
      onClose={onClose}
      title={`#${request.request_number} ${request.title}`}
      description={`Diajukan pada ${formatDateID(request.created_at)} oleh ${request.requested_by_name || "Tim"}`}
    >
      <div className="space-y-4 pt-1">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={request.status} />
          <Badge variant="secondary" className="capitalize">
            {request.kind}
          </Badge>
          <Badge variant="outline" className="capitalize">
            Prioritas: {request.priority}
          </Badge>
          <Badge variant="outline" className="capitalize">
            UI: {request.ui_style || "modern"} • {request.color_theme || "obsidian"}
          </Badge>
        </div>

        {(request.estimated_duration || request.developer_note || (request.roadmap_items && request.roadmap_items.length > 0)) && (
          <div className="rounded-xl border border-border/60 bg-surface-raised p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-foreground">Konfirmasi Developer</span>
              <span className={request.estimated_duration ? "text-success font-medium" : "text-warning font-medium"}>
                {request.estimated_duration || "Menunggu konfirmasi"}
              </span>
            </div>
            {request.developer_note && (
              <p className="text-xs text-muted-foreground leading-relaxed">
                {request.developer_note}
              </p>
            )}
            {request.roadmap_items && request.roadmap_items.length > 0 && (
              <div className="pt-1 space-y-1">
                <div className="text-xs font-medium text-foreground">Prioritas Fitur:</div>
                <ol className="space-y-1">
                  {request.roadmap_items.map((item, idx) => (
                    <li key={item.id || idx} className="text-xs text-muted-foreground flex items-center justify-between gap-2">
                      <span>{idx + 1}. {item.title}</span>
                      <span className={item.done ? "text-success" : "text-muted-foreground"}>
                        {item.done ? "Selesai" : "Antrean"}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        )}

        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-foreground">Deskripsi</div>
          <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-wrap">
            {request.description || "Tidak ada deskripsi tambahan."}
          </p>
        </div>

        {request.acceptance_criteria && request.acceptance_criteria !== "-" && (
          <div className="space-y-1.5 pt-2 border-t border-border/40">
            <div className="text-xs font-semibold text-foreground">Acceptance Criteria</div>
            <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-wrap">
              {request.acceptance_criteria}
            </p>
          </div>
        )}

        {request.reference_media && request.reference_media.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-border/40">
            <div className="text-xs font-semibold text-foreground">
              Lampiran &amp; Tautan Referensi ({request.reference_media.length})
            </div>
            <ul className="space-y-1.5">
              {request.reference_media.map((media, idx) => {
                const externalUrl = media.external_url?.trim();
                const isDrive = Boolean(
                  externalUrl && /^https:\/\/(drive|docs)\.google\.com\//i.test(externalUrl)
                );
                if (isDrive && externalUrl) {
                  return (
                    <li
                      key={`${externalUrl}-${idx}`}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border/60 bg-surface-raised px-2.5 py-2 text-xs"
                    >
                      <a
                        href={externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 min-w-0 flex-1 text-link hover:underline cursor-pointer"
                      >
                        <Link2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          {media.original_name || "Tautan Google Drive"} — {externalUrl}
                        </span>
                        <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                      </a>
                    </li>
                  );
                }
                return (
                  <li
                    key={`${media.asset_id || media.original_name}-${idx}`}
                    className="flex items-center gap-2 rounded-lg border border-border/60 bg-surface-raised px-2.5 py-2 text-xs text-muted-foreground"
                  >
                    <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{media.original_name}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <div className="space-y-3 pt-3 border-t border-border/40">
          <div className="text-xs font-semibold text-foreground">Komentar</div>

          {isCommentsLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : isCommentsError ? (
            <div className="rounded-xl border border-border/60 bg-background/60 p-3 flex items-center justify-between gap-3">
              <span className="text-xs text-destructive">Gagal memuat komentar.</span>
              {onRetryComments && (
                <Button type="button" variant="secondary" size="sm" onClick={onRetryComments}>
                  <RotateCcw className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                  Coba Lagi
                </Button>
              )}
            </div>
          ) : comments.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Belum ada komentar. Tambahkan catatan atau pertanyaan terkait request ini.
            </p>
          ) : (
            <div className="max-h-48 overflow-y-auto space-y-2.5 pr-1">
              {comments.map((comment) => (
                <div
                  key={comment.id}
                  className="rounded-xl border border-border/60 bg-background/60 px-3 py-2.5 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-foreground">
                      {comment.author_name || "Tim"}
                    </span>
                    <span className="text-muted-foreground">
                      {formatDateID(comment.created_at)}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-wrap">
                    {comment.body}
                  </p>
                </div>
              ))}
            </div>
          )}

          {onAddComment && (
            <form onSubmit={handleSubmitComment} className="space-y-2 pt-1">
              <div className="flex items-center gap-2">
                <Input
                  type="text"
                  aria-label="Tulis komentar"
                  placeholder="Tulis komentar untuk tim..."
                  value={commentBody}
                  onChange={(e) => {
                    setCommentBody(e.target.value);
                    if (validationError) setValidationError(null);
                  }}
                  disabled={isAddingComment}
                />
                <Button
                  type="submit"
                  size="sm"
                  disabled={isAddingComment}
                  className="min-h-11 sm:min-h-9 shrink-0"
                >
                  <Send className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                  <span>{isAddingComment ? "Mengirim..." : "Kirim"}</span>
                </Button>
              </div>
              {(validationError || addCommentError) && (
                <p className="text-xs text-destructive" role="alert">
                  {validationError || addCommentError}
                </p>
              )}
            </form>
          )}
        </div>

        <div className="flex justify-between items-center pt-2 gap-2">
          <Link
            href={`/workspace?request=${request.id}`}
            onClick={onClose}
            className="text-xs font-medium text-link hover:underline cursor-pointer"
          >
            Buka di Workspace &rarr;
          </Link>
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Tutup
          </Button>
        </div>
      </div>
    </Modal>
  );
}
