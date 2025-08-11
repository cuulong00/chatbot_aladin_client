'use client';

import { useState, useEffect, useRef } from 'react';
import { useCustomStreaming } from '@/hooks/useCustomStreaming';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Send, Square, Trash2 } from 'lucide-react';
import { RobotHeadIcon } from '@/components/icons/robot-head';

interface SimpleThreadProps {
  assistantId: string;
  apiUrl: string;
}

export default function SimpleThread({ assistantId, apiUrl }: SimpleThreadProps) {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const {
    messages,
    isStreaming,
    currentStreamingContent,
    threadId,
    sendMessage,
    stopStreaming,
    clearMessages,
    initializeThread
  } = useCustomStreaming(apiUrl, assistantId);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, currentStreamingContent]);

  // Initialize thread on mount
  useEffect(() => {
    initializeThread().catch(console.error);
  }, [initializeThread]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isStreaming) return;

    try {
      await sendMessage(input);
      setInput('');
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  };

  const handleStop = () => {
    stopStreaming();
  };

  const handleClear = () => {
    clearMessages();
  };

  return (
    <div className="max-w-4xl mx-auto p-4 space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <RobotHeadIcon className="h-6 w-6" />
            AI Assistant (Custom Streaming)
            {threadId && (
              <span className="ml-auto text-xs bg-gray-200 px-2 py-1 rounded">
                Thread: {threadId.slice(0, 8)}...
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Messages */}
            <div className="space-y-4 min-h-[400px] max-h-[600px] overflow-y-auto border rounded-lg p-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.type === 'human' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[70%] p-3 rounded-lg ${
                      message.type === 'human'
                        ? 'bg-blue-500 text-white'
                        : 'bg-gray-100 text-gray-800'
                    }`}
                  >
                    <div className="whitespace-pre-wrap">{message.content}</div>
                    <div className="text-xs opacity-70 mt-1">
                      {message.timestamp.toLocaleTimeString()}
                    </div>
                  </div>
                </div>
              ))}
              
              {/* Streaming message */}
              {isStreaming && currentStreamingContent && (
                <div className="flex justify-start">
                  <div className="max-w-[70%] p-3 rounded-lg bg-gray-100 text-gray-800 border-l-4 border-blue-500">
                    <div className="whitespace-pre-wrap">{currentStreamingContent}</div>
                    <div className="text-xs opacity-70 mt-1 flex items-center gap-1">
                      <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                      Streaming...
                    </div>
                  </div>
                </div>
              )}
              
              {/* Typing indicator */}
              {isStreaming && !currentStreamingContent && (
                <div className="flex justify-start">
                  <div className="max-w-[70%] p-3 rounded-lg bg-gray-100 text-gray-800">
                    <div className="flex items-center gap-2">
                      <div className="animate-pulse">Thinking...</div>
                      <div className="flex space-x-1">
                        <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce"></div>
                        <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                        <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              
              <div ref={messagesEndRef} />
            </div>

            {/* Input form */}
            <form onSubmit={handleSubmit} className="flex gap-2">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type your message..."
                disabled={isStreaming}
                className="flex-1"
              />
              {isStreaming ? (
                <Button
                  type="button"
                  onClick={handleStop}
                  variant="destructive"
                  size="icon"
                >
                  <Square className="h-4 w-4" />
                </Button>
              ) : (
                <Button type="submit" disabled={!input.trim()} size="icon">
                  <Send className="h-4 w-4" />
                </Button>
              )}
              <Button
                type="button"
                onClick={handleClear}
                variant="outline"
                size="icon"
                disabled={isStreaming}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </form>

            {/* Status info */}
            <div className="text-sm text-gray-600 flex items-center gap-4">
              <div>Messages: {messages.length}</div>
              <div>Status: {isStreaming ? 'Streaming' : 'Ready'}</div>
              {threadId && <div>Thread ID: {threadId}</div>}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
