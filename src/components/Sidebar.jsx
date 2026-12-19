import logoUrl from '../assets/thinkly-logo.webp'
import { groupByDate } from '../lib/store.js'
import { IconEdit, IconSearch, IconTrash } from './Icons.jsx'

function UsageRow({ label, used, limit }) {
  const unlimited = limit === null
  const pct = unlimited ? 0 : Math.min(100, Math.round((used / limit) * 100))
  return (
    <div className="usage-row">
      <div className="usage-label">
        <span>{label}</span>
        <span>{unlimited ? `${used} · unlimited` : `${used} / ${limit}`}</span>
      </div>
      {!unlimited && (
        <div className="usage-bar" aria-hidden="true">
          <span style={{ width: `${pct}%` }} />
        </div>
      )}
    </div>
  )
}

function Sidebar({
  conversations,
  activeId,
  query,
  onQuery,
  onNew,
  onSelect,
  onDelete,
  user,
  account,
  onPlans,
  onSignOut,
  open,
  onClose,
}) {
  const filtered = conversations.filter((c) => c.title.toLowerCase().includes(query.trim().toLowerCase()))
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
              placeholder="Search chats"
              value={query}
              onChange={(e) => onQuery(e.target.value)}
            />
          </label>
        </div>

        <nav className="history">
          {groups.length === 0 && (
            <p className="history-empty">{query ? 'No chats found.' : 'No chats yet.'}</p>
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
            <strong>
              {user.name} <em className="plan-badge">{account.planName}</em>
            </strong>
            <span>{user.guest ? 'Free guest account' : user.contact}</span>
          </div>
        </div>

        <div className="usage">
          <UsageRow label="Chats today" used={account.usage.chats} limit={account.limits.chatsPerDay} />
          <UsageRow label="Images today" used={account.usage.images} limit={account.limits.imagesPerDay} />
        </div>

        <div className="account-actions">
          <button type="button" className="chip-btn" onClick={onPlans}>
            Plans
          </button>
          <button type="button" className="chip-btn" onClick={onSignOut}>
            Sign out
          </button>
        </div>
      </aside>
    </>
  )
}

export default Sidebar
