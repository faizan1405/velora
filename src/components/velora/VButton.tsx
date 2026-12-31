import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/* One corner stays pointed, like a drop about to fall */
export const vbutton = cva(
  "inline-flex min-h-[3.25rem] items-center justify-center gap-2 rounded-[1.7rem_1.7rem_1.7rem_.35rem] px-7 py-2 text-[1.08rem] font-semibold transition-[background-color,color,border-radius] duration-300 hover:rounded-[1.7rem_1.7rem_.35rem_1.7rem] disabled:pointer-events-none disabled:opacity-45",
  {
    variants: {
      variant: {
        solid: "bg-ink text-white hover:bg-[#5d2450]",
        glass: "bg-white/45 text-ink backdrop-blur-md hover:bg-white",
        light: "bg-white text-ink hover:bg-[#ffd9c4]",
        line: "text-ink shadow-[inset_0_0_0_1.5px_currentColor] hover:bg-ink hover:text-white",
      },
    },
    defaultVariants: { variant: "solid" },
  },
);

export interface VButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof vbutton> {}

export const VButton = forwardRef<HTMLButtonElement, VButtonProps>(
  ({ className, variant, type = "button", ...props }, ref) => (
    <button ref={ref} type={type} className={cn(vbutton({ variant }), className)} {...props} />
  ),
);
VButton.displayName = "VButton";
