import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { workspaceService, type WorkspaceScope } from '../services/workspace.service';
import type {
  StreamConnectionStatus,
  WorkspaceMessage,
} from '../types/workspace.types';
import type { WorkspaceMessageFormValues } from '../schemas/workspace.schema';
import { ApiClientError } from '@/shared/lib/apiClient';

export function useWorkspaceChat(channel: string, scope: WorkspaceScope) {
  const queryClient = useQueryClient();
  const orgKey = scope.isStaff ? scope.orgId || 'none' : 'self';
  const enabled = !scope.isStaff || Boolean(scope.orgId);

  const [streamStatus, setStreamStatus] =
    React.useState<StreamConnectionStatus>('connecting');

  const threadsQuery = useQuery({
    queryKey: ['workspace-threads', orgKey],
    queryFn: () => workspaceService.listThreads(scope),
    enabled,
    refetchInterval: 8000,
  });

  const messagesQuery = useQuery({
    queryKey: ['workspace-messages', orgKey, channel],
    queryFn: () => workspaceService.listMessages(channel, scope, 100),
    enabled,
    refetchInterval: streamStatus === 'connected' ? 15000 : 4000,
  });

  React.useEffect(() => {
    const streamUrl = workspaceService.getStreamUrl(scope);
    if (!enabled || !streamUrl || typeof EventSource === 'undefined') {
      setStreamStatus('polling');
      return;
    }

    let isConnected = false;
    setStreamStatus('connecting');
    const es = new EventSource(streamUrl, { withCredentials: true });

    const connectTimer = window.setTimeout(() => {
      if (!isConnected) {
        es.close();
        setStreamStatus('polling');
      }
    }, 4000);

    const handleReady = () => {
      isConnected = true;
      window.clearTimeout(connectTimer);
      setStreamStatus('connected');
    };

    const handleMessageEvent = (event: MessageEvent) => {
      try {
        const incoming = JSON.parse(event.data) as WorkspaceMessage;
        queryClient.invalidateQueries({ queryKey: ['workspace-threads', orgKey] });
        if (incoming.channel === channel) {
          queryClient.setQueryData<WorkspaceMessage[]>(
            ['workspace-messages', orgKey, channel],
            (prev = []) => {
              if (prev.some((m) => m.id === incoming.id)) {
                return prev;
              }
              return [...prev, incoming];
            }
          );
        }
      } catch {
        // Ignore malformed SSE frames
      }
    };

    const handleError = () => {
      window.clearTimeout(connectTimer);
      es.close();
      setStreamStatus('polling');
    };

    const handlePageHide = () => {
      window.clearTimeout(connectTimer);
      es.close();
    };

    es.addEventListener('ready', handleReady);
    es.addEventListener('message', handleMessageEvent as EventListener);
    es.onerror = handleError;
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      window.clearTimeout(connectTimer);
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
          return [...prev, created];
        }
      );
      queryClient.invalidateQueries({ queryKey: ['workspace-threads', orgKey] });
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
    refetchMessages: messagesQuery.refetch,
    sendMessage: sendMutation.mutateAsync,
    isSending: sendMutation.isPending,
    sendError,
    streamStatus,
  };
}
