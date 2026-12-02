import { describe, expect, it, vi } from 'vitest'
import { deliverSupplement } from '../src/index.js'
import type { Agent } from '@deepseek-ai/dsh-agent'

/** Minimal stand-in for the Agent.handle.agent surface deliverSupplement touches. */
function fakeAgent() {
  return { steer: vi.fn() } as unknown as Agent & { steer: ReturnType<typeof vi.fn> }
}

function activeRun(requestID: string, agent?: Agent) {
  return { command: { request_id: requestID } as never, agent, cancelRequested: false }
}

describe('deliverSupplement', () => {
  it('steers the active agent when the request matches', () => {
    const agent = fakeAgent()
    const active = activeRun('req-1', agent)
    const delivered = deliverSupplement(active, false, 'req-1', 'correct course')
    expect(delivered).toBe(true)
    expect(agent.steer).toHaveBeenCalledTimes(1)
    const message = agent.steer.mock.calls[0][0] as { content: Array<{ type: string; text: string }>; source: { kind: string } }
    expect(message.content).toEqual([{ type: 'text', text: 'correct course' }])
    expect(message.source).toEqual({ kind: 'user' })
  })

  it('drops the supplement when there is no active run', () => {
    expect(deliverSupplement(undefined, false, 'req-1', 'x')).toBe(false)
  })

  it('drops the supplement when the request id does not match', () => {
    const agent = fakeAgent()
    const active = activeRun('req-1', agent)
    expect(deliverSupplement(active, false, 'req-2', 'x')).toBe(false)
    expect(agent.steer).not.toHaveBeenCalled()
  })

  it('drops the supplement when the run is finished', () => {
    const agent = fakeAgent()
    const active = activeRun('req-1', agent)
    expect(deliverSupplement(active, true, 'req-1', 'x')).toBe(false)
    expect(agent.steer).not.toHaveBeenCalled()
  })

  it('drops the supplement when the agent handle is not ready', () => {
    const active = activeRun('req-1', undefined)
    expect(deliverSupplement(active, false, 'req-1', 'x')).toBe(false)
  })

  it('drops the supplement when the run is cancelled', () => {
    const agent = fakeAgent()
    const active = { ...activeRun('req-1', agent), cancelRequested: true }
    expect(deliverSupplement(active, false, 'req-1', 'x')).toBe(false)
    expect(agent.steer).not.toHaveBeenCalled()
  })
})
