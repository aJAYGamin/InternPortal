import PageHeader from "@components/PageHeader";
import { cn } from "@lib/cn";
import { widePageClass } from "@styles/ui";
import DmsWidget from "../features/dms/components/DmsWidget";
import { usePortal } from "../layouts/usePortal";

/** Direct Messages page: conversation list + chat in one card, filling the rest of the screen's height (wide page width) */
export default function MessagesPage() {
  const { dms } = usePortal();

  return (
    <div className={cn(widePageClass, "flex-1")}>
      <PageHeader title="Direct Messages" description="Chat one-to-one, or with everyone who shares your title." />
      <div className="min-h-135 flex-1">
        <DmsWidget fullscreen {...dms} />
      </div>
    </div>
  );
}
