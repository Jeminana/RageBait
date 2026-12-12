import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { permissionQuestionLimit, timedTurnLimit } from "./game.ts";
import type { Match, Move, Round, Side, SpeechMessage } from "./game.ts";
import type { matchServices } from "./opponent-client.ts";
import { opponentPermissionQuestion } from "./permission.ts";
import { translate } from "./i18n.ts";

type Permission = { text: string; status: "offered" | "answering" | "answered" | "declined" };
type Floor = {
  id: symbol; round: Round; side: Side; deadline: number | null; ending: boolean;
  messages: readonly SpeechMessage[]; draft: string; permission?: Permission; replyFailed?: boolean;
};

const speech = (messages: readonly SpeechMessage[]) => messages.map(({ text }) => text).join("\n\n");
const room = (messages: readonly SpeechMessage[]) => timedTurnLimit - speech(messages).length - (messages.length ? 2 : 0);

export function useTimedTurn(
  match: Match | null,
  services: ReturnType<typeof matchServices>,
  complete: (move: Move) => Promise<boolean>,
) {
  const [floor, setFloor] = useState<Floor>();
  const [now, setNow] = useState(0);
  const current = useRef<Floor>(undefined);
  const preparation = useRef<AbortController>(undefined);
  const update = (value: Floor | undefined) => {
    current.current = value;
    setFloor(value);
  };

  const finish = async (concede = false) => {
    const state = current.current;
    if (!state || !match || state.ending) return;
    if (state.side !== match.settings.player && (concede || !state.messages.length)) return;
    const draft = state.side === match.settings.player ? state.draft.trim().slice(0, Math.max(0, room(state.messages))).trimEnd() : "";
    const messages = draft ? [...state.messages, { text: draft,
      question: state.permission?.status === "answering" ? state.permission.text : undefined }] : state.messages;
    const empty = messages.length === 0;
    const move: Move = concede ? { kind: "concede" } : {
      kind: "argument", text: empty ? translate(match.settings.language ?? "en", "No argument was given.") : speech(messages),
      ...(empty && { passed: true }), messages, citations: messages.flatMap(({ citations }) => citations ?? []),
      source: messages[0]?.source,
    };
    update({ ...state, ending: true });
    preparation.current?.abort();
    if (!await complete(move) && current.current?.id === state.id) {
      update({ ...state, messages, draft: "", deadline: null });
    }
  };
  const finishAtDeadline = useEffectEvent(() => { void finish(); });

  const round = match?.round;
  const side = match?.phase === "turn" ? match.turn : undefined;
  const minutes = match?.settings.turnMinutes;
  async function prepareOpponent(id: symbol, signal: AbortSignal) {
    if (!match?.settings.turnMinutes || match.phase !== "turn" || match.turn === match.settings.player) return;
    let move: Move;
    try {
      move = await services.opponent(match, signal);
      if (move.kind === "argument" && (move.passed || !move.text.trim())) throw new Error("Missing reply.");
    } catch {
      const state = current.current;
      if (!signal.aborted && state?.id === id) update({ ...state, replyFailed: true });
      return;
    }
    const state = current.current;
    if (signal.aborted || state?.id !== id || state.ending) return;
    if (move.kind === "concede") {
      update({ ...state, ending: true });
      if (!await complete(move) && current.current?.id === id) {
        update({ ...state, replyFailed: true });
      }
      return;
    }
    const start = Date.now();
    setNow(start);
    update({ ...state, messages: [move], deadline: start + match.settings.turnMinutes * 60_000 });
  }
  const startOpponent = useEffectEvent(prepareOpponent);
  const player = match?.settings.player;
  useLayoutEffect(() => {
    if (round === undefined || side === undefined || !minutes) {
      update(undefined);
      return;
    }
    const start = Date.now();
    const state: Floor = { id: Symbol(), side, round, deadline: side === player ? start + minutes * 60_000 : null,
      ending: false, messages: [], draft: "" };
    const controller = new AbortController();
    preparation.current = controller;
    setNow(start);
    update(state);
    if (side !== player) void startOpponent(state.id, controller.signal);
    return () => {
      controller.abort();
      if (current.current?.id === state.id) current.current = undefined;
      if (preparation.current === controller) preparation.current = undefined;
    };
  }, [round, side, minutes, player]);

  const deadline = floor?.deadline;
  const ending = floor?.ending;
  useEffect(() => {
    if (deadline == null || ending) return;
    const tick = () => {
      const time = Date.now();
      setNow(time);
      if (time >= deadline) finishAtDeadline();
    };
    const interval = window.setInterval(tick, 250);
    return () => window.clearInterval(interval);
  }, [deadline, ending]);

  const active = () => {
    const state = current.current;
    return state?.deadline != null && !state.ending && Date.now() < state.deadline ? state : undefined;
  };
  function setDraft(draft: string) {
    const state = active();
    if (!state || !match) return;
    const limit = state.side === match.settings.player ? room(state.messages) : permissionQuestionLimit;
    update({ ...state, draft: draft.slice(0, Math.max(0, limit)) });
  }
  function send() {
    const state = active();
    if (!state || !match || state.side !== match.settings.player) return;
    const text = state.draft.trim();
    if (!text) return;
    const permission = state.permission;
    const answering = permission?.status === "answering";
    const question = !permission ? opponentPermissionQuestion(match, state.side) : undefined;
    update({ ...state, draft: "", messages: [...state.messages, { text, question: answering ? permission.text : undefined }],
      permission: answering ? { ...permission, status: "answered" } : permission ?? (question ? { text: question, status: "offered" } : undefined),
    });
  }
  function respond(accept: boolean) {
    const state = active();
    if (!state || state.side !== match?.settings.player || state.permission?.status !== "offered") return;
    update({ ...state, permission: { ...state.permission, status: accept ? "answering" : "declined" } });
  }
  async function ask() {
    const state = active();
    if (!state || !match || state.side === match.settings.player || !state.messages.length || state.permission) return;
    const question = state.draft.trim();
    if (!question) return;
    update({ ...state, draft: "", permission: { text: question, status: "offered" } });
    const answer = await services.answerPermission(match, question, speech(state.messages)).catch(() => null);
    const latest = active();
    if (latest?.id !== state.id) return;
    const included = answer && answer.text.length <= room(latest.messages);
    update({ ...latest, permission: { text: question, status: included ? "answered" : "declined" },
      messages: included ? [...latest.messages, { ...answer, question }] : latest.messages });
  }
  function retryReply() {
    const state = current.current;
    const controller = preparation.current;
    if (!state?.replyFailed || !controller || controller.signal.aborted) return;
    update({ ...state, replyFailed: false });
    void prepareOpponent(state.id, controller.signal);
  }
  function endOpponentTurn() {
    const state = active();
    if (!state || state.side === match?.settings.player || state.permission?.status === "offered") return;
    void finish();
  }
  const visible = floor?.round === round && floor?.side === side ? floor : undefined;
  return {
    floor: visible,
    seconds: visible?.deadline == null ? undefined : Math.max(0, Math.ceil((visible.deadline - now) / 1000)),
    remaining: visible ? Math.max(0, room(visible.messages)) : timedTurnLimit,
    setDraft, send, respond, ask, finish, retryReply, endOpponentTurn,
  };
}

export type TimedTurn = ReturnType<typeof useTimedTurn>;
