export function createNet() {
  const handlers = new Map();
  let ws = null;
  let queue = [];
  const on = (t, fn) => handlers.set(t, fn);
  function send(o) {
    const s = JSON.stringify(o);
    if (ws && ws.readyState === 1) ws.send(s);
    else queue.push(s);
  }
  function connect() {
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    ws = new WebSocket(`${proto}://${location.host}/ws`);
    ws.onopen = () => {
      for (const s of queue) ws.send(s);
      queue = [];
      handlers.get('open')?.();
    };
    ws.onmessage = (e) => {
      let m;
      try { m = JSON.parse(e.data); } catch { return; }
      handlers.get(m.t)?.(m);
    };
    ws.onclose = () => {
      handlers.get('close')?.();
      setTimeout(connect, 1200);
    };
  }
  connect();
  return { send, on };
}
