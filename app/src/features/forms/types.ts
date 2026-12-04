/** Input shown for a form field */
export type FormFieldType = "text" | "address" | "date" | "phone" | "email";

/** A question on an award form */
export interface FormField {
  id: string;
  label: string;
  type: FormFieldType;
  required: boolean;
  /** Filled in from the account when the form opens */
  prefill?: "name" | "email";
}

/** A statement the awardee ticks (instead of initialling); optional ones are the "*" items */
export interface FormStatement {
  id: string;
  text: string;
  required: boolean;
}

/**
 * Admin-editable award form. Text in `message` and statements can use
 * {{name}}, {{award}} and {{amount}}. Given to everyone with one of `titleIds`.
 */
export interface FormTemplate {
  id: string;
  /** Admin-facing name, e.g. "2026 Still Our Children – Award Acceptance" */
  name: string;
  awardName: string;
  amount: string;
  message: string;
  fields: FormField[];
  statements: FormStatement[];
  /** Paragraph shown above the signature */
  signatureNote: string;
  titleIds: string[];
  /** Bumped on every save; submissions keep the version they signed */
  version: number;
  updatedAt: string;
}

/** What the awardee entered, keyed by field / statement id */
export interface FormAnswers {
  values: Record<string, string>;
  accepted: Record<string, boolean>;
  /** Typed "Firstname Lastname" */
  signature: string;
}

/** Exact wording the awardee agreed to, saved with the submission so later edits don't change it */
export interface FormSnapshot {
  formId: string;
  formName: string;
  version: number;
  /** Rendered header (placeholders filled in) */
  header: string;
  fields: { label: string; type: FormFieldType; required: boolean; value: string }[];
  statements: { text: string; required: boolean; accepted: boolean }[];
  signatureNote: string;
  signature: string;
  /** `YYYY-MM-DD` the form was signed */
  signedOn: string;
}
