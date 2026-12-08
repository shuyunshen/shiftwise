
import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import './App.css'

type Shift = {
  id: string
  job_name: string
  shift_date: string
  start_time: string
  end_time: string
  break_minutes: number
  hourly_rate: number
}

function dateString(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function toMinutes(time: string) {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

function calculateHours(shift: Omit<Shift, 'id'>) {
  let duration = toMinutes(shift.end_time) - toMinutes(shift.start_time)

  if (duration < 0) duration += 1440

  return (duration - shift.break_minutes) / 60
}

function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [shifts, setShifts] = useState<Shift[]>([])
  const [weeklyLimit, setWeeklyLimit] = useState(20)
  const [weekStart, setWeekStart] = useState(5)
  const [weekOffset, setWeekOffset] = useState(0)
  const [extraHours, setExtraHours] = useState(0)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const [form, setForm] = useState({
    job_name: '',
    shift_date: dateString(new Date()),
    start_time: '09:00',
    end_time: '17:00',
    break_minutes: 30,
    hourly_rate: 11
  })

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
    })

    const { data: { subscription } } =
      supabase.auth.onAuthStateChange((_event, session) => {
        setSession(session)
      })

    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    let active = true
    setShifts([])

    if (session) {
      supabase
        .from('shifts')
        .select('*')
        .eq('user_id', session.user.id)
        .order('shift_date')
        .order('start_time')
        .then(({ data, error }) => {
          if (!active) return
          if (error) setMessage(error.message)
          else setShifts(data || [])
        })
    }

    return () => { active = false }
  }, [session])

  async function loadShifts() {
    if (!session) return

    const { data, error } = await supabase
      .from('shifts')
      .select('*')
      .eq('user_id', session.user.id)
      .order('shift_date')
      .order('start_time')

    if (error) setMessage(error.message)
    else setShifts(data || [])
  }

  async function login() {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'github',
      options: {
        redirectTo: window.location.origin + window.location.pathname
      }
    })

    if (error) setMessage(error.message)
  }

  async function logout() {
    const { error } = await supabase.auth.signOut()
    if (error) setMessage(error.message)
    else {
      setShifts([])
      setEditingId(null)
      setMessage('')
    }
  }

  async function saveShift(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setMessage('')

    if (!session || busy) return

    if (!form.job_name.trim() || calculateHours(form) <= 0) {
      setMessage('Please enter a valid job name and shift duration.')
      return
    }

    setBusy(true)

    const payload = {
      ...form,
      job_name: form.job_name.trim(),
      user_id: session.user.id
    }

    const { error } = editingId
      ? await supabase.from('shifts').update(payload).eq('id', editingId)
      : await supabase.from('shifts').insert(payload)

    if (error) {
      setMessage(error.message)
    } else {
      setMessage(editingId ? 'Shift updated!' : 'Shift added!')
      setEditingId(null)
      setForm({ ...form, job_name: '' })
      await loadShifts()
    }

    setBusy(false)
  }

  async function deleteShift(id: string) {
    if (!window.confirm('Delete this shift?')) return

    const { error } = await supabase
      .from('shifts')
      .delete()
      .eq('id', id)

    if (error) setMessage(error.message)
    else {
      if (editingId === id) setEditingId(null)
      setMessage('Shift deleted.')
      await loadShifts()
    }
  }

  function editShift(shift: Shift) {
    setEditingId(shift.id)
    setForm({
      job_name: shift.job_name,
      shift_date: shift.shift_date,
      start_time: shift.start_time.slice(0, 5),
      end_time: shift.end_time.slice(0, 5),
      break_minutes: shift.break_minutes,
      hourly_rate: shift.hourly_rate
    })
  }

  const start = new Date()
  start.setHours(0, 0, 0, 0)
  start.setDate(
    start.getDate() -
    (start.getDay() - weekStart + 7) % 7 +
    weekOffset * 7
  )

  const end = new Date(start)
  end.setDate(end.getDate() + 6)

  const weeklyShifts = shifts.filter(shift =>
    shift.shift_date >= dateString(start) &&
    shift.shift_date <= dateString(end)
  )

  const totalHours = weeklyShifts.reduce(
    (sum, shift) => sum + calculateHours(shift), 0
  )

  const totalPay = weeklyShifts.reduce(
    (sum, shift) =>
      sum + calculateHours(shift) * shift.hourly_rate, 0
  )

  const remaining = weeklyLimit - totalHours
  const projectedHours = totalHours + extraHours
  const progress = Math.min(100, totalHours / weeklyLimit * 100)

  return (
    <div className="app">
      <header>
        <div>
          <h1>ShiftWise</h1>
          <p>Work smarter. Plan better.</p>
        </div>

        {session ? (
          <button onClick={logout}>Sign out</button>
        ) : (
          <button onClick={login}>Sign in with GitHub</button>
        )}
      </header>

      {!session ? (
        <section className="welcome panel">
          <h2>Take control of your work schedule.</h2>
          <p>
            Track your shifts, monitor weekly working hours,
            estimate earnings, and make informed scheduling decisions.
          </p>
          <button onClick={login}>Get started with GitHub</button>
          {message && <p>{message}</p>}
        </section>
      ) : (
        <main>
          <section className="panel">
            <h2>Weekly Overview</h2>

            <div className="week-navigation">
              <button onClick={() => setWeekOffset(weekOffset - 1)}>
                ← Previous
              </button>

              <strong>
                {dateString(start)} — {dateString(end)}
              </strong>

              <button onClick={() => setWeekOffset(weekOffset + 1)}>
                Next →
              </button>
            </div>

            <div className="settings">
              <label>
                Weekly hour limit
                <input
                  type="number"
                  min="1"
                  max="168"
                  value={weeklyLimit}
                  onChange={e => setWeeklyLimit(
                    Math.min(168, Math.max(1, Number(e.target.value)))
                  )}
                />
              </label>

              <label>
                Week starts on
                <select
                  value={weekStart}
                  onChange={e => setWeekStart(Number(e.target.value))}
                >
                  {['Sunday', 'Monday', 'Tuesday', 'Wednesday',
                    'Thursday', 'Friday', 'Saturday'].map((day, i) => (
                    <option key={day} value={i}>{day}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="stats">
              <div className="stat">
                <span>Scheduled Hours</span>
                <strong>{totalHours.toFixed(2)} h</strong>
              </div>

              <div className="stat">
                <span>Remaining Capacity</span>
                <strong className={remaining < 0 ? 'danger' : 'positive'}>
                  {remaining.toFixed(2)} h
                </strong>
              </div>

              <div className="stat">
                <span>Estimated Gross Pay</span>
                <strong>${totalPay.toFixed(2)}</strong>
              </div>
            </div>

            <div className="progress-track">
              <div
                className={`progress-fill ${remaining < 0 ? 'over-limit' : ''}`}
                style={{ width: `${progress}%` }}
              />
            </div>

            <p className={remaining < 0 ? 'danger' : 'muted'}>
              {totalHours.toFixed(2)} of {weeklyLimit} weekly hours
            </p>
          </section>

          <section className="panel">
            <h2>Shift Simulator</h2>
            <p>Can you accept another shift this week?</p>

            <label>
              Additional working hours: {extraHours.toFixed(1)} h
              <input
                type="range"
                min="0"
                max="12"
                step="0.5"
                value={extraHours}
                onChange={e => setExtraHours(Number(e.target.value))}
              />
            </label>

            <div className={
              projectedHours > weeklyLimit
                ? 'result warning'
                : 'result safe'
            }>
              <strong>
                {projectedHours > weeklyLimit
                  ? 'Weekly limit exceeded'
                  : 'Within your weekly limit'}
              </strong>

              <p>Projected hours: {projectedHours.toFixed(2)} h</p>

              <p>
                {projectedHours > weeklyLimit
                  ? `Over limit by ${(projectedHours - weeklyLimit).toFixed(2)} hours`
                  : `${(weeklyLimit - projectedHours).toFixed(2)} hours remaining`}
              </p>
            </div>
          </section>

          <section className="panel">
            <h2>{editingId ? 'Edit Shift' : 'Add a Shift'}</h2>

            <form onSubmit={saveShift}>
              <div className="form-grid">
                <label>
                  Job name
                  <input
                    required
                    placeholder="e.g. Campus Dining"
                    value={form.job_name}
                    onChange={e => setForm({
                      ...form, job_name: e.target.value
                    })}
                  />
                </label>

                <label>
                  Date
                  <input
                    required
                    type="date"
                    value={form.shift_date}
                    onChange={e => setForm({
                      ...form, shift_date: e.target.value
                    })}
                  />
                </label>

                <label>
                  Start time
                  <input
                    required
                    type="time"
                    value={form.start_time}
                    onChange={e => setForm({
                      ...form, start_time: e.target.value
                    })}
                  />
                </label>

                <label>
                  End time
                  <input
                    required
                    type="time"
                    value={form.end_time}
                    onChange={e => setForm({
                      ...form, end_time: e.target.value
                    })}
                  />
                </label>

                <label>
                  Unpaid break (minutes)
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={form.break_minutes}
                    onChange={e => setForm({
                      ...form, break_minutes: Number(e.target.value)
                    })}
                  />
                </label>

                <label>
                  Hourly rate ($)
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={form.hourly_rate}
                    onChange={e => setForm({
                      ...form, hourly_rate: Number(e.target.value)
                    })}
                  />
                </label>
              </div>

              <button type="submit" disabled={busy}>
                {busy ? 'Saving...' : editingId ? 'Update Shift' : 'Add Shift'}
              </button>

              {editingId && (
                <button type="button" onClick={() => setEditingId(null)}>
                  Cancel
                </button>
              )}
            </form>

            {message && <p role="status">{message}</p>}
          </section>

          <section className="panel">
            <h2>My Weekly Shifts</h2>

            {weeklyShifts.length === 0 ? (
              <p className="muted">No shifts scheduled for this week.</p>
            ) : (
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Job</th>
                      <th>Date</th>
                      <th>Time</th>
                      <th>Hours</th>
                      <th>Pay</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {weeklyShifts.map(shift => (
                      <tr key={shift.id}>
                        <td>{shift.job_name}</td>
                        <td>{shift.shift_date}</td>
                        <td>
                          {shift.start_time.slice(0, 5)} – {shift.end_time.slice(0, 5)}
                        </td>
                        <td>{calculateHours(shift).toFixed(2)}</td>
                        <td>
                          ${(calculateHours(shift) * shift.hourly_rate).toFixed(2)}
                        </td>
                        <td>
                          <button onClick={() => editShift(shift)}>Edit</button>
                          <button onClick={() => deleteShift(shift.id)}>Delete</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </main>
      )}

      <footer>
        ShiftWise · Workforce Scheduling & Decision Support
        <p>
          Estimates are for personal planning only.
          Overnight shifts are assigned to their starting date.
          Gross pay excludes taxes and overtime adjustments.
        </p>
      </footer>
    </div>
  )
}

export default App
