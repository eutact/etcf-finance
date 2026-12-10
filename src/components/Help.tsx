import { useId } from "react";
import { Link, useLocation } from "react-router-dom";
import { CircleHelp, ChevronDown, ArrowUpRight } from "lucide-react";
import { findFaq, faqLink, guideForPath, type HelpId } from "../help/content";
import { useFinance } from "../app/context";
import { can } from "../domain/permissions";

/** In-place help never navigates away from a working form or submits it. */
export function InlineHelp({
  help,
  label,
  id,
}: {
  help: HelpId;
  label?: string;
  id?: string;
}) {
  const generated = useId(),
    faq = findFaq(help)!;
  return (
    <details id={id || generated} className="inline-help">
      <summary>
        <CircleHelp size={15} />
        <span>{label || faq.question}</span>
        <ChevronDown size={14} />
      </summary>
      <div className="inline-help-answer">
        {faq.answer.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
    </details>
  );
}
export function RouteHelp() {
  const { pathname } = useLocation(),
    { user } = useFinance(),
    guide = guideForPath(pathname);
  const restricted =
    (/^\/(admin|settings)\/(users|rates|categories)(\/|$)/.test(pathname) &&
      !can(user, "admin")) ||
    (/^\/(admin|settings)\/audit(\/|$)/.test(pathname) &&
      !can(user, "audit")) ||
    ((pathname === "/masses/new" ||
      /^\/expenses\/.+/.test(pathname) ||
      /^\/masses\/[^/]+\/import/.test(pathname)) &&
      !can(user, "write"));
  if (!guide || restricted) return null;
  return (
    <details className="route-help" key={pathname}>
      <summary>
        <CircleHelp size={17} />
        <span>Help with this page</span>
        <span className="route-help-context">{guide.title}</span>
        <ChevronDown size={16} />
      </summary>
      <div className="route-help-content">
        <h2>{guide.title}</h2>
        <p>{guide.description}</p>
        <ol>
          {guide.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        {user.role === "viewer" && (
          <p className="help-role-note">
            Your Viewer role allows review and summary exports. Financial
            changes require Manager or Admin access.
          </p>
        )}
        <ul className="related-help">
          {guide.questions.map((id) => (
            <li key={id}>
              <Link to={faqLink(id)} target="_blank" rel="noopener noreferrer">
                {findFaq(id)!.question}
                <span className="sr-only"> (opens in a new tab)</span>
                <ArrowUpRight size={13} />
              </Link>
            </li>
          ))}
        </ul>
        <p className="small muted">
          FAQ links open in a new tab so your work stays here.
        </p>
        <Link
          className="text-link"
          to="/help"
          target="_blank"
          rel="noopener noreferrer"
        >
          Browse all help & FAQs{" "}
          <span className="sr-only"> (opens in a new tab)</span>
          <ArrowUpRight size={14} />
        </Link>
      </div>
    </details>
  );
}
