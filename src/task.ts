// The project for this round: the Bookshelf assessment starter, file for file from its repository. The candidate's
// React code really runs in the browser: the Preview renders the app from the files as they are, and the tests in
// src/App.test.jsx really execute (see sandbox.ts).
import { STARTER_SOURCE } from './starter'

export type File = { name: string; language: 'javascript' | 'markdown' | 'json' | 'css' | 'html' | 'plaintext'; value: string; readOnly?: boolean }

export const CANDIDATE = { name: 'Ashwin Nair', first: 'Ashwin', initials: 'AN' }
export const ROLE = 'Front-end developer'
// What the assessment is called, where it is named: the landing page, and the bar across the top of the session.
export const ASSESSMENT = `${ROLE} coding assessment`
export const COMPANY = 'Northwind'
// The invitation the candidate's email link stands for: how long the assessment takes, how many days the link
// stays open from today (the prototype has no real invitation, so the date is always that many days ahead), and
// where to write for help.
export const INVITE = {
  minutes: 60,
  days: 5,
  help: 'hiring@northwind.example',
  // What this assessment captures of the candidate. It comes from how the test is configured; with nothing here
  // there is no biometric consent to ask for.
  captures: ['Your camera picture', 'Your voice', 'Your screen and the code you write'],
}
// The day the link closes, or closed when `days` is negative, as "Sun, 29 Nov": the day of the week, a comma, the
// date. Put together by hand, since browsers differ on whether the comma is there.
export const inviteDay = (days = INVITE.days) => {
  const d = new Date(Date.now() + days * 864e5)
  return `${d.toLocaleDateString('en-GB', { weekday: 'short' })}, ${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`
}

export const langOf = (name: string): File['language'] =>
  name.endsWith('.md') ? 'markdown' : name.endsWith('.json') ? 'json' : name.endsWith('.css') ? 'css' : name.endsWith('.html') ? 'html' : /\.(js|jsx)$/.test(name) ? 'javascript' : 'plaintext'

// The README is the brief and the fake API must not be edited, as the README says; everything else is the candidate's.
const READ_ONLY = new Set(['README.md', 'src/api/books.js'])

// The README is the repository's, with one addition: a picture under each task that has tests, showing what the
// app does now beside what it should do. The pictures are drawn by the markdown view (see Markdown.tsx).
const PICTURES: [after: string, line: string][] = [
  ['Searching for `dune` shows nothing, even though "Dune" is in the list.', '![Task 1: a search for dune finds nothing; it should find Dune](illustration:task/1)'],
  ['Clicking the star does nothing, and the favorites count never changes.', '![Task 2: the star and the count stay as they are; they should both change](illustration:task/2)'],
  ['Add a dropdown above the list so users can sort the books.', '![Task 3: there is no way to sort; a Sort dropdown should order the list](illustration:task/3)'],
]
// v253 (Mani on 1 Dec, deep linking and "a file embed snippet"): the code task 1 is about, live from src/App.jsx with
// an Open that goes to its line, and a link from task 3 to the whiteboard tab, to sketch the sort first.
const LINKS: [after: string, line: string][] = [
  ['![Task 1: a search for dune finds nothing; it should find Dune](illustration:task/1)', 'The search as it is now:\n\n```embed src/App.jsx :: book.title.includes(query)\n```'],
  ['![Task 3: there is no way to sort; a Sort dropdown should order the list](illustration:task/3)', 'If it helps, sketch where the dropdown goes on the [whiteboard](tab:whiteboard) first.'],
]
const withPictures = (readme: string) => [...PICTURES, ...LINKS].reduce((md, [after, line]) => md.replace(after, `${after}\n\n${line}`), readme)

// Help pages the workspace adds beside the project: short how-to pages, opened on demand. They are not part of the
// repository. Ivy opens the matching one when the candidate asks how to do something, and Command K finds them.
const page = (title: string, body: string) => `# ${title}\n\n${body.trim()}\n`
export const HELP_FILES: File[] = (
  [
    [
      'help/index.md',
      page(
        'Help',
        `
Short pages on how to use this workspace. Open one from here, ask Ivy in the chat, or press **Command K** and type what you need.

- [Install the dependencies](help/install.md)
- [Start the app](help/run-the-app.md)
- [See the app in the Preview](help/preview.md)
- [Run the tests](help/run-the-tests.md)
- [Submit your work](help/submit.md)

The brief is in the [README](README.md). If in doubt, open the README.
`,
      ),
    ],
    [
      'help/install.md',
      page(
        'Install the dependencies',
        `
1. Open the **Terminal** tab.
2. Type the command and press Enter:
   \`\`\`
   npm install
   \`\`\`
3. Wait for the line that starts with \`added\`. The packages are in now.

![The Terminal tab, where commands are typed](illustration:where/terminal)

Nothing else works before this: the app does not start and the tests do not run.

Next: [Start the app](help/run-the-app.md)
`,
      ),
    ],
    [
      'help/run-the-app.md',
      page(
        'Start the app',
        `
1. Open the **Terminal** tab.
2. Type the command and press Enter:
   \`\`\`
   npm run dev
   \`\`\`
3. It prints a local address when it is ready, and the **Preview** tab opens with the app.

![The Terminal tab, where commands are typed](illustration:where/terminal)

The app reloads on its own whenever a file changes. There is no need to start it again.

Next: [See the app in the Preview](help/preview.md)
`,
      ),
    ],
    [
      'help/preview.md',
      page(
        'See the app in the Preview',
        `
1. Start the app first, see [Start the app](help/run-the-app.md).
2. Open the **Preview** tab. It shows the app built from your files as they are.
3. Change a file and the Preview rebuilds a moment later. The reload button on its left does it by hand.

![The Preview tab shows the app](illustration:where/preview)

To try the app with something added to its address, such as \`?fail=1\` for task 4, type it after the address and press Enter.

![The address of the Preview takes a query](illustration:where/address)

If the code does not build, the Preview shows the error over the app.
`,
      ),
    ],
    [
      'help/run-the-tests.md',
      page(
        'Run the tests',
        `
1. Press **Run tests** in the bar at the bottom, or type \`npm test\` in the Terminal.
2. The **Tests** tab opens and shows the result of every step. It is read only.
3. Each step ends with a check or a cross. Open a step to read its output; a failing one stays open.

![Run tests is in the bar at the bottom](illustration:where/run)

![The Tests tab lists every step with pass or fail](illustration:where/tests)

Tasks go in order. When the task you are on passes, **Proceed** in the Tests tab opens the next one.

The tests are in \`src/App.test.jsx\`. You can add your own there, and they run with the rest.
`,
      ),
    ],
    [
      'help/submit.md',
      page(
        'Submit your work',
        `
1. Run the tests at least once, see [Run the tests](help/run-the-tests.md).
2. Press **Submit** in the bar at the bottom. If the code changed since the last run, the tests run again first.
3. A dialog shows what you are handing in. Confirm, and the code becomes read only.

![Submit is in the bar at the bottom, beside Run tests](illustration:where/submit)

After that Ivy asks four short questions about your work, and the session ends.

**Leave**, at the top right of the window, ends the session without submitting. Your work is saved.
`,
      ),
    ],
  ] as [string, string][]
).map(([name, value]) => ({ name, language: 'markdown' as const, value, readOnly: true }))

// A how-to question in the chat, matched to its help page. The first match wins, so the narrower ones come first.
export const HELP_TOPICS: { file: string; topic: string; match: RegExp }[] = [
  { file: 'help/install.md', topic: 'installing the dependencies', match: /install|dependenc|node_modules|packages/i },
  { file: 'help/submit.md', topic: 'submitting your work', match: /submit|hand in|finish|leave/i },
  { file: 'help/run-the-tests.md', topic: 'running the tests', match: /\btests?\b|vitest|failing|proceed|next task/i },
  { file: 'help/preview.md', topic: 'the Preview', match: /preview|see the app|browser|reload|fail=1|address/i },
  { file: 'help/run-the-app.md', topic: 'starting the app', match: /start|run the app|run it|dev server|npm run dev|launch/i },
  { file: 'help/index.md', topic: 'this workspace', match: /\bhelp\b|how do i|how to|where is|where do/i },
]

export const STARTER: File[] = [
  ...STARTER_SOURCE.map((f) => ({ name: f.name, language: langOf(f.name), value: f.name === 'README.md' ? withPictures(f.value) : f.value, readOnly: READ_ONLY.has(f.name) || undefined })),
  ...HELP_FILES,
]

// The tasks that have tests, in the README's order. `group` is the describe block in src/App.test.jsx; a task
// counts as done when every test in that block passes. Task 4 (robustness) has no tests and lives in the README only.
export type Task = { id: string; title: string; kind: 'bug' | 'feature'; brief: string; group: string; tests: string[] }
export const TASKS: Task[] = [
  {
    id: 't1',
    title: 'Search is too strict',
    kind: 'bug',
    brief: 'Searching for `dune` shows nothing, even though "Dune" is in the list. Search should ignore letter case, match the title **or** the author, and ignore spaces around the query.',
    group: 'Task 1: Search',
    tests: ['ignores letter case', 'also matches on author', 'ignores spaces around the query'],
  },
  {
    id: 't2',
    title: "Favorites don't work",
    kind: 'bug',
    brief: 'Clicking the star does nothing, and the favorites count never changes. Clicking should mark the book as a favorite and update the count; clicking again removes it.',
    group: 'Task 2: Favorites',
    tests: ['marks a book as a favorite and updates the count', 'un-favorites when the star is clicked again', 'keeps track of several favorites at once'],
  },
  {
    id: 't3',
    title: 'Add sorting',
    kind: 'feature',
    brief: 'Add a labelled `<select>` above the list (the label contains the word "Sort") with `Default`, `Title (A-Z)`, `Year (newest first)` and `Rating (highest first)`. Sorting works together with search and favorites.',
    group: 'Task 3: Sorting',
    tests: ['keeps the original order by default', 'sorts by title A-Z', 'sorts by year, newest first', 'sorts by rating, highest first'],
  },
]

// The session as steps Ivy can see finish: set up, run, test, the three tasks, submit.
export type StepId = 'install' | 'dev' | 'test' | 't1' | 't2' | 't3' | 'submit'
export type Step = { id: StepId; title: string; hint: string; task?: Task }
export const STEPS: Step[] = [
  { id: 'install', title: 'Install the dependencies', hint: '`npm install` in the Terminal' },
  { id: 'dev', title: 'Start the app', hint: '`npm run dev`, then open the Preview tab' },
  { id: 'test', title: 'Run the tests', hint: '`npm test` or Run tests; some fail on purpose' },
  { id: 't1', title: 'Task 1: Search is too strict', hint: '`src/App.jsx`, then run the tests again', task: TASKS[0] },
  { id: 't2', title: "Task 2: Favorites don't work", hint: '`src/App.jsx`: the star and the count', task: TASKS[1] },
  { id: 't3', title: 'Task 3: Add sorting', hint: 'a labelled `<select>` above the list', task: TASKS[2] },
  { id: 'submit', title: 'Submit', hint: 'In the bar at the bottom, after a run; Ivy asks four questions after' },
]

// The project map: the whole task as a checklist, in groups. Getting set up is its own block, the way a game keeps
// its tutorial apart from the game; each task is broken into the small things that make it done, one per test,
// so the list says what to do and not only what the task is called. An item with a `step` stands for one of the
// seven steps; one with a `test` is done when that test passes.
export type MapItem = { id: string; title: string; step?: StepId; test?: string }
export type MapGroup = { id: string; title: string; step?: StepId; items: MapItem[] }
// What each test asks for, said as something to make true.
const TEST_SAYS: Record<string, string> = {
  'ignores letter case': 'Search ignores letter case',
  'also matches on author': 'Search also matches the author',
  'ignores spaces around the query': 'Search ignores spaces around the words',
  'marks a book as a favorite and updates the count': 'The star marks a favorite and the count goes up',
  'un-favorites when the star is clicked again': 'A second click removes the favorite',
  'keeps track of several favorites at once': 'Several favorites at once',
  'keeps the original order by default': 'Default keeps the original order',
  'sorts by title A-Z': 'Sorts by title, A to Z',
  'sorts by year, newest first': 'Sorts by year, newest first',
  'sorts by rating, highest first': 'Sorts by rating, highest first',
}
export const PROJECT_MAP: MapGroup[] = [
  {
    id: 'setup',
    title: 'Get set up',
    items: [
      { id: 'install', title: 'Install the dependencies', step: 'install' },
      { id: 'dev', title: 'Start the app', step: 'dev' },
      { id: 'preview', title: 'See it in the Preview' },
      { id: 'test', title: 'Run the tests', step: 'test' },
    ],
  },
  ...TASKS.map((t, i): MapGroup => ({
    id: t.id,
    title: `Task ${i + 1} · ${t.title}`,
    step: t.id as StepId,
    items: [
      { id: `${t.id}.see`, title: 'Run the tests and see what fails' },
      ...t.tests.map((n) => ({ id: `${t.id}.${n}`, title: TEST_SAYS[n] ?? n, test: n })),
      ...(i < TASKS.length - 1 ? [{ id: `${t.id}.next`, title: `Move on to task ${i + 2}` }] : []),
    ],
  })),
  {
    id: 'finish',
    title: 'Hand in',
    items: [
      { id: 'final', title: 'Run the tests on your final code' },
      { id: 'submit', title: 'Submit', step: 'submit' },
    ],
  },
]

export type TestResult = { name: string; group: string; pass: boolean; detail?: string }
export type RunResult = { tests: TestResult[]; log: string[]; error?: string; ms: number }

// What the demo candidate types, task by task, in src/App.jsx. Used by the autopilot only.
export const DEMO_FILE = 'src/App.jsx'
export const DEMO_EDITS: { find: string; replace: string }[][] = [
  [
    {
      find: 'books.filter((book) => book.title.includes(query));',
      replace: `books.filter((book) => {
    const q = query.trim().toLowerCase();
    return book.title.toLowerCase().includes(q) || book.author.toLowerCase().includes(q);
  });`,
    },
  ],
  [
    {
      find: '    favorites.push(id);\n    setFavorites(favorites);',
      replace: '    setFavorites((favs) => (favs.includes(id) ? favs.filter((f) => f !== id) : [...favs, id]));',
    },
  ],
  [
    { find: "  const [favorites, setFavorites] = useState([]);\n", replace: "  const [favorites, setFavorites] = useState([]);\n  const [sort, setSort] = useState('default');\n" },
    {
      find: '  function toggleFavorite(id) {',
      replace: `  const sortedBooks = [...visibleBooks].sort((a, b) =>
    sort === 'title' ? a.title.localeCompare(b.title) : sort === 'year' ? b.year - a.year : sort === 'rating' ? b.rating - a.rating : 0
  );

  function toggleFavorite(id) {`,
    },
    {
      find: '      <SearchBar value={query} onChange={setQuery} />\n',
      replace: `      <SearchBar value={query} onChange={setQuery} />
      <label className="sort">
        Sort by{' '}
        <select value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="default">Default</option>
          <option value="title">Title (A-Z)</option>
          <option value="year">Year (newest first)</option>
          <option value="rating">Rating (highest first)</option>
        </select>
      </label>
`,
    },
    { find: '<BookList books={visibleBooks}', replace: '<BookList books={sortedBooks}' },
  ],
]

// The same tasks as a candidate would really work them, for the flow control: a first attempt that is not right
// yet, what the candidate says when the run shows it, and the edit that fixes it. Tasks 1 and 2 fail tests on
// the first attempt; task 3 does not build. After `fix` the file is the same as after DEMO_EDITS.
const T1_FIRST = 'books.filter((book) => book.title.includes(query.toLowerCase()));'
const T2_FIRST = '    setFavorites([...favorites, id]);'
export const DEMO_PLAY: { say: string; first: { find: string; replace: string }[]; oops: string; fix: { find: string; replace: string }[] }[] = [
  {
    say: 'Task one. The search compares the title with the query as typed. Lower casing the query.',
    first: [{ find: DEMO_EDITS[0][0].find, replace: T1_FIRST }],
    oops: 'Still failing, and the exact search broke too: the title keeps its capital letter. Lower casing both sides, trimming, and checking the author as well.',
    fix: [{ find: T1_FIRST, replace: DEMO_EDITS[0][0].replace }],
  },
  {
    say: 'Task two. toggleFavorite pushes into the state array, so React never sees a change. Setting a new array.',
    first: [{ find: DEMO_EDITS[1][0].find, replace: T2_FIRST }],
    oops: 'The star fills now, but a second click adds the book again. Removing it when it is already there.',
    fix: [{ find: T2_FIRST, replace: DEMO_EDITS[1][0].replace }],
  },
  {
    say: 'Task three. Adding a sort state, a labelled select above the list, and sorting a copy of the visible books.',
    // The label is left open, so the file does not build.
    first: DEMO_EDITS[2].map((e) => (e.replace.includes('</label>') ? { find: e.find, replace: e.replace.replace('      </label>\n', '') } : e)),
    oops: 'It does not build: I left the label open. Closing it.',
    fix: [{ find: '        </select>\n', replace: '        </select>\n      </label>\n' }],
  },
]
