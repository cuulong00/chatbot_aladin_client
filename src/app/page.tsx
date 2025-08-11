"use client";

import React from "react";
import { Thread } from "@/components/thread";
import { StreamProvider } from "@/providers/Stream";
import { ArtifactProvider } from "@/components/thread/artifact";
import { Toaster } from "@/components/ui/sonner";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { AppHeader } from "@/components/layout/AppHeader";
import { AgentProvider } from "@/providers/Agent";
import { AgentPanel } from "@/components/agent/AgentPanel";
import { logger } from "@/lib/logger";
import LangGraphSDKChatTest from "../LangGraphSDKChatTest";

function ChatPageContent(): React.ReactNode {
  const handleNewChat = () => {
    try {
      // Start new chat by navigating to page without threadId
      window.location.href = window.location.pathname;
      logger.info("New chat session started");
    } catch (error) {
      logger.error("Failed to start new chat", { error });
    }
  };

  return (
    <div className="flex h-screen flex-col">
      <AppHeader onNewChat={handleNewChat} />
      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 overflow-hidden">
          <Thread />
        </div>
        <AgentPanel />
      </div>
    </div>
  );
}

// export default function TestSDKPage() {
//   return <LangGraphSDKChatTest />;
// }

// export default function TestSDKPage() {
//   return <ThreadStreamingTestIndexOld />;
// }

export default function ChatBot(): React.ReactNode {
  return (
    <ProtectedRoute>
      <React.Suspense fallback={<div>Loading...</div>}>
        <Toaster />
        <AgentProvider>
          <StreamProvider>
            <ArtifactProvider>
              <ChatPageContent />
            </ArtifactProvider>
          </StreamProvider>
        </AgentProvider>
      </React.Suspense>
    </ProtectedRoute>
  );
}
