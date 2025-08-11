import React, { useState, useEffect, useRef } from 'react';
import { CheckCircle, Loader, Wrench, Search, Route, FileText } from 'lucide-react';
import { motion } from 'framer-motion';

// Định nghĩa kiểu cho một bước suy nghĩ
interface ReasoningStep {
  node: string;
  summary?: string;
  description?: string;
  details?: any;
}

interface ReasoningViewProps {
  steps: ReasoningStep[];
  isStreaming: boolean;
}

const NodeIcon = ({ node }: { node: string }) => {
  // Tùy chỉnh icon cho từng loại node - smaller size for compact display
  if (node.includes('tool')) return <Wrench className="h-3 w-3 text-purple-500" />;
  if (node.includes('retrieve') || node.includes('search')) return <Search className="h-3 w-3 text-blue-500" />;
  if (node.includes('route') || node.includes('router')) return <Route className="h-3 w-3 text-orange-500" />;
  if (node.includes('generate') || node.includes('generation')) return <FileText className="h-3 w-3 text-green-500" />;
  return <CheckCircle className="h-3 w-3 text-gray-400" />;
};

const getStepDisplayName = (node: string) => {
  const displayNames: Record<string, string> = {
    'user_info': '🔍 User Initialization',
    'summarizer': '📝 Context Analysis',
    'router': '🎯 Routing',
    'retrieve': '📚 Data Retrieval',
    'web_search': '🌐 Web Search', 
    'grade_documents': '⚖️ Document Grading',
    'tool_execution': '🔧 Tool Execution',
    'generate': '✨ Response Generation',
    'rewrite': '📝 Query Rewrite'
  };
  return displayNames[node] || `🔸 ${node}`;
};

export function ReasoningView({ steps, isStreaming }: ReasoningViewProps) {
  // Deduplicate steps trước khi render
  const uniqueSteps = React.useMemo(() => {
    const unique = [];
    const seen = new Set();
    
    for (const step of steps || []) {
      if (!step || !step.node) continue;
      
      const content = step.description || step.summary || '';
      const stepKey = `${step.node}:${content}`;
      if (!seen.has(stepKey)) {
        seen.add(stepKey);
        unique.push(step);
      }
    }
    
    return unique;
  }, [steps]);

  console.log("🎨 ReasoningView render:", { 
    originalSteps: steps, 
    uniqueSteps,
    isStreaming, 
    originalStepsLength: steps?.length || 0,
    uniqueStepsLength: uniqueSteps.length,
    duplicatesRemoved: (steps?.length || 0) - uniqueSteps.length,
    firstStep: uniqueSteps[0] 
  });

  // Removed auto-collapse and expand/collapse functionality - fixed height only
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const scrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Auto-scroll to bottom when new steps are added - simplified without expand/collapse
  useEffect(() => {
    if (scrollContainerRef.current && uniqueSteps.length > 0) {
      const container = scrollContainerRef.current;
      container.scrollTop = container.scrollHeight;
    }
  }, [uniqueSteps.length]);

  // Simplified scroll handling without indicators
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    e.stopPropagation(); // Prevent event bubbling
  };

  // Cleanup scroll timeout on unmount
  useEffect(() => {
    return () => {
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
    };
  }, []);

  // Always show the reasoning view with fixed height - no hiding logic
  return (
    <div className="mt-2 mb-4 border rounded-lg bg-blue-50/50 border-blue-200 overflow-visible">
      <div className="w-full flex justify-between items-center p-2 bg-blue-100/50 rounded-t-lg">
        <div className="flex items-center gap-2">
          {isStreaming ? (
            <Loader className="h-3 w-3 animate-spin text-blue-600" />
          ) : (
            <CheckCircle className="h-3 w-3 text-green-600" />
          )}
          <span className="font-medium text-sm text-blue-800">
            {isStreaming ? 'AI is thinking...' : `Reasoning Process (${uniqueSteps.length} steps)`}
          </span>
        </div>
        <span className="text-sm text-blue-600 bg-blue-200 px-2 py-1 rounded">
          Fixed View
        </span>
      </div>

      <motion.div
        initial={{ height: 50, opacity: 1 }}
        animate={{ 
          height: 50, // Reduced to 50px as requested 
          opacity: 1 
        }}
        transition={{ duration: 0.3, ease: 'easeInOut' }}
        className="border-t border-blue-200"
        style={{ overflow: 'hidden' }}
      >
            <div 
              ref={scrollContainerRef}
              onScroll={handleScroll}
              className="px-2 py-1 scroll-smooth overflow-y-auto overflow-x-hidden scrollbar-thin scrollbar-thumb-blue-300 scrollbar-track-transparent" // Re-enabled scroll with thin scrollbar
              style={{ 
                height: '34px', // 50px total - 8px header - 8px padding = 34px for content
                overflowY: 'auto', // Enable scroll
                overflowX: 'hidden'
              }}
            >
              {uniqueSteps.length === 0 && (
                <div className="flex items-center gap-2 text-sm text-blue-600">
                  <Loader className="h-3 w-3 animate-spin" />
                  <span>{isStreaming ? 'AI is starting to think...' : 'Waiting for reasoning steps...'}</span>
                </div>
              )}
              
              {uniqueSteps.length > 0 && (
                <ul className="space-y-1"> {/* Reduced from space-y-2 to space-y-1 */}
                  {uniqueSteps.map((step, index) => {
                    const content = step.description || step.summary || '';
                    return (
                      <motion.li
                        key={`unique-${step.node}-${index}`}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: Math.min(index * 0.08, 0.4), duration: 0.5, ease: 'easeOut' }}
                        className="flex items-center gap-1 text-sm leading-tight"
                      >
                        <div className="flex-shrink-0">
                          <NodeIcon node={step.node} />
                        </div>
                        <div className="flex items-center gap-1 min-w-0 flex-1"> {/* Single horizontal line layout */}
                          <span className="font-medium text-blue-800 text-sm flex-shrink-0">
                            {getStepDisplayName(step.node)}
                          </span>
                          <span className="text-sm text-blue-500 bg-blue-100 px-1 py-0 rounded flex-shrink-0">
                            {index + 1}
                          </span>
                          {content && (
                            <span className="text-gray-700 text-sm leading-tight truncate">
                              : {content}
                            </span>
                          )}
                          {step.details && typeof step.details === 'string' && (
                            <span className="text-sm text-gray-500 leading-tight truncate">
                              | {step.details}
                            </span>
                          )}
                        </div>
                      </motion.li>
                    );
                  })}
                  
                  {/* Removed Processing next step indicator to save space */}
                </ul>
              )}
            </div>
          </motion.div>
    </div>
  );
}