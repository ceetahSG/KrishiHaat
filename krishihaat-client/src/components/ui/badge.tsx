import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-[6px] px-2 py-[0.22rem] text-[0.72rem] leading-[1.4] font-semibold whitespace-nowrap",
  {
    variants: {
      variant: {
        default: "bg-harvest-forest text-harvest-rice",
        tag: "tag",
        secondary: "bg-harvest-husk text-harvest-forest-deep",
        outline:
          "border border-harvest-chaff bg-harvest-cotton text-harvest-forest-deep",
        mango: "bg-harvest-mango-wash text-harvest-mango-ink",
        clay: "bg-harvest-clay-wash text-harvest-clay-ink",
        open: "bg-harvest-open-bg text-harvest-open",
        info: "bg-harvest-info-bg text-harvest-info",
        warn: "bg-harvest-warn-bg text-harvest-warn",
        refund: "bg-harvest-refund-bg text-harvest-refund",
        success: "bg-harvest-success-bg text-harvest-success",
        danger: "bg-harvest-danger-bg text-harvest-danger",
        rose: "bg-harvest-rose-bg text-harvest-rose",
        neutral: "bg-harvest-neutral-bg text-harvest-neutral",
      },
    },
    defaultVariants: {
      variant: "tag",
    },
  },
);

export type BadgeVariant = NonNullable<
  VariantProps<typeof badgeVariants>["variant"]
>;

function Badge({
  className,
  variant = "tag",
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
