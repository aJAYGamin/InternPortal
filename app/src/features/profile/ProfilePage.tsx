import PageHeader from "@components/PageHeader";
import { cn } from "@lib/cn";
import type { User } from "../../lib/supabase.types";
import { narrowPageClass, primaryButtonClass } from "@styles/ui";
import { useAuth } from "../login/useAuth";
import BackgroundTab from "./components/BackgroundTab";
import BasicInfoTab from "./components/BasicInfoTab";
import PaymentTab from "./components/PaymentTab";
import ProfileCard from "./components/ProfileCard";
import ProfileTabList from "./components/ProfileTabList";
import { useProfileForm } from "./hooks";
import { PROFILE_TABS, panelId, tabId } from "./utils";

export default function ProfilePage() {
  const { user } = useAuth();

  // ProtectedRoute guarantees a user; this only narrows the type
  return user ? <ProfileForm user={user} /> : null;
}

/**
 * Profile page: summary card on the left, a tabbed form on the right
 * (Basic Info, Background, Payment). One button saves every tab; if something
 * is wrong, the form jumps to the first tab with an error.
 */
function ProfileForm({ user }: { user: User }) {
  const { draft, update, tab, setTab, errors, saving, isEditing, needsApproval, submit, setSectionOpen } = useProfileForm(user);

  const title = needsApproval ? "Update Your Profile" : isEditing ? "Edit Your Profile" : "Complete Your Profile";
  const subtitle = needsApproval
    ? "Changes require admin approval before going live."
    : isEditing
      ? "Update your information below."
      : "Welcome! Tell us a bit about yourself before continuing.";

  return (
    <div className={narrowPageClass}>
      <PageHeader title={title} description={subtitle} />

      <div className="flex flex-col items-start gap-5 lg:flex-row">
        <div className="w-full shrink-0 lg:sticky lg:top-6 lg:w-80">
          <ProfileCard user={user} draft={draft} />
        </div>

        <form onSubmit={submit} noValidate className="w-full min-w-0 flex-1 overflow-hidden rounded-card border bg-white">
          <ProfileTabList tab={tab} onChange={setTab} errors={errors} />

          {/* Every panel stays mounted (only hidden) so an entry being edited survives a tab switch */}
          {PROFILE_TABS.map((t) => (
            <div key={t.id} role="tabpanel" id={panelId(t.id)} aria-labelledby={tabId(t.id)} hidden={t.id !== tab} className="p-5 sm:p-7">
              {t.id === "basic" && <BasicInfoTab draft={draft} update={update} errors={errors} />}
              {t.id === "background" && <BackgroundTab draft={draft} update={update} errors={errors} onSectionOpen={setSectionOpen} />}
              {t.id === "payment" && <PaymentTab payment={draft.payment} update={update} errors={errors} />}
            </div>
          ))}

          <div className="flex flex-col gap-3 border-t bg-hover/50 px-5 py-4 sm:flex-row sm:items-center sm:px-7">
            <p className="flex-1 text-xs text-muted">
              {errors.form ? <span className="text-danger">{errors.form}</span> : "Saving keeps the changes from all three tabs."}
            </p>

            <button type="submit" disabled={saving} className={cn(primaryButtonClass, "px-6 py-2.5 font-bold")}>
              {saving ? "Saving…" : needsApproval ? "Submit for approval" : isEditing ? "Save changes" : "Save & continue to portal"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
