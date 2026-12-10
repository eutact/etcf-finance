import { useEffect, useRef, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import {
  Search,
  CircleHelp,
  ChevronDown,
  ArrowUpRight,
  X,
  ShieldCheck,
  BookOpen,
} from "lucide-react";
import { useFinance } from "../app/context";
import { can } from "../domain/permissions";
import {
  helpTopics,
  helpFaqs,
  matchesHelp,
  findFaq,
  faqLink,
  type HelpFaq,
  type HelpTopic,
} from "../help/content";
import { PageHeader } from "../components/ui";
function decodeHash(hash: string) {
  try {
    return decodeURIComponent(hash.slice(1));
  } catch {
    return "";
  }
}
function FaqAnswer({
  faq,
  initiallyOpen,
  navigationKey,
}: {
  faq: HelpFaq;
  initiallyOpen: boolean;
  navigationKey: string;
}) {
  const { user } = useFinance(),
    [open, setOpen] = useState(initiallyOpen);
  useEffect(() => {
    if (initiallyOpen) setOpen(true);
  }, [initiallyOpen, navigationKey]);
  return (
    <article className="faq-item" id={`faq-${faq.id}`}>
      <h3>
        <button
          id={`faq-question-${faq.id}`}
          type="button"
          aria-expanded={open}
          aria-controls={`faq-answer-${faq.id}`}
          onClick={() => setOpen((value) => !value)}
        >
          {faq.question}
          <ChevronDown size={19} />
        </button>
      </h3>
      <div className="faq-answer" id={`faq-answer-${faq.id}`} hidden={!open}>
        {faq.answer.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
        {faq.action &&
          (!faq.action.permission || can(user, faq.action.permission)) && (
            <Link className="text-link" to={faq.action.to}>
              {faq.action.label}
              <ArrowUpRight size={14} />
            </Link>
          )}
      </div>
    </article>
  );
}
export function HelpCentre() {
  const { user } = useFinance(),
    location = useLocation(),
    navigate = useNavigate(),
    [params] = useSearchParams(),
    [query, setQuery] = useState(""),
    searchRef = useRef<HTMLInputElement>(null);
  const linkedFaq = findFaq(decodeHash(location.hash)),
    paramTopic = params.get("topic"),
    topic: HelpTopic | "all" =
      linkedFaq?.topic ||
      helpTopics.find((item) => item.id === paramTopic)?.id ||
      "all";
  const results = helpFaqs.filter(
    (faq) =>
      (topic === "all" || faq.topic === topic) && matchesHelp(faq, query),
  );
  useEffect(() => {
    if (!linkedFaq) return;
    setQuery("");
    const frame = requestAnimationFrame(() => {
      document
        .getElementById(`faq-${linkedFaq.id}`)
        ?.scrollIntoView({ block: "start" });
      document
        .getElementById(`faq-question-${linkedFaq.id}`)
        ?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [linkedFaq, location.key]);
  const selectTopic = (value: HelpTopic | "all") =>
    navigate(value === "all" ? "/help" : `/help?topic=${value}`);
  const clear = () => {
    setQuery("");
    selectTopic("all");
    searchRef.current?.focus();
  };
  return (
    <>
      <PageHeader
        eyebrow="Guidance for every role"
        title="Help & FAQs"
        description="Find a clear next step, from your first Mass to the year-end handover."
      />
      <section className="help-search-panel" aria-label="Search help">
        <div className="help-search">
          <Search size={20} />
          <input
            id="help-search"
            ref={searchRef}
            type="search"
            aria-label="Search help and FAQs"
            placeholder="Try “paper invoice”, “split payment” or “closing a Mass”…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {query && (
            <button
              type="button"
              className="icon-button"
              aria-label="Clear help search"
              onClick={() => {
                setQuery("");
                searchRef.current?.focus();
              }}
            >
              <X size={18} />
            </button>
          )}
        </div>
        <p>
          You are signed in as{" "}
          {user.role.charAt(0).toUpperCase() + user.role.slice(1)}. Answers
          describe the current Finance app; your role determines which actions
          are available.
        </p>
      </section>
      <div className="help-layout">
        <aside
          className="help-topic-panel"
          aria-labelledby="help-topics-heading"
        >
          <h2 id="help-topics-heading">Browse by topic</h2>
          <div
            className="help-topic-options"
            role="group"
            aria-label="FAQ topics"
          >
            <button
              type="button"
              aria-pressed={topic === "all"}
              onClick={() => selectTopic("all")}
            >
              <span>All topics</span>
              <small>{helpFaqs.length}</small>
            </button>
            {helpTopics.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={topic === item.id}
                onClick={() => selectTopic(item.id)}
              >
                <span>{item.label}</span>
                <small>
                  {helpFaqs.filter((faq) => faq.topic === item.id).length}
                </small>
              </button>
            ))}
          </div>
        </aside>
        <div className="help-results">
          <div className="help-results-heading">
            <div>
              <h2>
                {topic === "all"
                  ? "Frequently asked questions"
                  : helpTopics.find((item) => item.id === topic)!.label}
              </h2>
              <p>
                {topic === "all"
                  ? "Practical answers for daily finance work."
                  : helpTopics.find((item) => item.id === topic)!.description}
              </p>
            </div>
            <span role="status" aria-live="polite" aria-atomic="true">
              {results.length} {results.length === 1 ? "answer" : "answers"}
            </span>
          </div>
          {results.length ? (
            <div className="faq-list">
              {results.map((faq) => (
                <FaqAnswer
                  key={faq.id}
                  faq={faq}
                  initiallyOpen={faq.id === linkedFaq?.id}
                  navigationKey={location.key}
                />
              ))}
            </div>
          ) : (
            <div className="help-empty">
              <CircleHelp size={29} />
              <h3>No matching answers</h3>
              <p>
                Try a shorter search or browse all topics. Your search stays
                within the selected topic.
              </p>
              <button
                type="button"
                className="button secondary"
                onClick={clear}
              >
                Clear search and filters
              </button>
            </div>
          )}
        </div>
      </div>
      <section className="help-next-steps" aria-labelledby="help-next-heading">
        <div>
          <BookOpen size={22} />
          <h2 id="help-next-heading">New to the workspace?</h2>
          <p>
            Start with the full Mass workflow, then use the help beside fields
            when you need a little more detail.
          </p>
          <Link className="text-link" to={faqLink("first-mass")}>
            Read the start-to-finish guide <ArrowUpRight size={15} />
          </Link>
        </div>
        <div>
          <ShieldCheck size={22} />
          <h2>Need a person to help?</h2>
          <p>
            Contact your Finance administrator through your usual internal
            channel. Share a record reference and the error message; keep
            invoices and family details private.
          </p>
          <Link className="text-link" to={faqLink("support")}>
            How to ask for help safely <ArrowUpRight size={15} />
          </Link>
        </div>
      </section>
    </>
  );
}
