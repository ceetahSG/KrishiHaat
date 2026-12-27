import { getInitials } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface UserAvatarProps {
  name?: string | null;
  image?: string | null;
  size?: "default" | "lg" | "xl";
  tone?: "default" | "mango" | "clay" | "ghost";
  className?: string;
}

/**
 * Initials fallback / photo avatar using `.avatar` tones. Photos use a plain
 * `<img>` because user-supplied arbitrary URLs bypass Next's optimizer.
 */
export function UserAvatar({
  name,
  image,
  size = "default",
  tone = "default",
  className,
}: UserAvatarProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "avatar",
        size === "lg" && "avatar--lg",
        size === "xl" && "avatar--xl",
        tone === "mango" && "avatar--mango",
        tone === "clay" && "avatar--clay",
        tone === "ghost" && "avatar--ghost",
        className,
      )}
    >
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={image}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="size-full object-cover"
        />
      ) : (
        getInitials(name)
      )}
    </span>
  );
}
