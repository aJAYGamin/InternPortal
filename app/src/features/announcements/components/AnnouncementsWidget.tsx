import { useEffect } from "react";
import Card from "@components/Card";
import CardHeader from "@components/CardHeader";
import EmptyState from "@components/EmptyState";
import { useToast } from "@components/toast/toastContext";
import { usePostAnnouncements } from "../hooks";
import PostAnnButton from "./PostAnnButton";
import PostAnnForm from "./PostAnnForm";
import AnnContent from "./AnnContent";
import type { AnnouncementStore } from "../types";

interface AnnouncementsWidgetProps {
  annStore: AnnouncementStore;
}

/**
 * Renders the announcements card, including:
 * - the "+ Post" button and the new-announcement form, for admins and people they allow
 * - the list (personal notices first, then the announcements sent to this user)
 */
export default function AnnouncementsWidget({ annStore }: AnnouncementsWidgetProps) {
  const { anns, openIds, canPost, refresh, pushAnn, toggleBody, deleteAnn } = annStore;
  const toast = useToast();
  const form = usePostAnnouncements(pushAnn, () => toast("Announcement posted"));

  // Checked again on each visit, so permission an admin just gave (or took away) applies
  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <Card>
      <CardHeader
        title="Announcements"
        count={anns.length}
        action={canPost ? <PostAnnButton isFormOpen={form.composing} setFormOpen={form.setComposing} /> : undefined}
      />

      {canPost && form.composing && <PostAnnForm form={form} />}

      {anns.length === 0 ? (
        <EmptyState icon="bell" message="You're all caught up" hint="New announcements and notices for you show up here." />
      ) : (
        anns.map((ann) => (
          <AnnContent key={ann.id} ann={ann} openIds={openIds} toggleAnnBody={toggleBody} deleteAnn={deleteAnn} />
        ))
      )}
    </Card>
  );
}
