import { useEffect, useState } from "react";
import type { Match } from "./game.ts";
import { h3SessionPattern, participantCodePattern } from "./h3-transcript.ts";
import type { H3TranscriptChoice } from "./h3-transcript.ts";
import type { Label } from "./i18n.ts";
import type { OpponentOptions } from "./opponent-client.ts";

type Text = (label: Label) => string;

export function H3TranscriptSetup({ choice, change, disabled, t }: {
  choice: H3TranscriptChoice; change: (choice: H3TranscriptChoice) => void; disabled: boolean; t: Text;
}) {
  return <fieldset className="study-settings" disabled={disabled}>
    <legend>{t("H3 gameplay study")}</legend>
    <label className="study-code">
      {t("Study code")}
      <input required pattern={participantCodePattern.source} maxLength={10} placeholder="P-00000001"
        autoComplete="off" value={choice.participantId} onChange={(event) =>
          change({ ...choice, participantId: event.target.value.toUpperCase() })} />
    </label>
    <label className="study-code">
      {t("Session ID")}
      <input required pattern={h3SessionPattern.source} maxLength={40} placeholder="H3-001"
        autoComplete="off" value={choice.itemId} onChange={(event) =>
          change({ ...choice, itemId: event.target.value.toUpperCase() })} />
    </label>
    <p className="muted">{t("Both permissions are optional. Leave names and private details out of the debate.")}</p>
    <label className="study-permission">
      <input type="checkbox" checked={choice.saveTranscript} onChange={(event) => change({
        ...choice, saveTranscript: event.target.checked,
        shareWithEvaluators: event.target.checked && choice.shareWithEvaluators,
      })} />
      {t("I agree to let Najmi save my completed match transcript for the study.")}
    </label>
    {choice.saveTranscript && <label className="study-permission">
      <input type="checkbox" checked={choice.shareWithEvaluators} onChange={(event) =>
        change({ ...choice, shareWithEvaluators: event.target.checked })} />
      {t("I also agree to let Najmi share excerpts with study evaluators after removing identifying details.")}
    </label>}
  </fieldset>;
}

export function H3TranscriptStatus({ choice, match, options, t }: {
  choice: H3TranscriptChoice; match: Extract<Match, { phase: "finished" }>; options: OpponentOptions; t: Text;
}) {
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<"saving" | "saved" | "failed" | "conflict">("saving");

  useEffect(() => {
    let current = true;
    const { motion, player, difficulty, debateMode } = match.settings;
    void fetch("/api/ragebait/h3-transcripts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      signal: AbortSignal.timeout(12_000),
      body: JSON.stringify({
        ...choice,
        settings: { motionId: motion.id, player, difficulty, debateMode, language: options.language, engine: options.mode,
          intensity: options.mode === "fixture" ? null : options.intensity },
        transcript: match.transcript.map((entry) => ({
          kind: entry.kind, round: entry.round, side: entry.side,
          ...(entry.kind === "argument" && { text: entry.text }),
        })),
      }),
    }).then((response) => {
      if (current) setStatus(response.ok ? "saved" : response.status === 409 ? "conflict" : "failed");
    }).catch(() => {
      if (current) setStatus("failed");
    });
    return () => { current = false; };
  }, [attempt, choice, match, options]);

  const messages: Record<typeof status, Label> = {
    saving: "Saving study transcript…", saved: "Study transcript saved.",
    failed: "Could not confirm the transcript was saved. Try again before leaving this page.",
    conflict: "This session ID already has a different transcript. Tell the study facilitator.",
  };
  return <div className="study-save-status">
    <p role="status">{t(messages[status])}</p>
    {status === "failed" && <button type="button" className="text-button" onClick={() => {
      setStatus("saving");
      setAttempt(attempt + 1);
    }}>{t("Retry transcript save")}</button>}
  </div>;
}
