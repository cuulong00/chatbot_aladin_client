
import { Client } from "@langchain/langgraph-sdk";
const DEPLOYMENT_URL = "http://localhost:2024";

// Test 1: Dùng LangGraph SDK
async function testLangGraphSDK() {
  const client = new Client({ apiUrl: DEPLOYMENT_URL });
  const assistantID = "agent";
  const thread = await client.threads.create();
  const threadID = thread["thread_id"];
  const streamResponse = client.runs.stream(
    threadID,
    assistantID,
    {
      input: { "messages": [{ role: 'user', content: 'Hãy sáng tác một câu chuyện cười' }] },
      streamSubgraphs: true,
      streamMode: ["values", "messages"]
    }
  );
  let accumulated_content = '';
  console.log('🤖 AI: ');
  for await (const chunk of streamResponse) {
    // Chỉ xử lý event messages/partial
    if (chunk.event === 'messages/partial' && Array.isArray(chunk.data)) {
      for (const item of chunk.data) {
        if (item.type === 'ai' && typeof item.content === 'string') {
          if (item.content.length > accumulated_content.length) {
            const new_content = item.content.slice(accumulated_content.length);
            process.stdout.write(new_content);
            accumulated_content = item.content;
          }
        }
      }
    }
  }
  console.log('\n---Kết thúc streaming---');
}

console.log('---Test với LangGraph SDK---');
testLangGraphSDK();

