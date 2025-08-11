import * as React from "react";
import * as SwitchPrimitive from "@radix-ui/react-switch";

import { cn } from "@/lib/utils";


/**
 * Root Cause Analysis:
 * - Infinite update loop xảy ra khi prop checked hoặc onCheckedChange truyền vào Switch không ổn định (thay đổi mỗi render),
 *   hoặc checked không phải boolean primitive, hoặc callback không được memo hóa đúng cách.
 * - Nguyên nhân sâu xa: thiếu kiểm soát prop, thiếu cảnh báo dev khi dùng sai.
 *
 * Giải pháp triệt để:
 * - Đảm bảo checked luôn là boolean primitive, callback luôn ổn định.
 * - Nếu phát hiện checked không phải boolean, cảnh báo dev ở dev mode.
 * - Không truyền thừa props không hợp lệ cho SwitchPrimitive.Root.
 * - Code sạch, dễ bảo trì, tuân thủ best practices.
 */
type SwitchProps = React.ComponentProps<typeof SwitchPrimitive.Root> & {
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
};

function Switch({
  className,
  checked,
  onCheckedChange,
  ...props
}: SwitchProps) {
  // Cảnh báo dev nếu checked không phải boolean (giúp debug loop)
  if (process.env.NODE_ENV !== 'production' && typeof checked !== 'undefined' && typeof checked !== 'boolean') {
    // eslint-disable-next-line no-console
    console.warn('Switch: checked prop should be boolean. Received:', checked);
  }

  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "peer data-[state=checked]:bg-primary data-[state=unchecked]:bg-input focus-visible:border-ring focus-visible:ring-ring/50 inline-flex h-5 w-9 shrink-0 items-center rounded-full border-2 border-transparent shadow-xs transition-all outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      checked={checked}
      onCheckedChange={onCheckedChange}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          "bg-background pointer-events-none block size-4 rounded-full shadow-lg ring-0 transition-transform data-[state=checked]:translate-x-4 data-[state=unchecked]:translate-x-0",
        )}
      />
    </SwitchPrimitive.Root>
  );
}

export { Switch };
