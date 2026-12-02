export function parseJsonBody(responseText) {
  if (!String(responseText).trim()) return null;
  try {
    return JSON.parse(responseText);
  } catch {
    return null;
  }
}
