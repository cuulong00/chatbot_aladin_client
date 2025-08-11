import { FormEvent, useCallback, ChangeEvent, useState, useEffect } from "react";
import { useThreadState } from "./useThreadState";
import { useFileUpload } from "@/hooks/use-file-upload";
import { v4 as uuidv4 } from "uuid";
import { Client, Message as LangGraphMessage } from "@langchain/langgraph-sdk";
import { toast } from "sonner";
import { ensureToolCallsHaveResponses } from "@/lib/ensure-tool-responses";
import { useAgent } from "@/providers/Agent";
import { useArtifactContext } from "../artifact";
import { useThreads } from "@/providers/Thread";
import { useQueryState } from "nuqs";

export function useThreadLogic() {
  const { state, actions } = useThreadState();
  const { selectedAgent } = useAgent();
  const [artifactContext, setArtifactContext] = useArtifactContext();
  const [chatHistoryOpen, setChatHistoryOpen] = useState(true);
  const [isLargeScreen, setIsLargeScreen] = useState(false);
  const [currentThreadId, setCurrentThreadId] = useState<string | null>(null);
  const { threads } = useThreads(); // Add this to get threads context
  const [threadId, _setThreadId] = useQueryState("threadId"); // Manage URL parameter

  const {
    messages,
    input,
    contentBlocks,
    localThreadId,
    isUserSubmitting,
    isLoading,
    interrupt,
    streamJustCompleted,
    recentlyResumed,
  } = state;
  const {
    addMessage,
    setIsUserSubmitting,
    setStreamController,
    setError,
    setInput,
    setContentBlocks,
    setLocalThreadId,
    updateLastMessage,
    processStreamingChunk,
    streamingComplete,
    addContentBlock,
    setDragOver,
    setInterrupt,
    setIsLoading,
    setShowReasoningWindow,
    setReasoningSteps,
    setReasoningCompleted,
    setCurrentMessageId,
    setFirstTokenReceived,
    resetForNewMessage,
    setStreamJustCompleted,
    setRecentlyResumed,
  } = actions;

  // Check if screen is large
  useEffect(() => {
    const checkScreenSize = () => {
      setIsLargeScreen(window.innerWidth >= 768);
    };

    checkScreenSize();
    window.addEventListener('resize', checkScreenSize);

    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);

  // Reset flags after delays similar to old file
  useEffect(() => {
    if (recentlyResumed) {
      const timer = setTimeout(() => {
        console.log("🔄 Resetting recentlyResumed flag");
        setRecentlyResumed(false);
      }, 3000); // 3 second delay to prevent immediate re-detection
      return () => clearTimeout(timer);
    }
  }, [recentlyResumed, setRecentlyResumed]);

  useEffect(() => {
    if (streamJustCompleted) {
      const timer = setTimeout(() => {
        console.log("🔄 Resetting streamJustCompleted flag - this should NOT trigger thread sync");
        setStreamJustCompleted(false);
      }, 1000); // 1 second delay to allow thread context to catch up
      return () => clearTimeout(timer);
    }
  }, [streamJustCompleted, setStreamJustCompleted]);

  // CRITICAL: Check for sensitive tool calls in current messages that need confirmation
  // This is the same logic from the old file that was working
  useEffect(() => {
    console.log("🔧 useEffect - Checking for tool calls in messages:", {
      messagesLength: messages.length,
      isLoading,
      hasInterrupt: !!interrupt,
      recentlyResumed,
      lastMessageType: messages.length > 0 ? messages[messages.length - 1].type : 'none'
    });

    if (messages.length === 0 || isLoading || interrupt || recentlyResumed) {
      console.log("🔧 useEffect - Skipping check due to conditions:", {
        noMessages: messages.length === 0,
        isLoading,
        hasInterrupt: !!interrupt,
        recentlyResumed
      });
      return;
    }

    const lastMessage = messages[messages.length - 1];

    console.log("🔧 useEffect - Analyzing last message:", {
      messageType: lastMessage?.type,
      hasToolCalls: !!((lastMessage as any)?.tool_calls && (lastMessage as any).tool_calls.length > 0),
      toolCallsCount: (lastMessage as any)?.tool_calls?.length || 0,
      toolNames: (lastMessage as any)?.tool_calls?.map((tc: any) => tc.name) || [],
      messageId: lastMessage?.id,
      contentType: typeof lastMessage?.content,
      contentLength: typeof lastMessage?.content === 'string' ? lastMessage.content.length : 0
    });

    // ENHANCED LOGIC: Check multiple conditions to avoid false positives
    // 1. Message must be AI type
    // 2. Must have tool_calls array with length > 0
    // 3. Must NOT be a response message (which has substantial content indicating completion)
    // 4. Must NOT be a message that just finished streaming (likely a final response)
    if (lastMessage && lastMessage.type === "ai" && (lastMessage as any).tool_calls && (lastMessage as any).tool_calls.length > 0) {
      // Check if this is likely a response message (tool execution completed)
      const hasSubstantialContent = typeof lastMessage.content === 'string' &&
        lastMessage.content.trim().length > 100; // Substantial response content indicates completion

      const contentString = typeof lastMessage.content === 'string' ? lastMessage.content : '';
      const isResponseMessage = hasSubstantialContent &&
        (contentString.includes('success') ||
          contentString.includes('completed') ||
          contentString.includes('has been booked') ||
          contentString.includes('successfully'));

      // Additional check: If we just finished streaming and have substantial content, 
      // this is likely a final response, not a pending tool call
      const justFinishedStreaming = streamJustCompleted && hasSubstantialContent;

      console.log("🔧 useEffect - Message analysis:", {
        hasSubstantialContent,
        isResponseMessage,
        justFinishedStreaming,
        streamJustCompleted,
        contentPreview: contentString.substring(0, 100)
      });

      if (isResponseMessage || justFinishedStreaming) {
        console.log("🔧 useEffect - This is a response message after tool execution or just finished streaming, skipping interrupt creation", {
          isResponseMessage,
          justFinishedStreaming,
          hasSubstantialContent,
          contentLength: contentString.length
        });
        return;
      }

      const sensitiveTools = ["book_hotel", "cancel_hotel", "update_hotel", "book_ticket", "cancel_ticket", "update_ticket_to_new_flight"];

      // Filter for sensitive tool calls that haven't been executed yet
      const pendingSensitiveToolCalls = (lastMessage as any).tool_calls.filter((tc: any) => {
        // Check if this is a sensitive tool
        const isSensitive = sensitiveTools.includes(tc.name);

        // Check if tool call is pending (no response/result yet)
        // Tool calls that have been executed usually have a status or result
        const isPending = !tc.status || tc.status === 'pending' || (!tc.result && !tc.response);

        // Additional check: if message content is substantial (more than just tool call),
        // it likely means the tool has been executed and this is the response
        const messageHasSubstantialContent = typeof lastMessage.content === 'string' &&
          lastMessage.content.trim().length > 50; // More than just "I'll help you book..."

        // If message has substantial content, tool calls are likely already executed
        const likelyExecuted = messageHasSubstantialContent && (tc.result || tc.response);

        console.log("🔧 useEffect tool call analysis:", {
          name: tc.name,
          isSensitive,
          isPending,
          status: tc.status,
          hasResult: !!tc.result,
          hasResponse: !!tc.response,
          messageContentLength: typeof lastMessage.content === 'string' ? lastMessage.content.length : 0,
          messageHasSubstantialContent,
          likelyExecuted,
          isResponseMessage,
          justFinishedStreaming,
          recentlyResumed,
          source: 'useEffect'
        });

        // Only create interrupt for truly pending sensitive tools
        return isSensitive && isPending && !likelyExecuted;
      });

      if (pendingSensitiveToolCalls.length > 0) {
        console.log("🔧 useEffect - Creating interrupt for PENDING sensitive tool calls:", {
          toolCalls: pendingSensitiveToolCalls,
          source: 'useEffect',
          trigger: 'message_change'
        });
        // Create interrupt for sensitive tool confirmation
        setInterrupt({
          type: "tool_confirmation",
          message: lastMessage,
          tool_calls: pendingSensitiveToolCalls,
          when: "before_tool_execution",
          source: "useEffect"
        });
      } else {
        console.log("🔧 useEffect - All sensitive tool calls are completed or not sensitive");
      }
    } else {
      console.log("🔧 useEffect - No AI message with tool calls or tool calls array is empty");
    }
  }, [messages, isLoading, interrupt, recentlyResumed, streamJustCompleted, setInterrupt]);

  // CRITICAL: Thread synchronization logic from the old file
  // This is the missing piece that loads messages when a thread is selected from history
  useEffect(() => {
    // ENHANCED CONDITIONS: More strict conditions to prevent unwanted sync
    // Skip sync if user just submitted, is streaming, or stream just completed (prevent race condition)
    if (isUserSubmitting || isLoading || streamJustCompleted) {
      console.log("🔄 Skipping message sync - user action in progress or stream just finished", {
        isUserSubmitting,
        isLoading,
        streamJustCompleted
      });
      return;
    }

    // ADDITIONAL CHECK: Only sync when we have a valid currentThreadId that differs from localThreadId
    // This prevents unnecessary sync when states are already in sync
    if (!currentThreadId) {
      // No threadId selected - clear messages only if we currently have messages
      if (messages.length > 0) {
        console.log("🔄 No threadId selected, clearing messages");
        actions.setMessages([]);
        setLocalThreadId(null);
      }
      return;
    }

    // ENHANCED CHECK: Only proceed with sync if we're actually switching threads
    // or if this is the initial load of a thread
    const isDifferentThread = localThreadId !== currentThreadId;
    if (!isDifferentThread && messages.length > 0) {
      console.log("🔄 Same thread and already have messages, skipping sync", {
        currentThreadId,
        localThreadId,
        messagesCount: messages.length
      });
      return;
    }

    const foundThread = threads.find(t => t.thread_id === currentThreadId);
    if (
      foundThread &&
      foundThread.values &&
      typeof foundThread.values === "object" &&
      "messages" in foundThread.values &&
      Array.isArray((foundThread.values as any).messages)
    ) {
      const serverMessages = (foundThread.values as any).messages;
      console.log("🔄 Syncing messages from thread context:", {
        threadId: currentThreadId,
        serverMessagesLength: serverMessages.length,
        localMessagesLength: messages.length,
        currentLocalThreadId: localThreadId,
        foundThread: !!foundThread,
        hasMessages: serverMessages.length > 0,
        isDifferentThread
      });

      // CRITICAL FIX: Only sync when actually switching threads or significant difference
      if (isDifferentThread || Math.abs(serverMessages.length - messages.length) > 0) {
        console.log("🔄 Force syncing from server:", {
          reason: isDifferentThread ? 'different_thread' : 'message_count_differs',
          currentThreadId,
          localThreadId,
          serverCount: serverMessages.length,
          localCount: messages.length
        });

        console.log("🔄 About to call actions.setMessages with:", {
          messagesLength: serverMessages.length,
          firstMessage: serverMessages[0],
          lastMessage: serverMessages[serverMessages.length - 1]
        });

        actions.setMessages([...serverMessages]);

        console.log("🔄 Called actions.setMessages - should trigger re-render");

        // Update localThreadId to match current thread
        if (localThreadId !== currentThreadId) {
          setLocalThreadId(currentThreadId);
        }
      } else {
        console.log("🔄 Messages already in sync:", {
          threadId: currentThreadId,
          messageCount: messages.length
        });
      }
    } else {
      // No thread found or no messages in thread
      console.log("🔄 No valid thread found or no messages:", {
        foundThread: !!foundThread,
        hasValues: foundThread?.values ? true : false,
        hasMessages: foundThread?.values && 'messages' in foundThread.values ? true : false,
        isArray: foundThread?.values && 'messages' in foundThread.values ? Array.isArray((foundThread.values as any).messages) : false
      });

      if (isDifferentThread) {
        console.log("🔄 No server thread found for new threadId, clearing messages");
        actions.setMessages([]);
        setLocalThreadId(currentThreadId);
      } else {
        console.log("🔄 No server thread but same threadId, keeping local messages");
      }
    }
  }, [currentThreadId, threads, localThreadId, isUserSubmitting, isLoading]); // REMOVED streamJustCompleted from dependencies

  // Sync localThreadId with currentThreadId when currentThreadId changes
  useEffect(() => {
    if (currentThreadId) {
      console.log("🔄 Syncing localThreadId with currentThreadId:", currentThreadId);
      setLocalThreadId(currentThreadId);
    } else if (!currentThreadId && messages.length === 0) {
      // Only clear localThreadId if we also have no messages (fresh start)
      console.log("🔄 Clearing localThreadId for fresh start");
      setLocalThreadId(null);
    }
    // If threadId is null but we have messages, keep localThreadId to maintain session
  }, [currentThreadId, messages.length, setLocalThreadId]);

  // Sync currentThreadId with URL threadId parameter
  useEffect(() => {
    if (threadId !== currentThreadId) {
      console.log("🔄 Syncing currentThreadId with URL threadId:", {
        urlThreadId: threadId,
        currentThreadId,
        willUpdate: threadId !== currentThreadId
      });
      setCurrentThreadId(threadId);
    }
  }, [threadId, currentThreadId]);

  // Add separate effect to force refresh when threadId changes from URL
  useEffect(() => {
    if (threadId && threadId !== localThreadId) {
      console.log("🔄 URL threadId changed, forcing thread switch:", {
        urlThreadId: threadId,
        localThreadId,
        currentMessagesLength: messages.length
      });
      // This will trigger the sync useEffect above
      setCurrentThreadId(threadId);
    }
  }, [threadId, localThreadId, messages.length]);

  // Debug threads data
  useEffect(() => {
    console.log("🔄 Threads data updated:", {
      threadsCount: threads.length,
      threadIds: threads.map(t => t.thread_id),
      threadsWithMessages: threads.filter(t => t.values && 'messages' in t.values && Array.isArray((t.values as any).messages)).length
    });
  }, [threads]);

  // Check if chat has started
  const chatStarted = messages.length > 0;

  const {
    handleFileUpload: originalHandleFileUpload,
    dropRef,
    handlePaste: originalHandlePaste,
    dragOver,
  } = useFileUpload({
    onUpload: (blocks) => {
      blocks.forEach(addContentBlock);
    },
  });

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    originalHandleFileUpload(e, contentBlocks);
  };

  const handlePaste = (
    e: React.ClipboardEvent<HTMLTextAreaElement | HTMLInputElement>,
  ) => {
    originalHandlePaste(e, contentBlocks);
  };

  const handleRegenerate = useCallback(() => {
    // Implementation for regenerating the last assistant message
    console.log("Regenerate last message");
  }, []);

  // Handle cancel action for tool confirmation (e.g., booking cancellation)
  const onCancel = useCallback(async () => {
    console.log("🔧 onCancel - User cancelled booking confirmation");

    // 1. Immediately hide the interrupt dialog
    setInterrupt(null);

    // 2. Set loading state to show reasoning window
    setIsLoading(true);

    // 3. Reset reasoning steps for new cancel flow
    setReasoningSteps([]);
    setReasoningCompleted(false);
    setFirstTokenReceived(false);

    if (!localThreadId) {
      console.error("🔧 No thread ID available for cancel");
      setIsLoading(false);
      return;
    }

    try {
      const client = new Client({
        apiUrl: process.env.NEXT_PUBLIC_DEPLOYMENT_URL || "https://ai-agent.onl/api",
      });

      console.log("[LangGraph] Sending cancel signal for thread:", localThreadId);

      // 4. Create a state update to signal cancellation to the agent
      // This is better than creating a message as it's purely for agent context
      const cancelSignal = {
        user_action: "cancel",
        cancelled_tools: interrupt?.tool_calls?.map((tc: any) => tc.name) || [],
        timestamp: new Date().toISOString(),
        reason: "User cancelled the operation"
      };

      console.log("🔧 Cancel signal:", cancelSignal);

      // 5. Create controller for streaming
      const controller = new AbortController();
      setStreamController(controller);

      // 6. Send the cancel signal as part of state update to inform the agent
      // The agent can then respond appropriately without executing the tools
      const stream = client.runs.stream(
        localThreadId,
        "agent",
        {
          input: {
            cancel_action: cancelSignal, // Send cancel signal to state
          },
          streamSubgraphs: true,
          streamMode: ["values", "messages", "custom"],
        }
      );

      // 7. Process streaming chunks to show reasoning and response
      for await (const chunk of stream) {
        console.log("[LangGraph] Cancel chunk:", chunk.event, chunk.data);
        processStreamingChunk(chunk);
      }

      streamingComplete();
      console.log("🔧 Cancel workflow completed successfully");
    } catch (err: any) {
      console.error("[LangGraph] Cancel error:", err);

      // Provide specific error messages
      let errorMessage = "Failed to cancel booking";
      if (err?.message?.includes("timeout")) {
        errorMessage = "Request timed out - please try again";
      } else if (err?.message?.includes("network")) {
        errorMessage = "Network error - please check connection";
      } else if (err?.message?.includes("thread")) {
        errorMessage = "Session expired - please refresh the page";
      } else if (err?.message) {
        errorMessage = err.message;
      }

      setError(errorMessage);
    } finally {
      setIsLoading(false);
      console.log("🔧 Cancel workflow completed");
    }
  }, [
    setInterrupt,
    setIsLoading,
    setReasoningSteps,
    setReasoningCompleted,
    setFirstTokenReceived,
    localThreadId,
    setStreamController,
    processStreamingChunk,
    streamingComplete,
    setError
  ]);

  const onContinue = useCallback(async () => {
    // Implementation for continuing after an interrupt - optimized approach
    console.log("🔧 onContinue - User approved and resuming");
    setInterrupt(null);
    setIsLoading(true);
    setReasoningSteps([]);
    setReasoningCompleted(false);
    setFirstTokenReceived(false);
    setRecentlyResumed(true); // Set flag to prevent immediate re-detection

    if (!localThreadId) {
      console.error("🔧 No thread ID available for resume");
      setIsLoading(false);
      return;
    }

    try {
      const client = new Client({
        apiUrl: process.env.NEXT_PUBLIC_DEPLOYMENT_URL || "https://ai-agent.onl/api",
      });

      console.log("[LangGraph] Resuming (APPROVED) workflow for thread:", localThreadId);

      // Create controller for cancellation
      const controller = new AbortController();
      setStreamController(controller);

      // Resume the stream from where it left off - this indicates approval
      const stream = client.runs.stream(
        localThreadId,
        "agent", // Always use "agent" as assistant ID
        {
          input: null, // No new input needed - null indicates approval to resume
          streamSubgraphs: true,
          streamMode: ["values", "messages", "custom"],
        },
      );

      // Process streaming chunks exactly like in handleSubmit
      for await (const chunk of stream) {
        console.log("[LangGraph] Resume chunk:", chunk.event, chunk.data);
        processStreamingChunk(chunk);

        // Handle completion and potential new interrupts during resume
        if (chunk.event === "messages/complete" || chunk.event === "values") {
          if (chunk.data && typeof chunk.data === "object") {
            // Handle new interrupts that might occur during continuation
            if ("interrupt" in chunk.data) {
              console.log("🔧 New interrupt during resume:", chunk.data.interrupt);
              setInterrupt(chunk.data.interrupt);
            }

            // Check for new sensitive tool calls during continuation
            if ("messages" in chunk.data && Array.isArray(chunk.data.messages)) {
              const fullMessages = chunk.data.messages;
              const lastMessage = fullMessages[fullMessages.length - 1];

              // Update messages with full state
              actions.setMessages(fullMessages);

              // Check for new sensitive tool calls that need confirmation during continuation
              // Skip if recently resumed to prevent immediate re-interrupt
              if (lastMessage && lastMessage.type === "ai" &&
                (lastMessage as any).tool_calls && (lastMessage as any).tool_calls.length > 0 &&
                !recentlyResumed) {

                const sensitiveTools = ["book_hotel", "cancel_hotel", "update_hotel", "book_ticket", "cancel_ticket", "update_ticket_to_new_flight"];

                // Filter for sensitive tool calls that are still pending
                const pendingSensitiveToolCalls = (lastMessage as any).tool_calls.filter((tc: any) => {
                  const isSensitive = sensitiveTools.includes(tc.name);
                  const isPending = !tc.status || tc.status === 'pending' || (!tc.result && !tc.response);

                  console.log("🔧 Resume tool call analysis:", {
                    name: tc.name,
                    isSensitive,
                    isPending,
                    status: tc.status,
                    hasResult: !!tc.result
                  });

                  return isSensitive && isPending;
                });

                if (pendingSensitiveToolCalls.length > 0) {
                  console.log("🔧 Resume - Detected new PENDING sensitive tool calls during continuation:", pendingSensitiveToolCalls);
                  setInterrupt({
                    type: "tool_confirmation",
                    message: lastMessage,
                    tool_calls: pendingSensitiveToolCalls,
                    when: "before_tool_execution"
                  });
                } else {
                  console.log("🔧 Resume - All tool calls during continuation are completed or not sensitive");
                }
              }
            }
          }
        }
      }

      streamingComplete();
      console.log("🔧 Resume workflow completed successfully");
    } catch (err: any) {
      console.error("[LangGraph] Resume error:", err);

      // Provide more specific error messages
      let errorMessage = "Failed to resume workflow";
      if (err?.message?.includes("timeout")) {
        errorMessage = "Request timed out - please try again";
      } else if (err?.message?.includes("network")) {
        errorMessage = "Network error - please check connection";
      } else if (err?.message?.includes("thread")) {
        errorMessage = "Thread session expired - please start new conversation";
      } else if (err?.message) {
        errorMessage = err.message;
      }

      setError(errorMessage);
      setInterrupt(null);

      // If thread-related error, consider clearing thread ID
      if (err?.message?.includes("thread") || err?.message?.includes("not found")) {
        console.log("🔧 Thread-related error - clearing thread state");
        setLocalThreadId(null);
        setCurrentThreadId(null);
      }
    } finally {
      setIsLoading(false);
      console.log("🔧 Resume workflow completed");
    }
  }, [setInterrupt, setIsLoading, setRecentlyResumed, localThreadId, processStreamingChunk, streamingComplete, setStreamController, setError, setLocalThreadId, setCurrentThreadId, actions.setMessages]);

  const setThreadId = useCallback((threadId: string | null) => {
    console.log("🎯 setThreadId called:", {
      newThreadId: threadId,
      currentThreadId,
      localThreadId,
      currentMessagesLength: messages.length
    });

    _setThreadId(threadId); // Update URL parameter
    setCurrentThreadId(threadId);

    // Reset all states when switching threads
    if (threadId === null) {
      // Reset messages and all states for new thread
      console.log("🎯 Resetting for new thread");
      actions.setMessages([]);
      setLocalThreadId(null);
      setError(null);
      setInterrupt(null);
      setIsUserSubmitting(false);
      setReasoningSteps([]);
      setReasoningCompleted(false);
      setCurrentMessageId(null);
      setFirstTokenReceived(false);
      setArtifactContext({}); // Reset artifact context
    } else {
      // Switching to existing thread - don't clear messages here, let sync logic handle it
      console.log("🎯 Switching to existing thread:", threadId);
      // Don't call setLocalThreadId here - let the sync useEffect handle it
      setError(null);
      setInterrupt(null);
      setIsUserSubmitting(false);
      setReasoningSteps([]);
      setReasoningCompleted(false);
      setCurrentMessageId(null);
      setFirstTokenReceived(false);
      setArtifactContext({}); // Reset artifact context
    }
  }, [_setThreadId, currentThreadId, localThreadId, messages.length, actions, setError, setInterrupt, setIsUserSubmitting,
    setReasoningSteps, setReasoningCompleted, setCurrentMessageId,
    setFirstTokenReceived, setArtifactContext]);

  const handleSubmit = useCallback(
    async (e: FormEvent) => {
      e.preventDefault();
      if (isUserSubmitting || (!input.trim() && contentBlocks.length === 0)) {
        return;
      }
      const currentInput = input;
      const currentContentBlocks = contentBlocks;
      setInput("");
      setContentBlocks([]);
      setIsUserSubmitting(true);

      const userMessage: LangGraphMessage = {
        id: uuidv4(),
        content: [
          { type: "text", text: currentInput },
          ...currentContentBlocks,
        ],
        type: "human",
      };

      addMessage(userMessage as any);

      try {
        // Reset all states for new message using the same action as old file
        resetForNewMessage();
        console.log("🧹 Reset states for new query");

        const client = new Client({
          apiUrl:
            process.env.NEXT_PUBLIC_DEPLOYMENT_URL || "https://ai-agent.onl/api",
        });

        const threadId =
          localThreadId ?? (await client.threads.create()).thread_id;
        if (!localThreadId) {
          setLocalThreadId(threadId);
        }

        const controller = new AbortController();
        setStreamController(controller);

        const toolMessages = ensureToolCallsHaveResponses(messages as any[]);

        // Always include agent domain similar to old file logic
        let domain = null;
        try {
          domain = selectedAgent?.domain || localStorage.getItem('selectedAgentDomain') || null;
        } catch (error) {
          // Ignore localStorage errors in some environments
          console.debug('localStorage access failed:', error);
        }

        // Create context with domain like in old file
        const context = {
          ...(domain ? { domain } : {}),
        };

        console.log("🎯 Using domain in context:", domain);

        const stream = client.runs.stream(
          threadId,
          "agent", // Always use "agent" as assistant ID, not domain
          {
            input: {
              messages: [...toolMessages, userMessage],
              ...(Object.keys(context).length > 0 ? { context } : {})
            },
            streamSubgraphs: true,
            streamMode: ["values", "messages", "custom"],
          },
        );

        for await (const chunk of stream) {
          processStreamingChunk(chunk);
        }

        streamingComplete();
      } catch (e: any) {
        if (e.name === "AbortError") {
          setError(null);
        } else {
          setError(e.message);
          toast.error("An error occurred.", {
            description: e.message,
          });
        }
      } finally {
        setIsUserSubmitting(false);
      }
    },
    [
      isUserSubmitting,
      input,
      contentBlocks,
      addMessage,
      setInput,
      setContentBlocks,
      setIsUserSubmitting,
      localThreadId,
      setLocalThreadId,
      setStreamController,
      messages,
      processStreamingChunk,
      streamingComplete,
      setError,
      resetForNewMessage,
    ],
  );

  return {
    state: { ...state, dragOver },
    actions: { ...actions, setDragOver },
    handleSubmit,
    handleFileUpload,
    dropRef,
    handlePaste,
    handleRegenerate,
    setThreadId,
    chatHistoryOpen,
    setChatHistoryOpen,
    isLargeScreen,
    onContinue,
    onCancel,
    chatStarted,
  };
}
