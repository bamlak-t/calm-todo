import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useUiStore } from '@/store/ui-store'

import { App } from './App'

// Run the real stores in local-only mode (no network).
vi.mock('@/data/remote', () => ({ remoteRepository: null }))

describe('App (local-only mode)', () => {
  beforeEach(() => {
    useUiStore.setState({ viewDate: new Date(2026, 6, 15), view: 'month' })
  })

  it('creates a session, shows it on the calendar and adds an event from the drawer', async () => {
    const user = userEvent.setup()
    render(<App />)

    expect(await screen.findByText('0 Pending')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'July 2026' })).toBeInTheDocument()

    // Create a todo group.
    await user.click(screen.getByRole('button', { name: 'Create new' }))
    const createDialog = await screen.findByRole('dialog', { name: 'Create New...' })
    await user.click(within(createDialog).getByLabelText('Todo Group'))
    await user.type(
      within(createDialog).getByLabelText('Session Title (Grouping)'),
      'Friday Outing',
    )
    fireEvent.change(within(createDialog).getByLabelText('Start Date'), {
      target: { value: '2026-07-03' },
    })
    await user.click(within(createDialog).getByRole('button', { name: 'Save Session' }))

    // It appears on the calendar; clicking the chip opens the session detail.
    const chip = await screen.findByRole('button', { name: /S: Friday Outing/ })
    expect(screen.getByText('1 Pending')).toBeInTheDocument()
    await user.click(chip)
    const detail = await screen.findByRole('dialog', { name: 'Friday Outing' })
    expect(within(detail).getByText('No events in this session yet.')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    // Add an event through the session card in the drawer.
    await user.click(screen.getByRole('button', { name: /expand todo list/i }))
    const form = screen.getByRole('form', { name: 'Add event to Friday Outing' })
    await user.type(within(form).getByLabelText('Event description'), 'Dinner')
    await user.click(within(form).getByRole('radio', { name: 'Consume' }))
    fireEvent.change(within(form).getByLabelText('Time'), { target: { value: '18:30' } })
    await user.click(within(form).getByRole('button', { name: '+ Add' }))

    expect(await screen.findByRole('button', { name: '18:30 Dinner' })).toBeInTheDocument()
    expect(screen.getByText('Events (0/1)')).toBeInTheDocument()

    // Ticking the only event off completes the session, which hides it until "Show completed".
    await user.click(screen.getByRole('checkbox', { name: 'Mark "Dinner" as done' }))
    expect(screen.getByText('0 Pending')).toBeInTheDocument()
    expect(screen.queryByText('Events (1/1)')).not.toBeInTheDocument()
    await user.click(screen.getByRole('switch', { name: 'Show completed' }))
    expect(screen.getByText('Events (1/1)')).toBeInTheDocument()
  })

  it('asks for confirmation before deleting a session', async () => {
    const user = userEvent.setup()
    render(<App />)
    await screen.findByText('0 Pending')

    await user.click(screen.getByRole('button', { name: 'Create new' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByLabelText('Todo Group'))
    await user.type(within(dialog).getByLabelText('Session Title (Grouping)'), 'Temp')
    await user.click(within(dialog).getByRole('button', { name: 'Save Session' }))

    await user.click(screen.getByRole('button', { name: /expand todo list/i }))
    await user.click(screen.getByRole('button', { name: 'Delete "Temp"' }))
    const confirm = await screen.findByRole('alertdialog', { name: 'Delete session?' })
    await user.click(within(confirm).getByRole('button', { name: 'Delete' }))

    await waitFor(() => expect(screen.queryByText('Temp')).not.toBeInTheDocument())
  })
})
