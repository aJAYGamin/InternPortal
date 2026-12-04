import { useState } from "react";
import { useNavigate } from "react-router";
import { useToast } from "@components/toast/toastContext";
import { supabase } from "../../lib/supabase";
import type { User } from "../../lib/supabase.types";
import { requestsApi } from "../../lib/requestsApi";
import type { EntrySection, ProfileDraft, ProfileErrors, ProfileTab, UpdateDraft } from "./types";
import { draftToProfile, firstErrorTab, toDraft, validateDraft } from "./utils";

/**
 * State and save action for the profile page.
 * - First login (no profile yet) and admins save directly
 * - Everyone else sends the change to an admin for approval
 * All three tabs share one draft and are saved together.
 */
export function useProfileForm(user: User) {
  const navigate = useNavigate();
  const toast = useToast();

  // Captured once: after the first save `user.profile` becomes non-null,
  // and the heading shouldn't flip to "Edit" during the redirect
  const [isEditing] = useState(!!user.profile);
  const needsApproval = isEditing && user.role !== "admin";

  const [draft, setDraft] = useState<ProfileDraft>(() => toDraft(user.profile));
  const [tab, setTab] = useState<ProfileTab>("basic");
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [saving, setSaving] = useState(false);
  // Entry sections with an entry open in its editor (not yet added / updated)
  const [openSections, setOpenSections] = useState<EntrySection[]>([]);

  /** Changes one part of the draft and clears the error shown for it */
  const update: UpdateDraft = (key, value, clears) => {
    setDraft((d) => ({ ...d, [key]: value }));
    if (!clears) return;

    const keys = Array.isArray(clears) ? clears : [clears];
    setErrors((e) => ({ ...e, ...Object.fromEntries(keys.map((k) => [k, ""])) }));
  };

  /** Called by an entry section when its editor opens or closes */
  function setSectionOpen(section: EntrySection, open: boolean) {
    setOpenSections((list) => (open ? [...list.filter((s) => s !== section), section] : list.filter((s) => s !== section)));
    if (!open) setErrors((e) => ({ ...e, [section]: "" }));
  }

  async function submit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();

    const found = validateDraft(draft, openSections);
    const errorTab = firstErrorTab(found);
    if (errorTab) {
      setErrors(found);
      setTab(errorTab);
      return;
    }

    const profile = draftToProfile(draft);
    setSaving(true);
    const { error } = needsApproval ? await requestsApi.submitProfileUpdate(profile) : await supabase.auth.updateUser({ profile });
    setSaving(false);

    if (error) return setErrors({ form: error.message });

    toast(needsApproval ? "Update sent — an admin will review it" : isEditing ? "Profile saved" : "Profile saved — welcome!");
    navigate("/", { replace: true });
  }

  return { draft, update, tab, setTab, errors, saving, isEditing, needsApproval, submit, setSectionOpen };
}
