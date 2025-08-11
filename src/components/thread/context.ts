import { createContext, useContext, ReactNode, createElement } from "react";
import { useThreadLogic } from "./hooks/useThreadLogic";

const ThreadContext = createContext<ReturnType<typeof useThreadLogic> | undefined>(
  undefined,
);

export function ThreadProvider({ children }: { children: ReactNode }) {
  const thread = useThreadLogic();
  return createElement(ThreadContext.Provider, { value: thread }, children);
}

export function useThreadContext() {
  const context = useContext(ThreadContext);
  if (context === undefined) {
    throw new Error("useThreadContext must be used within a ThreadProvider");
  }
  return context;
}

