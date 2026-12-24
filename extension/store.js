// Everything is kept in chrome.storage.local, on this computer.
const id = () => crypto.randomUUID();
const key = (setId) => `cases:${setId}`;

export async function getSets() {
  const { sets, current } = await chrome.storage.local.get(['sets', 'current']);
  if (sets?.length) return { sets, current: sets.some((s) => s.id === current) ? current : sets[0].id };
  const first = { id: id(), name: 'My chatbot' };
  await chrome.storage.local.set({ sets: [first], current: first.id });
  return { sets: [first], current: first.id };
}
export const useSet = (setId) => chrome.storage.local.set({ current: setId });
export async function addSet(name) {
  const { sets } = await getSets();
  const made = { id: id(), name };
  await chrome.storage.local.set({ sets: [...sets, made], current: made.id });
}
export async function renameSet(setId, name) {
  const { sets } = await getSets();
  await chrome.storage.local.set({ sets: sets.map((s) => (s.id === setId ? { ...s, name } : s)) });
}
export async function removeSet(setId) {
  const { sets } = await getSets();
  await chrome.storage.local.remove(key(setId));
  await chrome.storage.local.set({ sets: sets.filter((s) => s.id !== setId) });
}
export async function getCases(setId) {
  return (await chrome.storage.local.get(key(setId)))[key(setId)] ?? [];
}
export async function saveCase(setId, item) {
  const cases = await getCases(setId);
  const at = cases.findIndex((c) => c.id === item.id);
  if (at >= 0) cases[at] = { ...cases[at], ...item };
  else cases.push({ ...item, id: id(), saved: new Date().toISOString() });
  await chrome.storage.local.set({ [key(setId)]: cases });
}
export async function removeCase(setId, caseId) {
  const cases = await getCases(setId);
  await chrome.storage.local.set({ [key(setId)]: cases.filter((c) => c.id !== caseId) });
}
