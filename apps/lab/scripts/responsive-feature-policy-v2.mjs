import { URL } from 'node:url'

export function isAllowedResponsiveFeatureRequest({
  origin,
  runtimePrefix,
  url,
  method,
  wrapperPath = '/verify',
}) {
  if (!['/verify', '/__verify__'].includes(wrapperPath)) return false
  if (!['GET', 'HEAD'].includes(method)) return false
  if (!/^\/runtime\/[a-z0-9-]+\/[a-f0-9]{20}\/$/i.test(runtimePrefix)) return false
  try {
    const target = new URL(url)
    return (
      target.origin === origin &&
      !target.username &&
      !target.password &&
      (target.pathname === wrapperPath || target.pathname.startsWith(runtimePrefix))
    )
  } catch {
    return false
  }
}
