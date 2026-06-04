const EXT_URL = process.env.EXT_SERVICE_URL || 'http://localhost:3003'
const INSP_URL = process.env.INSP_SERVICE_URL || 'http://localhost:3004'
const MAIN_URL = process.env.MAIN_SERVICE_URL || 'http://localhost:3005'

export type ServiceRecord = Record<string, unknown>

export type RequestActor = { userId: string; role: string }

function actorHeaders(actor: RequestActor): Record<string, string> {
  return { 'x-user-id': actor.userId, 'x-user-role': actor.role }
}

async function fetchCollection(url: string, actor: RequestActor): Promise<ServiceRecord[]> {
  try {
    const res = await fetch(url, { headers: actorHeaders(actor) })
    if (!res.ok) return []
    const json = (await res.json()) as { data?: ServiceRecord[] }
    return Array.isArray(json.data) ? json.data : []
  } catch {
    return []
  }
}

// Services cap page size at 100; page through to gather the full dataset.
const MAX_PAGE_SIZE = 100
const MAX_PAGES = 50

async function fetchAll(baseUrl: string, actor: RequestActor): Promise<ServiceRecord[]> {
  const separator = baseUrl.includes('?') ? '&' : '?'
  const all: ServiceRecord[] = []
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const batch = await fetchCollection(
      `${baseUrl}${separator}page=${page}&limit=${MAX_PAGE_SIZE}`,
      actor,
    )
    all.push(...batch)
    if (batch.length < MAX_PAGE_SIZE) break
  }
  return all
}

export function fetchExtinguishers(actor: RequestActor) {
  return fetchAll(`${EXT_URL}/`, actor)
}

export function fetchInspections(actor: RequestActor) {
  return fetchAll(`${INSP_URL}/`, actor)
}

export function fetchInspectionSchedules(actor: RequestActor) {
  return fetchAll(`${INSP_URL}/schedules`, actor)
}

export function fetchMaintenanceLogs(actor: RequestActor) {
  return fetchAll(`${MAIN_URL}/`, actor)
}
