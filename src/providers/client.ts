import { Client } from "@langchain/langgraph-sdk";
import { logger } from "@/lib/logger";
import { setupFetchInterceptor } from "@/lib/fetch-interceptor";

export async function createAuthenticatedClient(apiUrl: string, apiKey: string | undefined) {
  try {
    logger.debug("Creating authenticated LangGraph client", { apiUrl, hasApiKey: !!apiKey });
    
    // Setup global fetch interceptor for this API URL
    setupFetchInterceptor(apiUrl);

    const client = new Client({
      apiKey,
      apiUrl,
    });

    logger.info("Authenticated LangGraph client created successfully", { 
      apiUrl
    });
    
    return client;
  } catch (error) {
    logger.error("Failed to create authenticated LangGraph client", { 
      error, 
      apiUrl, 
      hasApiKey: !!apiKey,
      message: error instanceof Error ? error.message : "Unknown error"
    });
    throw error;
  }
}

// Legacy function for backward compatibility
export function createClient(apiUrl: string, apiKey: string | undefined) {
  logger.warn("Using non-authenticated LangGraph client - consider using createAuthenticatedClient", {
    apiUrl,
    hasApiKey: !!apiKey
  });
  
  return new Client({
    apiKey,
    apiUrl,
  });
}
