// Deployed as Поддержка.gs in the Apps Script project.
// Код.gs routes doPost requests with action=support to handleDreamSupport(event).
// Модерация.gs adds supportCount to every published dream with dreamSupportCount_(dream.id).

function dreamSupportCount_(dreamId) {
  const value = Number(PropertiesService.getScriptProperties().getProperty('dream_support_count_' + dreamId) || 0);
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

function handleDreamSupport(event) {
  const params = event.parameter || {};
  const id = String(params.id || '');
  const dreamId = String(params.dreamId || '');
  const voterId = String(params.voterId || '');
  const uuid = /^[0-9a-f-]{36}$/i;
  const result = { type: 'mla-dream-support', id, ok: false };
  if (uuid.test(id) && uuid.test(dreamId) && uuid.test(voterId)) {
    const approved = [...decisions_().values()].some(item =>
      item.state === 'approved' && item.public && item.public.id === dreamId);
    if (approved) {
      const lock = LockService.getScriptLock();
      try {
        lock.waitLock(10000);
        const properties = PropertiesService.getScriptProperties();
        const countKey = 'dream_support_count_' + dreamId;
        const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, dreamId + ':' + voterId);
        const voteKey = 'dream_support_vote_' + Utilities.base64EncodeWebSafe(digest).replace(/=+$/, '');
        let count = dreamSupportCount_(dreamId);
        if (!properties.getProperty(voteKey)) {
          count++;
          properties.setProperties({ [voteKey]: '1', [countKey]: String(count) });
        }
        result.ok = true;
        result.supportCount = count;
      } catch (error) {
        console.error('Dream support failed', error);
      } finally {
        if (lock.hasLock()) lock.releaseLock();
      }
    }
  }
  const message = JSON.stringify(result).replace(/</g, String.fromCharCode(92) + 'u003c');
  return HtmlService.createHtmlOutput('<!doctype html><script>window.top.postMessage(' +
    message + ',' + JSON.stringify(SITE_ORIGIN) + ');</script>')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
