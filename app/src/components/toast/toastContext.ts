import { createContext, useContext } from "react";

export type ToastTone = "success" | "error";

export interface Toast {
  id: number;
  message: string;
  tone: ToastTone;
}

/** Shows a short message in the bottom-right corner that disappears on its own */
export type ShowToast = (message: string, tone?: ToastTone) => void;

export const ToastContext = createContext<ShowToast | null>(null);

/** `toast("Schedule saved")`; outside a ToastProvider it does nothing */
export function useToast(): ShowToast {
  return useContext(ToastContext) ?? noop;
}

function noop() {}

/**
 * Wraps a save so it shows a toast when it worked. Works with both styles the mock
 * APIs use: resolving to null (no error) or to true. The result is passed back unchanged.
 */
export function useConfirmed() {
  const toast = useToast();
  return function confirmed<A extends unknown[], R>(action: (...args: A) => Promise<R>, message: string) {
    return async (...args: A): Promise<R> => {
      const result = await action(...args);
      if (result === null || result === true) toast(message);
      return result;
    };
  };
}
