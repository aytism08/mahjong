export function detectPlatform(location) {
  const query = new URLSearchParams(location.search);
  if (query.has('vk_app_id') || query.has('vk_platform')) {
    return query.get('vk_client') === 'ok' ? 'ok' : 'vk';
  }
  return location.hostname.includes('yandex') || query.has('app-id') || query.has('lang') ? 'yandex' : 'local';
}

const VK_BRIDGE = 'https://unpkg.com/@vkontakte/vk-bridge@2.15.1/dist/browser.min.js';
function loadScript(doc,src) {
  return new Promise((resolve,reject) => {
    const script = doc.createElement('script');
    const timer = setTimeout(() => finish(false),8000);
    function finish(ok) {
      clearTimeout(timer);
      script.onload = script.onerror = null;
      if (ok) resolve();
      else { script.remove(); reject(new Error('SDK unavailable')); }
    }
    script.src = src;
    script.onload = () => finish(true);
    script.onerror = () => finish(false);
    doc.head.append(script);
  });
}

function withTimeout(promise,ms) {
  let timer;
  return Promise.race([promise,new Promise((_,reject) => {
    timer = setTimeout(() => reject(new Error('SDK timeout')),ms);
  })]).finally(() => clearTimeout(timer));
}

export function createSDK(env = window, onPause = () => {}) {
  const doc = env.document;
  const platform = detectPlatform(env.location);
  const reasons = new Set();
  let bridge, yandex, playing = false, reported = false, ready = false, readySent = false;
  let busy = false;
  function sync() {
    const active = playing && !reasons.size;
    if (!yandex || !readySent || active === reported) return;
    reported = active;
    try { yandex.features?.GameplayAPI?.[active ? 'start' : 'stop'](); } catch {}
  }
  function pause(reason,state) {
    if (state) reasons.add(reason);
    else reasons.delete(reason);
    onPause(reasons.size>0);
    sync();
  }
  function markReady() {
    if (!ready || !yandex || readySent) return;
    readySent = true;
    try { yandex.features?.LoadingAPI?.ready(); } catch {}
    sync();
  }
  doc.addEventListener('visibilitychange',() => pause('visibility',doc.hidden));
  env.addEventListener('blur',() => pause('focus',true));
  env.addEventListener('focus',() => pause('focus',false));
  if (doc.hidden) pause('visibility',true);

  const initialized = (async () => {
    if (platform === 'local') return;
    if (platform === 'yandex') {
      if (!env.YaGames) {
        try { await loadScript(doc,'/sdk.js'); } catch {}
        if (!env.YaGames) await loadScript(doc,'https://yandex.ru/games/sdk/v2');
      }
      yandex = await withTimeout(env.YaGames.init(),8000);
      yandex.on?.('game_api_pause',() => pause('host',true));
      yandex.on?.('game_api_resume',() => pause('host',false));
      markReady();
      return;
    }
    if (!env.vkBridge) await loadScript(doc,VK_BRIDGE);
    bridge = env.vkBridge;
    bridge.subscribe(({detail}) => {
      if (detail?.type === 'VKWebAppViewHide') pause('host',true);
      if (detail?.type === 'VKWebAppViewRestore') pause('host',false);
    });
    await withTimeout(bridge.send('VKWebAppInit'),8000);
  })().catch(() => { if (platform !== 'yandex') bridge = null; });

  async function advertise(rewarded) {
    if (platform === 'local') return rewarded;
    if (busy) return false;
    busy = true;
    pause('ad',true);
    try {
      await initialized;
      if (bridge) {
        const {result} = await withTimeout(bridge.send('VKWebAppShowNativeAds',{
          ad_format:rewarded ? 'reward' : 'interstitial'
        }),120000);
        return result === true;
      }
      if (!yandex?.adv) return false;
      let earned = false;
      return await withTimeout(new Promise(resolve => {
        const method = rewarded ? 'showRewardedVideo' : 'showFullscreenAdv';
        yandex.adv[method]({callbacks:{
          onRewarded:() => { earned = true; },
          onClose:shown => resolve(rewarded ? earned : shown === true),
          onError:() => resolve(rewarded && earned),
          onOffline:() => resolve(false)
        }});
      }),120000).catch(() => rewarded && earned);
    } catch {
      return false;
    } finally {
      busy = false;
      pause('ad',false);
    }
  }

  async function share() {
    if (platform !== 'vk' && platform !== 'ok') return false;
    const id = new URLSearchParams(env.location.search).get('vk_app_id');
    if (!/^\d+$/.test(id ?? '')) return false;
    const link = platform === 'ok' ? 'https://ok.ru/app/'+id : 'https://vk.com/app'+id;
    try {
      await initialized;
      if (bridge && platform === 'vk') await bridge.send('VKWebAppShare',{link});
      else if (env.navigator.share) await env.navigator.share({url:link});
      else await env.navigator.clipboard.writeText(link);
      return true;
    } catch { return false; }
  }
  return {
    platform, initialized, share,
    get canFavorite() { return platform === 'vk' && bridge?.supports('VKWebAppAddToFavorites'); },
    favorite:async () => {
      if (platform !== 'vk' || !bridge?.supports('VKWebAppAddToFavorites')) return false;
      try { return (await bridge.send('VKWebAppAddToFavorites')).result === true; } catch { return false; }
    },
    ready:() => { ready = true; markReady(); },
    gameplay:value => { playing = value; sync(); },
    rewarded:() => advertise(true),
    interstitial:() => advertise(false)
  };
}
