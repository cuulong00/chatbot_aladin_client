import React, { useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { useStreamContext } from '@/providers/Stream';
import { useQueryState } from 'nuqs';

const SDKStreamingTest: React.FC = () => {
    const stream = useStreamContext();
    const [aiContent, setAiContent] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (isLoading) return;
        setIsLoading(true);
        setError(null);
        setAiContent('');
        try {
            const assistantID = process.env.NEXT_PUBLIC_ASSISTANT_ID || "agent";
            // Tạo thread mới mỗi lần gửi prompt
            const thread = await stream.client.threads.create();
            const threadId = thread["thread_id"];
            const streamResponse = stream.client.runs.stream(
                threadId,
                assistantID,
                {
                    input: { "messages": [{ role: 'user', content: 'Hãy giới thiệu về thành phố hồ chí minh' }] },
                    streamSubgraphs: true,
                    streamMode: "updates"
                }
            );
            for await (const chunk of streamResponse) {
                // Tìm message AI mới nhất trong chunk.data
                function findAiMessages(obj: any): any[] {
                    let result: any[] = [];
                    if (!obj || typeof obj !== 'object') return result;
                    if (Array.isArray(obj)) {
                        for (const item of obj) {
                            result = result.concat(findAiMessages(item));
                        }
                    } else {
                        if ('messages' in obj && Array.isArray(obj.messages)) {
                            result = result.concat(obj.messages.filter((m: any) => m.type === 'ai' || m.role === 'assistant'));
                        }
                        for (const key of Object.keys(obj)) {
                            result = result.concat(findAiMessages(obj[key]));
                        }
                    }
                    return result;
                }
                if (chunk.data) {
                    const aiMessages = findAiMessages(chunk.data);
                    if (aiMessages.length > 0) {
                        const latestAiMessage = aiMessages[aiMessages.length - 1];
                        setAiContent(prev => prev + (latestAiMessage.content || ''));
                    }
                }
            }
        } catch (error) {
            setError(error instanceof Error ? error.message : 'Streaming failed');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex flex-col items-center justify-center h-screen bg-gray-50">
            <form onSubmit={handleSubmit} className="flex flex-col items-center gap-4">
                <button
                    type="submit"
                    disabled={isLoading}
                    className="px-6 py-2 bg-green-600 text-white rounded hover:bg-green-700"
                >
                    {isLoading ? 'Đang lấy câu chuyện cười...' : 'Kể cho tôi một câu chuyện cười'}
                </button>
            </form>
            <div className="mt-8 w-full max-w-xl min-h-[200px] bg-white border rounded p-4 text-lg font-mono whitespace-pre-line">
                {aiContent ? aiContent : (isLoading ? 'Đang lấy nội dung...' : 'Chưa có nội dung.')}
            </div>
            {error && (
                <div className="mt-4 text-red-600 bg-red-50 p-2 rounded">
                    Lỗi: {error}
                </div>
            )}
        </div>
    );
};

export default SDKStreamingTest;
