import { ReactNode } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";
import { Message } from "@langchain/langgraph-sdk";
import { AssistantMessage } from "./messages/ai";
import { HumanMessage } from "./messages/human";
import { DO_NOT_RENDER_ID_PREFIX } from "@/lib/ensure-tool-responses";
import { PanelLeftClose, PanelLeftOpen, SquarePen, XIcon } from "lucide-react";
import { StickToBottom } from "use-stick-to-bottom";
import ThreadHistory from "./history";
import { useAgent } from "@/providers/Agent";
import { ReasoningView } from "./ReasoningView";
import { InterruptView } from "./components/InterruptView";
import { StickyToBottomContent } from "./components/StickyToBottomContent";
import { useThreadContext, ThreadProvider } from "./context";
import { FooterContent } from "./components/FooterContent";
import {
  ArtifactContent,
  ArtifactTitle,
  useArtifactOpen,
} from "./artifact";
import { ThreadView } from "./agent-inbox";
import { isAgentInboxInterruptSchema } from "@/lib/agent-inbox-interrupt";
import { AssistantMessageLoading } from "./messages/ai";
import { RobotHeadIcon } from "../icons/robot-head";

function ThreadComponent() {
  const {
    state,
    actions,
    handleSubmit,
    handleRegenerate,
    setThreadId,
    chatHistoryOpen,
    setChatHistoryOpen,
    isLargeScreen,
    onContinue,
    onCancel,
    chatStarted,
  } = useThreadContext();

  const {
    messages,
    isLoading,
    interrupt,
    showReasoningWindow,
    reasoningSteps,
    reasoningCompleted,
    firstTokenReceived,
    userInfo,
  } = state;

  const [artifactOpen, closeArtifact] = useArtifactOpen();
  const { selectedAgent } = useAgent();

  return (
    <div className="flex h-screen w-full overflow-hidden">
      {chatHistoryOpen && (
        <div className="w-64 lg:w-72 xl:w-80 flex-shrink-0 border-r hidden md:block">
          <ThreadHistory />
        </div>
      )}

      {chatHistoryOpen && !isLargeScreen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setChatHistoryOpen(false)}
          />
          <div className="absolute left-0 top-0 h-full w-80 bg-white shadow-lg">
            <div className="absolute top-4 right-4 z-10">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setChatHistoryOpen(false)}
                className="h-8 w-8 p-0 cursor-pointer"
              >
                <XIcon className="h-4 w-4" />
              </Button>
            </div>
            <ThreadHistory />
          </div>
        </div>
      )}

      <div
        className={cn(
          "grid flex-1 grid-cols-[1fr_0fr] transition-all duration-500",
          artifactOpen && "grid-cols-[3fr_2fr]",
        )}
      >
        <motion.div
          className={cn(
            "relative flex min-w-0 flex-1 flex-col overflow-hidden",
            !chatStarted && "grid-rows-[1fr]",
          )}
          layout={isLargeScreen}
        >
          {!chatStarted && (
            <div className="absolute top-0 left-0 z-10 flex w-full items-center justify-between gap-3 p-2 pl-4">
              <div>
                <Button
                  className="hover:bg-gray-100 cursor-pointer"
                  variant="ghost"
                  onClick={() => setChatHistoryOpen((p) => !p)}
                >
                  {chatHistoryOpen && isLargeScreen ? (
                    <PanelLeftClose className="size-5" />
                  ) : (
                    <PanelLeftOpen className="size-5" />
                  )}
                </Button>
              </div>
            </div>
          )}
          {chatStarted && (
            <div className="relative z-10 flex items-center justify-between gap-3 p-3 border-b border-gray-100 bg-white">
              <div className="flex items-center justify-start gap-3">
                <Button
                  className="hover:bg-gray-100 cursor-pointer"
                  variant="ghost"
                  onClick={() => setChatHistoryOpen((p) => !p)}
                >
                  {chatHistoryOpen && isLargeScreen ? (
                    <PanelLeftClose className="size-5" />
                  ) : (
                    <PanelLeftOpen className="size-5" />
                  )}
                </Button>
              </div>

              <div className="flex items-center gap-4">
                <Button
                  size="lg"
                  className="p-3 cursor-pointer"
                  variant="ghost"
                  onClick={() => setThreadId(null)}
                >
                  <SquarePen className="size-5" />
                </Button>
              </div>

              <div className="from-background to-background/0 absolute inset-x-0 top-full h-3 bg-gradient-to-b" />
            </div>
          )}

          <StickToBottom className="relative flex-1 overflow-hidden">
            <StickyToBottomContent
              className={cn(
                "absolute inset-0 overflow-y-scroll px-2 sm:px-4 pb-8 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-gray-300 [&::-webkit-scrollbar-track]:bg-transparent",
                !chatStarted && "mt-[25vh] flex flex-col items-stretch",
                chatStarted && "grid grid-rows-[1fr_auto]",
              )}
              contentClassName="pt-4 pb-2 max-w-5xl mx-auto flex flex-col gap-2 w-full px-2 sm:px-0"
              content={
                <>
                  {messages
                    .filter((m) => !m.id?.startsWith(DO_NOT_RENDER_ID_PREFIX))
                    .filter((m) => m.type !== "system")
                    .map((message, index, filteredMessages) => {
                      const isLastMessage = index === filteredMessages.length - 1;
                      const hasOwnReasoningSteps =
                        (message as any).reasoning_steps &&
                        Array.isArray((message as any).reasoning_steps) &&
                        (message as any).reasoning_steps.length > 0;

                      // Create a stable unique key that won't change on re-renders
                      const contentHash = typeof message.content === 'string' 
                        ? message.content.slice(0, 20).replace(/\s+/g, '') 
                        : JSON.stringify(message.content || '').slice(0, 20);
                      const uniqueKey = message.id || `${message.type}-${index}-${contentHash}`;

                      if (message.type === "human") {
                        return (
                          <HumanMessage
                            key={uniqueKey}
                            message={message as Message}
                            isLoading={isLoading}
                          />
                        );
                      }

                      return (
                        <div key={uniqueKey}>
                          {/* Show reasoning ONLY for the last AI message */}
                          {isLastMessage && message.type === "ai" && (
                            <>
                              {/* During initial loading (before first token) */}
                              {isLoading && !firstTokenReceived && !interrupt && (
                                <div className="mb-2">
                                  <ReasoningView 
                                    steps={reasoningSteps} 
                                    isStreaming={true}
                                  />
                                </div>
                              )}

                              {/* During streaming (after first token received) */}
                              {isLoading && firstTokenReceived && !interrupt && (
                                <div className="mb-2">
                                  <ReasoningView 
                                    steps={reasoningSteps} 
                                    isStreaming={false}
                                  />
                                </div>
                              )}

                              {/* After streaming completed - show reasoning for completed last message */}
                              {!isLoading && reasoningSteps.length > 0 && (
                                <div className="mb-2">
                                  <ReasoningView 
                                    steps={reasoningSteps} 
                                    isStreaming={false} 
                                  />
                                </div>
                              )}
                            </>
                          )}
                          
                          <AssistantMessage
                            message={message as Message}
                            isLoading={isLoading && isLastMessage}
                            handleRegenerate={handleRegenerate}
                          />
                        </div>
                      );
                    })}

                  {/* Show reasoning when there's no AI message yet (first message case) */}
                  {isLoading && !interrupt && messages.length > 0 && 
                   !messages.some(m => m.type === "ai") && (
                    <div className="mb-2">
                      <ReasoningView 
                        steps={reasoningSteps} 
                        isStreaming={!firstTokenReceived}
                      />
                    </div>
                  )}

                  {!!interrupt &&
                    (() => {
                      if (isAgentInboxInterruptSchema(interrupt)) {
                        return <ThreadView interrupt={interrupt} />;
                      }
                      return (
                        <InterruptView
                          interrupt={interrupt}
                          onContinue={onContinue}
                          onCancel={onCancel}
                        />
                      );
                    })()}
                </>
              }
              footer={
                <div className="sticky bottom-0 left-0 right-0 flex flex-col items-center gap-4 sm:gap-8 bg-white pt-4 pb-4 mb-4"
                     style={{ marginBottom: '10px', paddingBottom: '10px' }}>
                  {!chatStarted && (
                    <div className="flex flex-col items-center gap-3">
                      <div className="flex items-center gap-3">
                        <RobotHeadIcon className="h-12 w-12 flex-shrink-0 transition-transform hover:scale-110" />
                        <div className="text-center">
                          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight">
                            {selectedAgent?.domain === "travel"
                              ? "Travel Agent"
                              : selectedAgent?.domain === "insurance"
                                ? "Insurance Agent"
                                : selectedAgent?.domain === "accounting"
                                  ? "Accounting Agent"
                                  : "AI Robot Assistant"}
                            {userInfo?.name && (
                              <span className="text-lg text-gray-600 ml-2">
                                , Xin chào {userInfo.name}!
                              </span>
                            )}
                          </h2>
                        </div>
                      </div>
                    </div>
                  )}
                  <form onSubmit={handleSubmit} className="w-full">
                    <FooterContent />
                  </form>
                </div>
              }
            />
          </StickToBottom>
        </motion.div>

        <div className="relative flex flex-col border-l">
          <div className="absolute inset-0 flex min-w-[30vw] flex-col">
            <div className="grid grid-cols-[1fr_auto] border-b p-4">
              <ArtifactTitle className="truncate overflow-hidden" />
              <button onClick={closeArtifact} className="cursor-pointer">
                <XIcon className="size-5" />
              </button>
            </div>
            <ArtifactContent className="relative flex-grow" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function Thread() {
  return (
    <ThreadProvider>
      <ThreadComponent />
    </ThreadProvider>
  );
}
