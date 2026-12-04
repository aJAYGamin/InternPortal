import PageHeader from "@components/PageHeader";
import { narrowPageClass } from "@styles/ui";
import TitlesCard from "../features/admin/components/TitlesCard";
import { useTitles } from "../features/titles/hooks";

/**
 * Admin-only Org Setup page: the titles that group users
 * (each with its group chat). Accounts get their title on the Admin page.
 */
export default function OrgConfigPage() {
  const { titles, create, rename } = useTitles();

  return (
    <div className={narrowPageClass}>
      <PageHeader
        title="Org Setup"
        description="Manage the titles that group users. Everyone with the same title shares a team page and a group chat."
      />

      <TitlesCard titles={titles} onCreate={create} onRename={rename} />
    </div>
  );
}
