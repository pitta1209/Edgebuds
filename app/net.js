// 네트워크: 무료 공개 MQTT 중계 서버를 통해 그룹 안에서 메시지를 주고받습니다.
// 서버는 내용을 볼 수 없습니다. 모든 메시지는 초대 코드에서 만든 키로 AES-GCM 암호화됩니다.
(function (root) {
  // 그룹 모두가 같은 서버를 써야 해서 기본값 하나로 고정합니다.
  const DEFAULT_BROKER = 'wss://broker.emqx.io:8084/mqtt';
  const STALE_MS = 90000;
  const enc = new TextEncoder();
  const dec = new TextDecoder();
  const subtle = root.crypto.subtle;

  const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s); };
  const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

  const CODE_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  function newCode() {
    const r = root.crypto.getRandomValues(new Uint8Array(8));
    let c = '';
    for (const x of r) c += CODE_ABC[x % CODE_ABC.length];
    return c;
  }
  function normCode(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  function fmtCode(c) { return c.slice(0, 4) + '-' + c.slice(4); }
  function newId() {
    const r = root.crypto.getRandomValues(new Uint8Array(9));
    return Array.from(r, (x) => x.toString(16).padStart(2, '0')).join('');
  }

  async function deriveKey(code) {
    const base = await subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveKey']);
    return subtle.deriveKey(
      { name: 'PBKDF2', salt: enc.encode('edgebuds-v1-salt'), iterations: 150000, hash: 'SHA-256' },
      base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function topicOf(code) {
    const h = new Uint8Array(await subtle.digest('SHA-256', enc.encode('edgebuds-topic:' + code)));
    return Array.from(h.slice(0, 12), (x) => x.toString(16).padStart(2, '0')).join('');
  }

  class Room {
    // opts: { mqtt, broker, code, me:{id,name,animal,status}, on:{status,presence,leave,event} }
    constructor(opts) {
      this.mqtt = opts.mqtt;
      this.broker = opts.broker || DEFAULT_BROKER;
      this.code = opts.code;
      this.me = opts.me;
      this.on = opts.on;
      this.client = null;
      this.hb = null;
      this.closed = false;
    }

    async connect() {
      this.key = await deriveKey(this.code);
      this.base = 'edgebuds/v1/' + (await topicOf(this.code));
      this.presTopic = this.base + '/p/' + this.me.id;
      const c = this.client = this.mqtt.connect(this.broker, {
        clientId: 'eb_' + this.me.id.slice(0, 10) + '_' + Math.random().toString(36).slice(2, 8),
        clean: true,
        keepalive: 30,
        reconnectPeriod: 3000,
        connectTimeout: 15000,
        will: { topic: this.presTopic, payload: '', retain: true, qos: 1 }
      });
      c.on('connect', () => {
        c.subscribe([this.base + '/p/+', this.base + '/e', this.base + '/m/' + this.me.id + '/+', this.base + '/h/+', this.base + '/c/+'], { qos: 1 }, (err) => {
          if (err) { this.on.status('bad', err.message); return; }
          this.on.status('ok');
          this.announce();
        });
      });
      c.on('reconnect', () => this.on.status('retry'));
      c.on('offline', () => this.on.status('bad'));
      c.on('error', (e) => this.on.status('bad', e && e.message));
      c.on('message', (topic, payload) => { this._receive(topic, payload).catch(() => {}); });
      this.hb = setInterval(() => this.announce(), 25000);
    }

    async seal(obj) {
      const iv = root.crypto.getRandomValues(new Uint8Array(12));
      const ct = new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv }, this.key, enc.encode(JSON.stringify(obj))));
      const out = new Uint8Array(12 + ct.length);
      out.set(iv); out.set(ct, 12);
      return b64(out);
    }

    async open(str) {
      if (!str) return null;
      try {
        const u = unb64(str);
        const pt = await subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, this.key, u.slice(12));
        return JSON.parse(dec.decode(pt));
      } catch (e) { return null; }
    }

    async announce() {
      if (!this.client || !this.client.connected || this.closed) return;
      const body = await this.seal(Object.assign({}, this.me.extra || {}, { id: this.me.id, name: this.me.name, animal: this.me.animal, status: this.me.status, ts: Date.now() }));
      this.client.publish(this.presTopic, body, { retain: true, qos: 1 });
      // 명함: 꺼져도 남아요 (마지막 접속 시각 · 점수 · 프로필)
      this.client.publish(this.base + '/c/' + this.me.id, body, { retain: true, qos: 1 });
    }

    async emit(ev) {
      if (!this.client || !this.client.connected) return false;
      const body = await this.seal(Object.assign({}, ev, { from: this.me.id, ts: Date.now() }));
      this.client.publish(this.base + '/e', body, { qos: 1 });
      return true;
    }

    async _receive(topic, payload) {
      const s = payload ? payload.toString() : '';
      const pfx = this.base + '/p/';
      if (topic.startsWith(pfx)) {
        const id = topic.slice(pfx.length);
        if (id === this.me.id) return;
        if (!s) { this.on.leave(id); return; }
        const p = await this.open(s);
        if (!p || p.id !== id || typeof p.ts !== 'number') return;
        if (Date.now() - p.ts > STALE_MS) return; // 비정상 종료로 남은 오래된 기록
        this.on.presence(p);
        return;
      }
      const cpfx = this.base + '/c/';
      if (topic.startsWith(cpfx)) {
        if (!s) return;
        const id = topic.slice(cpfx.length);
        if (id === this.me.id) return;
        const p = await this.open(s);
        if (p && p.id === id && typeof p.ts === 'number' && this.on.card) this.on.card(p);
        return;
      }
      // 채팅 보관함: 각자 최근 채팅을 남겨 둬서, 같이 온라인이 아니어도 나중에 받아요
      const hpfx = this.base + '/h/';
      if (topic.startsWith(hpfx)) {
        if (!s) return;
        const fromId = topic.slice(hpfx.length);
        const h = await this.open(s);
        if (h && h.from === fromId && Array.isArray(h.items) && this.on.hist) this.on.hist(h.items, fromId, h);
        return;
      }
      // 부재중 쪽지함: 받으면 바로 비워요
      const mpfx = this.base + '/m/' + this.me.id + '/';
      if (topic.startsWith(mpfx)) {
        if (!s) return;
        const fromId = topic.slice(mpfx.length);
        const m = await this.open(s);
        if (this.client && this.client.connected) this.client.publish(topic, '', { retain: true, qos: 1 });
        if (m && m.from === fromId && this.on.mail) this.on.mail(m);
        return;
      }
      const ev = await this.open(s);
      if (!ev || ev.from === this.me.id) return;
      this.on.event(ev);
    }

    async saveHist(items, extra) {
      if (!this.client || !this.client.connected) return false;
      const body = await this.seal(Object.assign({}, extra || {}, { from: this.me.id, ts: Date.now(), items }));
      this.client.publish(this.base + '/h/' + this.me.id, body, { retain: true, qos: 1 });
      return true;
    }

    async sendMail(toId, obj) {
      if (!this.client || !this.client.connected) return false;
      const body = await this.seal(Object.assign({}, obj, { from: this.me.id, ts: Date.now() }));
      this.client.publish(this.base + '/m/' + toId + '/' + this.me.id, body, { retain: true, qos: 1 });
      return true;
    }

    leave() {
      this.closed = true;
      clearInterval(this.hb);
      const c = this.client;
      if (!c) return Promise.resolve();
      return new Promise((resolve) => {
        const done = () => { c.end(true); resolve(); };
        if (c.connected) c.publish(this.presTopic, '', { retain: true, qos: 1 }, done);
        else done();
        setTimeout(done, 1500);
      });
    }
  }

  root.EB_NET = { Room, newCode, normCode, fmtCode, newId, STALE_MS, DEFAULT_BROKER };
})(typeof window !== 'undefined' ? window : globalThis);
