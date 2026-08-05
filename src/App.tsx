import { useEffect, useMemo, useState } from 'react'
import './App.css'

type Theme = 'light' | 'dark'

interface GuestNote {
  id: number
  name: string
  message: string
  createdAt: number
}

const PROJECTS = [
  {
    title: 'Aurora Dashboard',
    description: 'A real-time analytics dashboard with live charts and alerts.',
    tags: ['React', 'TypeScript', 'WebSockets'],
  },
  {
    title: 'Trailhead',
    description: 'A route planner for hikers with offline maps and elevation profiles.',
    tags: ['Vite', 'Mapbox', 'PWA'],
  },
  {
    title: 'Ledger',
    description: 'A tiny, keyboard-first personal finance tracker.',
    tags: ['Node', 'SQLite', 'CLI'],
  },
]

const SKILLS = ['TypeScript', 'React', 'Node.js', 'CSS', 'Testing', 'Design Systems']

const NOTES_KEY = 'mysite:guestbook'
const THEME_KEY = 'mysite:theme'

function loadNotes(): GuestNote[] {
  try {
    const raw = localStorage.getItem(NOTES_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as GuestNote[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function App() {
  const [theme, setTheme] = useState<Theme>(() => {
    const stored = localStorage.getItem(THEME_KEY)
    return stored === 'light' || stored === 'dark' ? stored : 'dark'
  })
  const [notes, setNotes] = useState<GuestNote[]>(() => loadNotes())
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem(THEME_KEY, theme)
  }, [theme])

  useEffect(() => {
    localStorage.setItem(NOTES_KEY, JSON.stringify(notes))
  }, [notes])

  const canSubmit = name.trim().length > 0 && message.trim().length > 0

  const sortedNotes = useMemo(
    () => [...notes].sort((a, b) => b.createdAt - a.createdAt),
    [notes],
  )

  // Keying the list on the current set of ids remounts the subtree whenever a
  // note is added or removed. This sidesteps a Chrome compositor bug where a
  // sibling that shifts into a removed note's position is left with a stale,
  // un-repainted region until the next scroll.
  const listKey = sortedNotes.map((note) => note.id).join('-') || 'empty'

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (!canSubmit) return
    const note: GuestNote = {
      id: Date.now(),
      name: name.trim(),
      message: message.trim(),
      createdAt: Date.now(),
    }
    setNotes((prev) => [...prev, note])
    setName('')
    setMessage('')
  }

  function removeNote(id: number) {
    setNotes((prev) => prev.filter((note) => note.id !== id))
  }

  return (
    <div className="page">
      <header className="nav">
        <a className="brand" href="#top">
          my<span>site</span>
        </a>
        <nav className="nav-links">
          <a href="#about">About</a>
          <a href="#projects">Projects</a>
          <a href="#guestbook">Guestbook</a>
        </nav>
        <button
          type="button"
          className="theme-toggle"
          aria-label="Toggle color theme"
          onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        >
          {theme === 'dark' ? '☀️ Light' : '🌙 Dark'}
        </button>
      </header>

      <main>
        <section id="top" className="hero">
          <p className="eyebrow">Hi, welcome to</p>
          <h1>
            my<span>site</span>
          </h1>
          <p className="lede">
            A small corner of the internet — building thoughtful software,
            one commit at a time.
          </p>
          <div className="hero-actions">
            <a className="btn primary" href="#projects">
              View projects
            </a>
            <a className="btn ghost" href="#guestbook">
              Sign the guestbook
            </a>
          </div>
        </section>

        <section id="about" className="about">
          <h2>About</h2>
          <p>
            I'm a software engineer who loves fast tools, clean interfaces, and
            the web platform. This site is a living playground for ideas.
          </p>
          <ul className="skills">
            {SKILLS.map((skill) => (
              <li key={skill}>{skill}</li>
            ))}
          </ul>
        </section>

        <section id="projects" className="projects">
          <h2>Projects</h2>
          <div className="project-grid">
            {PROJECTS.map((project) => (
              <article key={project.title} className="card">
                <h3>{project.title}</h3>
                <p>{project.description}</p>
                <ul className="tags">
                  {project.tags.map((tag) => (
                    <li key={tag}>{tag}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        <section id="guestbook" className="guestbook">
          <h2>Guestbook</h2>
          <p className="section-hint">
            Leave a note — it's saved right in your browser.
          </p>
          <form className="note-form" onSubmit={handleSubmit}>
            <input
              type="text"
              placeholder="Your name"
              aria-label="Your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <textarea
              placeholder="Say something nice…"
              aria-label="Your message"
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
            <button type="submit" className="btn primary" disabled={!canSubmit}>
              Add note
            </button>
          </form>

          <p className="note-count" data-testid="note-count">
            {sortedNotes.length === 0
              ? 'No notes yet — be the first!'
              : `${sortedNotes.length} note${sortedNotes.length === 1 ? '' : 's'}`}
          </p>

          <ul className="note-list" key={listKey}>
            {sortedNotes.map((note) => (
              <li key={note.id} className="note">
                <div className="note-body">
                  <strong>{note.name}</strong>
                  <p>{note.message}</p>
                </div>
                <button
                  type="button"
                  className="note-remove"
                  aria-label={`Remove note from ${note.name}`}
                  onClick={() => removeNote(note.id)}
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="footer">
        <p>Built with React + Vite. © {new Date().getFullYear()} mysite.</p>
      </footer>
    </div>
  )
}

export default App
