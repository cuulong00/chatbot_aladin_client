import React, { useState } from "react";
import { Client } from "@langchain/langgraph-sdk";

const DEPLOYMENT_URL = "http://localhost:2024";
const assistantID = "agent";

export default function ThreadStreamingTest() {
  const [chat, setChat] = useState<{ role: string; content: string }[]>([]);
  const [loading, setLoading] = useState(false);

  const handleSend = async () => {
    setLoading(true);
    const fixedMessage = "Hãy kể một câu chuyện cười về lập trình viên.";
    setChat((prev) => [...prev, { role: "user", content: fixedMessage }]);
    try {
      const client = new Client({ apiUrl: DEPLOYMENT_URL });
      const thread = await client.threads.create();
      const threadID = thread["thread_id"];
      const streamResponse = client.runs.stream(
        threadID,
        assistantID,
        {
          input: { messages: [{ role: "user", content: fixedMessage }] },
          streamSubgraphs: true,
          streamMode: ["values", "messages"],
        }
      );
      let accumulated_content = "";
      for await (const chunk of streamResponse) {
        if (chunk.event === "messages/partial" && Array.isArray(chunk.data)) {
          for (const item of chunk.data) {
            if (item.type === "ai" && typeof item.content === "string") {
              if (item.content.length > accumulated_content.length) {
                accumulated_content = item.content;
                setChat((prev) => {
                  if (prev.length && prev[prev.length - 1].role === "ai") {
                    return [...prev.slice(0, -1), { role: "ai", content: accumulated_content }];
                  }
                  return [...prev, { role: "ai", content: accumulated_content }];
                });
              }
            }
          }
        }
      }
    } catch (err) {
      setChat((prev) => [...prev, { role: "error", content: String(err) }]);
    }
    setLoading(false);
  };

  return (
    <div style={{ maxWidth: 500, margin: "40px auto", border: "1px solid #ccc", borderRadius: 8, padding: 24 }}>
      <h2>Test Streaming Chat (Thread - index_old.tsx logic)</h2>
      <div style={{ minHeight: 120, background: "#f9f9f9", borderRadius: 6, padding: 12, marginBottom: 16 }}>
        {chat.map((msg, idx) => (
          <div key={idx} style={{ marginBottom: 8 }}>
            <b>{msg.role === "user" ? "🧑" : msg.role === "ai" ? "🤖" : "❌"}</b>: {msg.content}
          </div>
        ))}
        {loading && <div><b>🤖</b>: <span style={{ color: "#888" }}>Đang streaming...</span></div>}
      </div>
      <button
        onClick={handleSend}
        disabled={loading}
        style={{ padding: "8px 16px", borderRadius: 4, background: "#007bff", color: "#fff", border: "none", cursor: "pointer" }}
      >
        Gửi tin nhắn mẫu
      </button>
    </div>
  );
}
