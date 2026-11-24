import type { Meta, StoryObj } from '@storybook/react-vite'
import { PREVIEW, TERMINAL, TESTS } from '../Workspace'
import { Desk, act, type DeskProps, type Step } from './desk'

// The workspace: the sandbox the candidate codes in. Every story is the real workspace with real files; the ones
// that show a pane, a menu or a typed command get there by pressing the same controls a candidate would.
const meta = { title: 'Candidate app/Workspace', parameters: { layout: 'fullscreen' } } satisfies Meta
export default meta
type Story = StoryObj

const desk = (name: string, props: DeskProps = {}, ...steps: Step[]): Story => ({ name, render: () => <Desk {...props} />, ...(steps.length ? { play: act(...steps) } : {}) })
const APP = 'src/App.jsx'
const TERM = 'input[aria-label="Terminal"]'

// The editor
export const Readme = desk('Editor: the README, as a page')
export const ReadmeSource = desk('Editor: the README, as markdown', {}, { click: '[title="Show the markdown source"]' })
export const Code = desk('Editor: a code file', { open: APP })
export const Symbols = desk('Editor: go to symbol', { open: APP }, { click: '[data-sym]' })
export const Blame = desk('Editor: who wrote the line', { open: APP, fixed: 1 }, { line: 'toLowerCase' })
export const Split = desk('Editor: two files side by side', { open: APP }, { click: '[title^="Split"]' })
export const ReadOnly = desk('Editor: a file that cannot be edited', { open: 'src/api/books.js' })

// The files pane
export const Files = desk('Files: the tree', { open: APP })
export const NewFile = desk('Files: a new file being named', { open: APP }, { click: '[title="New file"]' }, { into: 'input[placeholder="name.js"]', type: 'sortBooks.js' })
export const FileMenu = desk('Files: menu on a file', { open: APP }, { right: '[data-spot="file:src/App.jsx"]' })
export const FolderMenu = desk('Files: menu on a folder', { open: APP }, { right: '[data-spot="dir:src/components"]' })
export const Outline = desk('Files pane: outline of the open file', { open: APP }, { click: '[title="Outline"]' })
export const ChangesNone = desk('Files pane: no changes yet', { open: APP }, { click: '[data-spot="files"] [title="Changes"]' })
export const Changes = desk('Files pane: changes since the last commit', { open: APP, fixed: 2 }, { click: '[data-spot="files"] [title="Changes"]' })
export const History = desk('Files pane: history', { open: APP, fixed: 2 }, { click: '[data-spot="files"] [title="Changes"]' }, { click: 'text:History' })
export const FilesHidden = desk('Files pane: hidden', { open: APP }, { click: '[title="Hide the files pane"]' })

// Tabs
export const NewTab = desk('Tabs: the new tab page', { open: APP }, { click: '[title="New tab"]' })
export const ManyTabs = desk(
  'Tabs: more than fit',
  { open: APP },
  ...['src/components/BookCard.jsx', 'src/components/BookList.jsx', 'src/components/SearchBar.jsx', 'src/main.jsx', 'src/styles.css', 'index.html', 'package.json', 'vite.config.js', 'src/App.test.jsx'].map((f) => ({ click: `[data-spot="file:${f}"]` })),
)
export const TabsMenu = desk('Tabs: the More menu', { open: APP }, { click: '[title="More"]' })
export const SearchInFiles = desk('Search in files', { open: APP }, { click: '[title="New tab"]' }, { click: 'has:Find text across the files' }, { into: 'input[placeholder="Search in files"]', type: 'favorite' })
export const QuickOpen = desk('Find a file', { open: APP }, { click: 'has:Find a file' }, { key: 'book' })

// The terminal
export const Terminal = desk('Terminal: ready', { open: TERMINAL })
export const TerminalHelp = desk('Terminal: help', { open: TERMINAL }, { into: TERM, type: 'help{Enter}' })
export const TerminalNoInstall = desk('Terminal: tests before install', { open: TERMINAL, installed: false, devRunning: false }, { into: TERM, type: 'npm test{Enter}' })
export const TerminalInstall = desk('Terminal: npm install', { open: TERMINAL, installed: false, devRunning: false }, { into: TERM, type: 'npm install{Enter}' })
export const TerminalDev = desk('Terminal: npm run dev starts the app', { open: TERMINAL, devRunning: false }, { into: TERM, type: 'npm run dev{Enter}' })
export const TerminalGit = desk('Terminal: git status', { open: TERMINAL, fixed: 1 }, { into: TERM, type: 'git status{Enter}' })
export const TerminalUnknown = desk('Terminal: a wrong command', { open: TERMINAL }, { into: TERM, type: 'npm run biuld{Enter}' })
export const TerminalTwo = desk('Terminal: a second terminal', { open: TERMINAL }, { click: '[title="New terminal"]' })

// The preview
export const PreviewRunning = desk('Preview: the app running', { open: PREVIEW })
export const PreviewNotStarted = desk('Preview: the app not started', { open: PREVIEW, devRunning: false })
export const PreviewNotInstalled = desk('Preview: nothing installed', { open: PREVIEW, installed: false, devRunning: false })
export const PreviewPhone = desk('Preview: phone width', { open: PREVIEW }, { click: '[title="Phone width"]' })
export const PreviewBroken = desk('Preview: the code does not compile', { open: PREVIEW, broken: true })

// Tests and problems
export const TestsNotRun = desk('Tests tab: not run', { open: TESTS })
export const TestsRunning = desk('Tests tab: running', { open: TESTS, running: true })
export const TestsFailed = desk('Tests tab: failed, Submit open', { open: TESTS, ran: true })
export const TestsPassed = desk('Tests tab: all pass', { open: TESTS, fixed: 3, ran: true })
export const Problems = desk('Problems: a syntax error', { open: APP, broken: true }, { click: '[title="Problems"]' })

// The bottom bar and the walkthrough
export const Locked = desk('Bottom bar: locked during the walkthrough', { open: 'README.md', locked: true })
export const WithLeave = desk('Bottom bar: Leave, while the chat is hidden', { open: APP, showLeave: true })
export const WalkEditor = desk('Walkthrough: only the editor in focus', { open: 'README.md', locked: true, reveal: ['editor'] })
export const WalkFiles = desk('Walkthrough: files brought in', { open: 'README.md', locked: true, reveal: ['editor', 'files'] })
export const WalkTabs = desk('Walkthrough: tabs brought in', { open: 'README.md', locked: true, reveal: ['editor', 'files', 'tabs'] })
