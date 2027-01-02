/**
 * Copyright 2026 Scratch Foundation
 * SPDX-License-Identifier: Apache-2.0
 */
import * as Blockly from 'blockly/core'
import { afterAll, afterEach, assert, beforeAll, describe, expect, it } from 'vitest'
import * as ScratchBlocks from '../../src/index'

// Pasted blocks are deserialized with events disabled, so the VM learns about their comments only from the
// block_comment_create events the paster fires afterwards. Those events must cover every comment in the pasted
// stack and carry each comment's text and collapsed state.

let container: HTMLElement
let workspace: Blockly.WorkspaceSvg

beforeAll(() => {
  ScratchBlocks.ScratchMsgs.setLocale('en')
  container = document.createElement('div')
  container.style.width = '800px'
  container.style.height = '600px'
  document.body.appendChild(container)
  workspace = ScratchBlocks.inject(container, { comments: true, collapse: false, sounds: false })
})

afterEach(() => {
  workspace.clear()
})

afterAll(() => {
  workspace.dispose()
  container.remove()
})

function commentState(text: string, collapsed: boolean) {
  return { text, collapsed, width: 200, height: 200, x: 0, y: 0 }
}

/**
 * Waits for Blockly to deliver queued events, which it does after the next animation frame.
 * @returns A promise that resolves once queued events have reached change listeners.
 */
function flushEvents() {
  return new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)))
}

describe('pasting blocks with comments', () => {
  it('fires a block_comment_create event with text and collapsed state for every comment in the stack', async () => {
    let top: Blockly.BlockSvg
    Blockly.Events.disable()
    try {
      top = Blockly.serialization.blocks.append(
        {
          type: 'motion_turnright',
          icons: { comment: commentState('top comment', false) },
          next: {
            block: {
              type: 'motion_turnleft',
              icons: { comment: commentState('second comment', true) },
            },
          },
        },
        workspace,
      ) as Blockly.BlockSvg
    } finally {
      Blockly.Events.enable()
    }

    const events: Blockly.Events.Abstract[] = []
    const listener = (e: Blockly.Events.Abstract) => events.push(e)
    workspace.addChangeListener(listener)

    // Copy the whole stack, as Scratch's Duplicate and copy shortcuts do.
    const copyData = top.toCopyData(true)
    assert(copyData, 'Expected toCopyData to return data')
    Blockly.Events.setGroup(true)
    const copy = Blockly.clipboard.paste(copyData, workspace) as Blockly.BlockSvg | null
    Blockly.Events.setGroup(false)
    assert(copy, 'Expected paste to return a block')
    await flushEvents()
    workspace.removeChangeListener(listener)

    const copiedBlocks = copy.getDescendants(false)
    expect(copiedBlocks.map((b) => b.type)).toEqual(['motion_turnright', 'motion_turnleft'])

    const createEvent = events.find((e) => e instanceof Blockly.Events.BlockCreate)
    assert(createEvent, 'Expected a block create event for the paste')
    const commentEvents = events.filter((e) => e.type === 'block_comment_create') as (Blockly.Events.Abstract & {
      blockId: string
      commentId: string
      json: Record<string, unknown>
    })[]

    expect(
      commentEvents.map((e) => ({
        blockId: e.blockId,
        text: e.json.text,
        collapsed: e.json.collapsed,
        group: e.group,
      })),
    ).toEqual([
      { blockId: copiedBlocks[0].id, text: 'top comment', collapsed: false, group: createEvent.group },
      { blockId: copiedBlocks[1].id, text: 'second comment', collapsed: true, group: createEvent.group },
    ])

    // The text and collapsed state survive serialization of the event.
    const roundTripped = Blockly.Events.fromJson(commentEvents[1].toJson(), workspace) as Blockly.Events.Abstract & {
      json: Record<string, unknown>
    }
    expect(roundTripped.json).toMatchObject({ text: 'second comment', collapsed: true })
  })
})
