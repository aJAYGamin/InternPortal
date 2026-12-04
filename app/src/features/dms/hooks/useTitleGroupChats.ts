import { useEffect } from "react";
import { GROUP_CHATS_KEY, TITLES_KEY, subscribe } from "../../../lib/mockStore";
import { titlesApi } from "../../../lib/titlesApi";
import type { DmConversation, DmUser } from "../types";
import { groupChatToConversation } from "../utils/dmConversation";

/**
 * Puts the signed-in user's title group chat into Direct Messages, and keeps its
 * name and members current (e.g. after an admin renames the title).
 * - `merge`: `useDmConversations().mergeConversations`
 * - `me`: the Direct Messages identity; `myUserId`: the signed-in account id
 */
export function useTitleGroupChats(merge: (convos: DmConversation[]) => void, me: DmUser, myUserId: string | undefined) {
  const { id: meId, displayName: meName } = me;

  useEffect(() => {
    if (!myUserId) return;

    const load = () =>
      titlesApi.listMyGroupChats().then(({ data }) => {
        merge(data.map((chat) => groupChatToConversation(chat, { id: meId, displayName: meName }, myUserId)));
      });

    load();
    const offTitles = subscribe(TITLES_KEY, load);
    const offChats = subscribe(GROUP_CHATS_KEY, load);
    return () => {
      offTitles();
      offChats();
    };
  }, [merge, meId, meName, myUserId]);
}
