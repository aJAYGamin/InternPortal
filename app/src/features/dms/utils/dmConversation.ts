import type { MyGroupChat } from "../../titles/types";
import type { DmConversation, DmUser } from "../types";

export function updateConversationById(
  convos: DmConversation[],
  id: string,
  updater: (c: DmConversation) => DmConversation
) {
  return convos.map(c => c.id === id ? updater(c) : c);
}

export function sortConversations(convos: DmConversation[]): DmConversation[] {
  return [...convos].sort((a, b) => {
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
}

/** A new, empty one-to-one conversation between `me` and `other` */
export function startDirectConversation(me: DmUser, other: DmUser): DmConversation {
  return {
    id: `direct-${other.id}-${Date.now()}`,
    type: "direct",
    participants: [me, other],
    messages: [],
    unreadCount: 0,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * A title's group chat as a conversation. The signed-in account (`myUserId`) is shown
 * as `me`, the Direct Messages identity; everyone else keeps their account id.
 */
export function groupChatToConversation(chat: MyGroupChat, me: DmUser, myUserId: string): DmConversation {
  return {
    id: chat.id,
    type: "group",
    title: chat.name,
    participants: [me, ...chat.members.filter((m) => m.id !== myUserId).map((m) => ({ id: m.id, displayName: m.name }))],
    messages: [],
    unreadCount: 0,
    updatedAt: chat.createdAt,
  };
}

/**
 * Adds conversations that aren't in the list yet and refreshes the name / members of
 * ones that are, keeping their messages, unread count, pin and mute.
 */
export function mergeConversationList(convos: DmConversation[], incoming: DmConversation[]): DmConversation[] {
  const byId = new Map(incoming.map((c) => [c.id, c]));
  const updated = convos.map((c) => {
    const fresh = byId.get(c.id);
    return fresh ? { ...c, title: fresh.title, participants: fresh.participants } : c;
  });
  const known = new Set(convos.map((c) => c.id));
  return [...updated, ...incoming.filter((c) => !known.has(c.id))];
}

export function getOtherUser(c: DmConversation, authId: string): DmUser {
  return c.participants.find(p => p.id != authId) ?? c.participants[0];
}

export function getConvoDisplayName(c: DmConversation, authId: string): string {
  return c.type === "group" ? (c.title ?? "Group") : getOtherUser(c, authId).displayName
}