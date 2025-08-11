import React from "react";
import { useQueryState } from "nuqs";
import { StreamProvider } from "./Stream";
import { ThreadProvider } from "./Thread";
import { ArtifactProvider } from "@/components/thread/artifact";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <StreamProvider>
      <StreamAwareThreadProvider>
        <ArtifactProvider>
          {children}
        </ArtifactProvider>
      </StreamAwareThreadProvider>
    </StreamProvider>
  );
}

function StreamAwareThreadProvider({ children }: { children: React.ReactNode }) {
  // This component has access to the Stream context and can pass values to ThreadProvider
  const [apiUrl] = useQueryState("apiUrl");
  const [assistantId] = useQueryState("assistantId");
  
  return (
    <ThreadProvider apiUrl={apiUrl || undefined} assistantId={assistantId || undefined}>
      {children}
    </ThreadProvider>
  );
}
