import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent, ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  completeTimedTurn, continueMatch, createMatch, isReasonedChallenge, opposite, permissionQuestionLimit,
  playMove, rubric, rules, sides, turnMinutesOptions,
} from "./game.ts";
import type { Match, Motion, Round, RoundResult, Settings, Side, SpeechMessage } from "./game.ts";
import { debateModeIds, debateModes, modeIntensity } from "./debate-modes.ts";
import type { DebateMode } from "./debate-modes.ts";
import { fixtureArguments } from "./fixtures.ts";
import { defaultOpponent, matchServices } from "./opponent-client.ts";
import type { OpponentOptions } from "./opponent-client.ts";
import { setupSources } from "./retrieval.ts";
import { GameFeedback } from "./game-feedback.tsx";
import { H3TranscriptSetup, H3TranscriptStatus } from "./h3-transcript-panel.tsx";
import { emptyH3Choice } from "./h3-transcript.ts";
import type { H3TranscriptChoice } from "./h3-transcript.ts";
import { translate } from "./i18n.ts";
import type { Label } from "./i18n.ts";
import { localizedMotions, localizedPlayMotions, proverbMeaning } from "./localized-motions.ts";
import type { Language } from "./opponent.ts";
import { useTimedTurn } from "./timed-turn.ts";
import type { TimedTurn } from "./timed-turn.ts";
import { summarizeSpeech } from "./round-summary.ts";
import "./styles.css";

type SetupSettings = Extract<Settings, { difficulty?: never }>;
function sendOnEnter(event: KeyboardEvent<HTMLTextAreaElement>) {
  if (event.key !== "Enter" || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey ||
      event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
  event.preventDefault();
  if (!event.repeat && event.currentTarget.value.trim()) event.currentTarget.form?.requestSubmit();
}
const Locale = createContext<Language>("en");
function useText() {
  const language = useContext(Locale);
  return (label: Label, values?: Record<string, string | number>) => translate(language, label, values);
}
const roundLabel = (round: Round, t: ReturnType<typeof useText>) => round === "final" ? t("Final Stand") : t("Round {n}", { n: round });
const speaker = (side: Side, match: Match, t: ReturnType<typeof useText>) => t(side === match.settings.player ? "You" : "Opponent");
const stance = (side: Side, t: ReturnType<typeof useText>) => t(side === "agree" ? "Agree" : "Disagree");
const portraits: Record<DebateMode, string> = {
  keyboard_warrior: new URL("./portraits/keyboard-warrior.webp", import.meta.url).href,
  debater: new URL("./portraits/debater.webp", import.meta.url).href,
  scholar: new URL("./portraits/scholar.webp", import.meta.url).href,
};
const playerPortrait = new URL("./portraits/player.webp", import.meta.url).href;
const concessionCopy = {
  keyboard_warrior: { button: "Give up", prompt: "Give up?", method: "Gave up", player: "You gave up.", opponent: "The opponent gave up." },
  debater: { button: "Forfeit", prompt: "Forfeit the match?", method: "Forfeit", player: "You forfeited the match.", opponent: "The opponent forfeited the match." },
  scholar: {
    button: "End discussion", prompt: "End the discussion early?", method: "Concession",
    player: "You conceded the whole debate.", opponent: "The opponent conceded the whole debate.",
  },
} as const satisfies Record<DebateMode, Record<"button" | "prompt" | "method" | "player" | "opponent", Label>>;

function Choice<T extends string>({ name, value, checked, disabled, onChange, children }: {
  name: string; value: T; checked: boolean; disabled?: boolean; onChange: (value: T) => void; children: ReactNode;
}) {
  return (
    <label className="choice">
      <input type="radio" name={name} value={value} checked={checked} disabled={disabled} onChange={() => onChange(value)} />
      <span className="choice-content">{children}</span>
    </label>
  );
}

function Setup({ settings, setSettings, start, busy, model, options, setOptions, studyControls, availableMotions }: {
  settings: SetupSettings; setSettings: (settings: SetupSettings) => void; start: () => void; busy: boolean;
  model: string | null; options: OpponentOptions; setOptions: (options: OpponentOptions) => void;
  studyControls?: ReactNode; availableMotions: Motion[];
}) {
  const t = useText();
  const update = <K extends keyof SetupSettings,>(key: K, value: SetupSettings[K]) => setSettings({ ...settings, [key]: value });
  const openingExample = availableMotions.find(({ id }) => id === settings.motion.id)?.angles[0]?.argument[settings.player];
  return <>
    <section className="hero">
      <div className="hero-copy">
        <h1>{t("Pick a side.")}<br /><em>{t("Make it count.")}</em></h1>
        <p>{t("One motion. Two sides. Up to five rounds to make your case.")}</p>
      </div>
      <div className="hero-art" aria-hidden="true">
        <div className="rings" />
        <div className="speech speech-back">−</div>
        <div className="speech speech-front">+</div>
      </div>
    </section>
    <form className="setup-grid" onSubmit={(event) => { event.preventDefault(); if (!busy) start(); }}>
      <section className="panel motion-panel">
        <fieldset className="model-settings" disabled={busy}>
          <legend>{t("Language")}</legend>
          <select aria-label={t("Language")} value={options.language} onChange={(event) =>
            setOptions({ ...options, language: event.target.value as Language })}>
            <option value="en">English</option>
            <option value="ko">한국어</option>
            <option value="ms">Bahasa Melayu</option>
          </select>
        </fieldset>
        <fieldset>
          <legend>{t("Choose a motion")}</legend>
          <div className="motion-list">
            {availableMotions.map((motion) => (
              <Choice key={motion.id} name="motion" value={motion.id} checked={settings.motion.id === motion.id}
                onChange={() => update("motion", motion)}>
                <span className="radio-mark" />
                <span><small>{motion.category}</small><strong>{motion.title}</strong>
                  {motion.id === "proverb" && <small>{proverbMeaning[options.language]}</small>}
                </span>
              </Choice>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>{t("Pick your side")}</legend>
          <div className="choice-row">
            {sides.map((side) => (
              <Choice key={side} name="side" value={side} checked={settings.player === side}
                onChange={(value) => update("player", value)}>
                <span className={`side-icon ${side}`} aria-hidden="true">{side === "agree" ? "+" : "−"}</span>
                <strong>{stance(side, t)}</strong>
              </Choice>
            ))}
          </div>
        </fieldset>
        {!studyControls && <fieldset className="turn-length">
          <legend>{t("Speaking time per side")}</legend>
          <div className="choice-row">
            {turnMinutesOptions.map((minutes) => (
              <Choice key={minutes} name="turnMinutes" value={String(minutes)} checked={settings.turnMinutes === minutes}
                onChange={() => update("turnMinutes", minutes)}>
                {t(minutes === 1 ? "1 minute" : "{n} minutes", { n: minutes })}
              </Choice>
            ))}
          </div>
          <p className="muted">{t("Each side gets this much time every round.")}</p>
        </fieldset>}
        <ArgumentGuidePopup id="setup-guide" example={openingExample} fixture={options.mode === "fixture"} />
      </section>
      <section className="panel settings-panel">
        <fieldset>
          <legend>{t("Debate Mode")}</legend>
          <div className="debate-mode-list">
            {debateModeIds.map((mode) => (
              <Choice key={mode} name="debateMode" value={mode} checked={settings.debateMode === mode}
                onChange={(value) => {
                  update("debateMode", value);
                  setOptions({ ...options, intensity: modeIntensity(value, options.intensity) });
                }}>
                <img className={`mode-portrait ${mode}`} src={portraits[mode]} alt="" width="58" height="58" />
                <span><strong>{t(debateModes[mode].title)}</strong><small>{t(debateModes[mode].description)}</small></span>
              </Choice>
            ))}
          </div>
        </fieldset>
        {model && <fieldset className="model-settings" disabled={busy}>
          <legend>{t("Opponent engine")}</legend>
          <label>
            <span>{t("Engine")}</span>
            <select value={options.mode} onChange={(event) =>
              setOptions({ ...options, mode: event.target.value as OpponentOptions["mode"] })}>
              <option value="fixture">{t("Scripted fixture")}</option>
              <option value="hybrid">{model} · {t("Hybrid")}</option>
              <option value="llm_only">{model} · {t("LLM-only")}</option>
            </select>
          </label>
          {options.mode !== "fixture" && <>
            <label>
              <span>{t("Intensity")}</span>
              <select value={modeIntensity(settings.debateMode, options.intensity)} disabled={settings.debateMode === "scholar"} onChange={(event) =>
                setOptions({ ...options, intensity: event.target.value as OpponentOptions["intensity"] })}>
                <option value="respectful">{t("Respectful")}</option>
                <option value="casual">{t("Casual")}</option>
                {settings.debateMode === "keyboard_warrior" && <option value="heated">{t("Heated")}</option>}
              </select>
            </label>
            {setupSources(settings.motion.id).length > 0 && <label className="checkbox">
              <input type="checkbox" checked={settings.debateMode === "scholar" || options.retrieval} disabled={settings.debateMode === "scholar"}
                onChange={(event) => setOptions({ ...options, retrieval: event.target.checked })} />
              {t("Use reference sources")}
            </label>}
          </>}
        </fieldset>}
        {studyControls}
        <button type="submit" className="primary start" disabled={busy}>{t("Start debate")}</button>
      </section>
    </form>
  </>;
}

function CompetitorStatus({ match, side }: { match: Match; side: Side }) {
  const t = useText();
  const showHp = !match.settings.turnMinutes && match.settings.debateMode !== "scholar";
  return <div className={`competitor ${side}`}>
    <div className="competitor-line">
      <div><strong>{speaker(side, match, t)}</strong><span className="stance">{stance(side, t)}</span></div>
      {showHp && <span className="health-value"><strong>{match.hp[side]}</strong> / {rules.startingHp} HP</span>}
    </div>
    {showHp && <progress value={match.hp[side]} max={rules.startingHp} aria-label={`${speaker(side, match, t)} HP`} />}
  </div>;
}

function ArenaPortrait({ match, side }: { match: Match; side: Side }) {
  const player = side === match.settings.player;
  const mode = match.settings.debateMode ?? "debater";
  return <div className={`arena-portrait ${player ? "player-portrait" : `opponent-portrait ${mode}`}`}>
    <img src={player ? playerPortrait : portraits[mode]} alt="" width="220" height="220" />
  </div>;
}

function DamageSummary({ result, match }: { result: RoundResult; match: Match }) {
  const t = useText();
  return <div className="damage-grid">
    {[match.settings.player, opposite(match.settings.player)].map((side) => {
      const { before, after, fallacy, score } = result.damage[side];
      return <div key={side}>
        <strong>{speaker(side, match, t)} · {stance(side, t)}</strong>
        <span>{before} → {after} HP</span>
        <small>{t("Score damage {score} · Fallacy penalty {fallacy}", { score, fallacy })}
          {!!result.damage[side].evidence && ` · ${t("Evidence penalty {n}", { n: result.damage[side].evidence })}`}</small>
      </div>;
    })}
  </div>;
}

function JudgeLabel({ result }: { result: RoundResult }) {
  const t = useText();
  return <strong>{t(result.source === "qwen3" ? "Model judge" : result.source === "fixture_fallback" ? "Judge fallback" : "Fixture judge")}</strong>;
}

function ChallengeFeedback({ result, match }: { result: RoundResult; match: Match }) {
  const t = useText();
  return result.challenges?.map((challenge, index) => {
    const target = match.transcript[challenge.target];
    return <p className="fallacy" key={index}>
      <strong>{t(isReasonedChallenge(challenge) ? "Challenge confirmed" : "Challenge unconfirmed")}</strong>
      {" · "}{speaker(target.side, match, t)}{" · "}{roundLabel(target.round, t)}{" · "}{challenge.label}
      <br />“{challenge.quote}”<br />{challenge.explanation}{" "}
      {t("Confidence {n}%", { n: Math.round(challenge.confidence * 100) })}
    </p>;
  });
}

const argumentTips: Record<typeof rubric[number], Label> = {
  Logic: "State one point and explain why your reason supports it.",
  Counterargument: "If the opponent has made a point, answer it directly.",
  Relevance: "Tie your point back to the motion.",
  Consistency: "Stay consistent with your side and explain any change in your position.",
  Support: "Give a concrete example or cite a source for a factual claim.",
};

function ArgumentGuide({ example, fixture }: { example?: string; fixture: boolean }) {
  const t = useText();
  return (
    <div className="argument-guide-content">
      <p className="muted">{t("Each criterion is worth 1–5 points, for up to 25 per round.")}</p>
      <ul>
        {rubric.map((criterion) => (
          <li key={criterion}><strong>{t(criterion)}</strong> · {t(argumentTips[criterion])}</li>
        ))}
      </ul>
      {example && <blockquote>
        <strong>{t("Example for your side")}</strong>
        <p>{example}</p>
      </blockquote>}
      <p>{t("To challenge a fallacy, point to the earlier argument and explain where the reasoning fails.")}</p>
      <p>{t("You can mix English, Malay, and Korean. Replies stay in the selected language.")}</p>
      {fixture && <p className="muted">{t("Fixture scores use preset ratings. This guide shows what the model judge looks for.")}</p>}
    </div>
  );
}

function ArgumentGuidePopup({ id, example, fixture, icon = false }: {
  id: string; example?: string; fixture: boolean; icon?: boolean;
}) {
  const t = useText();
  const dialog = useRef<HTMLDialogElement>(null);
  const title = t("How to make a stronger argument");
  return <>
    <button type="button" className={icon ? undefined : "setup-argument-guide"} aria-label={icon ? title : undefined}
      title={icon ? title : undefined} aria-haspopup="dialog" aria-controls={id} onClick={() => dialog.current?.showModal()}>
      {icon ? <span aria-hidden="true">i</span> : title}
    </button>
    <dialog id={id} className="arena-dialog argument-guide-dialog" ref={dialog} aria-labelledby={`${id}-title`}>
      <header>
        <h2 id={`${id}-title`}>{title}</h2>
        <button type="button" className="arena-dialog-close" aria-label={t("Close")} onClick={() => dialog.current?.close()}>
          <span aria-hidden="true">×</span>
        </button>
      </header>
      <ArgumentGuide example={example} fixture={fixture} />
    </dialog>
  </>;
}

function ArgumentPane({ match, side, messages = [], children }: {
  match: Match; side: Side; messages?: readonly SpeechMessage[]; children?: ReactNode;
}) {
  const t = useText();
  const transcript = useRef<HTMLDivElement>(null);
  const isPlayer = side === match.settings.player;
  const entries = match.transcript.filter((entry) => entry.side === side).flatMap<SpeechMessage & { round: Round }>((entry) =>
    entry.kind === "argument" ? (entry.messages?.length ? entry.messages : [entry]).map((message) => ({ ...message, round: entry.round }))
      : [{ text: t("Conceded the debate."), round: entry.round }]);
  entries.push(...messages.map((message) => ({ ...message, round: match.round })));
  const title = t(isPlayer ? "Your arguments" : "Opponent arguments");
  useEffect(() => {
    const pane = transcript.current;
    if (pane) pane.scrollTop = pane.scrollHeight;
  }, [entries.length]);
  const log = (!children || entries.length > 0) && <div className="transcript" ref={transcript} tabIndex={0} aria-label={title} role="log">
      {!entries.length && <p className="empty-argument muted">{t(match.settings.turnMinutes ? "No messages yet." : "Waiting for the opponent’s first argument.")}</p>}
      {entries.map((entry, index) => (
        <article key={index} className={`message ${side}`}>
          <div className="message-meta">
            <span>{roundLabel(entry.round, t)}</span>
            {entry.source === "fixture_fallback" && <span>{t("Scripted fallback")}</span>}
          </div>
          {entry.question && <div className="speech-question"><strong>{t("Point of Information (POI)")}</strong><p>{entry.question}</p></div>}
          <p>{entry.text}</p>
          {entry.citations?.map(({ claim, source, quote }) => (
            <details className="citation" key={`${source.id}:${claim}`}>
              <summary>{source.title}</summary>
              <p><strong>{t("Claim")}</strong> {claim}</p>
              <p><strong>{t("Source excerpt")}</strong> {quote}</p>
              <a href={source.url} target="_blank" rel="noreferrer">{t("Open source")}</a>
            </details>
          ))}
        </article>
      ))}
    </div>;
  return <section className={`arena-feed panel ${isPlayer ? "player-feed" : "opponent-feed"}`} aria-label={title}>
    <h2>{title}</h2>
    {match.settings.turnMinutes ? <>{log}{children}</> : <>{children}{log}</>}
  </section>;
}

function ArgumentSamples({ samples, disabled, select }: {
  samples: ReturnType<typeof fixtureArguments>; disabled: boolean; select: (text: string) => void;
}) {
  const t = useText();
  return <details className="samples">
    <summary>{t("Try a fixture argument")}</summary>
    <div className="sample-buttons">
      {([
        ["standard", "Standard case"], ["balanced", "Even score"], ["rebuttal", "Strong rebuttal"],
        ["fallacy", "Fallacy example"], ["weak", "Bare stance"],
      ] as const).map(([key, label]) => (
        <button type="button" className="sample" key={key} disabled={disabled} onClick={() => select(samples[key])}>{t(label)}</button>
      ))}
    </div>
  </details>;
}

function TimedComposer({ timed, isSpeaker, busy, samples, endingLabel, openConcession }: {
  timed: TimedTurn; isSpeaker: boolean; busy: boolean; samples?: ReturnType<typeof fixtureArguments>;
  endingLabel: Label; openConcession: () => void;
}) {
  const t = useText();
  const { floor, seconds } = timed;
  const argument = useRef<HTMLTextAreaElement>(null);
  const permission = floor?.permission;
  const answering = permission?.status === "answering";
  useEffect(() => {
    if (answering) argument.current?.focus();
  }, [answering]);
  if (!floor) return null;
  const waiting = busy || floor.ending;
  const active = !waiting && seconds !== undefined && seconds > 0;
  if (!isSpeaker && (!floor.messages.length || floor.deadline === null)) return null;
  return <div className="timed-composer">
    {isSpeaker ? (
      <form className="argument-form arena-composer" onSubmit={(event) => { event.preventDefault(); timed.send(); }}>
        <label className="visually-hidden" htmlFor="argument">{t(answering ? "Your answer" : "Your argument")}</label>
        <textarea ref={argument} id="argument" value={floor.draft} onChange={(event) => timed.setDraft(event.target.value)} onKeyDown={sendOnEnter}
          placeholder={t(answering ? "Write your answer…" : "Write your argument…")}
          maxLength={timed.remaining} disabled={!active || timed.remaining === 0} />
        <p className="composer-note muted">
          {t("Enter to send · Shift+Enter for a new line")}<br />
          {t(timed.remaining > 0 ? "Send one message or several. Your draft is included when time runs out." : "Your turn has reached the text limit.")}
        </p>
        {!answering && samples && <ArgumentSamples samples={samples} disabled={!active || timed.remaining === 0} select={timed.setDraft} />}
        <div className="argument-actions">
          <button type="button" className="text-button" aria-haspopup="dialog" aria-controls="concede-dialog"
            disabled={!active} onClick={openConcession}>{t(endingLabel)}</button>
          <button type="button" className="secondary" disabled={waiting} onClick={() => void timed.finish()}>
            {t(floor.deadline === null ? "Retry scoring" : "End my turn")}
          </button>
          <button type="submit" className="primary" disabled={!active || !floor.draft.trim()}>{t(answering ? "Send answer" : "Send message")}</button>
        </div>
      </form>
    ) : <>
      <form id="permission-form" className="permission-card" onSubmit={(event) => { event.preventDefault(); void timed.ask(); }}>
        {!permission ? <>
          <label htmlFor="permission-question"><strong>{t("Your question")}</strong></label>
          <textarea id="permission-question" value={floor.draft} onChange={(event) => timed.setDraft(event.target.value)} onKeyDown={sendOnEnter}
            placeholder={t("Ask a short question about the opponent’s argument.")} maxLength={permissionQuestionLimit} disabled={!active} />
          <small className="muted">{t("Enter to send · Shift+Enter for a new line")}</small>
        </> : <>
          <strong>{t("Your POI")}</strong>
          <p>{permission.text}</p>
        </>}
      </form>
    </>}
  </div>;
}

function PermissionControls({ timed, playerSpeaking, busy }: { timed: TimedTurn; playerSpeaking: boolean; busy: boolean }) {
  const t = useText();
  const { floor, seconds } = timed;
  const ready = seconds !== undefined && seconds > 0 && !busy && !floor?.ending;
  const permission = floor?.permission;
  if (!playerSpeaking && (!floor?.messages.length || floor.deadline === null)) return null;
  return <section className="panel arena-permission" aria-labelledby="permission-heading">
    <h2 id="permission-heading">{t("Point of Information (POI)")}</h2>
    {playerSpeaking && permission?.status === "offered" ? (
      <div className="permission-actions">
        <button type="button" className="primary" disabled={!ready} onClick={() => timed.respond(true)}>{t("Accept and answer")}</button>
        <button type="button" className="text-button" disabled={!ready} onClick={() => timed.respond(false)}>{t("Decline")}</button>
      </div>
    ) : !playerSpeaking && !permission ? (
      <div className="permission-actions">
        <button type="submit" form="permission-form" className="primary" disabled={!ready || !floor?.draft.trim()}>{t("Offer a POI")}</button>
        <button type="button" className="secondary" disabled={!ready} onClick={timed.endOpponentTurn}>{t("No POI")}</button>
      </div>
    ) : permission?.status === "answering" ? (
      <p role="status">{t("Answering the POI")}</p>
    ) : !playerSpeaking && permission ? (
      <>
        <p role="status">{t(permission.status === "offered" ? "Waiting for the speaker…"
          : permission.status === "answered" ? "The opponent answered in their speech." : "The opponent declined.")}</p>
        {permission.status !== "offered" &&
          <button type="button" className="secondary" disabled={!ready} onClick={timed.endOpponentTurn}>{t("Continue debate")}</button>}
      </>
    ) : null}
    <p className="muted">{t(!playerSpeaking && !permission ? "Ask a question or select No POI to end the opponent’s turn."
      : "The clock keeps running during a POI.")}</p>
  </section>;
}

function Debate({ match, draft, setDraft, busy, submit, concede, advance, reset, retrieval, fixture, timed }: {
  match: Match; draft: string; setDraft: (draft: string) => void; busy: boolean;
  submit: (event: FormEvent<HTMLFormElement>) => void; concede: () => void; advance: () => void; reset: () => void;
  retrieval: boolean; fixture: boolean;
  timed?: TimedTurn;
}) {
  const t = useText();
  const concedeDialog = useRef<HTMLDialogElement>(null);
  const arena = useRef<HTMLElement>(null);
  const nextRoundButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (match.phase === "review") nextRoundButton.current?.focus();
    else if (match.round !== 1) arena.current?.scrollIntoView({ block: "start" });
  }, [match.phase, match.round]);
  const player = match.settings.player;
  const opponent = opposite(player);
  const playerSpeaking = match.phase === "turn" && match.turn === player;
  useEffect(() => {
    if (!playerSpeaking) concedeDialog.current?.close();
  }, [playerSpeaking]);
  const mode = match.settings.debateMode ?? "debater";
  const samples = match.settings.motion.angles.length ? fixtureArguments(match.settings.motion, player, match.settings.language) : undefined;
  const ending = concessionCopy[mode];
  const sources = retrieval ? setupSources(match.settings.motion.id) : [];
  const seconds = timed?.seconds;
  const floor = timed?.floor;
  const replyFailed = floor?.replyFailed;
  const scoringFailed = match.phase === "turn" && floor?.deadline === null &&
    (playerSpeaking || !!floor.messages.length) && !floor.ending;
  const opponentQuestion = playerSpeaking ? timed?.floor?.permission : undefined;
  const timer = seconds === undefined ? "–:––" : `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  return <>
    <section className="arena" ref={arena} aria-labelledby="arena-motion">
      <header className="match-header arena-header">
        <p className="eyebrow">{t(debateModes[mode].title)}</p>
        <h1 id="arena-motion">{match.settings.motion.title}</h1>
        {sources.length > 0 && <div className="match-references">
          <strong>{t("Motion reference")}</strong>
          {sources.map((source) => <a key={source.id} href={source.url} target="_blank" rel="noreferrer">{source.title}</a>)}
        </div>}
      </header>
      <div className="arena-grid">
        <div className="arena-hp player-hp"><CompetitorStatus match={match} side={player} /></div>
        <p className="arena-round">{roundLabel(match.round, t)}{match.round !== "final" && <span> / {rules.regularRounds}</span>}</p>
        <div className="arena-hp opponent-hp"><CompetitorStatus match={match} side={opponent} /></div>
        <ArenaPortrait match={match} side={player} />
        {timed && match.phase === "turn" ? (
          <div className={`arena-clock${seconds !== undefined && seconds <= 10 ? " low-time" : ""}`}>
            <span>{t(playerSpeaking ? "Your speaking time" : "Opponent speaking time")}</span>
            <strong role="timer">{timer}</strong>
          </div>
        ) : <div className="arena-versus" aria-hidden="true">VS</div>}
        <ArenaPortrait match={match} side={opponent} />
        <ArgumentPane match={match} side={player} messages={playerSpeaking ? timed?.floor?.messages : undefined}>
          {match.phase === "turn" && timed && <TimedComposer timed={timed} busy={busy} isSpeaker={playerSpeaking}
            samples={samples} endingLabel={ending.button} openConcession={() => concedeDialog.current?.showModal()} />}
          {match.phase === "turn" && !timed && (
            <form className="argument-form arena-composer" onSubmit={submit}>
              <label className="visually-hidden" htmlFor="argument">{t(player === "disagree" ? "Your response" : "Your argument")}</label>
              <textarea id="argument" value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={sendOnEnter}
                placeholder={t(player === "disagree" ? "Respond to the opening argument…" : "State your case…")}
                required maxLength={1800} disabled={busy} />
              {samples && <ArgumentSamples samples={samples} disabled={busy} select={setDraft} />}
              <div className="argument-actions">
                <button type="button" className="text-button" aria-haspopup="dialog" aria-controls="concede-dialog"
                  onClick={() => concedeDialog.current?.showModal()} disabled={busy}>{t(ending.button)}</button>
                <button type="submit" className="primary" disabled={!draft.trim() || busy}>{t(busy ? "Submitting…" : "Submit argument")}</button>
              </div>
            </form>
          )}
        </ArgumentPane>
        <ArgumentPane match={match} side={opponent} messages={playerSpeaking ? undefined : timed?.floor?.messages}>
          {opponentQuestion && <section className="permission-card opponent-question" aria-label={t("Point of Information (POI)")}>
            <strong>{t("Opponent offers a POI")}</strong>
            <p>{opponentQuestion.text}</p>
          </section>}
        </ArgumentPane>
        {timed && match.phase === "turn" && <PermissionControls timed={timed} playerSpeaking={playerSpeaking} busy={busy} />}
        <aside className="panel arena-status">
          <header className="arena-status-header">
            <div>
              <h2>{t("Match status")}</h2>
              <p className="turn-status" role="status">{t(busy ? "Resolving the turn…" : match.phase === "review" ? "Round complete"
                : replyFailed ? "The AI couldn’t reply. This turn hasn’t been scored."
                : scoringFailed ? "Scoring couldn’t finish. Your arguments are saved for retry."
                : playerSpeaking ? "Your turn" : !timed?.floor?.messages.length ? "Opponent is preparing…" : "Opponent has the floor")}</p>
            </div>
            <div className="arena-tools">
              <ArgumentGuidePopup id="arena-guide" example={samples?.standard} fixture={fixture} icon />
            </div>
          </header>
          {(replyFailed || scoringFailed) && <div className="permission-actions">
            {replyFailed && <button type="button" className="primary" onClick={timed?.retryReply}>{t("Retry AI reply")}</button>}
            {scoringFailed && !playerSpeaking &&
              <button type="button" className="primary" onClick={() => void timed?.finish()}>{t("Retry scoring")}</button>}
            <button type="button" className="text-button" onClick={reset}>{t("Back to setup")}</button>
          </div>}
          {mode !== "scholar" && match.round === "final" && <p className="muted">{t("One final exchange decides the winner. HP stays where it is.")}</p>}
          {match.phase === "review" && (
            <div className="round-review">
              {match.next === "final" && <p className="muted">
                {sides.some((side) => match.hp[side] === 0)
                  ? t("Either side reaching 0 HP triggers one final exchange.")
                  : t("Equal HP after Round {n} triggers one final exchange.", { n: rules.regularRounds })}
              </p>}
              <button ref={nextRoundButton} className="primary" type="button" onClick={advance} disabled={busy}>
                {match.next === "final" ? t("Enter Final Stand") : typeof match.next === "number" ? t("Continue to Round {n}", { n: match.next }) : t("View results")}
              </button>
            </div>
          )}
        </aside>
      </div>
      <dialog id="concede-dialog" className="arena-dialog concede-dialog" ref={concedeDialog} aria-labelledby="concede-title" aria-describedby="concede-description">
        <header>
          <h2 id="concede-title">{t(ending.prompt)}</h2>
          <button type="button" className="arena-dialog-close" aria-label={t("Close")} onClick={() => concedeDialog.current?.close()}>
            <span aria-hidden="true">×</span>
          </button>
        </header>
        <div className="concede-content">
          <p id="concede-description">{t(mode === "scholar"
            ? "The conclusion will use the arguments from completed turns."
            : "Ending the match now gives your opponent the win.")}</p>
          <div className="concede-actions">
            <button type="button" className="secondary" onClick={() => concedeDialog.current?.close()}>{t("Keep debating")}</button>
            <button type="button" className="primary" disabled={busy} onClick={() => {
              concedeDialog.current?.close();
              concede();
            }}>{t(ending.button)}</button>
          </div>
        </div>
      </dialog>
    </section>
  </>;
}

function RoundArgumentAnalysis({ result, side }: { result: RoundResult; side: Side }) {
  const t = useText();
  const review = result.reviews[side];
  return <>
    <p>{review.reason}</p>
    <dl className="ratings">{rubric.map((criterion) => (
      <div key={criterion}><dt>{t(criterion)}</dt><dd>{review.ratings[criterion]}/5</dd></div>
    ))}</dl>
    {review.fallacy && <p className="fallacy"><strong>{review.fallacy.label}</strong><br />“{review.fallacy.quote}”<br />{review.fallacy.explanation}</p>}
    {review.evidence && <details>
      <summary>{t(({
        supported: "Supported by evidence", unsupported: "Evidence insufficient", contradicted: "Contradicted by evidence",
      } as const)[review.evidence.status])}</summary>
      <p>“{review.evidence.quote}”<br />{review.evidence.explanation}</p>
      {review.evidence.sourceQuote && <p><strong>{t("Source excerpt")}</strong> “{review.evidence.sourceQuote}”</p>}
    </details>}
  </>;
}

function RoundArgumentSummaries({ match, round }: { match: Match; round: Round }) {
  const t = useText();
  return <section className="round-arguments">
    <h3>{t("Argument summaries")}</h3>
    <div className="review-grid">
      {[match.settings.player, opposite(match.settings.player)].map((side) => {
        const entry = match.transcript.find((turn) => turn.round === round && turn.side === side);
        const { points, fullText } = summarizeSpeech(entry, match.settings.language ?? "en");
        const normalize = (text: string) => text.trim().replace(/\s+/g, " ");
        return <div className={`round-side ${side}`} key={side}>
          <h4>{speaker(side, match, t)} · {stance(side, t)}</h4>
          {points.length ? <ul className="round-points">{points.map((point, index) => <li key={index}>{point}</li>)}</ul>
            : <p>{t("No argument was given.")}</p>}
          {fullText && normalize(fullText) !== normalize(points.join(" ")) && <details className="full-round-argument">
            <summary>{t("Full argument")}</summary>
            <p>{fullText}</p>
          </details>}
        </div>;
      })}
    </div>
  </section>;
}

function DiscussionKeyPoints({ match }: { match: Match }) {
  const t = useText();
  const language = match.settings.language ?? "en";
  return <section className="results-panel">
    <h2>{t("Key points raised")}</h2>
    <div className="review-grid">
      {sides.map((side) => {
        const points = [...new Set(match.transcript.flatMap((entry) =>
          entry.side === side ? summarizeSpeech(entry, language).points : [],
        ))];
        return <div className={`round-side ${side}`} key={side}>
          <h3>{stance(side, t)}</h3>
          {points.length ? <ul className="round-points">{points.map((point) => <li key={point}>{point}</li>)}</ul>
            : <p>{t("No argument was given.")}</p>}
        </div>;
      })}
    </div>
    <p><strong>{t("Question to explore")}</strong><br />{t("What evidence would help resolve the main disagreement about this motion?")}</p>
  </section>;
}

function Results({ match, reset, transcriptStatus }: {
  match: Extract<Match, { phase: "finished" }>; reset: () => void; transcriptStatus?: ReactNode;
}) {
  const t = useText();
  const { outcome } = match;
  const discussion = outcome.method === "synthesis";
  const won = !discussion && outcome.winner === match.settings.player;
  const mode = match.settings.debateMode ?? "debater";
  const ending = concessionCopy[mode];
  const sideOrder = [match.settings.player, opposite(match.settings.player)];
  const timed = !!match.settings.turnMinutes;
  const showcaseWinner = timed && !discussion;
  const methodLabel = { points: "Points decision", hp: "HP decision", final: "Final Stand", concession: ending.method } as const;
  return <section className="arena results-arena" aria-labelledby="result-title">
    <header className={`match-header arena-header result-header${showcaseWinner ? " winner-showcase" : ""}`}>
      {showcaseWinner && <div className="winner-portrait"><ArenaPortrait match={match} side={outcome.winner} /></div>}
      <div className="result-copy">
        <p className="eyebrow">{discussion ? t(debateModes[mode].title)
          : `${t("Match results")} · ${t(debateModes[mode].title)} · ${t(methodLabel[outcome.method])}`}</p>
        <h1 id="result-title">{t(discussion ? "Motion conclusion" : won ? "You win." : "Opponent wins.")}</h1>
        <p className="result-motion">{match.settings.motion.title}</p>
        {outcome.explanation && <p>{outcome.method === "concession" ? t(won ? ending.opponent : ending.player) : outcome.explanation}</p>}
        {discussion && outcome.synthesis && <>
          <p>{outcome.synthesis.takeaway}</p>
          <p><strong>{t("Question to explore")}</strong><br />{outcome.synthesis.nextQuestion}</p>
        </>}
        {transcriptStatus}
        <button type="button" className="primary" onClick={reset}>{t(discussion ? "Start another debate" : "Play again")}</button>
      </div>
    </header>
    {discussion && !outcome.synthesis && match.transcript.some((entry) => entry.kind === "argument" && !entry.passed) &&
      <DiscussionKeyPoints match={match} />}
    {!timed && !discussion && <div className="result-competitors">
      {sideOrder.map((side) => (
        <div key={side} className={`result-competitor${side === outcome.winner ? " winning-side" : ""}`}>
          <div className="arena-hp"><CompetitorStatus match={match} side={side} /></div>
          <ArenaPortrait match={match} side={side} />
        </div>
      ))}
    </div>}
    <section className="results-panel">
      <h2>{t("Round breakdown")}</h2>
      {match.results.length > 0 && <p className="muted">{t("The judge rates five criteria for each side, with up to 5 points each.")}</p>}
      {!match.results.length && <p>{t("The match ended before the first round was scored.")}</p>}
      {match.results.map((result) => (
        <details key={result.round} className="result-round" open={result === match.results.at(-1)}>
          <summary>
            <strong>{roundLabel(result.round, t)}</strong>
            {!discussion && <span>{t("Rubric scores")} · {sideOrder.map((side) => `${speaker(side, match, t)} ${result.scores[side]}/25`).join(" · ")}</span>}
          </summary>
          <section className={`round-side player-analysis ${match.settings.player}`}>
            <h3>{t("Your argument analysis")}</h3>
            <RoundArgumentAnalysis result={result} side={match.settings.player} />
          </section>
          <RoundArgumentSummaries match={match} round={result.round} />
          <p className="judge-comment"><JudgeLabel result={result} /> {result.comment}</p>
          {result.decision && <p>{result.decision.source === "fixture_fallback" && <strong>{t("Judge fallback")} </strong>}{result.decision.explanation}</p>}
          {!timed && !discussion && <DamageSummary result={result} match={match} />}
          <ChallengeFeedback result={result} match={match} />
          <details className={`round-side opponent-analysis ${sideOrder[1]}`}>
            <summary>{t("Opponent argument analysis")}</summary>
            <RoundArgumentAnalysis result={result} side={sideOrder[1]} />
          </details>
        </details>
      ))}
    </section>
  </section>;
}

function App() {
  const [study, setStudy] = useState<H3TranscriptChoice | null>(() =>
    new URLSearchParams(window.location.search).get("study") === "h3" ? emptyH3Choice : null);
  const [options, setOptions] = useState(defaultOpponent);
  const availableMotions = (study ? localizedMotions : localizedPlayMotions)(options.language);
  const [settings, setSettings] = useState<SetupSettings>(() => ({
    motion: availableMotions[0], player: "agree", debateMode: "debater", feedback: "match", turnMinutes: 1,
  }));
  const [model, setModel] = useState<string | null>(null);
  const [checkingModel, setCheckingModel] = useState(true);
  const [match, setMatch] = useState<Match | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inFlight = useRef(false);
  const main = useRef<HTMLElement>(null);
  const screen = !match ? "setup" : match.phase === "finished" ? "results" : "debate";
  const services = matchServices(options);
  const t = (label: Label, values?: Record<string, string | number>) => translate(options.language, label, values);

  useEffect(() => {
    document.documentElement.lang = options.language;
  }, [options.language]);

  useEffect(() => {
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(5000)]);
    fetch("/api/ragebait/model", { signal }).then(async (response) => {
      if (!response.ok) return;
      const config = await response.json();
      if (typeof config.model === "string" && config.model && !signal.aborted) {
        setModel(config.model);
        setOptions((current) => ({ ...current, mode: "hybrid" }));
      }
    }).catch(() => {}).finally(() => {
      if (!controller.signal.aborted) setCheckingModel(false);
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    main.current?.focus();
    window.scrollTo(0, 0);
  }, [screen]);

  async function transition(action: () => Promise<Match>, clearDraft = false) {
    if (inFlight.current) return false;
    inFlight.current = true;
    setBusy(true);
    setError("");
    try {
      setMatch(await action());
      if (clearDraft) setDraft("");
      return true;
    } catch {
      setError(t("The game could not complete that action. Try again."));
      return false;
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }
  const timed = useTimedTurn(match, services, (move) =>
    match ? transition(() => completeTimedTurn(match, move, services)) : Promise.resolve(false));
  function reset() {
    setMatch(null);
    setDraft("");
    setError("");
    if (study) setStudy(emptyH3Choice);
  }

  return <Locale.Provider value={options.language}>
    <header className="site-header">
      <div className="header-inner">
        <div className="brand"><span className="brand-mark" aria-hidden="true">!</span><strong>Rage<span>Bait</span></strong></div>
        <div className="header-actions">
          <span className="fixture-badge">{t(options.mode === "fixture" ? "Local fixture demo" : "Local model")}</span>
          <GameFeedback t={t} context={{
            screen, language: options.language, engine: options.mode, motionId: settings.motion.id,
            debateMode: settings.debateMode, round: match?.round, phase: match?.phase,
          }} />
        </div>
      </div>
    </header>
    <main className={`shell ${screen}-page`} ref={main} tabIndex={-1}>
      {error && <p className="error" role="alert">{error}</p>}
      {!match && <Setup settings={settings} setSettings={setSettings} busy={busy || checkingModel} model={model} options={options} setOptions={setOptions}
        availableMotions={availableMotions}
        studyControls={study && <H3TranscriptSetup choice={study} change={setStudy} disabled={busy} t={t} />}
        start={() => {
          const motion = availableMotions.find(({ id }) => id === settings.motion.id) ?? availableMotions[0];
          void transition(() => createMatch({
            ...settings, motion, language: options.language, turnMinutes: study ? undefined : settings.turnMinutes,
          }, services));
        }} />}
      {match && match.phase !== "finished" && (
        <Debate match={match} draft={draft} setDraft={setDraft} busy={busy}
          timed={match.settings.turnMinutes ? timed : undefined}
          fixture={options.mode === "fixture"} retrieval={match.settings.debateMode === "scholar" || (options.mode !== "fixture" && options.retrieval)}
          submit={(event) => {
            event.preventDefault();
            if (draft.trim()) void transition(() => playMove(match, { kind: "argument", text: draft }, services), true);
          }}
          concede={() => {
            if (match.settings.turnMinutes) void timed.finish(true);
            else void transition(() => playMove(match, { kind: "concede" }, services), true);
          }}
          advance={() => void transition(() => continueMatch(match, services))} reset={reset} />
      )}
      {match?.phase === "finished" && <Results match={match}
        transcriptStatus={study?.saveTranscript && <H3TranscriptStatus choice={study} match={match} options={options} t={t} />}
        reset={reset} />}
      <footer>{t(options.mode === "fixture" ? "Opponent replies and judge scores are scripted fixtures." : "The opponent and judge run locally. Scripted fallback is labeled when used.")}</footer>
    </main>
  </Locale.Provider>;
}

createRoot(document.getElementById("root")!).render(<App />);
