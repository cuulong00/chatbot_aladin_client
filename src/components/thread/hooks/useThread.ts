import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { useThreads } from "@/providers/Thread";
import { useQueryState, parseAsBoolean } from "nuqs";
import { useThreadState } from "./useThreadState";
import { useFileUpload } from "@/hooks/use-file-upload";
import { Client, Message as LangGraphMessage, Checkpoint } from "@langchain/langgraph-sdk";
import { v4 as uuidv4 } from "uuid";
import { toast } from "sonner";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useAgent } from "@/providers/Agent";
import { useArtifactContext, useArtifactOpen } from "../artifact";
import { ensureToolCallsHaveResponses } from "@/lib/ensure-tool-responses";
import { deduplicateReasoningSteps } from "./utils/deduplicateReasoningSteps";

export function useThread() {
  const { state, actions } = useThreadState();
  const {
    messages,
    isLoading,
    interrupt,
    error,
    localThreadId,
    streamController,
    isUserSubmitting,
    streamJustCompleted,
    recentlyResumed,
    userInfo,
    reasoningSteps,
    reasoningCompleted,
    currentMessageId,
    showReasoningWindow,
    firstTokenReceived,
    hideToolCalls,
    input,
    contentBlocks,
    dragOver,
  } = state;
  const {
    setMessages,
    setIsLoading,
    setInterrupt,
    setError,
    setLocalThreadId,
    setStreamController,
    setIsUserSubmitting,
    setStreamJustCompleted,
    setRecentlyResumed,
    setUserInfo,
    setReasoningSteps,
    setReasoningCompleted,
    setCurrentMessageId,
    setShowReasoningWindow,
    setFirstTokenReceived,
    setHideToolCalls,
    setInput,
    setContentBlocks,
    addContentBlock,
    removeContentBlock,
    setDragOver,
  } = actions;

  const { threads } = useThreads();
  const lastError = useRef<string | undefined>(undefined);
  const clientRef = useRef<Client | null>(null);
  const [artifactContext, setArtifactContext] = useArtifactContext();
  const [artifactOpen, closeArtifact] = useArtifactOpen();
  const { selectedAgent } = useAgent();

  const [threadId, _setThreadId] = useQueryState("threadId");
  const [chatHistoryOpen, setChatHistoryOpen] = useQueryState(
    "chatHistoryOpen",
    parseAsBoolean.withDefault(true),
  );

  const { handleFileUpload, dropRef, handlePaste } = useFileUpload({
    onUpload: addContentBlock,
    setDragOver,
  });

  const isLargeScreen = useMediaQuery("(min-width: 1024px)");

  useEffect(() => {
    if (!clientRef.current) {
      clientRef.current = new Client({
        apiUrl: process.env.NEXT_PUBLIC_DEPLOYMENT_URL || "https://ai-agent.onl/api",
      });
    }
    return () => {
      if (streamController) {
        streamController.abort();
        setStreamController(null);
      }
    };
  }, []);

  useEffect(() => {
    if (hideToolCalls === null) {
      setHideToolCalls(true);
    }
  }, [hideToolCalls, setHideToolCalls]);

  useEffect(() => {
    if (recentlyResumed) {
      const timer = setTimeout(() => setRecentlyResumed(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [recentlyResumed]);

  useEffect(() => {
    if (isUserSubmitting || isLoading || streamJustCompleted) {
      return;
    }
    if (threadId) {
      const foundThread = threads.find((t) => t.thread_id === threadId);
      if (
        foundThread &&
        foundThread.values &&
        typeof foundThread.values === "object" &&
        "messages" in foundThread.values &&
        Array.isArray((foundThread.values as any).messages)
      ) {
        const serverMessages = (foundThread.values as any).messages;
        const isDifferentThread = localThreadId !== threadId;
        if (isDifferentThread) {
          setMessages([...serverMessages]);
        } else {
          if (serverMessages.length > messages.length) {
            setMessages([...serverMessages]);
          }
        }
      } else {
        if (localThreadId !== threadId) {
          setMessages([]);
        }
      }
    } else {
      setMessages([]);
    }
  }, [threadId, threads, streamJustCompleted, localThreadId, isLoading, isUserSubmitting, setMessages]);

  useEffect(() => {
    if (streamJustCompleted) {
      const timer = setTimeout(() => setStreamJustCompleted(false), 1000);
      return () => clearTimeout(timer);
    }
  }, [streamJustCompleted]);

  useEffect(() => {
    if (threadId) {
      setLocalThreadId(threadId);
    } else if (!threadId && messages.length === 0) {
      setLocalThreadId(null);
    }
  }, [threadId, messages.length]);

  const setThreadId = useCallback((id: string | null, resetMessages = true) => {
    _setThreadId(id);
    setLocalThreadId(id);
    closeArtifact();
    setArtifactContext({});
    if (resetMessages) {
      setMessages([]);
    }
    setInterrupt(null);
    setError(null);
    setUserInfo(null);
    setIsUserSubmitting(false);
    setStreamJustCompleted(false);
    setRecentlyResumed(false);
    setReasoningSteps([]);
    setReasoningCompleted(false);
    setCurrentMessageId(null);
    setShowReasoningWindow(false);
    setFirstTokenReceived(false);
  }, [_setThreadId, setLocalThreadId, closeArtifact, setArtifactContext, setMessages, setInterrupt, setError, setUserInfo, setIsUserSubmitting, setStreamJustCompleted, setRecentlyResumed, setReasoningSteps, setReasoningCompleted, setCurrentMessageId, setShowReasoningWindow, setFirstTokenReceived]);

  useEffect(() => {
    if (!isLargeScreen && chatHistoryOpen) {
      // Logic for mobile overlay
    }
  }, [isLargeScreen, chatHistoryOpen]);

  useEffect(() => {
    if (!error || lastError.current === error) return;
    lastError.current = error;
    toast.error("An error occurred. Please try again.", {
      description: `<p><strong>Error:</strong> <code>${error}</code></p>`,
      richColors: true,
      closeButton: true,
    });
  }, [error]);

  const prevMessageLength = useRef(0);
  useEffect(() => {
    if (
      messages.length !== prevMessageLength.current &&
      messages?.length &&
      messages[messages.length - 1].type === "ai"
    ) {
      setFirstTokenReceived(true);
    }
    prevMessageLength.current = messages.length;
  }, [messages]);

  useEffect(() => {
    if (messages.length === 0 || isLoading || interrupt || recentlyResumed) {
      return;
    }
    const lastMessage = messages[messages.length - 1];
    if (lastMessage && lastMessage.type === "ai" && (lastMessage as any).tool_calls?.length > 0) {
      const contentString = typeof lastMessage.content === 'string' ? lastMessage.content : '';
      const hasSubstantialContent = contentString.trim().length > 100;
      const isResponseMessage = hasSubstantialContent && (contentString.includes('success') || contentString.includes('completed'));
      const justFinishedStreaming = streamJustCompleted && hasSubstantialContent;

      if (isResponseMessage || justFinishedStreaming) {
        return;
      }

      const sensitiveTools = ["book_hotel", "cancel_hotel", "update_hotel", "book_ticket", "cancel_ticket", "update_ticket_to_new_flight"];
      const pendingSensitiveToolCalls = (lastMessage as any).tool_calls.filter((tc: any) => {
        const isSensitive = sensitiveTools.includes(tc.name);
        const isPending = !tc.status || tc.status === 'pending' || (!tc.result && !tc.response);
        const messageHasSubstantialContent = typeof lastMessage.content === 'string' && lastMessage.content.trim().length > 50;
        const likelyExecuted = messageHasSubstantialContent && (tc.result || tc.response);
        return isSensitive && isPending && !likelyExecuted;
      });

      if (pendingSensitiveToolCalls.length > 0) {
        setInterrupt({
          type: "tool_confirmation",
          message: lastMessage,
          tool_calls: pendingSensitiveToolCalls,
          when: "before_tool_execution",
          source: "useEffect"
        });
      }
    }
  }, [messages, isLoading, interrupt, recentlyResumed, streamJustCompleted, setInterrupt]);

  const handleSubmit = useCallback(async (e: FormEvent) => {
    e.preventDefault();
    if ((input.trim().length === 0 && contentBlocks.length === 0) || isLoading) return;

    setFirstTokenReceived(false);
    setIsLoading(true);
    setIsUserSubmitting(true);
    setError(null);
    setInterrupt(null);
    setReasoningSteps([]);
    setReasoningCompleted(false);
    setCurrentMessageId(null);
    setShowReasoningWindow(true);

    const newHumanMessage: LangGraphMessage = {
      id: uuidv4(),
      type: "human",
      content: [
        ...(input.trim().length > 0 ? [{ type: "text", text: input }] : []),
        ...contentBlocks,
      ],
    };

    const toolMessages = ensureToolCallsHaveResponses(messages as any[]);
    let domain = selectedAgent?.domain || localStorage.getItem('selectedAgentDomain') || null;
    const context = {
      ...(Object.keys(artifactContext).length > 0 ? artifactContext : {}),
      ...(domain ? { domain } : {}),
    };

    setInput("");
    setContentBlocks([]);
    setMessages([...messages, newHumanMessage as any]);

    const placeholderAIMessage = { id: uuidv4(), type: "ai", content: "", reasoning_steps: [] };
    setMessages([...messages, newHumanMessage as any, placeholderAIMessage as any]);

    if (!clientRef.current) {
      clientRef.current = new Client({ apiUrl: process.env.NEXT_PUBLIC_DEPLOYMENT_URL || "https://ai-agent.onl/api" });
    }
    const client = clientRef.current;

    try {
      let thread_id = localThreadId;
      if (!thread_id) {
        const thread = await client.threads.create();
        thread_id = thread["thread_id"];
        setThreadId(thread_id, false);
        setLocalThreadId(thread_id);
      }

      if (!thread_id || typeof thread_id !== "string" || !/^[0-9a-fA-F-]{36}$/.test(thread_id)) {
        throw new Error("Invalid thread_id: " + String(thread_id));
      }

      const messagesWithUser = [...toolMessages, newHumanMessage];
      const streamInput = {
        messages: messagesWithUser,
        ...(Object.keys(context).length > 0 ? { context } : {}),
      };

      const controller = new AbortController();
      setStreamController(controller);

      let accumulated_content = "";
      let aiMessageId: string | null = null;
      let final_reasoning_steps: any[] = [];

      for await (const chunk of client.runs.stream(
        thread_id,
        "agent",
        { input: streamInput, streamSubgraphs: true, streamMode: ["values", "messages", "custom"] }
      )) {
        if (controller.signal.aborted) break;

        if (chunk.event === "custom" && (chunk.data as any)?.reasoning_step) {
          const step = (chunk.data as any).reasoning_step;
          const existingIndex = reasoningSteps.findIndex(s => s.node === step.node && s.status !== 'completed');
          if (existingIndex !== -1 && step.status === 'completed') {
            const newSteps = [...reasoningSteps];
            newSteps[existingIndex] = { node: step.node, summary: step.summary, description: step.summary, details: step.details || {} };
            setReasoningSteps(newSteps);
          } else if (existingIndex === -1) {
            setReasoningSteps([...reasoningSteps, { node: step.node, summary: step.summary, description: step.summary, details: step.details || {} }]);
          }
        }

        if (chunk.event?.startsWith("values|") && (chunk.data as any)?.reasoning_steps) {
          const incomingSteps = deduplicateReasoningSteps((chunk.data as any).reasoning_steps);
          setReasoningSteps(incomingSteps);
          final_reasoning_steps = [...incomingSteps];
        }

        if (chunk.event === "messages/partial" && Array.isArray(chunk.data)) {
          for (const item of chunk.data) {
            if (item.type === "ai" && typeof item.content === "string") {
              if (item.content.length > accumulated_content.length) {
                accumulated_content = item.content;
                aiMessageId = item.id || uuidv4();
                if (!currentMessageId) setCurrentMessageId(aiMessageId);
                // Compute new messages array based on current messages
                const existingIndex = messages.findIndex(msg => msg.type === "ai" && (msg.id === aiMessageId || (messages.indexOf(msg) === messages.length - 1 && msg.type === "ai")));
                if (existingIndex !== -1) {
                  setMessages(messages.map((msg, index) => index === existingIndex ? { ...msg, content: accumulated_content, id: aiMessageId } : msg) as any[]);
                } else {
                  setMessages([...messages, { id: aiMessageId, type: "ai", content: accumulated_content } as any]);
                }
              }
            }
          }
        }

        if (chunk.event.startsWith("values|") || chunk.event === "messages/complete" || chunk.event === "values") {
          if (chunk.data && typeof chunk.data === "object") {
            if ("interrupt" in chunk.data) {
              setInterrupt(chunk.data.interrupt);
            }
            // Further interrupt logic from original file...
          }
        }
      }

      if (aiMessageId && final_reasoning_steps.length > 0) {
        const uniqueFinalSteps = deduplicateReasoningSteps(final_reasoning_steps);
        setMessages(messages.map((m) => m.id === aiMessageId ? { ...m, reasoning_steps: uniqueFinalSteps } : m));
        setReasoningCompleted(true);
      }
    } catch (err: any) {
      setError(err?.message || String(err));
    } finally {
      setIsLoading(false);
      setStreamController(null);
      setIsUserSubmitting(false);
      setStreamJustCompleted(true);
    }
  }, [input, contentBlocks, isLoading, messages, selectedAgent, artifactContext, setInput, setContentBlocks, setMessages, setIsLoading, setIsUserSubmitting, setError, setInterrupt, setReasoningSteps, setReasoningCompleted, setCurrentMessageId, setShowReasoningWindow, setFirstTokenReceived, localThreadId, setThreadId, setLocalThreadId, setStreamController]);

  const handleRegenerate = useCallback(async (parentCheckpoint: Checkpoint | null | undefined) => {
    prevMessageLength.current -= 1;
    setFirstTokenReceived(false);
    setIsLoading(true);
    setError(null);
    setInterrupt(null);
    setShowReasoningWindow(true);
    setReasoningSteps([]);

    if (!clientRef.current || !localThreadId) return;
    const client = clientRef.current;

    if (!localThreadId || typeof localThreadId !== "string" || !/^[0-9a-fA-F-]{36}$/.test(localThreadId)) {
      setError("Invalid thread_id: " + String(localThreadId));
      setIsLoading(false);
      return;
    }

    try {
      let accumulated_content = "";
      let aiMessageId: string | null = null;
      let final_reasoning_steps: any[] = [];
      const streamPayload: any = {
        streamSubgraphs: true,
        streamMode: ["values", "messages", "custom"],
        ...(parentCheckpoint && { checkpoint: parentCheckpoint }),
      };

      for await (const chunk of client.runs.stream(localThreadId, "agent", streamPayload)) {
        // Simplified logic for brevity, would mirror handleSubmit's streaming logic
        if (chunk.event === "messages/partial" && Array.isArray(chunk.data)) {
          for (const item of chunk.data) {
            if (item.type === "ai" && typeof item.content === "string") {
              if (!aiMessageId) aiMessageId = typeof item.id === "string" ? item.id : uuidv4();
              if (item.content.length > accumulated_content.length) {
                accumulated_content = item.content;
                // Use current messages state directly
                const aiMsg: any = { ...item, id: String(aiMessageId), content: accumulated_content };
                if (messages.length && messages[messages.length - 1].type === "ai") {
                  setMessages([...messages.slice(0, -1), aiMsg]);
                } else {
                  setMessages([...messages, aiMsg]);
                }
              }
            }
          }
        }
      }
      // ... rest of regenerate logic
    } catch (err: any) {
      setError(err?.message || String(err));
    } finally {
      setIsLoading(false);
      setStreamJustCompleted(true);
    }
  }, [localThreadId, setIsLoading, setError, setInterrupt, setShowReasoningWindow, setReasoningSteps, setFirstTokenReceived, setMessages, setStreamJustCompleted]);

  const onContinue = useCallback(async () => {
    if (!clientRef.current) {
      clientRef.current = new Client({ apiUrl: process.env.NEXT_PUBLIC_DEPLOYMENT_URL || "https://ai-agent.onl/api" });
    }
    const currentThreadId = localThreadId || threadId;
    if (!currentThreadId || typeof currentThreadId !== "string" || !/^[0-9a-fA-F-]{36}$/.test(currentThreadId)) {
      setError("Invalid thread ID format - please start a new conversation");
      setInterrupt(null);
      return;
    }

    try {
      setInterrupt(null);
      setIsLoading(true);
      setError(null);
      setRecentlyResumed(true);

      const client = clientRef.current;
      if (!localThreadId && threadId) {
        setLocalThreadId(threadId);
      }

      let accumulated_content = "";
      let aiMessageId: string | null = null;

      for await (const chunk of client.runs.stream(
        currentThreadId,
        "agent",
        { input: null, streamSubgraphs: true, streamMode: ["values", "messages"] }
      )) {
        // Simplified logic for brevity
        if (chunk.event === "messages/partial" && Array.isArray(chunk.data)) {
          for (const item of chunk.data) {
            if (item.type === "ai" && typeof item.content === "string") {
              if (item.content.length > accumulated_content.length) {
                accumulated_content = item.content;
                aiMessageId = item.id || aiMessageId || uuidv4();
                const existingIndex = messages.findIndex(msg => msg.type === "ai" && (msg.id === aiMessageId || (messages.indexOf(msg) === messages.length - 1 && msg.type === "ai")));
                if (existingIndex !== -1) {
                  setMessages(messages.map((msg, index) => index === existingIndex ? { ...msg, content: accumulated_content, id: aiMessageId } : msg) as any[]);
                } else {
                  setMessages([...messages, { id: aiMessageId, type: "ai", content: accumulated_content } as any]);
                }
              }
            }
          }
        }
      }
    } catch (err: any) {
      setError(err?.message || "Failed to resume workflow");
    } finally {
      setIsLoading(false);
    }
  }, [localThreadId, threadId, setInterrupt, setIsLoading, setError, setRecentlyResumed, setLocalThreadId, setMessages]);

  return {
    state,
    actions,
    handleSubmit,
    handleRegenerate,
    handleFileUpload,
    dropRef,
    handlePaste,
    setThreadId,
    chatHistoryOpen,
    setChatHistoryOpen,
    isLargeScreen,
    onContinue,
    chatStarted: !!threadId || !!messages.length,
  };
}
