import { inputClass } from "@styles/ui";
import { cn } from "@lib/cn";
import { LANGUAGE_OPTIONS, SKILL_OPTIONS } from "../mockData";
import type { Certificate, Education, EntrySection, Job, ProfileDraft, ProfileErrors, UpdateDraft } from "../types";
import { certificateError, educationError, formatDuration, jobError } from "../utils";
import EntryList from "./EntryList";
import { FieldLabel, MonthRange, TextField } from "./FormFields";
import TagPicker from "./TagPicker";

const newId = () => crypto.randomUUID();
const emptyEducation = (): Education => ({ id: newId(), school: "", degree: "", start: "", end: "" });
const emptyCertificate = (): Certificate => ({ id: newId(), title: "" });
const emptyJob = (): Job => ({ id: newId(), title: "", company: "", start: "", end: "", duties: "" });

interface BackgroundTabProps {
  draft: ProfileDraft;
  update: UpdateDraft;
  errors: ProfileErrors;
  onSectionOpen: (section: EntrySection, open: boolean) => void;
}

/** Tab 2: skills, languages, education, licenses & certificates and job history (all optional) */
export default function BackgroundTab({ draft, update, errors, onSectionOpen }: BackgroundTabProps) {
  return (
    <div className="flex flex-col gap-6">
      <TagPicker
        id="profile-skills"
        label="Skills"
        optional
        options={SKILL_OPTIONS}
        value={draft.skills}
        onChange={(v) => update("skills", v)}
        placeholder="Search or type a skill…"
      />

      <TagPicker
        id="profile-languages"
        label="Languages"
        optional
        options={LANGUAGE_OPTIONS}
        value={draft.languages}
        onChange={(v) => update("languages", v)}
        placeholder="Search or type a language…"
      />

      <EntryList
        title="Education"
        noun="education"
        items={draft.education}
        onChange={(v) => update("education", v)}
        makeEmpty={emptyEducation}
        validate={educationError}
        onEditingChange={(open) => onSectionOpen("education", open)}
        error={errors.education}
        renderFields={(e, set, id) => (
          <>
            <TextField id={`${id}-school`} label="School" required value={e.school} onChange={(school) => set({ school })} placeholder="State University" />
            <TextField id={`${id}-degree`} label="Degree" value={e.degree} onChange={(degree) => set({ degree })} placeholder="B.S. Computer Science" />
            <MonthRange idPrefix={id} value={e} onChange={({ start, end }) => set({ start, end })} />
          </>
        )}
        renderSummary={(e) => (
          <>
            <div className="font-semibold">{e.school}</div>
            {e.degree && <div className="text-muted">{e.degree}</div>}
            {e.start && <div className="mt-0.5 text-xs text-subtle">{formatDuration(e)}</div>}
          </>
        )}
      />

      <EntryList
        title="Licenses & certificates"
        noun="certificate"
        items={draft.certificates}
        onChange={(v) => update("certificates", v)}
        makeEmpty={emptyCertificate}
        validate={certificateError}
        onEditingChange={(open) => onSectionOpen("certificates", open)}
        error={errors.certificates}
        renderFields={(c, set, id) => (
          <TextField id={`${id}-title`} label="Title" required value={c.title} onChange={(title) => set({ title })} placeholder="Aws Certified Cloud Practitioner" />
        )}
        renderSummary={(c) => <div className="font-semibold">{c.title}</div>}
      />

      <EntryList
        title="Job history"
        noun="job"
        items={draft.jobs}
        onChange={(v) => update("jobs", v)}
        makeEmpty={emptyJob}
        validate={jobError}
        onEditingChange={(open) => onSectionOpen("jobs", open)}
        error={errors.jobs}
        renderFields={(j, set, id) => (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <TextField id={`${id}-title`} label="Job title" required value={j.title} onChange={(title) => set({ title })} placeholder="Marketing Assistant" />
              <TextField id={`${id}-company`} label="Company" required value={j.company} onChange={(company) => set({ company })} placeholder="Acme Inc." />
            </div>
            <MonthRange idPrefix={id} value={j} onChange={({ start, end }) => set({ start, end })} />
            <div>
              <FieldLabel htmlFor={`${id}-duties`} label="Duties" />
              <textarea
                id={`${id}-duties`}
                rows={3}
                value={j.duties}
                onChange={(ev) => set({ duties: ev.target.value })}
                placeholder="What you did and what you achieved"
                className={cn(inputClass, "w-full resize-y")}
              />
            </div>
          </>
        )}
        renderSummary={(j) => (
          <>
            <div className="font-semibold">
              {j.title} <span className="font-normal text-muted">at</span> {j.company}
            </div>
            {j.start && <div className="mt-0.5 text-xs text-subtle">{formatDuration(j)}</div>}
            {j.duties && <p className="mt-1 text-xs whitespace-pre-wrap text-muted">{j.duties}</p>}
          </>
        )}
      />
    </div>
  );
}
