import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { LoaderCircle, Plus } from "lucide-react";
import { useThreadContext } from "../context";
import { ContentBlocksPreview } from "../ContentBlocksPreview";

export function FooterContent() {
  const { state, actions, handleFileUpload, handlePaste, dropRef } =
    useThreadContext();
  const {
    isLoading,
    hideToolCalls,
    input,
    contentBlocks,
    dragOver,
    streamController,
    isUserSubmitting,
  } = state;
  const {
    setHideToolCalls,
    setInput,
    removeContentBlock,
    setIsLoading,
    setStreamController,
  } = actions;

  return (
    <div
      ref={dropRef}
      className={cn(
        "bg-muted relative z-20 w-full max-w-5xl mx-auto rounded-2xl shadow-lg transition-all mb-2",
        dragOver
          ? "border-primary border-2 border-dotted"
          : "border border-solid",
      )}
      style={{ marginBottom: '8px' }}
    >
      <ContentBlocksPreview
        blocks={contentBlocks}
        onRemove={removeContentBlock}
      />
      <textarea
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onPaste={handlePaste}
        onKeyDown={(e) => {
          if (
            e.key === "Enter" &&
            !e.shiftKey &&
            !e.metaKey &&
            !e.nativeEvent.isComposing
          ) {
            e.preventDefault();
            const el = e.target as HTMLElement | undefined;
            const form = el?.closest("form");
            form?.requestSubmit();
          }
        }}
        placeholder="Type your message..."
        className="w-full min-h-12 resize-none border-none bg-transparent p-3.5 pb-0 shadow-none ring-0 outline-none focus:ring-0 focus:outline-none"
      />

      <div className="flex flex-wrap items-center gap-2 sm:gap-6 p-3 pt-4">
        <div className="flex items-center space-x-2">
          <Switch
            id="render-tool-calls"
            checked={hideToolCalls !== false} // true if hideToolCalls is true or null
            onCheckedChange={(checked) => setHideToolCalls(checked)}
          />
          <Label
            htmlFor="render-tool-calls"
            className="text-xs sm:text-sm text-gray-600"
          >
            Hide Tool Calls
          </Label>
        </div>
        <Label
          htmlFor="file-input"
          className="flex cursor-pointer items-center gap-1 sm:gap-2"
        >
          <Plus className="size-4 sm:size-5 text-gray-600" />
          <span className="text-xs sm:text-sm text-gray-600">Upload</span>
        </Label>
        <input
          id="file-input"
          type="file"
          onChange={handleFileUpload}
          multiple
          accept="image/jpeg,image/png,image/gif,image/webp,application/pdf"
          className="hidden"
        />
        {isLoading ? (
          <Button
            key="stop"
            onClick={() => {
              if (streamController) {
                streamController.abort();
              }
              setIsLoading(false);
              setStreamController(null);
            }}
            className="ml-auto cursor-pointer"
            size="sm"
          >
            <LoaderCircle className="h-4 w-4 animate-spin" />
            <span className="hidden sm:inline">Cancel</span>
          </Button>
        ) : (
          <Button
            type="submit"
            className="ml-auto shadow-md transition-all cursor-pointer"
            size="sm"
            disabled={
              isUserSubmitting ||
              (!input.trim() && contentBlocks.length === 0)
            }
          >
            Send
          </Button>
        )}
      </div>

      <div className="px-4 py-3 bg-gray-50/50 border-t border-gray-200">
        <div className="flex items-center justify-center gap-2">
          <div
            className="text-gray-700 font-medium"
            style={{ fontSize: "11px" }}
          >
            📧 tranduong24h@gmail.com • 📞 +84984434979
          </div>
        </div>
      </div>
    </div>
  );
}