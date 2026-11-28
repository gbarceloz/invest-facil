"use client";

import { useState } from "react";
import { cn, initials } from "@/lib/format";
import type { User } from "@/lib/types";

/**
 * Mostra o avatar do usuário (próprio ou do Google) com fallback para as
 * iniciais. Se a URL falhar, tenta novamente apenas quando ela mudar.
 */
export function UserAvatar({
  user,
  className,
  fallbackClassName,
}: {
  user: User;
  className?: string;
  fallbackClassName?: string;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showImage = Boolean(user.avatarUrl) && failedUrl !== user.avatarUrl;

  if (!showImage) {
    return <span className={cn("font-black", fallbackClassName)}>{initials(user.name)}</span>;
  }

  return (
    <img
      src={user.avatarUrl ?? ""}
      alt={`Foto de perfil de ${user.name}`}
      className={cn("h-full w-full object-cover", className)}
      decoding="async"
      draggable={false}
      referrerPolicy="no-referrer"
      onError={() => setFailedUrl(user.avatarUrl)}
    />
  );
}
