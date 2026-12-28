// Practice puzzle: SHA-256 digests starting with 12 zero bits. Nothing leaves the device.
const seed = crypto.getRandomValues(new Uint8Array(16));
let nonce = 0;
async function loop() {
  for (;;) {
    const jobs = [];
    for (let i = 0; i < 512; i++) {
      const data = new Uint8Array(20);
      data.set(seed);
      new DataView(data.buffer).setUint32(16, nonce++);
      jobs.push(crypto.subtle.digest('SHA-256', data));
    }
    let found = 0;
    for (const buf of await Promise.all(jobs)) {
      const h = new Uint8Array(buf);
      if (h[0] === 0 && h[1] < 16) found++;
    }
    postMessage({ tries: 512, found });
  }
}
loop();
