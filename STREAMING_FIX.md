# LangGraph Streaming Fix

Đã sửa vấn đề streaming với subgraphs trong LangGraph client.

## Vấn đề

Streaming hoạt động với flat graph nhưng không hoạt động với nested subgraphs vì:

1. Thiếu parameter `streamSubgraphs: true` trong cấu hình streaming
2. LangGraph SDK React hook không hỗ trợ đầy đủ parameter `streamSubgraphs`
3. Có sự không nhất quán giữa parameter camelCase và snake_case (`streamSubgraphs` vs `stream_subgraphs`)

## Giải pháp

1. Tạo utility hỗ trợ streaming trong `src/lib/stream-support.ts`:
   - `createStreamingOptions()` - Tạo options với đầy đủ các parameters cần thiết
   - `applyStreamingOptions()` - Áp dụng streaming options vào object hiện có
   - `fixStreamingResponse()` - Sửa và chuẩn hóa phản hồi streaming

2. Sử dụng utility trong Stream provider:
   ```typescript
   const streamOptions = createStreamingOptions({
     apiUrl,
     apiKey: apiKey ?? undefined,
     assistantId,
     threadId: threadId ?? null,
     // ...các options khác
   });
   ```

3. Sử dụng utility trong Thread component:
   ```typescript
   const streamOptions = createStreamingOptions({
     optimisticValues: (prev) => ({
       // ...values
     })
   });
   
   stream.submit(
     { messages: [...toolMessages, newHumanMessage], context },
     streamOptions
   );
   ```

4. Thêm các biến môi trường debug:
   ```bash
   NEXT_PUBLIC_DEBUG_STREAMING=true
   NEXT_PUBLIC_STREAM_SUBGRAPHS=true
   NEXT_PUBLIC_STREAM_MODE=values,messages
   ```

## Kết quả

- Streaming hoạt động với cả flat graphs và nested subgraphs
- Code rõ ràng và nhất quán hơn
- Dễ dàng debug các vấn đề streaming trong tương lai

## Lưu ý khi sử dụng LangGraph streaming

Luôn sử dụng cấu hình sau:
```typescript
{
  streamMode: ["values", "messages"],
  streamSubgraphs: true,
  stream_subgraphs: true // Để maximum compatibility
}
```
