import { Message as LangGraphMessage } from "@langchain/langgraph-sdk";

export type ThreadState = {
  messages: LangGraphMessage[];
  isLoading: boolean;
  interrupt: any;
  error: string | null;
  streamController: AbortController | null;
  isUserSubmitting: boolean;
  streamJustCompleted: boolean;
  recentlyResumed: boolean;
  userInfo: any;
  reasoningSteps: any[];
  reasoningCompleted: boolean;
  currentMessageId: string | null;
  showReasoningWindow: boolean;
  firstTokenReceived: boolean;
  localThreadId: string | null;
  hideToolCalls: boolean;
  input: string;
  contentBlocks: any[];
  dragOver: boolean;
};

export type ThreadAction =
  | { type: "SET_MESSAGES"; payload: LangGraphMessage[] }
  | { type: "ADD_MESSAGE"; payload: LangGraphMessage }
  | { type: "UPDATE_LAST_MESSAGE"; payload: Partial<LangGraphMessage> }
  | { type: "PROCESS_STREAMING_CHUNK"; payload: any }
  | { type: "SET_IS_LOADING"; payload: boolean }
  | { type: "SET_INTERRUPT"; payload: any }
  | { type: "SET_ERROR"; payload: string | null }
  | { type: "SET_STREAM_CONTROLLER"; payload: AbortController | null }
  | { type: "SET_IS_USER_SUBMITTING"; payload: boolean }
  | { type: "SET_STREAM_JUST_COMPLETED"; payload: boolean }
  | { type: "SET_RECENTLY_RESUMED"; payload: boolean }
  | { type: "SET_USER_INFO"; payload: any }
  | { type: "SET_REASONING_STEPS"; payload: any[] }
  | { type: "ADD_REASONING_STEP"; payload: any }
  | { type: "UPDATE_REASONING_STEP"; payload: any }
  | { type: "SET_REASONING_COMPLETED"; payload: boolean }
  | { type: "SET_CURRENT_MESSAGE_ID"; payload: string | null }
  | { type: "SET_SHOW_REASONING_WINDOW"; payload: boolean }
  | { type: "SET_FIRST_TOKEN_RECEIVED"; payload: boolean }
  | { type: "SET_LOCAL_THREAD_ID"; payload: string | null }
  | { type: "SET_HIDE_TOOL_CALLS"; payload: boolean }
  | { type: "SET_INPUT"; payload: string }
  | { type: "SET_CONTENT_BLOCKS"; payload: any[] }
  | { type: "ADD_CONTENT_BLOCK"; payload: any }
  | { type: "REMOVE_CONTENT_BLOCK"; payload: number }
  | { type: "SET_DRAG_OVER"; payload: boolean }
  | { type: "RESET_FOR_NEW_MESSAGE" }
  | { type: "STREAMING_COMPLETE" };

export const initialState: ThreadState = {
  messages: [],
  isLoading: false,
  interrupt: null,
  error: null,
  streamController: null,
  isUserSubmitting: false,
  streamJustCompleted: false,
  recentlyResumed: false,
  userInfo: null,
  reasoningSteps: [],
  reasoningCompleted: false,
  currentMessageId: null,
  showReasoningWindow: false,
  firstTokenReceived: false,
  localThreadId: null,
  hideToolCalls: true,
  input: "",
  contentBlocks: [],
  dragOver: false,
};

export function threadReducer(state: ThreadState, action: ThreadAction): ThreadState {
  switch (action.type) {
    case "SET_MESSAGES":
      return { ...state, messages: action.payload };
    case "ADD_MESSAGE":
      return { ...state, messages: [...state.messages, action.payload] };
    case "UPDATE_LAST_MESSAGE": {
      const newMessages = [...state.messages];
      const lastIndex = newMessages.length - 1;
      if (lastIndex >= 0) {
        newMessages[lastIndex] = { ...newMessages[lastIndex], ...(action.payload as any) };
      }
      return { ...state, messages: newMessages };
    }
    case "PROCESS_STREAMING_CHUNK": {
      const chunk = action.payload;
      console.log('📡 Processing streaming chunk:', {
        event: chunk.event,
        hasData: !!chunk.data,
        dataKeys: chunk.data ? Object.keys(chunk.data) : []
      });
      
      // Handle custom events for real-time reasoning steps
      if (chunk.event === "custom" && chunk.data?.reasoning_step) {
        const step = chunk.data.reasoning_step;
        console.log("⚡ Processing CUSTOM reasoning step:", step);
        
        const newSteps = [...state.reasoningSteps];
        
        // Find if step already exists (for updates)
        const existingIndex = newSteps.findIndex(s => s.node === step.node && s.status !== 'completed');
        
        if (existingIndex !== -1 && step.status === 'completed') {
          // Update existing step to completed
          newSteps[existingIndex] = {
            node: step.node,
            summary: step.summary,
            description: step.summary,
            details: step.details || {}
          };
        } else if (existingIndex === -1) {
          // Add new step
          newSteps.push({
            node: step.node,
            summary: step.summary,
            description: step.summary,
            details: step.details || {}
          });
        }
        
        return { 
          ...state, 
          reasoningSteps: newSteps
        };
      }
      
      // Handle reasoning steps from subgraph values events
      if (chunk.event?.startsWith("values|") && chunk.data?.reasoning_steps && Array.isArray(chunk.data.reasoning_steps)) {
        console.log('🧠 Processing reasoning steps from values event:', chunk.data.reasoning_steps.length);
        
        // Deduplicate reasoning steps like in old file
        const deduplicateSteps = (steps: any[]) => {
          const uniqueSteps = [];
          const seenKeys = new Set();
          
          // Reverse to prioritize recent steps over old ones
          const sortedSteps = [...steps].reverse();
          
          for (const step of sortedSteps) {
            if (!step || !step.node) continue;
            
            const content = step.description || step.summary || '';
            const details = step.details ? JSON.stringify(step.details) : '';
            const stepKey = `${step.node}:${content.substring(0, 50)}:${details.substring(0, 30)}`;
            
            if (!seenKeys.has(stepKey)) {
              seenKeys.add(stepKey);
              uniqueSteps.unshift({
                node: step.node,
                summary: step.summary,
                description: step.description || step.summary,
                details: step.details || {}
              });
            }
          }
          
          return uniqueSteps;
        };
        
        const incomingSteps = deduplicateSteps(chunk.data.reasoning_steps);
        console.log("🧠 Received reasoning steps from backend:", {
          count: chunk.data.reasoning_steps.length,
          afterDedup: incomingSteps.length,
          steps: incomingSteps.map(s => ({ node: s.node, summary: s.summary?.substring(0, 50) }))
        });
        
        // REPLACE reasoning steps entirely instead of appending
        // This ensures we only show steps for the current query
        return { 
          ...state, 
          reasoningSteps: incomingSteps,
          userInfo: chunk.data.user || state.userInfo,
          reasoningCompleted: true // Mark as completed when we get final steps from backend
        };
      }
      
      // Handle messages/partial events for streaming content
      if (chunk.event === "messages/partial" && Array.isArray(chunk.data)) {
        const newMessages = [...state.messages];
        let shouldSetFirstToken = false;
        
        for (const item of chunk.data) {
          if (item.type === "ai" && typeof item.content === "string") {
            shouldSetFirstToken = true;
            
            // Find existing AI message or create new one
            const existingIndex = newMessages.findIndex(msg =>
              msg.type === "ai" && (
                msg.id === item.id ||
                (newMessages.indexOf(msg) === newMessages.length - 1 && msg.type === "ai")
              )
            );

            const aiMessage = {
              id: item.id || `ai-${Date.now()}`,
              type: "ai",
              content: item.content,
              additional_kwargs: item.additional_kwargs || {},
              response_metadata: item.response_metadata || {},
              tool_calls: item.tool_calls || [],
              invalid_tool_calls: item.invalid_tool_calls || [],
              usage_metadata: item.usage_metadata
            } as any;

            if (existingIndex !== -1) {
              // Update existing message
              newMessages[existingIndex] = aiMessage;
            } else {
              // Add new message
              newMessages.push(aiMessage);
            }
          }
        }
        
        return { 
          ...state, 
          messages: newMessages,
          firstTokenReceived: shouldSetFirstToken || state.firstTokenReceived
        };
      }
      
      // Handle complete message events and values events
      if ((chunk.event === "messages/complete" || chunk.event === "values" || chunk.event?.startsWith("values|")) && 
          chunk.data && "messages" in chunk.data && Array.isArray(chunk.data.messages)) {
        
        console.log('📡 Processing complete messages:', chunk.data.messages.length);
        
        // Update with complete messages from server
        return { 
          ...state, 
          messages: chunk.data.messages,
          reasoningSteps: chunk.data.reasoning_steps || state.reasoningSteps,
          userInfo: chunk.data.user || state.userInfo,
          firstTokenReceived: true
        };
      }
      
      // Fallback - return unchanged state
      return state;
    }
    case "SET_IS_LOADING":
      return { ...state, isLoading: action.payload };
    case "SET_INTERRUPT":
      return { ...state, interrupt: action.payload };
    case "SET_ERROR":
      return { ...state, error: action.payload };
    case "SET_STREAM_CONTROLLER":
      return { ...state, streamController: action.payload };
    case "SET_IS_USER_SUBMITTING":
      return { ...state, isUserSubmitting: action.payload };
    case "SET_STREAM_JUST_COMPLETED":
      return { ...state, streamJustCompleted: action.payload };
    case "SET_RECENTLY_RESUMED":
      return { ...state, recentlyResumed: action.payload };
    case "SET_USER_INFO":
      return { ...state, userInfo: action.payload };
    case "SET_REASONING_STEPS":
        return { ...state, reasoningSteps: action.payload };
    case "ADD_REASONING_STEP":
        return { ...state, reasoningSteps: [...state.reasoningSteps, action.payload] };
    case "UPDATE_REASONING_STEP": {
        const newSteps = [...state.reasoningSteps];
        const index = newSteps.findIndex(s => s.node === action.payload.node);
        if (index !== -1) {
          newSteps[index] = { ...newSteps[index], ...action.payload };
        }
        return { ...state, reasoningSteps: newSteps };
    }
    case "SET_REASONING_COMPLETED":
        return { ...state, reasoningCompleted: action.payload };
    case "SET_CURRENT_MESSAGE_ID":
        return { ...state, currentMessageId: action.payload };
    case "SET_SHOW_REASONING_WINDOW":
        return { ...state, showReasoningWindow: action.payload };
    case "SET_FIRST_TOKEN_RECEIVED":
        return { ...state, firstTokenReceived: action.payload };
    case "SET_LOCAL_THREAD_ID":
        return { ...state, localThreadId: action.payload };
    case "SET_HIDE_TOOL_CALLS":
        return { ...state, hideToolCalls: action.payload };
    case "SET_INPUT":
        return { ...state, input: action.payload };
    case "SET_CONTENT_BLOCKS":
        return { ...state, contentBlocks: action.payload };
    case "ADD_CONTENT_BLOCK":
        return { ...state, contentBlocks: [...state.contentBlocks, action.payload] };
    case "REMOVE_CONTENT_BLOCK":
        return { ...state, contentBlocks: state.contentBlocks.filter((_, i) => i !== action.payload) };
    case "SET_DRAG_OVER":
        return { ...state, dragOver: action.payload };
    case "RESET_FOR_NEW_MESSAGE":
        return {
            ...state,
            isLoading: true,
            isUserSubmitting: true,
            error: null,
            interrupt: null,
            reasoningSteps: [],
            reasoningCompleted: false,
            currentMessageId: null,
            showReasoningWindow: true,
            firstTokenReceived: false,
            input: "",
            contentBlocks: [],
        };
    case "STREAMING_COMPLETE":
        return {
            ...state,
            isLoading: false,
            streamController: null,
            isUserSubmitting: false,
            streamJustCompleted: true,
            // Keep reasoning steps and completion status when streaming completes
            // reasoningSteps: state.reasoningSteps, // Keep existing steps
            // reasoningCompleted: true, // Ensure it's marked as completed
        };
    default:
      return state;
  }
}
