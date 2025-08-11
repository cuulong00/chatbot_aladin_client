"use client";

import React, { useState } from "react";
import { useAgent } from "@/providers/Agent";
import { Agent } from "./types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoaderCircle, AlertCircle, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface AgentCardProps {
  agent: Agent;
  onSelect: (agent: Agent) => void;
  isSelected: boolean;
}

function AgentCard({ agent, onSelect, isSelected }: AgentCardProps) {
  return (
    <Card 
      className={cn(
        "cursor-pointer transition-all duration-200 border-l-4 hover:shadow-md",
        isSelected 
          ? "border-l-blue-600 bg-blue-100 shadow-lg ring-1 ring-blue-200" 
          : "border-l-gray-300 hover:border-l-blue-400"
      )}
      onClick={() => onSelect(agent)}
    >
      <CardHeader className="pb-2">
        <CardTitle className={cn(
          "text-base font-semibold leading-tight",
          isSelected ? "text-blue-900" : "text-gray-900"
        )}>
          {agent.title}
        </CardTitle>
        <p className={cn(
          "text-sm font-medium leading-tight",
          isSelected ? "text-blue-700" : "text-gray-500"
        )}>
          {agent.subtitle}
        </p>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="mt-2">
          <span className={cn(
            "inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium",
            isSelected 
              ? "bg-blue-200 text-blue-900" 
              : "bg-blue-100 text-blue-800"
          )}>
            {agent.domain}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

export function AgentPanel() {
  const { agents, isLoading, error, createNewThread, selectedAgent } = useAgent();
  const [isExpanded, setIsExpanded] = useState(true);

  if (isLoading) {
    return (
      <div className={cn(
        "bg-gray-50 border-l border-gray-200 transition-all duration-300 flex flex-col",
        isExpanded ? "w-80" : "w-12"
      )}>
        <div className="flex items-center justify-between p-2 bg-white border-b border-gray-200">
          {isExpanded && (
            <div className="flex-1 pl-2">
              <h2 className="text-lg font-bold text-gray-900">Available Agents</h2>
            </div>
          )}
          
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsExpanded(!isExpanded)}
            className="h-8 w-8 p-0 hover:bg-gray-200 flex-shrink-0"
          >
            {isExpanded ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </Button>
        </div>
        
        {isExpanded && (
          <div className="flex-1 flex items-center justify-center">
            <div className="flex items-center space-x-2">
              <LoaderCircle className="w-5 h-5 animate-spin text-blue-600" />
              <span className="text-sm text-gray-600">Loading agents...</span>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (error) {
    return (
      <div className={cn(
        "bg-gray-50 border-l border-gray-200 transition-all duration-300 flex flex-col",
        isExpanded ? "w-80" : "w-12"
      )}>
        <div className="flex items-center justify-between p-2 bg-white border-b border-gray-200">
          {isExpanded && (
            <div className="flex-1 pl-2">
              <h2 className="text-lg font-bold text-gray-900">Available Agents</h2>
            </div>
          )}
          
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsExpanded(!isExpanded)}
            className="h-8 w-8 p-0 hover:bg-gray-200 flex-shrink-0"
          >
            {isExpanded ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </Button>
        </div>
        
        {isExpanded && (
          <div className="flex-1 flex items-center justify-center">
            <div className="flex items-center space-x-2 text-red-600">
              <AlertCircle className="w-5 h-5" />
              <span className="text-sm">{error}</span>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={cn(
      "bg-gray-50 border-l border-gray-200 transition-all duration-300 flex flex-col",
      isExpanded ? "w-80" : "w-12"
    )}>
      {/* Header với Toggle Button */}
      <div className="flex items-center justify-between p-2 bg-white border-b border-gray-200">
        {isExpanded && (
          <div className="flex-1 pl-2">
            <h2 className="text-lg font-bold text-gray-900">Available Agents</h2>
            <p className="text-xs text-gray-600">Choose an agent to start a new conversation</p>
          </div>
        )}
        
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsExpanded(!isExpanded)}
          className="h-8 w-8 p-0 hover:bg-gray-200 flex-shrink-0"
        >
          {isExpanded ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </Button>
      </div>

      {/* Panel Content */}
      {isExpanded && (
        <div className="flex-1 overflow-y-auto">
          <div className="p-3 space-y-3">
            {agents.map((agent, index) => (
              <AgentCard
                key={`${agent.domain}-${index}`}
                agent={agent}
                onSelect={(selected) => {
                  console.log("Agent card clicked:", selected);
                  if (
                    !selectedAgent ||
                    selectedAgent.domain !== selected.domain ||
                    selectedAgent.title !== selected.title
                  ) {
                    console.log("Agent is different, showing confirm dialog");
                    if (
                      window.confirm(
                        "Switching to a new Agent will open a new chat window. Do you agree?"
                      )
                    ) {
                      console.log("User confirmed, calling createNewThread");
                      createNewThread(selected);
                    } else {
                      console.log("User cancelled agent switch");
                    }
                  } else {
                    console.log("Same agent selected, no action needed");
                  }
                }}
                isSelected={selectedAgent?.domain === agent.domain && selectedAgent?.title === agent.title}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
