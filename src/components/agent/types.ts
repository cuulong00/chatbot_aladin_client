export interface Agent {
  title: string;
  subtitle: string;
  description: string;
  domain: string;
}

export interface AgentContextType {
  agents: Agent[];
  selectedAgent: Agent | null;
  isLoading: boolean;
  error: string | null;
  selectAgent: (agent: Agent) => void;
  createNewThread: (agent: Agent) => void;
}
