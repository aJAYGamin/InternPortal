import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { TITLES_KEY, subscribe } from "../../lib/mockStore";
import { titlesApi } from "../../lib/titlesApi";
import { useTitles } from "../titles/hooks";
import type { MemberProfile, MyTeam } from "../titles/types";

const EMPTY: MyTeam = { title: null, department: "", chatId: null, members: [] };

/**
 * The team shown on the Organization/Team page, plus the title's group chat id.
 * - No `titleId`: everyone who shares the signed-in user's title.
 * - With a `titleId` (admins, from the title picker): everyone with that title.
 */
export function useTeam(titleId?: string) {
  const key = titleId ?? "";
  // Remembers which title the data is for, so switching titles shows "Loading…" until it arrives
  const [loaded, setLoaded] = useState<{ key: string; team: MyTeam } | null>(null);

  useEffect(() => {
    let active = true;
    const load = () =>
      (titleId ? titlesApi.getTeam(titleId) : titlesApi.getMyTeam()).then(({ data }) => {
        if (active) setLoaded({ key, team: data });
      });

    load();
    // Picks up a renamed title
    const unsubscribe = subscribe(TITLES_KEY, load);
    return () => {
      active = false;
      unsubscribe();
    };
  }, [titleId, key]);

  const current = loaded?.key === key ? loaded.team : null;
  return { team: current ?? EMPTY, loading: !current };
}

/** One member's profile for the profile dialog; `userId` null = nothing open */
export function useMemberProfile(userId: string | null) {
  const [loaded, setLoaded] = useState<{ id: string; profile: MemberProfile | null; error: string } | null>(null);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    titlesApi.getMemberProfile(userId).then(({ data, error }) => {
      if (active) setLoaded({ id: userId, profile: data, error: error?.message ?? "" });
    });
    return () => {
      active = false;
    };
  }, [userId]);

  const current = userId && loaded?.id === userId ? loaded : null;
  return { profile: current?.profile ?? null, error: current?.error ?? "", loading: !!userId && !current };
}

/**
 * Admins' title picker on the Organization/Team page. The chosen title is kept in
 * `?title=` (so it survives a reload); until one is chosen, it's the first title.
 * `enabled` false (everyone but admins): no picker, `titleId` stays undefined.
 */
export function useTitlePicker(enabled: boolean) {
  const { titles, loading } = useTitles();
  const [params, setParams] = useSearchParams();
  const picked = params.get("title");
  const titleId = enabled ? (titles.find((t) => t.id === picked) ?? titles[0])?.id : undefined;

  function pick(id: string) {
    setParams({ title: id }, { replace: true });
  }

  return { titles, titleId, pick, loading: enabled && loading };
}
