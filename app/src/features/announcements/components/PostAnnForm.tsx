import { cn } from "@lib/cn";
import { formPanelClass, inputClass, primaryButtonClass } from "@styles/ui";
import { useAudienceTeams, type PostAnnouncementForm } from "../hooks";
import AudiencePicker from "./AudiencePicker";

const TAGS = ["General", "Welcome", "HR", "Events", "Operations"];

interface PostAnnFormProps {
  form: PostAnnouncementForm;
}

/**
 * The new-announcement form (admins and people they allow):
 * - Title, body (optional) and tag
 * - Who it's for: everyone, whole teams, or people ticked one by one
 */
export default function PostAnnForm({ form }: PostAnnFormProps) {
  const teams = useAudienceTeams();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        form.submit();
      }}
      className={cn(formPanelClass, "mx-5 my-3.5 gap-3")}>
      <input
        aria-label="Announcement title"
        value={form.title}
        onChange={(e) => form.setTitle(e.target.value)}
        placeholder="Announcement title"
        className={cn(inputClass, "text-base font-semibold")}
      />
      <textarea
        aria-label="Announcement body"
        value={form.body}
        onChange={(e) => form.setBody(e.target.value)}
        placeholder="Body (optional)"
        rows={2}
        className={cn(inputClass, "resize-none")}
      />

      <AudiencePicker teams={teams} selected={form.recipientIds} onTogglePerson={form.togglePerson} onSetPeople={form.setPeople} />

      {form.error && (
        <p role="alert" className="text-caption text-danger">
          {form.error}
        </p>
      )}

      <div className="flex items-center gap-2">
        <select aria-label="Tag" value={form.tag} onChange={(e) => form.setTag(e.target.value)} className={cn(inputClass, "py-1.5")}>
          {TAGS.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <button
          type="submit"
          disabled={form.posting || !form.title.trim()}
          className={cn(primaryButtonClass, "ml-auto py-1.5 disabled:cursor-default")}>
          {form.posting ? "Posting…" : "Post announcement"}
        </button>
      </div>
    </form>
  );
}
