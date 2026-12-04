import { linkify } from "../utils";

/**
 * Text with every web address and email address turned into a link.
 * Web links open in a new tab; emails open the mail app.
 */
export default function LinkedText({ text }: { text: string }) {
  return linkify(text).map((part, i) =>
    part.kind === "text" ? (
      part.text
    ) : (
      <a
        key={i}
        href={part.href}
        {...(part.external && { target: "_blank", rel: "noopener noreferrer" })}
        className="font-semibold break-all text-primary underline underline-offset-2 hover:text-primary-dark">
        {part.text}
      </a>
    ),
  );
}
