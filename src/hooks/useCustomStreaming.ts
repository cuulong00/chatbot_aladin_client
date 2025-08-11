import { useState, useRef, useCallback } from 'react';
import { CustomStreaming, StreamingMessage, createThread } from '@/lib/streaming';

interface ChatState {
  messages: StreamingMessage[];
  isStreaming: boolean;
  threadId: string | null;
  currentStreamingContent: string;
}

export function useCustomStreaming(apiUrl: string, assistantId: string) {
  const [state, setState] = useState<ChatState>({
    messages: [],
    isStreaming: false,
    threadId: null,
    currentStreamingContent: ''
  });

  const streamingRef = useRef<CustomStreaming | null>(null);

  const initializeThread = useCallback(async () => {
    try {
      const threadId = await createThread(apiUrl);
      setState(prev => ({ ...prev, threadId }));
      return threadId;
    } catch (error) {
      console.error('Failed to create thread:', error);
      throw error;
    }
  }, [apiUrl]);

  const sendMessage = useCallback(async (content: string) => {
    if (!content.trim()) return;

    let currentThreadId = state.threadId;
    if (!currentThreadId) {
      currentThreadId = await initializeThread();
    }

    const humanMessage: StreamingMessage = {
      id: Date.now().toString(),
      type: 'human',
      content: content.trim(),
      timestamp: new Date()
    };

    setState(prev => ({
      ...prev,
      messages: [...prev.messages, humanMessage],
      isStreaming: true,
      currentStreamingContent: ''
    }));

    try {
      // Streaming logic giống test-client
      const runData = {
        assistant_id: assistantId,
        input: {
          messages: [{
            type: 'human',
            content: humanMessage.content,
            id: humanMessage.id
          }]
        },
        stream_mode: ['values', 'messages'],
        stream_subgraphs: true
      };

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/threads/${currentThreadId}/runs/stream`, {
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

      const reader = response.body?.getReader();
      if (!reader) throw new Error('No reader available');
      const decoder = new TextDecoder();
      let buffer = '';
      let accumulatedContent = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.event === 'messages/partial') {
                if (data.data && Array.isArray(data.data)) {
                  for (const item of data.data) {
                    if (item.type === 'ai' && typeof item.content === 'string') {
                      if (item.content.length > accumulatedContent.length) {
                        accumulatedContent = item.content;
                        setState(prev => ({
                          ...prev,
                          currentStreamingContent: accumulatedContent
                        }));
                      }
                    }
                  }
                }
              } else if (Array.isArray(data)) {
                for (const item of data) {
                  if (item.type === 'ai' && typeof item.content === 'string') {
                    if (item.content.length > accumulatedContent.length) {
                      accumulatedContent = item.content;
                      setState(prev => ({
                        ...prev,
                        currentStreamingContent: accumulatedContent
                      }));
                    }
                  }
                }
              }
            } catch (e) {
              // Skip invalid JSON
            }
          }
        }
      }

      // Kết thúc streaming
      if (accumulatedContent) {
        const aiMessage: StreamingMessage = {
          id: Date.now().toString(),
          type: 'ai',
          content: accumulatedContent,
          timestamp: new Date()
        };
        setState(prev => ({
          ...prev,
          messages: [...prev.messages, aiMessage],
          isStreaming: false,
          currentStreamingContent: ''
        }));
      } else {
        setState(prev => ({
          ...prev,
          isStreaming: false,
          currentStreamingContent: ''
        }));
      }
    } catch (error) {
      setState(prev => ({
        ...prev,
        isStreaming: false,
        currentStreamingContent: ''
      }));
    }
  }, [apiUrl, assistantId, state.threadId, initializeThread]);

  const stopStreaming = useCallback(() => {
    if (streamingRef.current) {
      streamingRef.current.stop();
      streamingRef.current = null;
    }
    setState(prev => ({
      ...prev,
      isStreaming: false,
      currentStreamingContent: ''
    }));
  }, []);

  const clearMessages = useCallback(() => {
    setState(prev => ({
      ...prev,
      messages: [],
      currentStreamingContent: ''
    }));
  }, []);

  return {
    messages: state.messages,
    isStreaming: state.isStreaming,
    currentStreamingContent: state.currentStreamingContent,
    threadId: state.threadId,
    sendMessage,
    stopStreaming,
    clearMessages,
    initializeThread
  };
}
