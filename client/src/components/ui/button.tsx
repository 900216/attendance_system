import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all duration-300 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive shadow-lg hover:shadow-2xl active:shadow-md",
  {
    variants: {
      variant: {
        default: "glass-btn bg-gradient-to-r from-blue-600 to-purple-600 text-primary-foreground hover:from-blue-700 hover:to-purple-700 active:from-blue-800 active:to-purple-800 shadow-lg hover:shadow-2xl hover:-translate-y-1 active:translate-y-0 border-1.5 border-blue-500/30 backdrop-blur-sm",
        destructive:
          "bg-gradient-to-r from-red-600 to-pink-600 text-white hover:from-red-700 hover:to-pink-700 active:from-red-800 active:to-pink-800 shadow-lg hover:shadow-2xl hover:-translate-y-1 border border-red-500/30 backdrop-blur-sm focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40",
        outline:
          "border-2 border-primary/40 bg-white/70 text-primary hover:bg-white/90 hover:border-primary/60 hover:shadow-xl hover:-translate-y-1 dark:bg-transparent/70 dark:border-input dark:hover:bg-input/60 backdrop-blur-sm transition-all duration-300",
        secondary:
          "bg-gradient-to-r from-cyan-500 to-teal-500 text-white hover:from-cyan-600 hover:to-teal-600 active:from-cyan-700 active:to-teal-700 shadow-lg hover:shadow-2xl hover:-translate-y-1 border border-cyan-400/30 backdrop-blur-sm",
        ghost:
          "hover:bg-accent/20 dark:hover:bg-accent/50 active:bg-accent/30 hover:shadow-lg hover:-translate-y-1 transition-all duration-300",
        link: "text-primary underline-offset-4 hover:underline hover:text-primary/80 hover:shadow-none",
      },
      size: {
        default: "h-10 px-5 py-2.5 has-[>svg]:px-4",
        sm: "h-9 rounded-lg gap-1.5 px-3.5 has-[>svg]:px-3",
        lg: "h-12 rounded-xl px-7 has-[>svg]:px-5",
        icon: "size-10",
        "icon-sm": "size-9",
        "icon-lg": "size-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }), "animate-scale-in")}
      {...props}
    />
  );
}

export { Button, buttonVariants };

