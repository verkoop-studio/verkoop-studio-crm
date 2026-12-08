import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

// The product's pill buttons (src/styles/primitives.css), as shadcn variants.
const buttonVariants = cva(
  "vsp-btn [&_svg]:pointer-events-none [&_svg]:shrink-0 disabled:pointer-events-none",
  {
    variants: {
      variant: {
        default: "vsp-btn-primary",
        destructive: "vsp-btn-danger",
        outline: "",
        secondary: "",
        ghost: "vsp-btn-quiet",
        link: "!min-h-0 !bg-transparent !p-0 !shadow-none text-accent-ink underline-offset-4 hover:underline",
      },
      size: {
        default: "",
        sm: "vsp-btn-sm",
        lg: "vsp-btn-lg",
        icon: "vsp-btn-icon",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
