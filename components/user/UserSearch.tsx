"use client";

import * as React from "react";
import { Loader2, Search } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { useUserSearch } from "@/hooks/use-user";
import type { UserPublicSearch } from "@/types/user.type";

export function userInitial(name?: string | null) {
  return (name ?? "?").trim().split(/\s+/).slice(-1)[0]?.charAt(0).toUpperCase() || "?";
}

export function UserAvatar({
  name,
  url,
  className,
  fallbackClassName,
}: {
  name?: string | null;
  url?: string | null;
  className?: string;
  fallbackClassName?: string;
}) {
  return (
    <Avatar className={className ?? "size-9"}>
      {url ? <AvatarImage src={url} alt="" /> : null}
      <AvatarFallback className={fallbackClassName}>{userInitial(name)}</AvatarFallback>
    </Avatar>
  );
}

/**
 * Finds people by username or display name and lists them; what each row offers
 * is up to the caller (pick one, add as a friend...). Waits for two characters
 * and a short pause in typing before asking the server.
 */
export function UserSearch({
  id,
  placeholder = "Tìm theo tên hoặc tên đăng nhập",
  excludeIds = [],
  renderAction,
  onPick,
}: {
  id?: string;
  placeholder?: string;
  /** People not to list, e.g. yourself or those already in the list. */
  excludeIds?: string[];
  /** Shown at the end of each row. */
  renderAction?: (user: UserPublicSearch) => React.ReactNode;
  /** Makes the whole row a button. */
  onPick?: (user: UserPublicSearch) => void;
}) {
  const [text, setText] = React.useState("");
  const [query, setQuery] = React.useState("");

  React.useEffect(() => {
    const timer = window.setTimeout(() => setQuery(text), 300);
    return () => window.clearTimeout(timer);
  }, [text]);

  const search = useUserSearch(query);
  const results = (search.data?.content ?? []).filter((u) => !excludeIds.includes(u.userId));
  const tooShort = query.trim().length < 2;

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground" aria-hidden />
        <Input
          id={id}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          className="pl-9"
          autoComplete="off"
        />
      </div>

      {tooShort ? null : search.isFetching && !search.data ? (
        <p className="flex items-center gap-2 px-1 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden /> Đang tìm...
        </p>
      ) : search.isError ? (
        <p className="px-1 text-sm text-destructive">Chưa tìm được. Thử lại sau.</p>
      ) : results.length === 0 ? (
        <p className="px-1 text-sm text-muted-foreground">Không thấy ai khớp với “{query.trim()}”.</p>
      ) : (
        <ul className="max-h-64 space-y-1 overflow-y-auto" aria-label="Kết quả tìm người">
          {results.map((user) => {
            const name = user.fullName || user.username;
            const body = (
              <>
                <UserAvatar name={name} url={user.avatarUrl} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{name}</span>
                  <span className="block truncate text-xs text-muted-foreground">@{user.username}</span>
                </span>
              </>
            );
            return (
              <li key={user.userId} className="flex items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-muted">
                {onPick ? (
                  <button type="button" className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => onPick(user)}>
                    {body}
                  </button>
                ) : (
                  body
                )}
                {renderAction?.(user)}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
