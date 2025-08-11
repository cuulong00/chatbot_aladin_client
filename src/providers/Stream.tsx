import React, {
  createContext,
  useContext,
  ReactNode,
  useState,
  useEffect,
} from "react";
import { useStream } from "@langchain/langgraph-sdk/react";
import { type Message } from "@langchain/langgraph-sdk";
import {
  uiMessageReducer,
  isUIMessage,
  isRemoveUIMessage,
  type UIMessage,
  type RemoveUIMessage,
} from "@langchain/langgraph-sdk/react-ui";
import { useQueryState } from "nuqs";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { LangGraphLogoSVG } from "@/components/icons/langgraph";
import { Label } from "@/components/ui/label";
import { ArrowRight } from "lucide-react";
import { PasswordInput } from "@/components/ui/password-input";
import { getApiKey } from "@/lib/api-key";
import { ThreadProvider } from "./Thread";
import { toast } from "sonner";
import { httpClient } from "@/lib/http-client";
import { logger } from "@/lib/logger";
import { useAuth } from "./Auth";
import { supabase } from "@/lib/supabase";

export type StateType = { messages: Message[]; ui?: UIMessage[] };

const useTypedStream = useStream<
  StateType,
  {
    UpdateType: {
      messages?: Message[] | Message | string;
      ui?: (UIMessage | RemoveUIMessage)[] | UIMessage | RemoveUIMessage;
      context?: Record<string, unknown>;
    };
    CustomEventType: UIMessage | RemoveUIMessage;
  }
>;

type StreamContextType = ReturnType<typeof useTypedStream>;
const StreamContext = createContext<StreamContextType | undefined>(undefined);

async function sleep(ms = 4000) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function checkGraphStatus(
  apiUrl: string,
  apiKey: string | null,
  authenticatedFetch?: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>
): Promise<boolean> {
  try {
    logger.debug("Checking graph status", { apiUrl, hasAuthenticatedFetch: !!authenticatedFetch });
    
    const requestOptions = {
      signal: AbortSignal.timeout(5000), // 5 second timeout
      ...(apiKey && !authenticatedFetch && {
        headers: {
          "X-Api-Key": apiKey,
        },
      }),
    };
    
    // Use authenticated fetch if available, otherwise fallback to regular fetch
    const fetchFn = authenticatedFetch || fetch;
    const res = await fetchFn(`${apiUrl}/info`, requestOptions);
    
    if (!res.ok) {
      logger.warn('Graph status check failed', { 
        apiUrl, 
        status: res.status, 
        statusText: res.statusText,
        hasAuthenticatedFetch: !!authenticatedFetch
      });
      return false;
    }

    logger.debug("Graph status check successful", { 
      apiUrl, 
      status: res.status,
      hasAuthenticatedFetch: !!authenticatedFetch
    });
    
    return true;
  } catch (error) {
    logger.warn("Graph status check failed", { 
      error, 
      apiUrl,
      hasAuthenticatedFetch: !!authenticatedFetch,
      message: error instanceof Error ? error.message : "Unknown error"
    });
    return false;
  }
}

const StreamSession = ({
  children,
  apiKey,
  apiUrl,
  assistantId,
}: {
  children: ReactNode;
  apiKey: string | null;
  apiUrl: string;
  assistantId: string;
}) => {
  const [threadId, setThreadId] = useQueryState("threadId");
  const { user } = useAuth();
  
  const streamValue = useTypedStream({
    apiUrl,
    apiKey: apiKey ?? undefined,
    assistantId,
    threadId: threadId ?? null,
    onCustomEvent: (event, options) => {
      if (isUIMessage(event) || isRemoveUIMessage(event)) {
        options.mutate((prev) => {
          const ui = uiMessageReducer(prev.ui ?? [], event);
          return { ...prev, ui };
        });
      }
    },
    onThreadId: (id) => {
      setThreadId(id);
      // Note: Thread refreshing will be handled by ThreadProvider directly
    },
  });

  useEffect(() => {
    checkGraphStatus(apiUrl, apiKey, undefined).then((ok) => {
      if (!ok) {
        toast.error("Failed to connect to LangGraph server", {
          description: () => (
            <p>
              Please ensure your graph is running at <code>{apiUrl}</code> and
              your API key is correctly set (if connecting to a deployed graph).
            </p>
          ),
          duration: 10000,
          richColors: true,
          closeButton: true,
        });
      }
    }).catch(error => {
      console.error('Error in graph status check:', error);
    });
  }, [apiKey, apiUrl]);

  // Validate required parameters after hooks
  if (!apiUrl || !assistantId) {
    console.error('Missing required parameters:', { apiUrl, assistantId });
    return <div>Error: Missing required parameters</div>;
  }

  return (
    <StreamContext.Provider value={streamValue}>
      <ThreadProvider apiUrl={apiUrl} assistantId={assistantId}>
        {children}
      </ThreadProvider>
    </StreamContext.Provider>
  );
};

// Default values for the form
const DEFAULT_API_URL = "https://ai-agent.onl/api";
const DEFAULT_ASSISTANT_ID = "agent";

export const StreamProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  // Get environment variables
  const envApiUrl: string | undefined = process.env.NEXT_PUBLIC_API_URL;
  const envAssistantId: string | undefined =
    process.env.NEXT_PUBLIC_ASSISTANT_ID;

  console.log("🌍 StreamProvider: Environment variables:", {
    envApiUrl,
    envAssistantId,
    NODE_ENV: process.env.NODE_ENV
  });

  // Use URL params with env var fallbacks
  const [apiUrl, setApiUrl] = useQueryState("apiUrl", {
    defaultValue: envApiUrl || "",
  });
  const [assistantId, setAssistantId] = useQueryState("assistantId", {
    defaultValue: envAssistantId || "",
  });

  console.log("🔍 StreamProvider: URL state values:", {
    apiUrl,
    assistantId,
    envApiUrl,
    envAssistantId
  });

  // For API key, use localStorage with env var fallback
  const [apiKey, _setApiKey] = useState(() => {
    const storedKey = getApiKey();
    return storedKey || "";
  });

  const setApiKey = (key: string) => {
    window.localStorage.setItem("lg:chat:apiKey", key);
    _setApiKey(key);
  };

  // Determine final values to use, prioritizing URL params then env vars
  const finalApiUrl = (apiUrl && apiUrl.trim()) || envApiUrl;
  const finalAssistantId = (assistantId && assistantId.trim()) || envAssistantId;

  console.log("🎯 StreamProvider: Final values:", {
    finalApiUrl,
    finalAssistantId,
    apiUrlLength: apiUrl?.length || 0,
    assistantIdLength: assistantId?.length || 0,
    envApiUrlLength: envApiUrl?.length || 0,
    envAssistantIdLength: envAssistantId?.length || 0
  });

  // Show the form if we: don't have an API URL, or don't have an assistant ID
  if (!finalApiUrl || !finalAssistantId) {
    console.log("⚠️ StreamProvider: Hiển thị form cấu hình vì thiếu tham số:", {
      finalApiUrl,
      finalAssistantId
    });
    return (
      <div className="flex min-h-screen w-full items-center justify-center p-4">
        <div className="animate-in fade-in-0 zoom-in-95 bg-background flex max-w-3xl flex-col rounded-lg border shadow-lg">
          <div className="mt-14 flex flex-col gap-2 border-b p-6">
            <div className="flex flex-col items-start gap-2">
              <LangGraphLogoSVG className="h-7" />
              <h1 className="text-xl font-semibold tracking-tight">
                Agent Chat
              </h1>
            </div>
            <p className="text-muted-foreground">
              Welcome to Agent Chat! Before you get started, you need to enter
              the URL of the deployment and the assistant / graph ID.
            </p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();

              const form = e.target as HTMLFormElement;
              const formData = new FormData(form);
              const apiUrl = formData.get("apiUrl") as string;
              const assistantId = formData.get("assistantId") as string;
              const apiKey = formData.get("apiKey") as string;

              setApiUrl(apiUrl);
              setApiKey(apiKey);
              setAssistantId(assistantId);

              form.reset();
            }}
            className="bg-muted/50 flex flex-col gap-6 p-6"
          >
            <div className="flex flex-col gap-2">
              <Label htmlFor="apiUrl">
                Deployment URL<span className="text-rose-500">*</span>
              </Label>
              <p className="text-muted-foreground text-sm">
                This is the URL of your LangGraph deployment. Can be a local, or
                production deployment.
              </p>
              <Input
                id="apiUrl"
                name="apiUrl"
                className="bg-background"
                defaultValue={apiUrl || DEFAULT_API_URL}
                required
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="assistantId">
                Assistant / Graph ID<span className="text-rose-500">*</span>
              </Label>
              <p className="text-muted-foreground text-sm">
                This is the ID of the graph (can be the graph name), or
                assistant to fetch threads from, and invoke when actions are
                taken.
              </p>
              <Input
                id="assistantId"
                name="assistantId"
                className="bg-background"
                defaultValue={assistantId || DEFAULT_ASSISTANT_ID}
                required
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="apiKey">LangSmith API Key</Label>
              <p className="text-muted-foreground text-sm">
                This is <strong>NOT</strong> required if using a local LangGraph
                server. This value is stored in your browser's local storage and
                is only used to authenticate requests sent to your LangGraph
                server.
              </p>
              <PasswordInput
                id="apiKey"
                name="apiKey"
                defaultValue={apiKey ?? ""}
                className="bg-background"
                placeholder="lsv2_pt_..."
              />
            </div>

            <div className="mt-2 flex justify-end">
              <Button
                type="submit"
                size="lg"
              >
                Continue
                <ArrowRight className="size-5" />
              </Button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <StreamSession
      apiKey={apiKey}
      apiUrl={finalApiUrl}
      assistantId={finalAssistantId}
    >
      {children}
    </StreamSession>
  );
};

// Create a custom hook to use the context
export const useStreamContext = (): StreamContextType => {
  const context = useContext(StreamContext);
  if (context === undefined) {
    throw new Error("useStreamContext must be used within a StreamProvider");
  }
  return context;
};

export default StreamContext;
