import { Button } from "@/components/ui/button";
import { useThreads } from "@/providers/Thread";
import { Thread } from "@langchain/langgraph-sdk";
import { useEffect, useState, useCallback } from "react";

import { getContentString } from "../utils";
import { useQueryState } from "nuqs";
import { Skeleton } from "@/components/ui/skeleton";
import { logger } from "@/lib/logger";
import { useAuth } from "@/providers/Auth";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, RefreshCw } from "lucide-react";
import { ConnectionStatus } from "@/components/ui/connection-status";
import { getApiKey } from "@/lib/api-key";

function ThreadList({
  threads,
  onThreadClick,
}: {
  threads: Thread[];
  onThreadClick?: (threadId: string) => void;
}) {
  const [threadId, setThreadId] = useQueryState("threadId");

  return (
    <div className="flex h-full w-full flex-col items-start justify-start gap-[7px] overflow-y-scroll [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-gray-300 [&::-webkit-scrollbar-track]:bg-transparent p-2">
      {threads.map((t) => {
        let itemText = t.thread_id;
        if (
          typeof t.values === "object" &&
          t.values &&
          "messages" in t.values &&
          Array.isArray(t.values.messages) &&
          t.values.messages?.length > 0
        ) {
          const firstMessage = t.values.messages[0];
          itemText = getContentString(firstMessage.content);
        }

        const isSelected = threadId === t.thread_id;

        return (
          <Button
            key={t.thread_id}
            variant="outline"
            className={`h-auto w-full justify-start py-3 px-4 text-left text-xs cursor-pointer transition-all duration-200 rounded-lg overflow-hidden text-ellipsis whitespace-nowrap max-w-full ${isSelected
                ? "bg-blue-100 border-blue-300 text-blue-900 shadow-md hover:bg-blue-150"
                : "bg-white hover:bg-gray-50 border-gray-200 text-gray-700"
              }`}
            onClick={() => {
              setThreadId(t.thread_id);
              onThreadClick?.(t.thread_id);
            }}
          >
            {itemText.length > 60 ? itemText.slice(0, 60) + '…' : itemText}
          </Button>
        );
      })}
    </div>
  );
}

function ThreadListSkeleton() {
  return (
    <div className="flex h-full w-full flex-col items-start justify-start gap-[7px] overflow-y-scroll [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-gray-300 [&::-webkit-scrollbar-track]:bg-transparent p-2">
      {Array.from({ length: 5 }).map((_, index) => (
        <Skeleton
          key={index}
          className="h-10 w-full rounded-lg"
        />
      ))}
    </div>
  );
}

export default function ThreadHistory() {
  const { getThreads, threads, setThreads, threadsLoading, setThreadsLoading } =
    useThreads();
  const { user } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [hasAttemptedFetch, setHasAttemptedFetch] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const maxRetries = 3;

  const fetchThreads = useCallback(async (isRetry = false) => {
    if (!user) {
      logger.warn("No authenticated user for thread fetch");
      return;
    }

    // If it's a retry, increment retry count
    if (isRetry) {
      setRetryCount(prev => prev + 1);
    } else {
      setRetryCount(0);
    }

    setError(null);
    setThreadsLoading(true);
    setHasAttemptedFetch(true);

    try {
      logger.info("Fetching threads for user", {
        userId: user.id,
        isRetry,
        retryCount: isRetry ? retryCount + 1 : 0
      });

      const fetchedThreads = await getThreads();
      setThreads(fetchedThreads);
      setRetryCount(0); // Reset retry count on success

      logger.info("Threads loaded successfully", {
        userId: user.id,
        threadsCount: fetchedThreads.length
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to load threads";
      logger.error("Error loading threads", {
        error,
        userId: user.id,
        message: errorMessage,
        retryCount: isRetry ? retryCount + 1 : 0
      });
      setError(errorMessage);
    } finally {
      setThreadsLoading(false);
    }
  }, [user, getThreads, setThreads, setThreadsLoading, retryCount]);

  // Only fetch threads once when component mounts and user is available
  useEffect(() => {
    if (user && !hasAttemptedFetch && !threadsLoading) {
      fetchThreads(false);
    }
  }, [user, hasAttemptedFetch, threadsLoading]); // Removed fetchThreads from dependencies

  const handleRetry = () => {
    if (retryCount < maxRetries) {
      fetchThreads(true);
    }
  };

  if (!user) {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <p className="text-sm text-muted-foreground">Please log in to view chat history</p>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full flex-col bg-gray-50 relative">
      {/* Header với style giống panel bên phải */}
      <div className="flex items-center justify-between p-2 bg-white border-b border-gray-200 flex-shrink-0">
        <div className="flex-1 pl-2">
          <h2 className="text-lg font-bold text-gray-900">Chat History</h2>
          <p className="text-xs text-gray-600">Previous conversations and sessions</p>
        </div>
      </div>

      <div className="flex-1 px-3 py-3 overflow-y-auto min-h-0 pb-20">
        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="font-medium">Load Error</span>
                  {retryCount < maxRetries && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleRetry}
                      disabled={threadsLoading}
                      className="gap-1"
                    >
                      <RefreshCw className={`h-3 w-3 ${threadsLoading ? 'animate-spin' : ''}`} />
                      Retry ({retryCount}/{maxRetries})
                    </Button>
                  )}
                </div>
                <p className="text-sm text-gray-600">
                  {error.includes('ERR_CONNECTION_REFUSED') || error.includes('Failed to fetch')
                    ? 'Failed to load chat history. This may be due to server connection issues.'
                    : error
                  }
                </p>
                {retryCount >= maxRetries && (
                  <p className="text-xs text-gray-500">
                    Maximum retry attempts reached. Try refreshing the page or check server connection.
                  </p>
                )}
              </div>
            </AlertDescription>
          </Alert>
        )}

        {/* Show loading only when actively fetching */}
        {threadsLoading && (
          <div className="flex flex-col items-center justify-center h-32 gap-2">
            <RefreshCw className="h-6 w-6 animate-spin text-blue-600" />
            <p className="text-sm text-gray-600">
              {retryCount > 0 ? `Retrying... (${retryCount}/${maxRetries})` : 'Loading chat history...'}
            </p>
          </div>
        )}

        {/* Show empty state when no threads and no error */}
        {!threadsLoading && !error && threads.length === 0 && hasAttemptedFetch && (
          <div className="flex flex-col items-center justify-center h-32 gap-2 text-gray-500">
            <p className="text-sm">No chat history found</p>
            <p className="text-xs">Start a new conversation to see it here</p>
          </div>
        )}

        {/* Show threads list */}
        {!threadsLoading && !error && threads.length > 0 && (
          <ThreadList threads={threads} />
        )}

        {/* Show skeleton only on initial load */}
        {threadsLoading && !hasAttemptedFetch && !error && (
          <ThreadListSkeleton />
        )}
      </div>

      {/* Connection Status at bottom - fixed footer */}
      <div className="absolute bottom-0 left-0 right-0 border-t bg-white flex-shrink-0 z-20 px-1.5 py-1 pb-[5px]">
        <ConnectionStatus
          apiUrl={process.env.NEXT_PUBLIC_API_URL || 'https://ai-agent.onl/api'}
          apiKey={getApiKey() ?? undefined}
          compact={true}
        />
      </div>
    </div>
  );
}
