/**
 * Custom streaming implementation for LangGraph with subgraph support
 * Based on test-client implementation that works correctly
 */

export interface StreamingMessage {
  id: string;
  type: 'human' | 'ai';
  content: string;
  timestamp: Date;
}

export interface StreamingOptions {
  apiUrl: string;
  assistantId: string;
  threadId: string;
  message: StreamingMessage;
  onStreamingContent: (content: string) => void;
  onComplete: (message: StreamingMessage) => void;
  onError: (error: Error) => void;
}

export class CustomStreaming {
  private reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  private decoder = new TextDecoder();
  private accumulatedContent = '';
  private isStreaming = false;

  async streamMessage(options: StreamingOptions): Promise<void> {
    const { apiUrl, assistantId, threadId, message, onStreamingContent, onComplete, onError } = options;

    try {
      this.isStreaming = true;
      this.accumulatedContent = '';

      // Prepare streaming data exactly like test-client
      const runData = {
        assistant_id: assistantId,
        input: {
          messages: [{
            type: 'human',
            content: message.content,
            id: message.id
          }]
        },
        stream_mode: ['values', 'messages'],
        stream_subgraphs: true // Use snake_case like test-client
      };

      console.log('🔍 CustomStreaming: Sending request with config:', runData);

      // Send streaming request
      console.log("apiUrl", apiUrl);
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/threads/${threadId}/runs/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'text/event-stream'
        },
        body: JSON.stringify(runData)
      });

      if (!response.ok) {
        throw new Error(`Streaming failed: ${response.status}`);
      }

      // Process streaming response
      this.reader = response.body?.getReader() || null;
      
      if (!this.reader) {
        throw new Error('No reader available');
      }

      let buffer = '';

      while (this.isStreaming) {
        const { done, value } = await this.reader.read();
        if (done) break;

        buffer += this.decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              
              // Process messages/partial events (same logic as test-client)
              if (data.event === 'messages/partial') {
                if (data.data && Array.isArray(data.data)) {
                  for (const item of data.data) {
                    if (item.type === 'ai' && typeof item.content === 'string') {
                      if (item.content.length > this.accumulatedContent.length) {
                        this.accumulatedContent = item.content;
                        onStreamingContent(this.accumulatedContent);
                      }
                    }
                  }
                }
              }
              
              // Process list data (same logic as test-client)
              else if (Array.isArray(data)) {
                for (const item of data) {
                  if (item.type === 'ai' && typeof item.content === 'string') {
                    if (item.content.length > this.accumulatedContent.length) {
                      this.accumulatedContent = item.content;
                      onStreamingContent(this.accumulatedContent);
                    }
                  }
                }
              }
            } catch (e) {
              // Skip invalid JSON
              console.warn('CustomStreaming: Invalid JSON in stream:', line);
            }
          }
        }
      }

      // Complete with final message
      if (this.accumulatedContent) {
        const aiMessage: StreamingMessage = {
          id: Date.now().toString(),
          type: 'ai',
          content: this.accumulatedContent,
          timestamp: new Date()
        };
        onComplete(aiMessage);
      }

    } catch (error) {
      console.error('CustomStreaming error:', error);
      onError(error instanceof Error ? error : new Error('Unknown streaming error'));
    } finally {
      this.isStreaming = false;
      this.reader = null;
    }
  }

  stop(): void {
    this.isStreaming = false;
    if (this.reader) {
      this.reader.cancel();
      this.reader = null;
    }
  }
}

// Create thread utility
export async function createThread(apiUrl: string): Promise<string> {
  const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/threads`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      metadata: { source: 'custom_streaming' }
    })
  });

  if (!response.ok) {
    throw new Error(`Failed to create thread: ${response.status}`);
  }

  const data = await response.json();
  return data.thread_id;
}
