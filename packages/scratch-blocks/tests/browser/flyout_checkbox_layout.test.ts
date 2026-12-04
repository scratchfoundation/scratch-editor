/**
 * Copyright 2026 Scratch Foundation
 * SPDX-License-Identifier: Apache-2.0
 */
import * as Blockly from 'blockly/core'
import { afterAll, afterEach, assert, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { CheckableContinuousFlyout } from '../../src/checkable_continuous_flyout'
import { FlyoutCheckboxIcon } from '../../src/flyout_checkbox_icon'
import { registerRecyclableBlockFlyoutInflater } from '../../src/recyclable_block_flyout_inflater'
import { ScratchMsgs } from '../../src/scratch_msgs'

// Monitor blocks (e.g. "x position", variables) show a checkbox beside them in
// the flyout. The checkbox must be visible inside the flyout and must not
// overlap its block.

const BLOCK_TYPES = ['test_plain_reporter', 'test_monitor_reporter']

let container: HTMLElement | undefined
let workspace: Blockly.WorkspaceSvg | undefined

const DefaultInflater = Blockly.registry.getClass(Blockly.registry.Type.FLYOUT_INFLATER, 'block')

beforeAll(() => {
  registerRecyclableBlockFlyoutInflater()
})

afterAll(() => {
  if (DefaultInflater) {
    Blockly.registry.unregister(Blockly.registry.Type.FLYOUT_INFLATER, 'block')
    Blockly.registry.register(Blockly.registry.Type.FLYOUT_INFLATER, 'block', DefaultInflater)
  }
})

beforeEach(() => {
  container = document.createElement('div')
  container.style.width = '800px'
  container.style.height = '600px'
  document.body.appendChild(container)
  ScratchMsgs.setLocale('en')

  Blockly.Blocks.test_plain_reporter = {
    init: function (this: Blockly.BlockSvg) {
      this.jsonInit({ message0: 'plain', output: 'String' })
    },
  }
  Blockly.Blocks.test_monitor_reporter = {
    init: function (this: Blockly.BlockSvg & { checkboxInFlyout?: boolean }) {
      this.jsonInit({ message0: 'monitor', output: 'String' })
      this.addIcon(new FlyoutCheckboxIcon(this))
      this.checkboxInFlyout = true
    },
  }
})

afterEach(() => {
  workspace?.dispose()
  workspace = undefined
  container?.remove()
  for (const t of BLOCK_TYPES) {
    delete Blockly.Blocks[t]
  }
})

/**
 * Injects a workspace whose flyout holds a plain reporter and a monitor
 * reporter, and returns the on-screen rectangles the layout is judged by.
 * @param rtl Whether to lay the workspace out right-to-left.
 * @returns Screen rectangles for the flyout, both blocks, and the checkbox.
 */
function layOutFlyout(rtl: boolean) {
  assert(container, 'Expected container from beforeEach')
  workspace = Blockly.inject(container, {
    rtl,
    toolbox: {
      kind: 'flyoutToolbox',
      contents: [
        { kind: 'block', type: 'test_plain_reporter' },
        { kind: 'block', type: 'test_monitor_reporter' },
      ],
    },
    plugins: {
      flyoutsVerticalToolbox: CheckableContinuousFlyout,
    },
  })

  const flyout = workspace.getFlyout()
  assert(flyout, 'Expected workspace to have a flyout')
  const flyoutBlocks = flyout.getWorkspace().getAllBlocks(false)
  const plain = flyoutBlocks.find((b) => b.type === 'test_plain_reporter')
  const monitor = flyoutBlocks.find((b) => b.type === 'test_monitor_reporter')
  assert(plain, 'Expected plain reporter in flyout')
  assert(monitor, 'Expected monitor reporter in flyout')

  const flyoutSvg = container.querySelector('.blocklyFlyout')
  const checkbox = container.querySelector('.blocklyFlyoutCheckbox')
  assert(flyoutSvg, 'Expected flyout SVG')
  assert(checkbox, 'Expected a checkbox in the flyout')

  return {
    flyout: flyoutSvg.getBoundingClientRect(),
    plain: plain.pathObject.svgPath.getBoundingClientRect(),
    monitor: monitor.pathObject.svgPath.getBoundingClientRect(),
    checkbox: checkbox.getBoundingClientRect(),
  }
}

describe('flyout checkbox layout', () => {
  it('shows the checkbox inside the flyout, to the left of its block', () => {
    const rects = layOutFlyout(false)

    expect(rects.checkbox.left).toBeGreaterThanOrEqual(rects.flyout.left)
    expect(rects.checkbox.right).toBeLessThanOrEqual(rects.monitor.left)
    // The checkbox lines up with blocks that have none.
    expect(rects.checkbox.left).toBeCloseTo(rects.plain.left, 0)
  })

  it('shows the checkbox inside the flyout, to the right of its block, in RTL', () => {
    const rects = layOutFlyout(true)

    expect(rects.checkbox.right).toBeLessThanOrEqual(rects.flyout.right)
    expect(rects.checkbox.left).toBeGreaterThanOrEqual(rects.monitor.right)
    expect(rects.checkbox.right).toBeCloseTo(rects.plain.right, 0)
  })

  it('keeps the checkbox in place when the flyout is laid out again', () => {
    const before = layOutFlyout(false)
    assert(workspace, 'Expected workspace from layOutFlyout')
    const flyout = workspace.getFlyout()
    assert(flyout, 'Expected workspace to have a flyout')

    flyout.reflow()

    assert(container, 'Expected container from beforeEach')
    const checkbox = container.querySelector('.blocklyFlyoutCheckbox')
    assert(checkbox, 'Expected a checkbox in the flyout')
    expect(checkbox.getBoundingClientRect().left).toBeCloseTo(before.checkbox.left, 0)
  })
})
