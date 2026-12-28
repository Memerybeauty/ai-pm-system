import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import vm from 'node:vm'

test('工作台等待宿主声明页面和侧栏插槽，支持独立挂载与卸载', async () => {
  const source = await readFile(new URL('../client.js', import.meta.url), 'utf8')
  let plugin
  const loader = { load(entry) { plugin = entry.factory(() => ({})) } }
  vm.runInNewContext(source, { window: { __ModuleLoader__: loader } })
  const pending = new Map()
  const mounted = new Map()
  plugin.apply({
    effect: (fn) => fn(),
    locale: { register() {}, bind: () => (key) => key },
    slots: {
      inject(name, attach) { pending.set(name, attach) },
      register(slot, component) {
        mounted.set(slot.name, slot.key ?? slot.id)
        assert.equal(typeof component, 'function')
        return () => mounted.delete(slot.name)
      },
    },
  })
  assert.equal(mounted.size, 0)
  for (const name of ['sidebar.panellist', 'main']) {
    const detach = pending.get(name)()
    assert.equal(mounted.get(name), 'pm-workbench')
    detach()
    assert.equal(mounted.size, 0)
  }
})
