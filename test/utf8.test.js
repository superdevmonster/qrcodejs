const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

for (const filename of ['qrcode.js', 'qrcode.min.js']) {
  const source = fs.readFileSync(path.join(__dirname, '..', filename), 'utf8');
  const context = {
    document: { documentElement: { tagName: 'svg' } },
    navigator: { userAgent: '' },
  };
  vm.runInNewContext(source, context, { filename });

  function encodedBytes(text) {
    const qr = new context.QRCode({}, { useSVG: true });
    qr._oDrawing.draw = function () {};
    qr.makeCode(text);
    return Array.from(qr._oQRCode.dataList[0].parsedData);
  }

  test(`${filename}: ASCII remains a single byte without a BOM`, () => {
    assert.deepEqual(encodedBytes('A'), [0x41]);
  });

  test(`${filename}: U+0080 uses the first two-byte UTF-8 sequence`, () => {
    assert.deepEqual(encodedBytes('\u0080'), [0xef, 0xbb, 0xbf, 0xc2, 0x80]);
  });

  test(`${filename}: U+0800 uses the first three-byte UTF-8 sequence`, () => {
    assert.deepEqual(encodedBytes('\u0800'), [0xef, 0xbb, 0xbf, 0xe0, 0xa0, 0x80]);
  });

  test(`${filename}: a surrogate pair becomes one four-byte UTF-8 sequence`, () => {
    assert.deepEqual(encodedBytes('😀'), [0xef, 0xbb, 0xbf, 0xf0, 0x9f, 0x98, 0x80]);
  });

  test(`${filename}: mixed ASCII and Unicode retain their byte order`, () => {
    assert.deepEqual(encodedBytes('A😀é'), [
      0xef, 0xbb, 0xbf, 0x41, 0xf0, 0x9f, 0x98, 0x80, 0xc3, 0xa9,
    ]);
  });
}
