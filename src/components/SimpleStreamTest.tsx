'use client';

import { useState } from 'react';
import { useStreamContext } from '@/providers/Stream';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function SimpleStreamTest() {
  const [input, setInput] = useState('');
  const stream = useStreamContext();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    console.log('🚀 Submitting message:', input);
    console.log('🔍 Stream context:', stream);

    stream.submit(
      {
        messages: [
          {
            id: Date.now().toString(),
            type: 'human',
            content: input.trim()
          }
        ]
      },
      {
        streamMode: ['values', 'messages'],
        streamSubgraphs: true
      }
    );

    setInput('');
  };

  return (
    <div className="p-4 max-w-2xl mx-auto">
      <h2 className="text-xl font-bold mb-4">Simple Stream Test</h2>
      
      <div className="mb-4">
        <p>Status: {stream.isLoading ? 'Loading...' : 'Ready'}</p>
        <p>Messages: {stream.messages.length}</p>
      </div>

      <form onSubmit={handleSubmit} className="mb-4">
        <div className="flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type a message..."
            disabled={stream.isLoading}
          />
          <Button type="submit" disabled={stream.isLoading || !input.trim()}>
            Send
          </Button>
        </div>
      </form>

      <div className="space-y-2">
        {stream.messages.map((msg, i) => (
          <div key={i} className="p-2 border rounded">
            <strong>{msg.type}:</strong> {typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content)}
          </div>
        ))}
      </div>
    </div>
  );
}
