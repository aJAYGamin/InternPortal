import { useNavigate, useSearchParams } from "react-router";
import PageHeader from "@components/PageHeader";
import SkeletonRows from "@components/Skeleton";
import { narrowPageClass } from "@styles/ui";
import MemberProfileModal from "../features/organization/components/MemberProfileModal";
import OrganizationWidget from "../features/organization/components/OrganizationWidget";
import TitlePicker from "../features/organization/components/TitlePicker";
import { useTeam, useTitlePicker } from "../features/organization/hooks";
import { useAuth } from "../features/login/useAuth";
import type { TitleMember } from "../features/titles/types";
import { usePortal } from "../layouts/usePortal";

/**
 * Organization/Team page.
 * - Everyone but admins: the people who share your title, plus the title's group chat.
 * - Admins: a title dropdown, and the members of the chosen title.
 * "Profile" opens a member's profile (kept in `?profile=<id>`, so search can link to it);
 * "Message" opens a DM.
 */
export default function OrganizationPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const { dms } = usePortal();
  const picker = useTitlePicker(isAdmin);
  const { team, loading } = useTeam(picker.titleId);
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const viewing = team.members.find((m) => m.id === params.get("profile")) ?? null;

  function setProfile(id: string | null) {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (id) next.set("profile", id);
        else next.delete("profile");
        return next;
      },
      { replace: true },
    );
  }

  function message(member: TitleMember) {
    dms.openDirectWith({ id: member.id, displayName: member.name });
    navigate("/messages");
  }

  function openGroupChat(chatId: string) {
    dms.openConvo(chatId);
    navigate("/messages");
  }

  return (
    <div className={narrowPageClass}>
      <PageHeader
        title="Organization/Team"
        description={isAdmin ? "Pick a title to see everyone who holds it." : "Everyone who shares your title, and your team's group chat."}
        actions={isAdmin && picker.titleId && <TitlePicker titles={picker.titles} value={picker.titleId} onChange={picker.pick} />}
      />
      {loading || picker.loading ? (
        <SkeletonRows rows={4} avatar label="Loading team" className="rounded-card border bg-white" />
      ) : (
        <OrganizationWidget
          team={team}
          isAdmin={isAdmin}
          onViewProfile={(m) => setProfile(m.id)}
          onMessage={message}
          onOpenGroupChat={openGroupChat}
        />
      )}

      {viewing && <MemberProfileModal member={viewing} onClose={() => setProfile(null)} onMessage={message} />}
    </div>
  );
}
