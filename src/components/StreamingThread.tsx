import { v4 as uuidv4 } from "uuid";
import { ReactNode, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useState, FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Message } from "@langchain/langgraph-sdk";
import { AssistantMessage, AssistantMessageLoading } from "@/components/thread/messages/ai";
import { HumanMessage } from "@/components/thread/messages/human";
import { LangGraphLogoSVG } from "@/components/icons/langgraph";
import { RobotHeadIcon } from "./icons/robot-head";
import { TooltipIconButton } from "@/components/thread/tooltip-icon-button";
import {
  ArrowDown,
  LoaderCircle,
  PanelLeftClose,
  PanelLeftOpen,
  SquarePen,
  XIcon,
  Plus,
} from "lucide-react";
import { useQueryState, parseAsBoolean } from "nuqs";
import { StickToBottom, useStickToBottomContext } from "use-stick-to-bottom";
import ThreadHistory from "@/components/thread/history/index";
import { toast } from "sonner";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useFileUpload } from "@/hooks/use-file-upload";
import { ContentBlocksPreview } from "@/components/thread/ContentBlocksPreview";
import {
  useArtifactOpen,
  ArtifactContent,
  ArtifactTitle,
  useArtifactContext,
} from "@/components/thread/artifact";
import { ThreadView } from "@/components/thread/agent-inbox/index";
import { GenericInterruptView } from "@/components/thread/messages/generic-interrupt";
import { isAgentInboxInterruptSchema } from "@/lib/agent-inbox-interrupt";
import { useAgent } from "@/providers/Agent";

function StickyToBottomContent(props: {
  content: ReactNode;
  footer?: ReactNode;
}) {
  const { isAtBottom, scrollToBottom } = useStickToBottomContext();
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="min-h-0 flex-1 overflow-y-auto">
        {props.content}
        <div className="h-20" />
      </div>
      {props.footer}
      {!isAtBottom && (
        <div className="absolute bottom-20 right-4 z-10">
          <TooltipIconButton
            tooltip="Scroll to bottom"
            onClick={() => scrollToBottom()}
            className="border border-border/50 bg-background/95 shadow-lg backdrop-blur-sm"
          >
            <ArrowDown className="h-4 w-4" />
          </TooltipIconButton>
        </div>
      )}
    </div>
  );
}

// Helper function to create thread
async function createThread(apiUrl: string): Promise<string> {
  console.log("createThread -> apiUrl", apiUrl);
  const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/threads`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({})
  });
  
  if (!response.ok) {
    throw new Error(`Failed to create thread: ${response.status}`);
  }
  
  const data = await response.json();
  return data.thread_id;
}

export function StreamingThread() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const [threadId, setThreadId] = useQueryState("threadId");
  const [chatHistoryOpen, setChatHistoryOpen] = useQueryState(
    "chatHistoryOpen",
    parseAsBoolean
  );
  const [firstTokenReceived, setFirstTokenReceived] = useState(false);
  const [contentBlocks, setContentBlocks] = useState<any[]>([]);
  const { selectedAgent } = useAgent();
  const [artifactContext, setArtifactContext] = useArtifactContext();
  const { handleFileUpload } = useFileUpload();
  const isMobile = useMediaQuery("(max-width: 768px)");
  const [artifactOpen] = useArtifactOpen();

  // Handle submit with streaming logic from StreamingTest
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if ((input.trim().length === 0 && contentBlocks.length === 0) || isLoading)
      return;
    
    setIsLoading(true);
    setFirstTokenReceived(false);
    setStreamingContent("");

    // Create thread if not exists
    let currentThreadId = threadId;
    if (!currentThreadId) {
      try {
        currentThreadId = await createThread(process.env.NEXT_PUBLIC_API_URL!);
        setThreadId(currentThreadId);
      } catch (err) {
        console.error("Failed to create thread:", err);
        toast.error("Failed to create thread");
        setIsLoading(false);
        return;
      }
    }

    const newHumanMessage: Message = {
      id: uuidv4(),
      type: "human",
      content: [
        ...(input.trim().length > 0 ? [{ type: "text", text: input }] : []),
        ...contentBlocks,
      ] as Message["content"],
    };

    // Add human message to UI
    setMessages((prev) => [...prev, newHumanMessage]);

    // Streaming logic với messages/partial events
    const runData = {
      assistant_id: process.env.NEXT_PUBLIC_ASSISTANT_ID,
      input: {
        messages: [{
          type: 'human',
          content: input.trim(),
          id: newHumanMessage.id
        }]
      },
      stream_mode: ['values', 'messages'],
      stream_subgraphs: true
    };

    try {
      
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/threads/${currentThreadId}/runs/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'text/event-stream'
        },
        body: JSON.stringify(runData)
      });

      if (!response.ok) {
        throw new Error(`Streaming failed: ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error('No reader available');
      
      const decoder = new TextDecoder();
      let buffer = '';
      let accumulatedContent = '';
      let currentAiMessage: Message | null = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              
              // Handle messages/partial events for real-time streaming
              if (data.event === 'messages/partial') {
                if (data.data && Array.isArray(data.data)) {
                  for (const item of data.data) {
                    if (item.type === 'ai' && typeof item.content === 'string') {
                      // Show only the new part (delta)
                      if (item.content.length > accumulatedContent.length) {
                        accumulatedContent = item.content;
                        setFirstTokenReceived(true);
                        
                        // Tạo hoặc cập nhật currentAiMessage
                        if (!currentAiMessage) {
                          currentAiMessage = {
                            id: item.id || uuidv4(),
                            type: 'ai',
                            content: accumulatedContent
                          };
                        } else {
                          currentAiMessage.content = accumulatedContent;
                        }
                        
                        // Cập nhật messages thay vì streamingContent
                        setMessages((prev) => {
                          const withoutCurrentAi = prev.filter(m => m.id !== currentAiMessage?.id);
                          return [...withoutCurrentAi, currentAiMessage!];
                        });
                      }
                    }
                  }
                }
              }
              // Handle list data for token streaming
              else if (Array.isArray(data)) {
                for (const item of data) {
                  if (item.type === 'ai' && typeof item.content === 'string') {
                    // Show only the new part (delta)
                    if (item.content.length > accumulatedContent.length) {
                      accumulatedContent = item.content;
                      setFirstTokenReceived(true);
                      
                      // Tạo hoặc cập nhật currentAiMessage
                      if (!currentAiMessage) {
                        currentAiMessage = {
                          id: item.id || uuidv4(),
                          type: 'ai',
                          content: accumulatedContent
                        };
                      } else {
                        currentAiMessage.content = accumulatedContent;
                      }
                      
                      // Cập nhật messages thay vì streamingContent
                      setMessages((prev) => {
                        const withoutCurrentAi = prev.filter(m => m.id !== currentAiMessage?.id);
                        return [...withoutCurrentAi, currentAiMessage!];
                      });
                    }
                  }
                }
              }
            } catch (e) {
              // Skip invalid JSON
            }
          }
        }
      }
    } catch (error) {
      console.error('Streaming error:', error);
      toast.error('Streaming failed');
    } finally {
      setIsLoading(false);
      // Không reset streamingContent nữa vì đã cập nhật vào messages
    }
    
    setInput("");
    setContentBlocks([]);
  };

  const chatStarted = !!threadId || !!messages.length;

  return (
    <div className="flex h-screen w-full overflow-hidden">
      {/* Fixed left panel for Thread History - collapsible */}
      {chatHistoryOpen && (
        <div className="w-80 flex-shrink-0 border-r border-border/50 bg-background/95 backdrop-blur-sm">
          <ThreadHistory />
        </div>
      )}

      {/* Main content area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border/50 bg-background/95 px-4 py-3 backdrop-blur-sm">
          <div className="flex items-center gap-2">
            <TooltipIconButton
              tooltip={chatHistoryOpen ? "Close History" : "Open History"}
              onClick={() => setChatHistoryOpen(!chatHistoryOpen)}
              className="border border-border/50 bg-background/95 shadow-sm backdrop-blur-sm"
            >
              {chatHistoryOpen ? (
                <PanelLeftClose className="h-4 w-4" />
              ) : (
                <PanelLeftOpen className="h-4 w-4" />
              )}
            </TooltipIconButton>
            <RobotHeadIcon className="h-12 w-12 flex-shrink-0 transition-transform hover:scale-110" />
            <span className="text-sm font-medium">Streaming Chat</span>
          </div>
        </div>

        {/* Messages area */}
        <div className="flex-1 overflow-hidden">
          <StickToBottom className="flex h-full flex-col">
            <StickyToBottomContent
              content={
                <div className="mx-auto max-w-3xl px-4 py-6">
                  {messages.map((message, index) => (
                    <div key={message.id || index} className="mb-4">
                      {message.type === "human" ? (
                        <HumanMessage message={message} isLoading={isLoading} />
                      ) : (
                        <AssistantMessage 
                          message={message} 
                          isLoading={isLoading} 
                          handleRegenerate={() => {}} 
                        />
                      )}
                    </div>
                  ))}
                  {isLoading && !firstTokenReceived && (
                    <div className="mb-4">
                      <AssistantMessageLoading />
                    </div>
                  )}
                </div>
              }
              footer={
                <div className="border-t border-border/50 bg-background/95 p-4 backdrop-blur-sm">
                  <form onSubmit={handleSubmit} className="mx-auto max-w-3xl">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Type a message..."
                        className="flex-1 rounded-md border border-border/50 bg-background px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/50"
                        disabled={isLoading}
                      />
                      <Button type="submit" disabled={isLoading || !input.trim()}>
                        Send
                      </Button>
                    </div>
                  </form>
                </div>
              }
            />
          </StickToBottom>
        </div>
      </div>
    </div>
  );
}
