import { useEffect, useState } from "react";
import { formsApi, type FormDraft, type FormForMe } from "../../lib/formsApi";
import { FORMS_KEY, REQUESTS_KEY, subscribe } from "../../lib/mockStore";
import type { FormAnswers, FormTemplate } from "./types";

/** Admin: every award form, and saving one (resolves to the saved form or an error message) */
export function useForms() {
  const [forms, setForms] = useState<FormTemplate[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = () =>
      formsApi.listForms().then(({ data }) => {
        setForms(data);
        setLoading(false);
      });
    load();
    return subscribe(FORMS_KEY, load);
  }, []);

  async function save(draft: FormDraft): Promise<FormTemplate | string> {
    const { data, error } = await formsApi.saveForm(draft);
    return error || !data ? (error?.message ?? "Could not save the form") : data;
  }

  return { forms, loading, save };
}

/** One form for the signed-in user, with their latest submission; refreshes when it's reviewed */
export function useFormForMe(formId: string) {
  const [state, setState] = useState<{ data: FormForMe | null; error: string; loading: boolean }>({
    data: null,
    error: "",
    loading: true,
  });

  useEffect(() => {
    const load = () =>
      formsApi.getForm(formId).then(({ data, error }) => setState({ data, error: error?.message ?? "", loading: false }));
    load();
    const offForms = subscribe(FORMS_KEY, load);
    const offRequests = subscribe(REQUESTS_KEY, load);
    return () => {
      offForms();
      offRequests();
    };
  }, [formId]);

  /** Resolves to an error message, or null once sent */
  async function submit(answers: FormAnswers): Promise<string | null> {
    const { data, error } = await formsApi.submitForm(formId, answers);
    return error || !data ? (error?.message ?? "Could not send the form") : null;
  }

  return { ...state, submit };
}
