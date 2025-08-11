import { useReducer, useMemo } from "react";
import { threadReducer, initialState } from "../reducer";
import { Message as LangGraphMessage } from "@langchain/langgraph-sdk";

export function useThreadState() {
  const [state, dispatch] = useReducer(threadReducer, initialState);

  const actions = useMemo(
    () => ({
      setMessages: (payload: LangGraphMessage[]) =>
        dispatch({ type: "SET_MESSAGES", payload }),
      addMessage: (payload: any) => dispatch({ type: "ADD_MESSAGE", payload }),
      updateLastMessage: (payload: any) => dispatch({ type: "UPDATE_LAST_MESSAGE", payload }),
      processStreamingChunk: (payload: any) => dispatch({ type: "PROCESS_STREAMING_CHUNK", payload }),
      setIsLoading: (payload: boolean) => dispatch({ type: "SET_IS_LOADING", payload }),
      setInterrupt: (payload: any) => dispatch({ type: "SET_INTERRUPT", payload }),
      setError: (payload: string | null) => dispatch({ type: "SET_ERROR", payload }),
      setStreamController: (payload: AbortController | null) => dispatch({ type: "SET_STREAM_CONTROLLER", payload }),
      setIsUserSubmitting: (payload: boolean) => dispatch({ type: "SET_IS_USER_SUBMITTING", payload }),
      setStreamJustCompleted: (payload: boolean) => dispatch({ type: "SET_STREAM_JUST_COMPLETED", payload }),
      setRecentlyResumed: (payload: boolean) => dispatch({ type: "SET_RECENTLY_RESUMED", payload }),
      setUserInfo: (payload: any) => dispatch({ type: "SET_USER_INFO", payload }),
      setReasoningSteps: (payload: any[]) => dispatch({ type: "SET_REASONING_STEPS", payload }),
      addReasoningStep: (payload: any) => dispatch({ type: "ADD_REASONING_STEP", payload }),
      updateReasoningStep: (payload: any) => dispatch({ type: "UPDATE_REASONING_STEP", payload }),
      setReasoningCompleted: (payload: boolean) => dispatch({ type: "SET_REASONING_COMPLETED", payload }),
      setCurrentMessageId: (payload: string | null) => dispatch({ type: "SET_CURRENT_MESSAGE_ID", payload }),
      setShowReasoningWindow: (payload: boolean) => dispatch({ type: "SET_SHOW_REASONING_WINDOW", payload }),
      setFirstTokenReceived: (payload: boolean) => dispatch({ type: "SET_FIRST_TOKEN_RECEIVED", payload }),
      setLocalThreadId: (payload: string | null) => dispatch({ type: "SET_LOCAL_THREAD_ID", payload }),
      setHideToolCalls: (payload: boolean) => dispatch({ type: "SET_HIDE_TOOL_CALLS", payload }),
      setInput: (payload: string) => dispatch({ type: "SET_INPUT", payload }),
      setContentBlocks: (payload: any[]) => dispatch({ type: "SET_CONTENT_BLOCKS", payload }),
      addContentBlock: (payload: any) => dispatch({ type: "ADD_CONTENT_BLOCK", payload }),
      removeContentBlock: (payload: number) => dispatch({ type: "REMOVE_CONTENT_BLOCK", payload }),
      setDragOver: (payload: boolean) => dispatch({ type: "SET_DRAG_OVER", payload }),
      resetForNewMessage: () => dispatch({ type: "RESET_FOR_NEW_MESSAGE" }),
      streamingComplete: () => dispatch({ type: "STREAMING_COMPLETE" }),
      
    }),
    [dispatch],
  );

  return { state, dispatch, actions };
}
