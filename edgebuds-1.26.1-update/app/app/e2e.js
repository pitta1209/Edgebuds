// 귓속말 종단 암호화: 사람마다 ECDH(P-256) 열쇠 한 쌍. 비밀 열쇠는 이 컴퓨터에만 있어요.
(function (root) {
  const subtle = root.crypto && root.crypto.subtle;
  const enc = new TextEncoder(), dec = new TextDecoder();
  const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s); };
  const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const ALG = { name: 'ECDH', namedCurve: 'P-256' };
  let priv = null, pub = null;
  const keyCache = new Map();
  const okPk = (pk) => pk && typeof pk.x === 'string' && typeof pk.y === 'string' && pk.x.length < 64 && pk.y.length < 64;
  const pkId = (pk) => pk.x + '.' + pk.y;

  const ready = (async () => {
    if (!subtle) return null;
    try {
      let saved = null; try { saved = JSON.parse(localStorage.getItem('eb_dhkey') || 'null'); } catch (e) { saved = null; }
      if (saved && saved.d && saved.x && saved.y) {
        priv = await subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: saved.x, y: saved.y, d: saved.d, ext: true }, ALG, false, ['deriveKey']);
        pub = { x: saved.x, y: saved.y };
      } else {
        const kp = await subtle.generateKey(ALG, true, ['deriveKey']);
        const j = await subtle.exportKey('jwk', kp.privateKey);
        localStorage.setItem('eb_dhkey', JSON.stringify({ x: j.x, y: j.y, d: j.d }));
        priv = kp.privateKey; pub = { x: j.x, y: j.y };
      }
      return pub;
    } catch (e) { return null; }
  })();

  async function shared(otherPk) {
    await ready;
    if (!priv || !okPk(otherPk)) throw new Error('no key');
    const id = pkId(otherPk);
    if (keyCache.has(id)) return keyCache.get(id);
    const p = subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: otherPk.x, y: otherPk.y, ext: true }, ALG, false, [])
      .then((ok) => subtle.deriveKey({ name: 'ECDH', public: ok }, priv, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']));
    keyCache.set(id, p);
    return p;
  }
  async function seal(otherPk, obj) {
    const k = await shared(otherPk);
    const iv = root.crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv }, k, enc.encode(JSON.stringify(obj))));
    const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12);
    return b64(out);
  }
  async function open(otherPk, str) {
    try {
      const k = await shared(otherPk);
      const u = unb64(str);
      return JSON.parse(dec.decode(await subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, k, u.slice(12))));
    } catch (e) { return null; }
  }
  root.EB_E2E = { ready, seal, open, okPk, get pub() { return pub; } };
})(typeof window !== 'undefined' ? window : globalThis);
