import { validate } from "uuid";
import { getApiKey } from "@/lib/api-key";
import { Thread } from "@langchain/langgraph-sdk";
import {
  createContext,
  useContext,
  ReactNode,
  useCallback,
  useState,
  Dispatch,
  SetStateAction,
  useEffect,
} from "react";
import { createAuthenticatedClient } from "./client";
import { logger } from "@/lib/logger";
import { useAuth } from "./Auth";

interface ThreadContextType {
  getThreads: () => Promise<Thread[]>;
  threads: Thread[];
  setThreads: Dispatch<SetStateAction<Thread[]>>;
  threadsLoading: boolean;
  setThreadsLoading: Dispatch<SetStateAction<boolean>>;
}

const ThreadContext = createContext<ThreadContextType | undefined>(undefined);

function getThreadSearchMetadata(
  assistantId: string,
): { graph_id: string } | { assistant_id: string } {
  if (validate(assistantId)) {
    return { assistant_id: assistantId };
  } else {
    return { graph_id: assistantId };
  }
}

export function ThreadProvider({ 
  children, 
  apiUrl, 
  assistantId 
}: { 
  children: ReactNode;
  apiUrl?: string;
  assistantId?: string;
}) {
  const [threads, setThreads] = useState<Thread[]>([]);
  const [threadsLoading, setThreadsLoading] = useState(false);
  const { user } = useAuth();

  // Add useEffect to log state changes
  useEffect(() => {
    logger.debug("ThreadProvider state changed", { 
      threadsLength: threads.length, 
      threadsLoading,
      threadsData: threads.map(t => t.thread_id),
      userId: user?.id
    });
  }, [threads, threadsLoading, user?.id]);

  logger.debug("ThreadProvider rendering", { 
    threadsLength: threads.length, 
    threadsLoading,
    apiUrl, 
    assistantId,
    userId: user?.id
  });

  const getThreads = useCallback(async (): Promise<Thread[]> => {
    if (!apiUrl || !assistantId) {
      logger.warn("Missing apiUrl or assistantId for thread fetch", { 
        apiUrl, 
        assistantId, 
        userId: user?.id 
      });
      return [];
    }
    
    if (!user) {
      logger.warn("No authenticated user for thread fetch", { 
        apiUrl, 
        assistantId 
      });
      return [];
    }
    
    logger.info("Fetching threads", { 
      apiUrl, 
      assistantId, 
      userId: user?.id 
    });
    
    try {
      const client = await createAuthenticatedClient(apiUrl, getApiKey() ?? undefined);
      
      const searchMetadata = getThreadSearchMetadata(assistantId);
      const threads = await client.threads.search({
        metadata: searchMetadata,
        limit: 100,
      });
      
      logger.info("Threads fetched successfully", { 
        threadsCount: threads.length,
        assistantId,
        userId: user?.id
      });
      return threads;
    } catch (error) {
      logger.error("Error fetching threads", { 
        error, 
        apiUrl, 
        assistantId,
        userId: user?.id,
        message: error instanceof Error ? error.message : "Unknown error"
      });
      
      // Propagate error to component for proper handling
      throw error;
    }
  }, [apiUrl, assistantId, user?.id]);

  const setThreadsCallback = useCallback((newThreads: SetStateAction<Thread[]>) => {
    logger.debug("setThreadsCallback called", { newThreads, userId: user?.id });
    setThreads(newThreads);
  }, [user?.id]);

  const setThreadsLoadingCallback = useCallback((loading: SetStateAction<boolean>) => {
    logger.debug("setThreadsLoadingCallback called", { loading, userId: user?.id });
    setThreadsLoading(loading);
  }, [user?.id]);

  const value = {
    getThreads,
    threads,
    setThreads: setThreadsCallback,
    threadsLoading,
    setThreadsLoading: setThreadsLoadingCallback,
  };

  return (
    <ThreadContext.Provider value={value}>{children}</ThreadContext.Provider>
  );
}

export function useThreads() {
  const context = useContext(ThreadContext);
  if (context === undefined) {
    throw new Error("useThreads must be used within a ThreadProvider");
  }
  return context;
}
