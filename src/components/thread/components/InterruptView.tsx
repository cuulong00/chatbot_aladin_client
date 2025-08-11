import { useState } from "react";
import { Button } from "@/components/ui/button";

// Component hiển thị interrupt tương thích với LangGraph SDK
export function InterruptView({
  interrupt,
  onContinue,
  onCancel
}: {
  interrupt: any;
  onContinue: () => void;
  onCancel: () => void;
}) {
  const [isExpanded, setIsExpanded] = useState(false);

  // Extract tool information if this is a tool confirmation interrupt
  const isToolConfirmation = interrupt?.type === "tool_confirmation";
  const toolCalls = interrupt?.tool_calls || [];
  const mainTool = toolCalls[0]; // Focus on first tool call

  const getToolDisplayName = (toolName: string) => {
    const toolNames: { [key: string]: string } = {
      'book_hotel': 'Book hotel room',
      'cancel_hotel': 'Cancel hotel booking',
      'update_hotel': 'Update hotel booking',
      'book_ticket': 'Book flight ticket',
      'cancel_ticket': 'Cancel flight ticket',
      'update_ticket_to_new_flight': 'Update flight ticket'
    };
    return toolNames[toolName] || toolName;
  };

  const getToolDescription = (toolName: string, args: any) => {
    switch (toolName) {
      case 'book_hotel':
        return `Hotel ID: ${args.hotel_id || 'N/A'}`;
      case 'book_ticket':
        return `Flight: ${args.flight_id || 'N/A'}`;
      default:
        return JSON.stringify(args, null, 2);
    }
  };

  return (
    <div className="overflow-hidden rounded-md border border-orange-200 bg-orange-50 shadow-sm w-full text-[15px]">
      <div className="border-b border-orange-100 bg-orange-100 px-3 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-orange-500"></span>
          <span className="font-semibold text-orange-900 text-[15px]">
            {isToolConfirmation && mainTool
              ? `Confirm Action: ${getToolDisplayName(mainTool.name)}`
              : 'Confirmation Required'}
          </span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsExpanded(!isExpanded)}
          className="h-6 px-2 text-xs text-orange-700 hover:bg-orange-200 cursor-pointer"
        >
          {isExpanded ? "Hide details" : "Details"}
        </Button>
      </div>

      <div className="px-3 py-2">
        {isToolConfirmation && mainTool ? (
          <div className="space-y-2 min-h-[80px]">
            <div>
              <span className="block text-[14px] text-orange-700">
                {getToolDescription(mainTool.name, mainTool.args)}
              </span>
            </div>

            {isExpanded && (
              <div className="bg-orange-100 rounded p-2 mt-1">
                <span className="text-xs font-medium text-orange-800 mb-1 block">Technical details:</span>
                <pre className="text-xs text-orange-700 whitespace-pre-wrap max-h-24 overflow-y-auto">
                  {JSON.stringify(mainTool.args, null, 2)}
                </pre>
              </div>
            )}
          </div>
        ) : (
          <div>
            {isExpanded ? (
              <pre className="text-xs whitespace-pre-wrap text-orange-700 max-h-24 overflow-y-auto">
                {JSON.stringify(interrupt, null, 2)}
              </pre>
            ) : (
              <span className="text-[14px] text-orange-700">
                {interrupt?.when || interrupt?.type || "Workflow is waiting for user confirmation"}
              </span>
            )}
          </div>
        )}

        <div className="flex gap-2 mt-3 justify-end">
          <Button
            size="sm"
            onClick={onContinue}
            className="bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded shadow-sm text-[14px] min-w-[80px]"
          >
            ✓ Continue
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={onCancel}
            className="border-red-200 text-red-700 hover:bg-red-50 px-3 py-1 rounded shadow-sm text-[14px] min-w-[80px]"
          >
            ✕ Cancel
          </Button>
        </div>
      </div>
    </div>
  );
}
