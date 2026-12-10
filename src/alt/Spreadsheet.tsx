import { useEffect, useMemo, useRef, useState } from "react";
import { AltShell, type Ctl } from "./AltShell";
import { answerFrom } from "./answers";
import { COLS, compute, isError, show, type Value } from "./formula";
import { Fa, TsrButton } from "../tessera";
import { CANDIDATE, COMPANY } from "../task";
import { track } from "../analytics";
import { BriefTab, KeptPane, WorkTabs } from "./WorkTabs";

// Version 3: a spreadsheet round with Ivy's voice (UX-1341's grid section, in the coding UI's layout family).
// A small sheet of a bookshop chain's sales (six stores, January to March), a formula bar, and three tasks on
// the left: totals by store, totals by month, growth from January to March. The candidate works in the sheet
// (numbers or formulas: SUM, AVERAGE, MIN, MAX, ROUND, cell references and + - * /). Ivy checks the task's cells
// by herself once they are all filled in (there is no Check button since v218), or when the candidate tells her
// they are done; she says which ones are not right yet, and moves on when they are (or after the third try). A
// last spoken question asks what they would look into first.
const ROWS = 12;
const STORES: [string, number, number, number][] = [
  ["Bengaluru", 4200, 4650, 5100],
  ["Chennai", 3800, 3500, 3900],
  ["Delhi", 5100, 5600, 6300],
  ["Kochi", 2100, 2350, 2200],
  ["Mumbai", 6200, 6000, 6800],
  ["Pune", 2900, 3300, 3700],
];
const DATA: Record<string, string> = {
  A1: "Store",
  B1: "Jan",
  C1: "Feb",
  D1: "Mar",
  E1: "Total",
  F1: "Growth",
  A8: "Total",
};
STORES.forEach(([s, j, f, m], i) =>
  Object.assign(DATA, {
    [`A${i + 2}`]: s,
    [`B${i + 2}`]: String(j),
    [`C${i + 2}`]: String(f),
    [`D${i + 2}`]: String(m),
  }),
);
const FIXED = new Set(Object.keys(DATA));
const rows = [2, 3, 4, 5, 6, 7];

type Task = {
  name: string;
  ask: string;
  cells: string[];
  want: (id: string, v: Record<string, Value>) => number;
  demo: (id: string) => string;
  near?: boolean;
};
const n = (v: Value | undefined) => (typeof v === "number" ? v : 0);
const TASKS: Task[] = [
  {
    name: "Totals by store",
    ask: "In column E, work out each store’s total for the three months.",
    cells: rows.map((r) => `E${r}`),
    want: (id, v) => {
      const r = id.slice(1);
      return n(v[`B${r}`]) + n(v[`C${r}`]) + n(v[`D${r}`]);
    },
    demo: (id) => `=SUM(B${id.slice(1)}:D${id.slice(1)})`,
  },
  {
    name: "Totals by month",
    ask: "In row 8, add up each month, and put the quarter’s total in E8.",
    cells: ["B8", "C8", "D8", "E8"],
    want: (id, v) =>
      rows.reduce(
        (s, r) =>
          s +
          (id[0] === "E"
            ? n(v[`B${r}`]) + n(v[`C${r}`]) + n(v[`D${r}`])
            : n(v[`${id[0]}${r}`])),
        0,
      ),
    demo: (id) => `=SUM(${id[0]}2:${id[0]}7)`,
  },
  {
    name: "Growth",
    ask: "In column F, work out each store’s growth from January to March, as a percentage.",
    cells: rows.map((r) => `F${r}`),
    want: (id, v) => {
      const r = id.slice(1);
      return (n(v[`D${r}`]) - n(v[`B${r}`])) / n(v[`B${r}`]);
    },
    demo: (id) => `=(D${id.slice(1)}-B${id.slice(1)})/B${id.slice(1)}`,
    near: true,
  },
];
// A value is right when it matches; growth may be a fraction (0.21) or a percentage (21.43), to two places.
function right(t: Task, id: string, v: Record<string, Value>) {
  const got = v[id];
  if (typeof got !== "number") return false;
  const want = t.want(id, v);
  if (!t.near) return Math.abs(got - want) < 0.5;
  return Math.abs(got - want) < 0.006 || Math.abs(got / 100 - want) < 0.006;
}
const listCells = (ids: string[]) =>
  ids.length < 2
    ? ids[0]
    : `${ids.slice(0, -1).join(", ")} and ${ids[ids.length - 1]}`;
const LAST =
  "Last question, out loud: looking at these numbers, which store would you look into first, and why?";

// The brief, as the README of the one workspace (v253): what the round is, each task, and a link to the sheet tab.
const BRIEF = `# Spreadsheet round\n\nA small sheet of a bookshop chain's sales, six stores from January to March, is open in the [sheet](tab:sheet). Work in the sheet with numbers or formulas (SUM, AVERAGE, MIN, MAX, ROUND, cell references and + - * /), and talk Ivy through it as you go.\n\n${TASKS.map((t, i) => `## Task ${i + 1}: ${t.name}\n\n${t.ask}`).join("\n\n")}\n`;

export function SpreadsheetSession() {
  // Which tab of the workspace is open: the sheet, or the brief (v253).
  const [tab, setTab] = useState("sheet");
  const [raw, setRaw] = useState<Record<string, string>>(DATA);
  const values = useMemo(() => compute(raw), [raw]);
  const valuesRef = useRef(values);
  valuesRef.current = values;
  const rawRef = useRef(raw);
  rawRef.current = raw;
  const [at, setAt] = useState(-1);
  const [doneTasks, setDoneTasks] = useState(0);
  const [over, setOver] = useState(false);
  const [working, setWorking] = useState(false);
  const [sel, setSel] = useState("E2");
  const [edit, setEdit] = useState<string | null>(null);
  // Where the cell is being edited: in the cell itself, or in the formula bar (the cell then shows the text).
  const [editIn, setEditIn] = useState<"cell" | "bar">("cell");
  const [draft, setDraft] = useState("");
  const [wrong, setWrong] = useState<Set<string>>(new Set());
  const current = useRef("");
  const checked = useRef<(() => void) | null>(null);
  const check = () => checked.current?.();
  const waitCheck = () =>
    new Promise<void>((resolve) => {
      setWorking(true);
      checked.current = () => (
        (checked.current = null),
        setWorking(false),
        resolve()
      );
    });

  const answer = answerFrom(
    [
      {
        match:
          /formula|equals|how (do|can) i (add|sum|work out|calculate)|sum\b|total/,
        say: "Start a cell with an equals sign. For example, =B2+C2+D2, or =SUM(B2:D2) for a range. AVERAGE, MIN, MAX and ROUND work too.",
      },
      {
        match: /percent|percentage|growth|%/,
        say: "Growth is the change divided by where it started: March minus January, over January. A fraction like 0.21 or a percentage like 21.43 are both fine.",
      },
      {
        match: /calculator|by hand|type the number/,
        say: "You can type numbers in, but a formula keeps the answer right if the data changes, and it shows me how you worked it out.",
      },
      {
        match: /grey|can.?t (edit|change|type)|locked/,
        say: "The grey cells hold the data and cannot be changed. Work in the white cells.",
      },
      {
        match: /how many tasks|which task|tasks left/,
        say: () =>
          `There are three tasks, and then one question. We are on task ${Math.max(1, at + 1)}.`,
      },
    ],
    () => current.current,
  );
  const remark = (t: string) => {
    if (!checked.current) return false;
    if (
      /\b(i('| a)?m done|i am done|done|finished|check( it| my work)?|ready)\b/i.test(
        t,
      )
    )
      check();
    return true;
  };
  // The presenter's Next while the candidate works: the task's cells filled with formulas, then Check.
  const onNext = () => {
    if (!checked.current || at < 0 || at >= TASKS.length) return false;
    const t = TASKS[at];
    setRaw((r) => ({
      ...r,
      ...Object.fromEntries(t.cells.map((id) => [id, t.demo(id)])),
    }));
    setSel(t.cells[t.cells.length - 1]);
    window.setTimeout(check, 600);
    return true;
  };

  const run = async (ctl: Ctl) => {
    const { ivy } = ctl;
    await ivy.say(
      `[warmly] Hello ${CANDIDATE.first}. This is your spreadsheet assessment with ${COMPANY}, for the data analyst role. You will work with a small sheet of sales, in three short tasks, and then I will ask you one question about it.`,
    );
    await ctl.walk([
      {
        sel: "[data-sheet-task]",
        say: "The tasks are here. The one we are on is open, and each one ticks off when it is done.",
      },
      {
        sel: "[data-sheet-grid]",
        say: "This is the sheet: six bookshops and their sales for January, February and March. The grey cells hold the data and cannot be changed.",
      },
      {
        sel: "[data-sheet-bar]",
        say: "Type a number, or a formula starting with an equals sign, like =B2+C2+D2. SUM, AVERAGE, MIN and MAX work too.",
      },
      {
        sel: "[data-sheet-task]",
        say: "When the cells of a task are all filled in, I check them. You can also just tell me you are done.",
      },
      {
        sel: "[data-thread]",
        say: "Everything we say is in the chat. Your microphone stays on, so you can ask me anything as you work.",
      },
    ]);
    await ctl.begin(
      "The assessment begins now. The timer and the recording have started.",
    );
    for (let i = 0; i < TASKS.length && ivy.alive.current; i++) {
      const t = TASKS[i];
      setAt(i);
      setWrong(new Set());
      setSel(t.cells[0]);
      current.current = t.ask;
      track("Sheet Task Started", { task: i + 1 });
      await ivy.say(t.ask);
      for (let tries = 0; ; tries++) {
        await waitCheck();
        // What she checked, so the same cells are not checked again by themselves.
        lastSeen.current = t.cells.map((id) => rawRef.current[id]).join("\u0001");
        const v = valuesRef.current;
        const bad = t.cells.filter((id) => !right(t, id, v));
        const empty = t.cells.filter(
          (id) => !(rawRef.current[id] ?? "").trim(),
        );
        setWrong(new Set(bad));
        track("Sheet Checked", {
          task: i + 1,
          wrong: bad.length,
          tries: tries + 1,
        });
        if (!bad.length) {
          const typed = t.cells.filter(
            (id) => !(rawRef.current[id] ?? "").trim().startsWith("="),
          );
          await ivy.say(
            typed.length
              ? "That is right. You typed some of the numbers in; a formula would keep them right if the data changes."
              : "That is right, and with formulas. Well done.",
          );
          break;
        }
        if (tries >= 2) {
          await ivy.say(
            `${listCells(bad)} ${bad.length === 1 ? "is" : "are"} still not right, but let us move on. You can come back to it later.`,
          );
          break;
        }
        await ivy.say(
          empty.length === t.cells.length
            ? "These cells are still empty. Fill them in, and I will check them."
            : `Not quite yet: ${listCells(bad)} ${bad.length === 1 ? "does" : "do"} not add up. Have another look.`,
        );
      }
      setDoneTasks(i + 1);
    }
    setAt(TASKS.length);
    setWrong(new Set());
    current.current = LAST;
    await ivy.say(LAST);
    await ivy.listen(
      "Kochi. It is the only store that went down from February to March, and its growth is the lowest, so I would ask what changed there.",
    );
    await ivy.say(
      `Thank you, ${CANDIDATE.first}. That is the end of the assessment, and your sheet is saved for the ${COMPANY} team. Press Finish when you are ready.`,
    );
    current.current = "";
    setOver(true);
  };

  // Editing: a click selects a cell, a double click or typing edits it, Enter keeps it and goes down, Tab goes
  // right, Escape lets it go, the arrows move, Delete empties it. The grey cells cannot be changed.
  const editable = (id: string) => !FIXED.has(id) && !over;
  const commit = (id: string, text: string) =>
    setRaw((r) => ({ ...r, [id]: text }));
  const move = (dc: number, dr: number) => {
    const c = Math.max(0, Math.min(COLS.length - 1, COLS.indexOf(sel[0]) + dc));
    const r = Math.max(1, Math.min(ROWS, Number(sel.slice(1)) + dr));
    setSel(`${COLS[c]}${r}`);
  };
  const grid = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!edit) grid.current?.focus({ preventScroll: true });
  }, [edit, sel]);
  const onKey = (e: React.KeyboardEvent) => {
    if (edit) return;
    const k = e.key;
    if (k === "ArrowUp") (e.preventDefault(), move(0, -1));
    else if (k === "ArrowDown" || k === "Enter")
      (e.preventDefault(), move(0, 1));
    else if (k === "ArrowLeft") (e.preventDefault(), move(-1, 0));
    else if (k === "ArrowRight" || k === "Tab")
      (e.preventDefault(), move(1, 0));
    else if ((k === "Backspace" || k === "Delete") && editable(sel))
      commit(sel, "");
    else if (k === "F2" && editable(sel))
      (setEditIn("cell"), setEdit(sel), setDraft(raw[sel] ?? ""));
    else if (k.length === 1 && !e.metaKey && !e.ctrlKey && editable(sel))
      (e.preventDefault(), setEditIn("cell"), setEdit(sel), setDraft(k));
  };
  const finishEdit = (keep: boolean, then?: [number, number]) => {
    if (edit && keep) commit(edit, draft);
    setEdit(null);
    if (then) move(...then);
  };

  // Ivy checks by herself: once every cell of the task has something in it and the candidate has stopped typing
  // for a moment. The same cells, unchanged since her last check, are not checked again.
  const lastSeen = useRef("");
  useEffect(() => {
    if (!working || edit || at < 0 || at >= TASKS.length) return;
    const cells = TASKS[at].cells;
    if (!cells.every((id) => (raw[id] ?? "").trim())) return;
    const seen = cells.map((id) => raw[id]).join("\u0001");
    if (seen === lastSeen.current) return;
    const id = window.setTimeout(() => {
      lastSeen.current = seen;
      track("Sheet Auto Checked", { task: at + 1 });
      check();
    }, 1500);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [raw, working, edit, at]);

  return (
    <AltShell
      answer={answer}
      remark={remark}
      onNext={onNext}
      run={run}
      step={
        at < 0
          ? "Opening"
          : at >= TASKS.length
            ? over
              ? "Closing"
              : "Last question"
            : `Task ${at + 1} of ${TASKS.length}`
      }
      side={(ctl) => (
        <div
          data-sheet-task
          className="flex min-h-0 flex-1 flex-col overflow-auto"
        >
          <div className="flex h-[53px] shrink-0 items-center border-b border-[var(--tsr-border-subtle)] px-4">
            <h2 className="t-h5 text-[var(--tsr-text-primary)]">Tasks</h2>
            <span className="t-p3 tabular ml-auto text-[var(--tsr-text-subtle)]">
              {doneTasks} of {TASKS.length} done
            </span>
          </div>
          <ol className="flex flex-col p-2">
            {TASKS.map((t, i) => {
              const state = i < doneTasks ? "done" : i === at ? "now" : "next";
              return (
                <li
                  key={t.name}
                  data-task={state}
                  className={`flex gap-3 rounded-lg p-3 ${state === "now" ? "bg-[var(--tsr-bg-muted)]" : ""}`}
                >
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${state === "done" ? "border-[var(--tsr-success-strong)] bg-[var(--tsr-success-strong)] text-[var(--tsr-text-on-primary)]" : state === "now" ? "border-[var(--tsr-interactive-primary)] text-[var(--tsr-interactive-primary)]" : "border-[var(--tsr-border-primary)] text-[var(--tsr-text-subtle)]"}`}
                  >
                    {state === "done" ? (
                      <Fa name="o-check" size={12} />
                    ) : (
                      <span className="t-l3">{i + 1}</span>
                    )}
                  </span>
                  <div className="flex min-w-0 flex-col gap-1">
                    <span
                      className={`${state === "now" ? "t-l1" : "t-p2"} ${state === "next" ? "text-[var(--tsr-text-body)]" : "text-[var(--tsr-text-primary)]"}`}
                    >
                      {t.name}
                    </span>
                    {state === "now" && (
                      <p className="t-p3 text-[var(--tsr-text-body)]">
                        {t.ask}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
          {over && (
            <div className="mt-auto border-t border-[var(--tsr-border-subtle)] p-4">
              <TsrButton type="primary" data-act="finish" onClick={ctl.finish}>
                Finish
              </TsrButton>
            </div>
          )}
        </div>
      )}
      main={() => (
        <div className="absolute inset-0 flex flex-col">
          <WorkTabs
            tabs={[
              { id: "brief", label: "README.md", tag: "MD" },
              { id: "sheet", label: "Sheet", icon: "o-table-cells" },
            ]}
            active={tab}
            onPick={setTab}
          />
          <div className="relative min-h-0 flex-1">
          <BriefTab
            source={BRIEF}
            hidden={tab !== "brief"}
            onLink={(to) => to === "tab:sheet" && setTab("sheet")}
          />
          <KeptPane hidden={tab !== "sheet"}>
        <div
          data-sheet
          className="flex h-full flex-col bg-[var(--tsr-bg-surface)]"
        >
          {/* The formula bar: the cell's name and what was typed in it. */}
          <div
            data-sheet-bar
            className="flex h-[53px] shrink-0 items-center gap-2 border-b border-[var(--tsr-border-subtle)] px-3"
          >
            <span
              data-sheet-name
              className="t-l2 tabular flex h-7 w-12 items-center justify-center rounded border border-[var(--tsr-border-primary)] text-[var(--tsr-text-body)]"
            >
              {sel}
            </span>
            <span className="t-p2 italic text-[var(--tsr-text-subtle)]">
              fx
            </span>
            <input
              data-sheet-formula
              aria-label={`Contents of ${sel}`}
              disabled={!editable(sel)}
              value={edit === sel ? draft : (raw[sel] ?? "")}
              placeholder={
                editable(sel)
                  ? "Type a number, or a formula like =SUM(B2:D2)"
                  : ""
              }
              onFocus={() =>
                editable(sel) &&
                edit !== sel &&
                (setEditIn("bar"), setEdit(sel), setDraft(raw[sel] ?? ""))
              }
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter")
                  (e.preventDefault(), finishEdit(true, [0, 1]));
                if (e.key === "Escape") (e.preventDefault(), finishEdit(false));
              }}
              onBlur={() => edit === sel && finishEdit(true)}
              className="t-p2 h-8 min-w-0 flex-1 rounded border border-transparent bg-transparent px-2 text-[var(--tsr-text-primary)] outline-none focus:border-[var(--tsr-interactive-primary)] disabled:text-[var(--tsr-text-subtle)]"
            />
          </div>
          <div className="min-h-0 flex-1 overflow-auto p-4">
            <div
              ref={grid}
              data-sheet-grid
              tabIndex={0}
              onKeyDown={onKey}
              role="grid"
              aria-label="Sales sheet"
              className="inline-block rounded-lg border border-[var(--tsr-border-subtle)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--tsr-interactive-primary)]"
            >
              <div className="flex" role="row">
                <span className="h-8 w-10 border-r border-b border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-elevated)]" />
                {[...COLS].map((c) => (
                  <span
                    key={c}
                    role="columnheader"
                    className={`t-l2 flex h-8 w-[112px] items-center justify-center border-b border-r border-[var(--tsr-border-subtle)] last:border-r-0 ${sel[0] === c ? "bg-[var(--tsr-bg-accent)] text-[var(--tsr-interactive-link)]" : "bg-[var(--tsr-bg-elevated)] text-[var(--tsr-text-body)]"}`}
                  >
                    {c}
                  </span>
                ))}
              </div>
              {Array.from({ length: ROWS }, (_, ri) => {
                const r = ri + 1;
                return (
                  <div key={r} className="flex" role="row">
                    <span
                      className={`t-l2 flex h-8 w-10 items-center justify-center border-r border-b border-[var(--tsr-border-subtle)] ${sel.slice(1) === String(r) ? "bg-[var(--tsr-bg-accent)] text-[var(--tsr-interactive-link)]" : "bg-[var(--tsr-bg-elevated)] text-[var(--tsr-text-body)]"}`}
                    >
                      {r}
                    </span>
                    {[...COLS].map((c) => {
                      const id = `${c}${r}`;
                      const v = values[id] ?? "";
                      const fixed = FIXED.has(id);
                      const head = r === 1 || (c === "A" && fixed);
                      const isSel = sel === id;
                      const bad = wrong.has(id);
                      return (
                        <span
                          key={id}
                          role="gridcell"
                          data-cell={id}
                          data-wrong={bad ? "" : undefined}
                          aria-selected={isSel}
                          onMouseDown={(e) => {
                            if (edit && edit !== id) finishEdit(true);
                            setSel(id);
                            if (e.detail >= 2 && editable(id))
                              (setEditIn("cell"),
                                setEdit(id),
                                setDraft(raw[id] ?? ""));
                          }}
                          className={`relative flex h-8 w-[112px] cursor-cell items-center border-b border-r border-[var(--tsr-border-subtle)] px-2 last:border-r-0 ${bad ? "" : fixed ? "bg-[var(--tsr-bg-muted)]" : "bg-[var(--tsr-bg-surface)]"} ${typeof v === "number" ? "justify-end" : ""} ${bad ? "bg-[var(--tsr-error-surface)]" : ""}`}
                        >
                          {edit === id && editIn === "cell" ? (
                            <input
                              autoFocus
                              data-cell-input
                              value={draft}
                              onChange={(e) => setDraft(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter")
                                  (e.preventDefault(),
                                    finishEdit(true, [0, 1]));
                                if (e.key === "Tab")
                                  (e.preventDefault(),
                                    finishEdit(true, [1, 0]));
                                if (e.key === "Escape")
                                  (e.preventDefault(), finishEdit(false));
                              }}
                              onBlur={() => finishEdit(true)}
                              className="t-p2 absolute inset-0 z-10 bg-[var(--tsr-bg-surface)] px-2 text-[var(--tsr-text-primary)] outline-none ring-2 ring-[var(--tsr-interactive-primary)] ring-inset"
                            />
                          ) : edit === id ? (
                            <span className="t-p2 truncate text-[var(--tsr-text-primary)]">
                              {draft}
                            </span>
                          ) : (
                            <span
                              className={`t-p2 tabular truncate ${head ? "text-[var(--tsr-text-primary)]" : fixed ? "text-[var(--tsr-text-body)]" : isError(v) ? "text-[var(--tsr-error-strong)]" : "text-[var(--tsr-text-primary)]"} ${r === 1 ? "t-l1" : ""}`}
                            >
                              {show(v)}
                            </span>
                          )}
                          {isSel && edit !== id && (
                            <span
                              aria-hidden
                              className="pointer-events-none absolute inset-0 ring-2 ring-[var(--tsr-interactive-primary)] ring-inset"
                            />
                          )}
                        </span>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
          </KeptPane>
          </div>
        </div>
      )}
    />
  );
}
