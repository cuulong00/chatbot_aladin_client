/**
 * Support functions for LangGraph SDK streaming
 * This file provides utilities to consistently handle streaming with subgraph support
 */

/**
 * Create streaming options with proper parameters for LangGraph SDK
 * Ensures proper handling of subgraph streaming
 */
export function createStreamingOptions(options: Record<string, any> = {}) {
  // Create base options with standard parameters
  const streamingOptions = {
    streamMode: ["values", "messages"],
    ...options
  };

  // Add subgraph streaming support in both camelCase and snake_case formats
  // This ensures compatibility with different versions of the SDK
  (streamingOptions as any).streamSubgraphs = true;
  (streamingOptions as any).stream_subgraphs = true;
  
  // Debug log the options being used
  console.log("🔄 createStreamingOptions:", streamingOptions);
  
  return streamingOptions;
}

/**
 * Apply streaming options to any request config object
 * Useful when you need to add streaming parameters to existing objects
 */
export function applyStreamingOptions(config: Record<string, any>) {
  // Add streaming parameters to the config
  config.streamMode = ["values", "messages"];
  (config as any).streamSubgraphs = true;
  (config as any).stream_subgraphs = true;
  
  return config;
}

/**
 * Fix streaming response parsing for data that includes subgraphs
 * This helps with edge cases in the streaming implementation
 */
export function fixStreamingResponse(data: any) {
  // Handle common response formats
  if (!data) return data;
  
  // Handle array responses
  if (Array.isArray(data)) {
    return data;
  }
  
  // Handle message/partial event format
  if (data.event === 'messages/partial' && Array.isArray(data.data)) {
    return data.data;
  }
  
  return data;
}
