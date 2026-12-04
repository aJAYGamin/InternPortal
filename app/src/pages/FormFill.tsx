import { useParams } from "react-router";
import SkeletonRows from "@components/Skeleton";
import { narrowPageClass } from "@styles/ui";
import AwardFormView from "../features/forms/components/AwardFormView";
import { useFormForMe } from "../features/forms/hooks";
import { useAuth } from "../features/login/useAuth";

/** An award form (linked from a priority task); admins see a read-only preview */
export default function FormFillPage() {
  const { formId = "" } = useParams();
  const { user } = useAuth();
  const { data, error, loading, submit } = useFormForMe(formId);

  return (
    <div className={narrowPageClass}>
      {loading ? (
        <SkeletonRows rows={4} label="Loading form" className="rounded-card border bg-white" />
      ) : !data ? (
        <p role="alert" className="py-12 text-center text-sm text-danger">
          {error || "This form couldn't be opened."}
        </p>
      ) : (
        <AwardFormView
          key={`${data.form.id}-${data.form.version}-${data.submission?.id ?? "new"}`}
          data={data}
          name={user?.profile?.name || user?.email || ""}
          email={user?.email ?? ""}
          onSubmit={submit}
        />
      )}
    </div>
  );
}
