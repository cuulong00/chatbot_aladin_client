"use client";

import React from "react";
import { RobotHeadIcon } from "@/components/icons/robot-head";
import { UserMenu } from "@/components/auth/UserMenu";
import { useAuth } from "@/providers/Auth";
import { Button } from "@/components/ui/button";
import { SquarePen } from "lucide-react";
import { logger } from "@/lib/logger";
import { useAgent } from "@/providers/Agent";

interface AppHeaderProps {
  onNewChat?: () => void;
  className?: string;
}

export function AppHeader({ onNewChat, className }: AppHeaderProps) {
  const { user, isLoading } = useAuth();
  const { selectedAgent } = useAgent();

  const handleNewChat = () => {
    try {
      onNewChat?.();
      logger.info("New chat initiated", { userId: user?.id });
    } catch (error) {
      logger.error("Failed to start new chat", { error, userId: user?.id });
    }
  };

  return (
    <header 
      className={`border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 ${className || ""}`}
    >
      <div className="flex h-14 items-center justify-between px-4">
        {/* Logo and App Name */}
        <div className="flex items-center gap-2">
          <RobotHeadIcon className="h-8 w-8" />
          <h1 className="text-lg font-semibold">
            {selectedAgent ? selectedAgent.title : "AI Assistant"}
          </h1>
        </div>

        {/* Center - New Chat Button */}
        {/* <div className="flex items-center">
          {user && !isLoading && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleNewChat}
              className="gap-2"
            >
              <SquarePen className="h-4 w-4" />
              New Chat
            </Button>
          )}
        </div> */}

        {/* Right - User Menu */}
        <div className="flex items-center">
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
