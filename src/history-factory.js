// 0.3 SessionStore.prepare 接收数据句柄而非 id。历史切片只在内存中
// 重放，不能用 sessionData.create：后者会在启用持久化时创建真实会话。
export async function historyFactory(ctx) {
  const service = ctx.get('sessionData')
  if (!service) return undefined
  const store = ctx.sessions[Symbol.for('cordis.original')] ?? ctx.sessions
  const tree = store.ctx?.fiber?.entry?.parent?.tree
  if (!tree) throw new Error('context-care: session store loader unavailable')
  const [{ ArraySessionData }, { checkSessionLog, deriveEventMessage }] = await Promise.all([
    tree.import('@deepseek-ai/dsh-session-data'), tree.import('@deepseek-ai/dsh-session'),
  ])
  function restore(header, events, inherited) {
    const checked = checkSessionLog(header.id, header, events, inherited, 'shared-frozen')
    return ctx.sessions.prepare(new ArraySessionData(checked, service), { mode: 'restore' })
  }
  return { restore, deriveEventMessage }
}
