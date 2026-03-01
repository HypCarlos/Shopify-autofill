const fs = require('fs');
const zlib = require('zlib');

function createPNG(size, r, g, b) {
  // Create a simple solid-color PNG
  const width = size;
  const height = size;

  // Raw pixel data with filter byte
  const rawData = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y++) {
    rawData[y * (width * 3 + 1)] = 0; // filter: none
    for (let x = 0; x < width; x++) {
      const offset = y * (width * 3 + 1) + 1 + x * 3;
      // Simple rounded rect with checkmark
      const cx = width / 2, cy = height / 2;
      const margin = size * 0.05;
      const cornerR = size * 0.2;

      // Check if inside rounded rect
      let inside = false;
      if (x >= margin && x < width - margin && y >= margin && y < height - margin) {
        inside = true;
        // Check corners
        if (x < margin + cornerR && y < margin + cornerR) {
          inside = Math.hypot(x - margin - cornerR, y - margin - cornerR) <= cornerR;
        } else if (x >= width - margin - cornerR && y < margin + cornerR) {
          inside = Math.hypot(x - (width - margin - cornerR), y - margin - cornerR) <= cornerR;
        } else if (x < margin + cornerR && y >= height - margin - cornerR) {
          inside = Math.hypot(x - margin - cornerR, y - (height - margin - cornerR)) <= cornerR;
        } else if (x >= width - margin - cornerR && y >= height - margin - cornerR) {
          inside = Math.hypot(x - (width - margin - cornerR), y - (height - margin - cornerR)) <= cornerR;
        }
      }

      // Draw checkmark (thick line)
      let isCheck = false;
      const t = size * 0.08; // thickness
      // Line from (0.25, 0.52) to (0.42, 0.7)
      const ax1 = 0.25 * size, ay1 = 0.52 * size;
      const ax2 = 0.42 * size, ay2 = 0.7 * size;
      // Line from (0.42, 0.7) to (0.75, 0.3)
      const bx1 = 0.42 * size, by1 = 0.7 * size;
      const bx2 = 0.75 * size, by2 = 0.3 * size;

      function distToLine(px, py, x1, y1, x2, y2) {
        const dx = x2 - x1, dy = y2 - y1;
        const len2 = dx * dx + dy * dy;
        let t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
        const projX = x1 + t * dx, projY = y1 + t * dy;
        return Math.hypot(px - projX, py - projY);
      }

      if (distToLine(x, y, ax1, ay1, ax2, ay2) < t || distToLine(x, y, bx1, by1, bx2, by2) < t) {
        isCheck = true;
      }

      if (isCheck && inside) {
        rawData[offset] = 255;
        rawData[offset + 1] = 255;
        rawData[offset + 2] = 255;
      } else if (inside) {
        rawData[offset] = r;
        rawData[offset + 1] = g;
        rawData[offset + 2] = b;
      } else {
        rawData[offset] = 0;
        rawData[offset + 1] = 0;
        rawData[offset + 2] = 0;
      }
    }
  }

  const deflated = zlib.deflateSync(rawData);

  // PNG file structure
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  function chunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const typeB = Buffer.from(type);
    const crcData = Buffer.concat([typeB, data]);
    const crc = Buffer.alloc(4);
    crc.writeInt32BE(crc32(crcData));
    return Buffer.concat([len, typeB, data, crc]);
  }

  // CRC32
  function crc32(buf) {
    let c = 0xFFFFFFFF;
    const table = [];
    for (let n = 0; n < 256; n++) {
      let cval = n;
      for (let k = 0; k < 8; k++) {
        cval = (cval & 1) ? (0xEDB88320 ^ (cval >>> 1)) : (cval >>> 1);
      }
      table[n] = cval;
    }
    for (let i = 0; i < buf.length; i++) {
      c = table[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
    }
    return (c ^ 0xFFFFFFFF);
  }

  // IHDR
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type: RGB
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const png = Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflated),
    chunk('IEND', Buffer.alloc(0)),
  ]);

  return png;
}

// Purple color: #6c5ce7
[16, 48, 128].forEach(size => {
  const png = createPNG(size, 108, 92, 231);
  fs.writeFileSync(`icon${size}.png`, png);
  console.log(`Created icon${size}.png`);
});
