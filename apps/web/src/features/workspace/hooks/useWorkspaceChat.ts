import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { workspaceService, type WorkspaceScope } from '../services/workspace.service';
import type {
  StreamConnectionStatus,
  WorkspaceMessage,
  WorkspaceThreadSummary,
} from '../types/workspace.types';
import type { WorkspaceMessageFormValues } from '../schemas/workspace.schema';
import { ApiClientError } from '@/shared/lib/apiClient';

function upsertThreadSummary(
  prev: WorkspaceThreadSummary[] = [],
  msg: WorkspaceMessage
): WorkspaceThreadSummary[] {
  const idx = prev.findIndex((t) => t.channel === msg.channel);
  if (idx === -1) {
    const nextItem: WorkspaceThreadSummary = {
      channel: msg.channel,
      request_ref: msg.request_ref,
      request_title_snapshot: msg.request_title_snapshot,
      last_message: msg.body || (msg.attachments?.length ? '[Lampiran media]' : ''),
      last_sender_name: msg.sender_name,
      last_message_at: msg.created_at,
      message_count: 1,
    };
    return [nextItem, ...prev];
  }

  const existing = prev[idx];
  const updated: WorkspaceThreadSummary = {
    ...existing,
    request_ref: msg.request_ref || existing.request_ref,
    request_title_snapshot: msg.request_title_snapshot || existing.request_title_snapshot,
    last_message: msg.body || (msg.attachments?.length ? '[Lampiran media]' : existing.last_message),
    last_sender_name: msg.sender_name,
    last_message_at: msg.created_at,
    message_count: existing.message_count + 1,
  };
  const next = [...prev];
  next.splice(idx, 1);
  return [updated, ...next];
}

export function useWorkspaceChat(channel: string, scope: WorkspaceScope) {
  const queryClient = useQueryClient();
  const orgKey = scope.isStaff ? scope.orgId || 'none' : 'self';
  const enabled = !scope.isStaff || Boolean(scope.orgId);

  const [streamStatus, setStreamStatus] =
    React.useState<StreamConnectionStatus>('connecting');
  const [hasMoreByChannel, setHasMoreByChannel] = React.useState<Record<string, boolean>>({});
  const [isLoadingOlder, setIsLoadingOlder] = React.useState(false);

  const lastMessageIdRef = React.useRef<string>('');
  const hadConnectedRef = React.useRef<boolean>(false);
  const channelCacheKey = `${orgKey}::${channel}`;

  const threadsQuery = useQuery({
    queryKey: ['workspace-threads', orgKey],
    queryFn: () => workspaceService.listThreads(scope),
    enabled,
    staleTime: 1000 * 60 * 5,
  });

  const messagesQuery = useQuery({
    queryKey: ['workspace-messages', orgKey, channel],
    queryFn: async () => {
      const page = await workspaceService.listMessagesPage(channel, scope, { limit: 30 });
      setHasMoreByChannel((prev) => ({ ...prev, [channelCacheKey]: page.hasMore }));
      return page.messages;
    },
    enabled,
    staleTime: 1000 * 60 * 5,
  });

  const hasMoreMessages = Boolean(hasMoreByChannel[channelCacheKey]);

  const loadOlderMessages = React.useCallback(async () => {
    const current =
      queryClient.getQueryData<WorkspaceMessage[]>(['workspace-messages', orgKey, channel]) ?? [];
    if (!hasMoreMessages || isLoadingOlder || current.length === 0) return;

    setIsLoadingOlder(true);
    try {
      const page = await workspaceService.listMessagesPage(channel, scope, {
        limit: 30,
        beforeId: current[0].id,
      });
      setHasMoreByChannel((prev) => ({ ...prev, [channelCacheKey]: page.hasMore }));
      if (page.messages.length > 0) {
        queryClient.setQueryData<WorkspaceMessage[]>(
          ['workspace-messages', orgKey, channel],
          (prev = []) => {
            const seen = new Set(prev.map((m) => m.id));
            const olderUnique = page.messages.filter((m) => !seen.has(m.id));
            if (olderUnique.length === 0) return prev;
            return [...olderUnique, ...prev];
          }
        );
      }
    } finally {
      setIsLoadingOlder(false);
    }
  }, [channel, channelCacheKey, hasMoreMessages, isLoadingOlder, orgKey, queryClient, scope]);

  React.useEffect(() => {
    const list = messagesQuery.data;
    if (list && list.length > 0) {
      lastMessageIdRef.current = list[list.length - 1].id;
    } else {
      lastMessageIdRef.current = '';
    }
  }, [messagesQuery.data, channel, orgKey]);

  React.useEffect(() => {
    const streamUrl = workspaceService.getStreamUrl(scope);
    if (!enabled || !streamUrl || typeof EventSource === 'undefined') {
      setStreamStatus('reconnecting');
      return;
    }

    hadConnectedRef.current = false;
    setStreamStatus('connecting');
    const es = new EventSource(streamUrl, { withCredentials: true });

    const syncDeltaOnReconnect = async () => {
      if (!hadConnectedRef.current) {
        hadConnectedRef.current = true;
        return;
      }
      const afterId = lastMessageIdRef.current;
      try {
        const delta = await workspaceService.listMessages(channel, scope, 100, afterId || undefined);
        if (delta.length === 0) return;
        queryClient.setQueryData<WorkspaceMessage[]>(
          ['workspace-messages', orgKey, channel],
          (prev = []) => {
            const seen = new Set(prev.map((m) => m.id));
            const additions = delta.filter((m) => !seen.has(m.id));
            if (additions.length === 0) return prev;
            const merged = [...prev, ...additions];
            lastMessageIdRef.current = merged[merged.length - 1].id;
            return merged;
          }
        );
        queryClient.setQueryData<WorkspaceThreadSummary[]>(
          ['workspace-threads', orgKey],
          (prev = []) => {
            let next = prev;
            for (const msg of delta) {
              next = upsertThreadSummary(next, msg);
            }
            return next;
          }
        );
      } catch {
        // Keep cached messages intact; next reconnect or manual retry handles recovery
      }
    };

    const handleReady = () => {
      setStreamStatus('connected');
      void syncDeltaOnReconnect();
    };

    const handleMessageEvent = (event: MessageEvent) => {
      try {
        const incoming = JSON.parse(event.data) as WorkspaceMessage;
        queryClient.setQueryData<WorkspaceThreadSummary[]>(
          ['workspace-threads', orgKey],
          (prev = []) => upsertThreadSummary(prev, incoming)
        );
        if (incoming.channel === channel) {
          queryClient.setQueryData<WorkspaceMessage[]>(
            ['workspace-messages', orgKey, channel],
            (prev = []) => {
              if (prev.some((m) => m.id === incoming.id)) {
                return prev;
              }
              lastMessageIdRef.current = incoming.id;
              return [...prev, incoming];
            }
          );
        }
      } catch {
        // Ignore malformed SSE frames
      }
    };

    // Do NOT call es.close() on transient errors so browser EventSource auto-reconnects seamlessly
    const handleError = () => {
      setStreamStatus('reconnecting');
    };

    const handlePageHide = () => {
      es.close();
    };

    es.addEventListener('ready', handleReady);
    es.addEventListener('message', handleMessageEvent as EventListener);
    es.onerror = handleError;
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      window.removeEventListener('pagehide', handlePageHide);
      es.removeEventListener('ready', handleReady);
      es.removeEventListener('message', handleMessageEvent as EventListener);
      es.close();
    };
  }, [channel, enabled, orgKey, queryClient, scope.isStaff, scope.orgId]);

  const sendMutation = useMutation({
    mutationFn: (payload: WorkspaceMessageFormValues & { orgIdOverride?: string }) => {
      const { orgIdOverride, ...rest } = payload;
      return workspaceService.sendMessage(rest, {
        ...scope,
        orgId: orgIdOverride || scope.orgId,
      });
    },
    onSuccess: (created) => {
      queryClient.setQueryData<WorkspaceMessage[]>(
        ['workspace-messages', orgKey, created.channel],
        (prev = []) => {
          if (prev.some((m) => m.id === created.id)) {
            return prev;
          }
          if (created.channel === channel) {
            lastMessageIdRef.current = created.id;
          }
          return [...prev, created];
        }
      );
      queryClient.setQueryData<WorkspaceThreadSummary[]>(
        ['workspace-threads', orgKey],
        (prev = []) => upsertThreadSummary(prev, created)
      );
    },
  });

  const sendError =
    sendMutation.error instanceof ApiClientError
      ? sendMutation.error.message
      : sendMutation.error
        ? 'Gagal mengirim pesan. Silakan coba lagi.'
        : null;

  return {
    threads: threadsQuery.data || [],
    messages: messagesQuery.data || [],
    isLoadingMessages: messagesQuery.isLoading,
    isMessagesError: messagesQuery.isError,
    hasMoreMessages,
    isLoadingOlderMessages: isLoadingOlder,
    loadOlderMessages,
    refetchMessages: messagesQuery.refetch,
    sendMessage: sendMutation.mutateAsync,
    isSending: sendMutation.isPending,
    sendError,
    streamStatus,
  };
}
