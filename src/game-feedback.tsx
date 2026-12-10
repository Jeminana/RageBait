import { useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import type { Match, Round } from "./game.ts";
import type { DebateMode } from "./debate-modes.ts";
import type { Label } from "./i18n.ts";
import type { Language } from "./opponent.ts";
import type { OpponentMode } from "./opponent-client.ts";

type ReportContext = {
  screen: "setup" | "debate" | "results";
  language: Language;
  engine: OpponentMode;
  motionId: string;
  debateMode: DebateMode;
  round?: Round;
  phase?: Match["phase"];
};

type FeedbackProps = {
  context: ReportContext;
  t: (label: Label, values?: Record<string, string | number>) => string;
};

const copy = {
  bug: {
    endpoint: "bug-reports", title: "Report a bug", label: "What happened?",
    hint: "Tell us what you did and what you expected.", saved: "Bug report saved.",
    receipt: "Report ID {id}", error: "The report could not be saved. Try again.",
    sending: "Saving report…", send: "Send report",
  },
  feedback: {
    endpoint: "feedback", title: "Feedback", label: "Your feedback",
    hint: "Tell us what worked well or what could be better.", saved: "Feedback saved.",
    receipt: "Feedback ID {id}", error: "Your feedback could not be saved. Try again.",
    sending: "Saving feedback…", send: "Send feedback",
  },
} as const;

function SubmissionDialog({ context, t, kind }: FeedbackProps & { kind: keyof typeof copy }) {
  const labels = copy[kind];
  const id = useId();
  const titleId = `${id}-title`;
  const descriptionId = `${id}-description`;
  const hintId = `${id}-hint`;
  const dialog = useRef<HTMLDialogElement>(null);
  const reportContext = useRef(context);
  const requestId = useRef("");
  const saving = useRef(false);
  const [description, setDescription] = useState("");
  const [receipt, setReceipt] = useState("");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  function open() {
    if (!requestId.current) reportContext.current = context;
    setReceipt("");
    setError(false);
    dialog.current?.showModal();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!description.trim() || saving.current) return;

    saving.current = true;
    setBusy(true);
    setError(false);
    try {
      requestId.current ||= Array.from(crypto.getRandomValues(new Uint8Array(16)),
        (byte) => byte.toString(16).padStart(2, "0")).join("");
      const id = requestId.current;
      const response = await fetch(`/api/ragebait/${labels.endpoint}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id, description: description.trim(), context: reportContext.current }),
        signal: AbortSignal.timeout(12_000),
      });
      const saved = response.ok ? await response.json() : null;
      if (saved?.id !== id) throw new Error("Report was not saved.");
      setReceipt(id);
      setDescription("");
      requestId.current = "";
    } catch {
      setError(true);
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  return <>
    <button type="button" className="report-button" onClick={open}>{t(labels.title)}</button>
    <dialog ref={dialog} className="report-dialog" aria-labelledby={titleId}
      onCancel={(event) => { if (saving.current) event.preventDefault(); }}>
      <h2 id={titleId}>{t(labels.title)}</h2>
      {receipt ? <>
        <p className="report-status" role="status">{t(labels.saved)} {t(labels.receipt, { id: receipt })}</p>
        <button type="button" className="primary" onClick={() => dialog.current?.close()}>{t("Close")}</button>
      </> : (
        <form onSubmit={submit}>
          <label htmlFor={descriptionId}>{t(labels.label)}</label>
          <p id={hintId} className="muted">{t(labels.hint)}</p>
          <textarea id={descriptionId} aria-describedby={hintId} value={description}
            onChange={(event) => {
              setDescription(event.target.value);
              requestId.current = "";
            }} required maxLength={2000} disabled={busy} rows={5} />
          {error && <p className="error" role="alert">{t(labels.error)}</p>}
          <div className="report-actions">
            <button type="button" className="text-button" disabled={busy} onClick={() => dialog.current?.close()}>{t("Close")}</button>
            <button type="submit" className="primary" disabled={busy || !description.trim()}>
              {t(busy ? labels.sending : labels.send)}
            </button>
          </div>
        </form>
      )}
    </dialog>
  </>;
}

export function GameFeedback(props: FeedbackProps) {
  return <div className="submission-actions">
    <SubmissionDialog {...props} kind="bug" />
    <SubmissionDialog {...props} kind="feedback" />
  </div>;
}
