const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

for (const filename of ['qrcode.js', 'qrcode.min.js']) {
  test(`${filename}: capacity uses the encoded byte length`, () => {
    const source = fs.readFileSync(path.join(__dirname, '..', filename), 'utf8');
    const context = {
      document: { documentElement: { tagName: 'svg' } },
      navigator: { userAgent: '' },
    };
    vm.runInNewContext(source, context, { filename });

    const qr = new context.QRCode({}, { useSVG: true });
    qr._oDrawing.draw = function () {};
    assert.doesNotThrow(() => qr.makeCode('A'.repeat(1273)));
    assert.doesNotThrow(() => qr.makeCode('%'.repeat(1273)));
    assert.doesNotThrow(() => qr.makeCode('\u00e9'.repeat(635)));
    assert.throws(() => qr.makeCode('A'.repeat(1274)), {
      name: 'Error',
      message: 'Too long data',
    });
  });
}
