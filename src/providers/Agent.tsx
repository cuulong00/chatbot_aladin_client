"use client";

// Simplified single-agent provider. Multi-agent logic, fetching, and domain persistence removed.
import React, { createContext, useContext, ReactNode } from "react";
import { Agent, AgentContextType } from "@/components/agent/types";

const AgentContext = createContext<AgentContextType | undefined>(undefined);

export function useAgent() {
  const ctx = useContext(AgentContext);
  if (!ctx) throw new Error("useAgent must be used within an AgentProvider");
  return ctx;
}

interface AgentProviderProps { children: ReactNode }

const DEFAULT_AGENT: Agent = {
  title: "Aladin Marketing",
  subtitle: "Your AI Assistant",
  description: "Aladin Marketing chatbot assistant",
  domain: "marketing", // legacy field retained but NOT sent to backend
};

export function AgentProvider({ children }: AgentProviderProps) {
  // Expose a static single agent; selection APIs become no-ops for compatibility
  const agents = [DEFAULT_AGENT];
  const selectedAgent = DEFAULT_AGENT;

  const selectAgent = (_agent: Agent) => { /* no-op in single agent mode */ };
  const createNewThread = (_agent: Agent) => { /* deprecated in single agent mode */ };

  const value: AgentContextType = {
    agents,
    selectedAgent,
    isLoading: false,
    error: null,
    selectAgent,
    createNewThread,
  };

  return <AgentContext.Provider value={value}>{children}</AgentContext.Provider>;
}