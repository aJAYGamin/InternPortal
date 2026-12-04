import type { ProfileDraft, ProfileErrors, UpdateDraft } from "../types";
import { TextField } from "./FormFields";

/** Tab 1: name, preferred name and phone */
export default function BasicInfoTab({ draft, update, errors }: { draft: ProfileDraft; update: UpdateDraft; errors: ProfileErrors }) {
  return (
    <div className="flex flex-col gap-4.5">
      <TextField
        id="profile-name"
        label="Full name"
        required
        autoComplete="name"
        value={draft.name}
        onChange={(v) => update("name", v, "name")}
        placeholder="Jordan Lee"
        error={errors.name}
      />
      <TextField
        id="profile-preferred"
        label="Preferred name"
        optional
        autoComplete="nickname"
        value={draft.preferredName}
        onChange={(v) => update("preferredName", v)}
        placeholder="Jordan"
      />
      <TextField
        id="profile-phone"
        label="Phone number"
        required
        type="tel"
        autoComplete="tel"
        value={draft.phone}
        onChange={(v) => update("phone", v, "phone")}
        placeholder="555-123-4567"
        error={errors.phone}
      />
    </div>
  );
}
