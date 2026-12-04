import type { AuthError } from "./supabase.types";
import type { MockUser } from "../features/login/types";
import { SEED_FORMS } from "../features/forms/mockData";
import type { FormAnswers, FormSnapshot, FormTemplate } from "../features/forms/types";
import { answersErrors, fillPlaceholders, templateErrors } from "../features/forms/utils";
import { TODAY } from "../features/hoursLog/mockData";
import type { AwardFormRequest } from "../features/requests/types";
import { FORMS_KEY, readList, writeList } from "./mockStore";
import { closeLinkedTasks } from "./priorityTasksApi";
import { notifyUsers, readRequests, writeRequests } from "./requestsApi";
import { delay, readSession, readUsers } from "./supabase";
import { readTitles } from "./titlesApi";

type Result<T> = { data: T; error: AuthError | null };
const fail = (message: string, status: number): AuthError => ({ message, status });

const readForms = () => readList<FormTemplate>(FORMS_KEY, SEED_FORMS);
const displayName = (u: MockUser) => u.profile?.name || u.email;

function signedIn() {
  const session = readSession();
  return (session && readUsers().find((u) => u.id === session.user.id)) || null;
}

/** Fields an admin edits; id is omitted for a new form */
export type FormDraft = Omit<FormTemplate, "id" | "version" | "updatedAt"> & { id?: string };

/** Admin only: every award form, sorted by name */
async function listForms(): Promise<Result<FormTemplate[]>> {
  await delay(150);
  if (signedIn()?.role !== "admin") return { data: [], error: fail("Only admins can manage forms", 403) };
  return { data: [...readForms()].sort((a, b) => a.name.localeCompare(b.name)), error: null };
}

/**
 * Admin only: creates or updates a form. Every save bumps the version, so
 * submissions keep the wording they were signed against.
 */
async function saveForm(draft: FormDraft): Promise<Result<FormTemplate | null>> {
  await delay(300);
  if (signedIn()?.role !== "admin") return { data: null, error: fail("Only admins can manage forms", 403) };

  const problems = templateErrors(draft);
  if (problems.length) return { data: null, error: fail(problems[0], 400) };
  const titleIds = new Set(readTitles().map((t) => t.id));
  if (draft.titleIds.some((id) => !titleIds.has(id))) return { data: null, error: fail("That title doesn't exist", 400) };

  const forms = readForms();
  const existing = draft.id ? forms.find((f) => f.id === draft.id) : undefined;
  if (draft.id && !existing) return { data: null, error: fail("Form not found", 404) };

  const saved: FormTemplate = {
    ...draft,
    id: existing?.id ?? `form-${crypto.randomUUID().slice(0, 8)}`,
    name: draft.name.trim(),
    awardName: draft.awardName.trim(),
    amount: draft.amount.trim(),
    fields: draft.fields.map((f) => ({ ...f, label: f.label.trim() })),
    statements: draft.statements.map((s) => ({ ...s, text: s.text.trim() })),
    version: (existing?.version ?? 0) + 1,
    updatedAt: new Date().toISOString(),
  };
  writeList(FORMS_KEY, existing ? forms.map((f) => (f.id === saved.id ? saved : f)) : [...forms, saved]);
  return { data: saved, error: null };
}

/** A form plus the signed-in user's latest submission of it */
export interface FormForMe {
  form: FormTemplate;
  /** Admins can open any form as a read-only preview */
  preview: boolean;
  submission: AwardFormRequest | null;
}

/** Opens a form: for users holding one of its titles, or as a preview for admins */
async function getForm(id: string): Promise<Result<FormForMe | null>> {
  await delay(200);
  const me = signedIn();
  if (!me) return { data: null, error: fail("Not signed in", 401) };

  const form = readForms().find((f) => f.id === id);
  if (!form) return { data: null, error: fail("This form doesn't exist", 404) };

  const preview = me.role === "admin";
  if (!preview && !(me.titleId && form.titleIds.includes(me.titleId))) {
    return { data: null, error: fail("This form isn't assigned to you", 403) };
  }

  const submission =
    readRequests()
      .filter((r): r is AwardFormRequest => r.type === "form" && r.userId === me.id && r.form.formId === id)
      .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0] ?? null;

  return { data: { form, preview, submission }, error: null };
}

/**
 * Sends a filled-in form for admin review (it shows up in Request History).
 * Admins are notified, and the user's priority tasks linking to this form close.
 * A rejected form can be sent again; a pending or approved one can't.
 */
async function submitForm(id: string, answers: FormAnswers): Promise<Result<AwardFormRequest | null>> {
  await delay(300);
  const me = signedIn();
  if (!me) return { data: null, error: fail("Not signed in", 401) };
  if (me.role === "admin") return { data: null, error: fail("Admins can preview forms but not submit them", 403) };

  const form = readForms().find((f) => f.id === id);
  if (!form) return { data: null, error: fail("This form doesn't exist", 404) };
  if (!(me.titleId && form.titleIds.includes(me.titleId))) return { data: null, error: fail("This form isn't assigned to you", 403) };

  const requests = readRequests();
  const active = requests.find(
    (r) => r.type === "form" && r.userId === me.id && r.form.formId === id && r.status !== "rejected",
  );
  if (active) {
    return { data: null, error: fail(active.status === "pending" ? "You already sent this form; it's waiting for review" : "This form was already approved", 409) };
  }

  const problems = answersErrors(form, answers);
  if (problems.length) return { data: null, error: fail(problems[0], 400) };

  const name = displayName(me);
  const fill = (text: string) => fillPlaceholders(text, form, name);
  const snapshot: FormSnapshot = {
    formId: form.id,
    formName: form.name,
    version: form.version,
    header: fill(form.message),
    fields: form.fields.map((f) => ({ label: f.label, type: f.type, required: f.required, value: (answers.values[f.id] ?? "").trim() })),
    statements: form.statements.map((s) => ({ text: fill(s.text), required: s.required, accepted: !!answers.accepted[s.id] })),
    signatureNote: form.signatureNote,
    signature: answers.signature.trim().replace(/\s+/g, " "),
    signedOn: TODAY,
  };

  const request: AwardFormRequest = {
    id: crypto.randomUUID(),
    type: "form",
    userId: me.id,
    userEmail: me.email,
    userName: name,
    submittedAt: new Date().toISOString(),
    status: "pending",
    form: snapshot,
  };
  writeRequests([...requests, request]);

  notifyUsers(
    readUsers().filter((u) => u.role === "admin").map((u) => u.id),
    { kind: "formSubmitted", title: `${name} submitted an award form`, body: `${form.name} is waiting for your review.` },
  );
  closeLinkedTasks(me.id, `/forms/${form.id}`, `${name} (form submitted)`);

  return { data: request, error: null };
}

export const formsApi = { listForms, saveForm, getForm, submitForm };
