import { useEffect } from 'react';

/**
 * Debug helper to track message flow and UI updates
 * This can be used to troubleshoot message visibility issues
 */

export interface MessageFlowEvent {
  timestamp: number;
  event: string;
  messagesCount: number;
  lastMessageType?: string;
  details?: any;
}

class MessageFlowTracker {
  private events: MessageFlowEvent[] = [];
  private enabled = true;

  enable() {
    this.enabled = true;
  }

  disable() {
    this.enabled = false;
  }

  track(event: string, messagesCount: number, lastMessageType?: string, details?: any) {
    if (!this.enabled) return;
    
    const timestamp = Date.now();
    this.events.push({
      timestamp,
      event,
      messagesCount,
      lastMessageType,
      details
    });
    
    console.log(`📊 [${new Date(timestamp).toLocaleTimeString()}] ${event}:`, {
      messagesCount,
      lastMessageType,
      details
    });
  }

  getEvents(): MessageFlowEvent[] {
    return [...this.events];
  }

  getEventsSince(timeAgo: number): MessageFlowEvent[] {
    const cutoff = Date.now() - timeAgo;
    return this.events.filter(e => e.timestamp > cutoff);
  }

  clear() {
    this.events = [];
  }

  printSummary() {
    console.log("📊 Message Flow Summary:");
    console.log("Events in last 30 seconds:", this.getEventsSince(30000));
    
    const userMessages = this.events.filter(e => e.lastMessageType === 'human');
    const aiMessages = this.events.filter(e => e.lastMessageType === 'ai');
    
    console.log(`👤 User messages tracked: ${userMessages.length}`);
    console.log(`🤖 AI messages tracked: ${aiMessages.length}`);
  }

  // Check for common issues
  diagnose() {
    const recent = this.getEventsSince(10000); // Last 10 seconds
    const issues = [];

    // Check if user messages are added then immediately removed
    const userAdded = recent.find(e => e.event.includes('user') && e.event.includes('add'));
    const subsequentSync = recent.find(e => e.event.includes('sync') && e.timestamp > (userAdded?.timestamp || 0));
    
    if (userAdded && subsequentSync) {
      issues.push("❌ User message may have been overridden by message sync");
    }

    // Check if messages count decreases unexpectedly
    for (let i = 1; i < recent.length; i++) {
      if (recent[i].messagesCount < recent[i-1].messagesCount) {
        issues.push(`❌ Message count decreased from ${recent[i-1].messagesCount} to ${recent[i].messagesCount}`);
      }
    }

    if (issues.length === 0) {
      console.log("✅ No obvious issues detected");
    } else {
      console.log("🚨 Potential issues:");
      issues.forEach(issue => console.log(issue));
    }

    return issues;
  }
}

// Global tracker instance
const messageTracker = new MessageFlowTracker();

// Export for use in components and browser console
export { messageTracker };

// Make it available in browser console for debugging
if (typeof window !== "undefined") {
  (window as any).messageTracker = messageTracker;
}

/**
 * Hook to integrate message tracking into React components
 */
export function useMessageFlowTracking(messages: any[], componentName: string = "Component") {
  useEffect(() => {
    const lastMessage = messages[messages.length - 1];
    messageTracker.track(
      `${componentName} messages updated`,
      messages.length,
      lastMessage?.type,
      { lastMessageId: lastMessage?.id }
    );
  }, [messages, componentName]);

  return messageTracker;
}
