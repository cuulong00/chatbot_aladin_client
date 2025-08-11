import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function ScrollToBottom({
  onClick,
  isVisible,
  className,
}: {
  onClick: () => void;
  isVisible: boolean;
  className?: string;
}) {
  if (!isVisible) {
    return null;
  }

  return (
    <div className={cn("absolute bottom-14 right-4 z-10 transition-opacity duration-300", className)}>
      <Button
        onClick={onClick}
        size="icon"
        variant="outline"
        className="h-10 w-10 rounded-full bg-white shadow-md hover:bg-gray-100"
      >
        <ChevronDown className="h-6 w-6 text-gray-600" />
      </Button>
    </div>
  );
}
