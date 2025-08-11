/**
 * Test file to validate the LangGraph SDK streaming implementation
 * This file can be used to verify that all features work correctly after the migration
 */

import { Client } from "@langchain/langgraph-sdk";

export interface TestConfig {
  apiUrl: string;
  assistantId: string;
  testMessage: string;
}

export class StreamingTestRunner {
  private client: Client;
  private config: TestConfig;

  constructor(config: TestConfig) {
    this.config = config;
    this.client = new Client({ apiUrl: config.apiUrl });
  }

  async testBasicStreaming(): Promise<boolean> {
    console.log("🧪 Testing basic streaming functionality...");
    
    try {
      // Create a test thread
      const thread = await this.client.threads.create();
      const threadId = thread["thread_id"];
      console.log(`✅ Created thread: ${threadId}`);

      // Test streaming
      let receivedData = false;
      for await (const chunk of this.client.runs.stream(
        threadId,
        this.config.assistantId,
        {
          input: { messages: [{ role: "user", content: this.config.testMessage }] },
          streamSubgraphs: true,
          streamMode: ["values", "messages"],
        }
      )) {
        receivedData = true;
        console.log(`📦 Received chunk:`, chunk.event);
        break; // Just test that we can receive data
      }

      if (receivedData) {
        console.log("✅ Basic streaming test passed");
        return true;
      } else {
        console.log("❌ No data received from streaming");
        return false;
      }
    } catch (error) {
      console.error("❌ Basic streaming test failed:", error);
      return false;
    }
  }

  async testMessageAccumulation(): Promise<boolean> {
    console.log("🧪 Testing message accumulation...");
    
    try {
      const thread = await this.client.threads.create();
      const threadId = thread["thread_id"];

      let accumulatedContent = "";
      let messageCount = 0;

      for await (const chunk of this.client.runs.stream(
        threadId,
        this.config.assistantId,
        {
          input: { messages: [{ role: "user", content: "Hello, tell me a short story." }] },
          streamSubgraphs: true,
          streamMode: ["values", "messages"],
        }
      )) {
        if (chunk.event === "messages/partial" && Array.isArray(chunk.data)) {
          for (const item of chunk.data) {
            if (item.type === "ai" && typeof item.content === "string") {
              if (item.content.length > accumulatedContent.length) {
                accumulatedContent = item.content;
                messageCount++;
                console.log(`📝 Message chunk ${messageCount}: ${item.content.slice(-20)}...`);
              }
            }
          }
        }
      }

      if (accumulatedContent.length > 0 && messageCount > 1) {
        console.log(`✅ Message accumulation test passed: ${messageCount} chunks, ${accumulatedContent.length} chars`);
        return true;
      } else {
        console.log(`❌ Message accumulation test failed: ${messageCount} chunks, ${accumulatedContent.length} chars`);
        return false;
      }
    } catch (error) {
      console.error("❌ Message accumulation test failed:", error);
      return false;
    }
  }

  async runAllTests(): Promise<{ passed: number; total: number }> {
    console.log("🚀 Starting LangGraph SDK streaming tests...\n");

    const tests = [
      this.testBasicStreaming(),
      this.testMessageAccumulation(),
    ];

    const results = await Promise.all(tests);
    const passed = results.filter(Boolean).length;
    const total = results.length;

    console.log(`\n📊 Test Results: ${passed}/${total} tests passed`);
    
    if (passed === total) {
      console.log("🎉 All tests passed! Streaming implementation is working correctly.");
    } else {
      console.log("⚠️ Some tests failed. Please check the implementation.");
    }

    return { passed, total };
  }
}

// Example usage (can be called from browser console or test files)
export async function runStreamingTests() {
  const testConfig: TestConfig = {
    apiUrl: process.env.NEXT_PUBLIC_DEPLOYMENT_URL || "http://localhost:2024",
    assistantId: "agent",
    testMessage: "Hello, can you help me test the streaming functionality?"
  };

  const testRunner = new StreamingTestRunner(testConfig);
  return await testRunner.runAllTests();
}

// Export for console testing
if (typeof window !== "undefined") {
  (window as any).runStreamingTests = runStreamingTests;
}
