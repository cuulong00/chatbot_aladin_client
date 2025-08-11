"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { Agent, AgentContextType } from "@/components/agent/types";
import { logger } from "@/lib/logger";

const AgentContext = createContext<AgentContextType | undefined>(undefined);

export function useAgent() {
  const context = useContext(AgentContext);
  if (!context) {
    throw new Error("useAgent must be used within an AgentProvider");
  }
  return context;
}

interface AgentProviderProps {
  children: ReactNode;
}

export function AgentProvider({ children }: AgentProviderProps) {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(() => {
    // Load from localStorage on initialization
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('selectedAgent');
      if (saved) {
        return JSON.parse(saved);
      }
      // Set default domain to travel if no saved agent
      localStorage.setItem('selectedAgentDomain', 'travel');
    }
    return null;
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAgents = async () => {
    setIsLoading(true);
    setError(null);
    try {
      
      const envApiUrl: string | undefined = process.env.NEXT_PUBLIC_API_URL;
      const response = await fetch(`${envApiUrl}/agents`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      setAgents(data);
      
      // After fetching agents, if no selected agent, try to select a travel agent as default
      if (!selectedAgent && data.length > 0) {
        const travelAgent = data.find((agent: Agent) => agent.domain === 'travel');
        if (travelAgent) {
          selectAgent(travelAgent);
          logger.info("Auto-selected travel agent as default", { agent: travelAgent.title });
        } else {
          // If no travel agent, just set default domain without selecting any agent
          localStorage.setItem('selectedAgentDomain', 'travel');
          logger.info("No travel agent found, set default domain to travel");
        }
      } else if (!selectedAgent) {
        // Ensure default domain is set even if no agents available
        localStorage.setItem('selectedAgentDomain', 'travel');
      }
      
      logger.info("Agents fetched successfully", { count: data.length });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to fetch agents";
      setError(errorMessage);
      logger.error("Failed to fetch agents", { error: err });
    } finally {
      setIsLoading(false);
    }
  };

  const selectAgent = (agent: Agent) => {
    setSelectedAgent(agent);
    // Save to localStorage - keep original agent domain
    localStorage.setItem('selectedAgent', JSON.stringify(agent));
    // Save domain separately for easy access - use agent's actual domain
    localStorage.setItem('selectedAgentDomain', agent.domain);
    logger.info("Agent selected", { agent: agent.title, domain: agent.domain });
  };

  const createNewThread = (agent: Agent) => {
    console.log("createNewThread called with agent:", agent);
    selectAgent(agent);
    // Navigate to new thread without threadId to create a new chat
    const currentUrl = new URL(window.location.href);
    currentUrl.searchParams.delete("threadId");
    console.log("Navigating to:", currentUrl.toString());
    window.location.href = currentUrl.toString();
    logger.info("New thread created for agent", { agent: agent.title, domain: agent.domain });
  };

  // Set default domain on mount if not already set
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const existingDomain = localStorage.getItem('selectedAgentDomain');
      if (!existingDomain) {
        localStorage.setItem('selectedAgentDomain', 'travel');
        logger.info("Set default domain to travel");
      }
    }
    fetchAgents();
  }, []);

  const value: AgentContextType = {
    agents,
    selectedAgent,
    isLoading,
    error,
    selectAgent,
    createNewThread,
  };

  return (
    <AgentContext.Provider value={value}>
      {children}
    </AgentContext.Provider>
  );
}