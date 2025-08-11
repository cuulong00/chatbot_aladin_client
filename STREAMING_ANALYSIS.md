# Phân tích vấn đề Streaming với Subgraphs

## So sánh Test-client vs Client

### Test-client (hoạt động ✅)
```typescript
const runData = {
  assistant_id: ASSISTANT_ID,
  input: {
    messages: [...]
  },
  stream_mode: ['values', 'messages'],
  stream_subgraphs: true  // ✅ snake_case
};

fetch(`${BASE_URL}/threads/${currentThreadId}/runs/stream`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'text/event-stream'
  },
  body: JSON.stringify(runData)
});
```

### Client hiện tại (không hoạt động ❌)
```typescript
stream.submit(
  { messages: [...toolMessages, newHumanMessage], context },
  {
    streamMode: ["values", "messages"],
    streamSubgraphs: true,  // ❌ camelCase, có thể SDK không hỗ trợ
    optimisticValues: (prev) => ({...})
  }
);
```

## Vấn đề phát hiện

1. **LangGraph SDK React hook**: Có thể chưa hỗ trợ `streamSubgraphs` parameter
2. **Parameter format**: Test-client sử dụng `stream_subgraphs` (snake_case), client sử dụng `streamSubgraphs` (camelCase)
3. **API call method**: Test-client sử dụng raw fetch, client sử dụng SDK hook

## Giải pháp đề xuất

### Option 1: Sử dụng raw API call (như test-client)
- Thay thế `useStream` hook bằng custom streaming logic
- Sử dụng `stream_subgraphs: true` (snake_case)
- Implement streaming response handling manually

### Option 2: Kiểm tra SDK version và parameter
- Update SDK lên version mới nhất
- Thử `stream_subgraphs` thay vì `streamSubgraphs`
- Kiểm tra SDK documentation

### Option 3: Hybrid approach
- Giữ SDK cho flat graphs
- Sử dụng raw API call khi cần subgraphs
