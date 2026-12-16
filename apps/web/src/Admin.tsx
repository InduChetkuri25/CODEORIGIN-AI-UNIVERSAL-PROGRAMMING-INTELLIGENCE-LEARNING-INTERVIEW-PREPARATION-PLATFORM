import { useEffect, useState } from 'react'
import { RefreshCw, Users, Flag, ChartNoAxesCombined } from 'lucide-react'
import { api, useSession } from './store'
import './admin.css'

type Member = { id: string, email: string, suspended: boolean }
type Report = { id: string, problemId: string, message: string, status: 'open' | 'resolved' | 'dismissed' }
type EventCount = { problemId: string, type: string, count: number }
type Overview = { users: number, usage: number, members: Member[], reports: Report[], analytics: EventCount[] }

export default function Admin() {
  const { user } = useSession()
  const [summary, setSummary] = useState<Overview>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [filter, setFilter] = useState('')

  async function refresh(path?: string, update?: object) {
    setError('')
    setBusy(true)
    try {
      if (path) await api('/admin/' + path, 'PATCH', update)
      setSummary(await api<Overview>('/admin'))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to get account data.')
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    setSummary(undefined)
    if (user?.admin) void refresh()
  }, [user?.id, user?.admin])

  if (!user?.admin) return <p role="status">Sign in with an administrator account to open this page.</p>

  function changeAccess(member: Member) {
    if (!member.suspended && !window.confirm('Suspend ' + member.email + ' and end all their sessions?')) return
    void refresh('users/' + member.id, { suspended: !member.suspended })
  }

  return <div className="admin-area">
    <div className="page-head">
      <h1>Administration</h1>
      <button className="btn secondary" disabled={busy} onClick={() => void refresh()}>
        <RefreshCw size={16}/> Refresh
      </button>
    </div>
    {error && <p role="alert">{error}</p>}
    {busy && <p role="status">Updating…</p>}
    {summary && <>
      <section className="card">
        <h2><Flag size={20}/> Question reports</h2>
        {summary.reports.length === 0 && <p>No reports received.</p>}
        {summary.reports.map(report => <div key={report.id} className="admin-row">
          <div><strong>{report.problemId}</strong><p>{report.message}</p></div>
          <select value={report.status} aria-label={'Report status for ' + report.problemId}
            disabled={busy} onChange={e => void refresh('reports/' + report.id, { status: e.target.value })}>
            <option value="open">Open</option>
            <option value="resolved">Resolved</option>
            <option value="dismissed">Dismissed</option>
          </select>
        </div>)}
      </section>
      <section className="card">
        <h2><ChartNoAxesCombined size={20}/> Content quality</h2>
        <p>Counts come from devices that opted in. Today’s AI requests across all accounts total {summary.usage}.</p>
        {summary.analytics.length === 0 ? <p>No activity shared yet.</p> :
          <table>
            <thead><tr><th>Source</th><th>Event</th><th>Count</th></tr></thead>
            <tbody>{summary.analytics.map(event => <tr key={event.problemId + ':' + event.type}>
              <td>{event.problemId}</td><td>{event.type}</td><td>{event.count}</td>
            </tr>)}</tbody>
          </table>}
      </section>
      <section className="card">
        <h2><Users size={20}/> Accounts ({summary.users})</h2>
        <input type="search" placeholder="Filter by email" aria-label="Filter accounts by email"
          value={filter} onChange={e => setFilter(e.target.value.toLowerCase())}/>
        {summary.members.filter(m => m.email.includes(filter)).map(member => <div className="admin-row" key={member.id}>
          <span>{member.email}</span>
          {member.id === user.id ? <strong>You</strong> :
            <button className="btn secondary" disabled={busy} onClick={() => changeAccess(member)}>
              {member.suspended ? 'Restore access' : 'Suspend'}
            </button>}
        </div>)}
      </section>
      <small>Each list displays up to 500 entries.</small>
    </>}
  </div>
}
