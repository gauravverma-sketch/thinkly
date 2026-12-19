import logoUrl from '../assets/thinkly-logo.webp'
import { groupByDate } from '../lib/store.js'
import { IconEdit, IconSearch, IconTrash } from './Icons.jsx'

export default function Sidebar({
  conversations,
  activeId,
  query,
  onQuery,
  onNew,
  onSelect,
  onDelete,
  user,
  onSignOut,
  open,
  onClose,
}) {
  const filtered = conversations.filter((c) =>
    c.title.toLowerCase().includes(query.trim().toLowerCase()),
  )
  const groups = groupByDate(filtered)

  return (
    <>
      <div className={`scrim ${open ? 'show' : ''}`} onClick={onClose} aria-hidden="true" />
      <aside className={`sidebar glass ${open ? 'open' : ''}`} aria-label="Conversations">
        <div className="sidebar-top">
          <img src={logoUrl} alt="Thinkly" className="brand-logo" draggable="false" />
          <button type="button" className="new-chat" onClick={onNew}>
            <IconEdit width={18} height={18} />
            <span>New chat</span>
          </button>
          <label className="search">
            <IconSearch width={17} height={17} />
            <input
              type="search"
              placeholder="Chats search karein"
              value={query}
              onChange={(e) => onQuery(e.target.value)}
            />
          </label>
        </div>

        <nav className="history">
          {groups.length === 0 && (
            <p className="history-empty">{query ? 'Koi chat nahi mili.' : 'Abhi koi chat nahi hai.'}</p>
          )}
          {groups.map(([label, items]) => (
            <section key={label}>
              <h4>{label}</h4>
              <ul>
                {items.map((conv) => (
                  <li key={conv.id} className={conv.id === activeId ? 'active' : ''}>
                    <button type="button" className="history-item" onClick={() => onSelect(conv.id)}>
                      <span>{conv.title}</span>
                    </button>
                    <button
                      type="button"
                      className="history-delete"
                      onClick={() => onDelete(conv.id)}
                      aria-label={`Delete ${conv.title}`}
                    >
                      <IconTrash width={15} height={15} />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </nav>

        <div className="account">
          <span className="avatar-initial" aria-hidden="true">
            {user.name.charAt(0).toUpperCase()}
          </span>
          <div className="account-text">
            <strong>{user.name}</strong>
            <span>{user.email}</span>
          </div>
          <button type="button" className="signout" onClick={onSignOut}>
            Sign out
          </button>
        </div>
      </aside>
    </>
  )
}
