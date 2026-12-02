export function buildMfcApiUrl(configuredBase, path) {
  const base = String(configuredBase || "").trim().replace(/\/+$/, "");
  if (!base) throw new Error("MFC account access is not configured yet. Please contact MFC.");

  const versionedBase = /\/api\/v1$/i.test(base)
    ? base
    : /\/api$/i.test(base)
      ? `${base}/v1`
      : `${base}/api/v1`;
  return `${versionedBase}/${String(path).replace(/^\/+/, "")}`;
}
