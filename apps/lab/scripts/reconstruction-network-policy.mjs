export function reconstructionOrigins(origins, plan) {
  if (!plan || !Object.hasOwn(plan, 'runtimeOrigins')) return origins
  if (!Array.isArray(plan.runtimeOrigins) || plan.runtimeOrigins.length !== 0)
    throw new Error('LOCAL_ONLY_RUNTIME_ORIGIN_OVERRIDE_REQUIRED')
  return []
}
