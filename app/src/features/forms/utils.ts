import { isDateKey } from "../hoursLog/utils";
import type { FormAnswers, FormField, FormStatement, FormTemplate } from "./types";

/** Fills {{name}}, {{award}} and {{amount}} */
export function fillPlaceholders(text: string, form: Pick<FormTemplate, "awardName" | "amount">, name: string) {
  return text
    .replace(/\{\{\s*name\s*\}\}/gi, name)
    .replace(/\{\{\s*award\s*\}\}/gi, form.awardName)
    .replace(/\{\{\s*amount\s*\}\}/gi, form.amount);
}

/** Why one answer is invalid, or null */
export function fieldError(field: FormField, raw: string | undefined): string | null {
  const value = (raw ?? "").trim();
  if (!value) return field.required ? `${field.label} is required` : null;
  if (field.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return `${field.label} must be an email address`;
  if (field.type === "date" && !isDateKey(value)) return `${field.label} must be a date`;
  if (field.type === "phone" && !/^[+()\-.\s\d]{7,}$/.test(value)) return `${field.label} must be a phone number`;
  return null;
}

/** A typed "Firstname Lastname": at least two words */
export const isSignature = (raw: string) => raw.trim().split(/\s+/).length >= 2;

/** Every problem with a submission, in form order (empty when it can be sent) */
export function answersErrors(form: FormTemplate, answers: FormAnswers): string[] {
  const errors = form.fields.map((f) => fieldError(f, answers.values[f.id])).filter((e): e is string => !!e);
  const missing = form.statements.filter((s) => s.required && !answers.accepted[s.id]).length;
  if (missing) errors.push(`Tick the ${missing} required statement${missing === 1 ? "" : "s"}`);
  if (!isSignature(answers.signature)) errors.push("Sign with your full name (Firstname Lastname)");
  return errors;
}

/** Problems with a template before an admin can save it */
export function templateErrors(form: Pick<FormTemplate, "name" | "awardName" | "fields" | "statements">): string[] {
  const errors: string[] = [];
  if (!form.name.trim()) errors.push("Give the form a name");
  if (!form.awardName.trim()) errors.push("Enter the award name");
  if (form.fields.some((f) => !f.label.trim())) errors.push("Every field needs a label");
  if (form.statements.some((s) => !s.text.trim())) errors.push("Every statement needs text");
  if (form.fields.length + form.statements.length === 0) errors.push("Add at least one field or statement");
  return errors;
}

const newId = (prefix: string) => `${prefix}-${crypto.randomUUID().slice(0, 8)}`;

export const blankField = (): FormField => ({ id: newId("f"), label: "", type: "text", required: true });
export const blankStatement = (): FormStatement => ({ id: newId("s"), text: "", required: true });

/** `items` with the entry at `index` moved one place up (-1) or down (1) */
export function move<T>(items: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction;
  if (target < 0 || target >= items.length) return items;
  const next = [...items];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}
