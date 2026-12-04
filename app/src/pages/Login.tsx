import { Navigate, useLocation, type Location } from "react-router";
import DemoAccounts from "../features/login/components/DemoAccounts";
import LoginForm from "../features/login/components/LoginForm";
import LoginLayout from "../features/login/components/LoginLayout";
import { useLoginForm } from "../features/login/hooks";
import { SHOW_DEMO_ACCOUNTS } from "../features/login/mockData";
import { useAuth } from "../features/login/useAuth";

/** Sign-in page; once signed in, goes back to the page that asked for it (or the dashboard) */
export default function LoginPage() {
  const { user } = useAuth();
  const location = useLocation();
  const { emailRef, passwordRef, ...form } = useLoginForm();

  if (user) {
    const from = (location.state as { from?: Location } | null)?.from?.pathname ?? "/";
    return <Navigate to={from} replace />;
  }

  return (
    <LoginLayout>
      <LoginForm form={form} emailRef={emailRef} passwordRef={passwordRef} />
      {SHOW_DEMO_ACCOUNTS && <DemoAccounts onPick={form.fill} />}
    </LoginLayout>
  );
}
