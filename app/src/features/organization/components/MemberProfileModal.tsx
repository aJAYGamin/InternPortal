import Modal from "@components/Modal";
import SkeletonRows from "@components/Skeleton";
import Avatar from "@icons/Avatar";
import CloseIcon from "@icons/CloseIcon";
import { cn } from "@lib/cn";
import { iconButtonClass, primaryButtonClass } from "@styles/ui";
import { ROLE_BADGE_CLASSES, ROLE_LABELS } from "../../login/mockData";
import { formatDuration } from "../../profile/utils";
import type { TitleMember } from "../../titles/types";
import { useMemberProfile } from "../hooks";

interface MemberProfileModalProps {
  /** The member whose profile is open */
  member: TitleMember;
  onClose: () => void;
  /** Opens Direct Messages with them; no button when omitted */
  onMessage?: (member: TitleMember) => void;
}

/**
 * Read-only view of a teammate's profile from the Organization/Team page: name, role,
 * title, department, contact details, skills, languages, education, certificates and
 * experience. Payment details are never shown.
 */
export default function MemberProfileModal({ member, onClose, onMessage }: MemberProfileModalProps) {
  const { profile, error, loading } = useMemberProfile(member.id);
  const preferred = profile?.preferredName.trim();

  return (
    <Modal onClose={onClose} widthClass="max-w-xl" label={`${member.name}'s profile`}>
      <div className="relative h-16 bg-primary-light">
        <button type="button" onClick={onClose} aria-label="Close" className={cn(iconButtonClass, "absolute top-3 right-3 z-10 bg-white")}>
          <CloseIcon size={12} />
        </button>
      </div>

      <div className="relative -mt-10 flex flex-col items-center px-6 text-center">
        <div className="rounded-full ring-4 ring-white">
          <Avatar name={member.name} size={80} />
        </div>
        <h2 className="mt-3 text-lg leading-tight font-extrabold">{member.name}</h2>
        {preferred && preferred !== member.name && <p className="text-sm text-muted">Goes by {preferred}</p>}
        <span className={cn("mt-2 rounded-full border px-2.5 py-0.5 text-2xs font-bold tracking-wider", ROLE_BADGE_CLASSES[member.role])}>
          {ROLE_LABELS[member.role].toUpperCase()}
        </span>
      </div>

      {loading ? (
        <SkeletonRows rows={3} label="Loading profile" className="mt-4" />
      ) : error || !profile ? (
        <p role="alert" className="px-6 py-10 text-center text-sm text-danger">
          {error || "Could not load this profile"}
        </p>
      ) : (
        <>
          <dl className="mx-6 mt-4 grid grid-cols-1 gap-x-6 gap-y-2.5 rounded-card border px-4 py-3.5 text-sm sm:grid-cols-2">
            <Detail label="Title" value={profile.titleName || "—"} />
            <Detail label="Department" value={profile.department || "Not set"} />
            <Detail label="Email" value={profile.email} />
            <Detail label="Phone" value={profile.phone || "—"} />
          </dl>

          {!profile.hasProfile ? (
            <p className="px-6 py-6 text-center text-sm text-subtle">{member.name} hasn't completed their profile yet.</p>
          ) : (
            <div className="flex flex-col gap-4 px-6 py-5">
              <Chips label="Skills" items={profile.skills} />
              <Chips label="Languages" items={profile.languages} />
              <Section label="Education" empty={profile.education.length === 0}>
                {profile.education.map((e) => (
                  <Entry key={e.id} title={e.school} subtitle={e.degree} when={formatDuration(e)} />
                ))}
              </Section>
              <Section label="Certificates" empty={profile.certificates.length === 0}>
                {profile.certificates.map((c) => (
                  <Entry key={c.id} title={c.title} />
                ))}
              </Section>
              <Section label="Experience" empty={profile.jobs.length === 0}>
                {profile.jobs.map((j) => (
                  <Entry key={j.id} title={j.title} subtitle={j.company} when={formatDuration(j)} body={j.duties} />
                ))}
              </Section>
            </div>
          )}
        </>
      )}

      {onMessage && (
        <div className="flex justify-end border-t px-6 py-3.5">
          <button type="button" onClick={() => onMessage(member)} className={cn(primaryButtonClass, "py-1.5")}>
            Message {member.name.split(" ")[0]}
          </button>
        </div>
      )}
    </Modal>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-semibold text-muted">{label}</dt>
      <dd className="truncate font-semibold" title={value}>
        {value}
      </dd>
    </div>
  );
}

function Chips({ label, items }: { label: string; items: string[] }) {
  return (
    <Section label={label} empty={items.length === 0}>
      <li>
        <ul className="flex flex-wrap gap-1.5">
          {items.map((item) => (
            <li key={item} className="rounded-md bg-primary-light px-2 py-0.5 text-xs font-semibold text-primary">
              {item}
            </li>
          ))}
        </ul>
      </li>
    </Section>
  );
}

function Section({ label, empty, children }: { label: string; empty: boolean; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-1.5 text-xs font-semibold text-muted">{label}</h3>
      {empty ? <p className="text-sm text-subtle">None added</p> : <ul className="flex flex-col gap-2">{children}</ul>}
    </section>
  );
}

function Entry({ title, subtitle, when, body }: { title: string; subtitle?: string; when?: string; body?: string }) {
  return (
    <li className="text-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <span className="font-semibold">{title}</span>
        {when && <span className="text-xs text-muted">{when}</span>}
      </div>
      {subtitle && <div className="text-xs text-muted">{subtitle}</div>}
      {body && <p className="mt-0.5 text-xs whitespace-pre-wrap">{body}</p>}
    </li>
  );
}
