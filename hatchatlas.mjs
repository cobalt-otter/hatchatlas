#!/usr/bin/env node
/*!
MIT License

Copyright (c) 2026 cobalt-otter

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

# HatchAtlas notices

The project code, sample scenes, logo and UI artwork are original and distributed under the repository MIT license.

The following libraries are included in compiled downloads. The browser and library use fflate to package drawing files. The Node command also uses pngjs to read and write PNGs.

## fflate@0.8.4

MIT License

Copyright (c) 2026 Arjun Barrett

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## pngjs@7.0.0

pngjs original work Copyright (c) 2015 Luke Page & Original Contributors
pngjs derived work Copyright (c) 2012 Kuba Niegowski

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

TypeScript, esbuild, Playwright and type definitions are used for development. Node.js, browser installations and physical printer software are not included.
*/
import { createRequire as nodeRequireForPNG } from 'node:module'; const require = nodeRequireForPNG(import.meta.url);
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __require = /* @__PURE__ */ ((x2) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x2, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x2)(function(x2) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x2 + '" is not supported');
});
var __commonJS = (cb, mod) => function __require2() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/pngjs/lib/chunkstream.js
var require_chunkstream = __commonJS({
  "node_modules/pngjs/lib/chunkstream.js"(exports, module) {
    "use strict";
    var util = __require("util");
    var Stream = __require("stream");
    var ChunkStream = module.exports = function() {
      Stream.call(this);
      this._buffers = [];
      this._buffered = 0;
      this._reads = [];
      this._paused = false;
      this._encoding = "utf8";
      this.writable = true;
    };
    util.inherits(ChunkStream, Stream);
    ChunkStream.prototype.read = function(length, callback) {
      this._reads.push({
        length: Math.abs(length),
        // if length < 0 then at most this length
        allowLess: length < 0,
        func: callback
      });
      process.nextTick(
        function() {
          this._process();
          if (this._paused && this._reads && this._reads.length > 0) {
            this._paused = false;
            this.emit("drain");
          }
        }.bind(this)
      );
    };
    ChunkStream.prototype.write = function(data, encoding) {
      if (!this.writable) {
        this.emit("error", new Error("Stream not writable"));
        return false;
      }
      let dataBuffer;
      if (Buffer.isBuffer(data)) {
        dataBuffer = data;
      } else {
        dataBuffer = Buffer.from(data, encoding || this._encoding);
      }
      this._buffers.push(dataBuffer);
      this._buffered += dataBuffer.length;
      this._process();
      if (this._reads && this._reads.length === 0) {
        this._paused = true;
      }
      return this.writable && !this._paused;
    };
    ChunkStream.prototype.end = function(data, encoding) {
      if (data) {
        this.write(data, encoding);
      }
      this.writable = false;
      if (!this._buffers) {
        return;
      }
      if (this._buffers.length === 0) {
        this._end();
      } else {
        this._buffers.push(null);
        this._process();
      }
    };
    ChunkStream.prototype.destroySoon = ChunkStream.prototype.end;
    ChunkStream.prototype._end = function() {
      if (this._reads.length > 0) {
        this.emit("error", new Error("Unexpected end of input"));
      }
      this.destroy();
    };
    ChunkStream.prototype.destroy = function() {
      if (!this._buffers) {
        return;
      }
      this.writable = false;
      this._reads = null;
      this._buffers = null;
      this.emit("close");
    };
    ChunkStream.prototype._processReadAllowingLess = function(read2) {
      this._reads.shift();
      let smallerBuf = this._buffers[0];
      if (smallerBuf.length > read2.length) {
        this._buffered -= read2.length;
        this._buffers[0] = smallerBuf.slice(read2.length);
        read2.func.call(this, smallerBuf.slice(0, read2.length));
      } else {
        this._buffered -= smallerBuf.length;
        this._buffers.shift();
        read2.func.call(this, smallerBuf);
      }
    };
    ChunkStream.prototype._processRead = function(read2) {
      this._reads.shift();
      let pos = 0;
      let count = 0;
      let data = Buffer.alloc(read2.length);
      while (pos < read2.length) {
        let buf = this._buffers[count++];
        let len = Math.min(buf.length, read2.length - pos);
        buf.copy(data, pos, 0, len);
        pos += len;
        if (len !== buf.length) {
          this._buffers[--count] = buf.slice(len);
        }
      }
      if (count > 0) {
        this._buffers.splice(0, count);
      }
      this._buffered -= read2.length;
      read2.func.call(this, data);
    };
    ChunkStream.prototype._process = function() {
      try {
        while (this._buffered > 0 && this._reads && this._reads.length > 0) {
          let read2 = this._reads[0];
          if (read2.allowLess) {
            this._processReadAllowingLess(read2);
          } else if (this._buffered >= read2.length) {
            this._processRead(read2);
          } else {
            break;
          }
        }
        if (this._buffers && !this.writable) {
          this._end();
        }
      } catch (ex) {
        this.emit("error", ex);
      }
    };
  }
});

// node_modules/pngjs/lib/interlace.js
var require_interlace = __commonJS({
  "node_modules/pngjs/lib/interlace.js"(exports) {
    "use strict";
    var imagePasses = [
      {
        // pass 1 - 1px
        x: [0],
        y: [0]
      },
      {
        // pass 2 - 1px
        x: [4],
        y: [0]
      },
      {
        // pass 3 - 2px
        x: [0, 4],
        y: [4]
      },
      {
        // pass 4 - 4px
        x: [2, 6],
        y: [0, 4]
      },
      {
        // pass 5 - 8px
        x: [0, 2, 4, 6],
        y: [2, 6]
      },
      {
        // pass 6 - 16px
        x: [1, 3, 5, 7],
        y: [0, 2, 4, 6]
      },
      {
        // pass 7 - 32px
        x: [0, 1, 2, 3, 4, 5, 6, 7],
        y: [1, 3, 5, 7]
      }
    ];
    exports.getImagePasses = function(width, height) {
      let images = [];
      let xLeftOver = width % 8;
      let yLeftOver = height % 8;
      let xRepeats = (width - xLeftOver) / 8;
      let yRepeats = (height - yLeftOver) / 8;
      for (let i2 = 0; i2 < imagePasses.length; i2++) {
        let pass = imagePasses[i2];
        let passWidth = xRepeats * pass.x.length;
        let passHeight = yRepeats * pass.y.length;
        for (let j = 0; j < pass.x.length; j++) {
          if (pass.x[j] < xLeftOver) {
            passWidth++;
          } else {
            break;
          }
        }
        for (let j = 0; j < pass.y.length; j++) {
          if (pass.y[j] < yLeftOver) {
            passHeight++;
          } else {
            break;
          }
        }
        if (passWidth > 0 && passHeight > 0) {
          images.push({ width: passWidth, height: passHeight, index: i2 });
        }
      }
      return images;
    };
    exports.getInterlaceIterator = function(width) {
      return function(x2, y, pass) {
        let outerXLeftOver = x2 % imagePasses[pass].x.length;
        let outerX = (x2 - outerXLeftOver) / imagePasses[pass].x.length * 8 + imagePasses[pass].x[outerXLeftOver];
        let outerYLeftOver = y % imagePasses[pass].y.length;
        let outerY = (y - outerYLeftOver) / imagePasses[pass].y.length * 8 + imagePasses[pass].y[outerYLeftOver];
        return outerX * 4 + outerY * width * 4;
      };
    };
  }
});

// node_modules/pngjs/lib/paeth-predictor.js
var require_paeth_predictor = __commonJS({
  "node_modules/pngjs/lib/paeth-predictor.js"(exports, module) {
    "use strict";
    module.exports = function paethPredictor(left, above, upLeft) {
      let paeth = left + above - upLeft;
      let pLeft = Math.abs(paeth - left);
      let pAbove = Math.abs(paeth - above);
      let pUpLeft = Math.abs(paeth - upLeft);
      if (pLeft <= pAbove && pLeft <= pUpLeft) {
        return left;
      }
      if (pAbove <= pUpLeft) {
        return above;
      }
      return upLeft;
    };
  }
});

// node_modules/pngjs/lib/filter-parse.js
var require_filter_parse = __commonJS({
  "node_modules/pngjs/lib/filter-parse.js"(exports, module) {
    "use strict";
    var interlaceUtils = require_interlace();
    var paethPredictor = require_paeth_predictor();
    function getByteWidth(width, bpp, depth) {
      let byteWidth = width * bpp;
      if (depth !== 8) {
        byteWidth = Math.ceil(byteWidth / (8 / depth));
      }
      return byteWidth;
    }
    var Filter = module.exports = function(bitmapInfo, dependencies) {
      let width = bitmapInfo.width;
      let height = bitmapInfo.height;
      let interlace = bitmapInfo.interlace;
      let bpp = bitmapInfo.bpp;
      let depth = bitmapInfo.depth;
      this.read = dependencies.read;
      this.write = dependencies.write;
      this.complete = dependencies.complete;
      this._imageIndex = 0;
      this._images = [];
      if (interlace) {
        let passes = interlaceUtils.getImagePasses(width, height);
        for (let i2 = 0; i2 < passes.length; i2++) {
          this._images.push({
            byteWidth: getByteWidth(passes[i2].width, bpp, depth),
            height: passes[i2].height,
            lineIndex: 0
          });
        }
      } else {
        this._images.push({
          byteWidth: getByteWidth(width, bpp, depth),
          height,
          lineIndex: 0
        });
      }
      if (depth === 8) {
        this._xComparison = bpp;
      } else if (depth === 16) {
        this._xComparison = bpp * 2;
      } else {
        this._xComparison = 1;
      }
    };
    Filter.prototype.start = function() {
      this.read(
        this._images[this._imageIndex].byteWidth + 1,
        this._reverseFilterLine.bind(this)
      );
    };
    Filter.prototype._unFilterType1 = function(rawData, unfilteredLine, byteWidth) {
      let xComparison = this._xComparison;
      let xBiggerThan = xComparison - 1;
      for (let x2 = 0; x2 < byteWidth; x2++) {
        let rawByte = rawData[1 + x2];
        let f1Left = x2 > xBiggerThan ? unfilteredLine[x2 - xComparison] : 0;
        unfilteredLine[x2] = rawByte + f1Left;
      }
    };
    Filter.prototype._unFilterType2 = function(rawData, unfilteredLine, byteWidth) {
      let lastLine = this._lastLine;
      for (let x2 = 0; x2 < byteWidth; x2++) {
        let rawByte = rawData[1 + x2];
        let f2Up = lastLine ? lastLine[x2] : 0;
        unfilteredLine[x2] = rawByte + f2Up;
      }
    };
    Filter.prototype._unFilterType3 = function(rawData, unfilteredLine, byteWidth) {
      let xComparison = this._xComparison;
      let xBiggerThan = xComparison - 1;
      let lastLine = this._lastLine;
      for (let x2 = 0; x2 < byteWidth; x2++) {
        let rawByte = rawData[1 + x2];
        let f3Up = lastLine ? lastLine[x2] : 0;
        let f3Left = x2 > xBiggerThan ? unfilteredLine[x2 - xComparison] : 0;
        let f3Add = Math.floor((f3Left + f3Up) / 2);
        unfilteredLine[x2] = rawByte + f3Add;
      }
    };
    Filter.prototype._unFilterType4 = function(rawData, unfilteredLine, byteWidth) {
      let xComparison = this._xComparison;
      let xBiggerThan = xComparison - 1;
      let lastLine = this._lastLine;
      for (let x2 = 0; x2 < byteWidth; x2++) {
        let rawByte = rawData[1 + x2];
        let f4Up = lastLine ? lastLine[x2] : 0;
        let f4Left = x2 > xBiggerThan ? unfilteredLine[x2 - xComparison] : 0;
        let f4UpLeft = x2 > xBiggerThan && lastLine ? lastLine[x2 - xComparison] : 0;
        let f4Add = paethPredictor(f4Left, f4Up, f4UpLeft);
        unfilteredLine[x2] = rawByte + f4Add;
      }
    };
    Filter.prototype._reverseFilterLine = function(rawData) {
      let filter = rawData[0];
      let unfilteredLine;
      let currentImage = this._images[this._imageIndex];
      let byteWidth = currentImage.byteWidth;
      if (filter === 0) {
        unfilteredLine = rawData.slice(1, byteWidth + 1);
      } else {
        unfilteredLine = Buffer.alloc(byteWidth);
        switch (filter) {
          case 1:
            this._unFilterType1(rawData, unfilteredLine, byteWidth);
            break;
          case 2:
            this._unFilterType2(rawData, unfilteredLine, byteWidth);
            break;
          case 3:
            this._unFilterType3(rawData, unfilteredLine, byteWidth);
            break;
          case 4:
            this._unFilterType4(rawData, unfilteredLine, byteWidth);
            break;
          default:
            throw new Error("Unrecognised filter type - " + filter);
        }
      }
      this.write(unfilteredLine);
      currentImage.lineIndex++;
      if (currentImage.lineIndex >= currentImage.height) {
        this._lastLine = null;
        this._imageIndex++;
        currentImage = this._images[this._imageIndex];
      } else {
        this._lastLine = unfilteredLine;
      }
      if (currentImage) {
        this.read(currentImage.byteWidth + 1, this._reverseFilterLine.bind(this));
      } else {
        this._lastLine = null;
        this.complete();
      }
    };
  }
});

// node_modules/pngjs/lib/filter-parse-async.js
var require_filter_parse_async = __commonJS({
  "node_modules/pngjs/lib/filter-parse-async.js"(exports, module) {
    "use strict";
    var util = __require("util");
    var ChunkStream = require_chunkstream();
    var Filter = require_filter_parse();
    var FilterAsync = module.exports = function(bitmapInfo) {
      ChunkStream.call(this);
      let buffers = [];
      let that = this;
      this._filter = new Filter(bitmapInfo, {
        read: this.read.bind(this),
        write: function(buffer) {
          buffers.push(buffer);
        },
        complete: function() {
          that.emit("complete", Buffer.concat(buffers));
        }
      });
      this._filter.start();
    };
    util.inherits(FilterAsync, ChunkStream);
  }
});

// node_modules/pngjs/lib/constants.js
var require_constants = __commonJS({
  "node_modules/pngjs/lib/constants.js"(exports, module) {
    "use strict";
    module.exports = {
      PNG_SIGNATURE: [137, 80, 78, 71, 13, 10, 26, 10],
      TYPE_IHDR: 1229472850,
      TYPE_IEND: 1229278788,
      TYPE_IDAT: 1229209940,
      TYPE_PLTE: 1347179589,
      TYPE_tRNS: 1951551059,
      // eslint-disable-line camelcase
      TYPE_gAMA: 1732332865,
      // eslint-disable-line camelcase
      // color-type bits
      COLORTYPE_GRAYSCALE: 0,
      COLORTYPE_PALETTE: 1,
      COLORTYPE_COLOR: 2,
      COLORTYPE_ALPHA: 4,
      // e.g. grayscale and alpha
      // color-type combinations
      COLORTYPE_PALETTE_COLOR: 3,
      COLORTYPE_COLOR_ALPHA: 6,
      COLORTYPE_TO_BPP_MAP: {
        0: 1,
        2: 3,
        3: 1,
        4: 2,
        6: 4
      },
      GAMMA_DIVISION: 1e5
    };
  }
});

// node_modules/pngjs/lib/crc.js
var require_crc = __commonJS({
  "node_modules/pngjs/lib/crc.js"(exports, module) {
    "use strict";
    var crcTable = [];
    (function() {
      for (let i2 = 0; i2 < 256; i2++) {
        let currentCrc = i2;
        for (let j = 0; j < 8; j++) {
          if (currentCrc & 1) {
            currentCrc = 3988292384 ^ currentCrc >>> 1;
          } else {
            currentCrc = currentCrc >>> 1;
          }
        }
        crcTable[i2] = currentCrc;
      }
    })();
    var CrcCalculator = module.exports = function() {
      this._crc = -1;
    };
    CrcCalculator.prototype.write = function(data) {
      for (let i2 = 0; i2 < data.length; i2++) {
        this._crc = crcTable[(this._crc ^ data[i2]) & 255] ^ this._crc >>> 8;
      }
      return true;
    };
    CrcCalculator.prototype.crc32 = function() {
      return this._crc ^ -1;
    };
    CrcCalculator.crc32 = function(buf) {
      let crc2 = -1;
      for (let i2 = 0; i2 < buf.length; i2++) {
        crc2 = crcTable[(crc2 ^ buf[i2]) & 255] ^ crc2 >>> 8;
      }
      return crc2 ^ -1;
    };
  }
});

// node_modules/pngjs/lib/parser.js
var require_parser = __commonJS({
  "node_modules/pngjs/lib/parser.js"(exports, module) {
    "use strict";
    var constants2 = require_constants();
    var CrcCalculator = require_crc();
    var Parser = module.exports = function(options2, dependencies) {
      this._options = options2;
      options2.checkCRC = options2.checkCRC !== false;
      this._hasIHDR = false;
      this._hasIEND = false;
      this._emittedHeadersFinished = false;
      this._palette = [];
      this._colorType = 0;
      this._chunks = {};
      this._chunks[constants2.TYPE_IHDR] = this._handleIHDR.bind(this);
      this._chunks[constants2.TYPE_IEND] = this._handleIEND.bind(this);
      this._chunks[constants2.TYPE_IDAT] = this._handleIDAT.bind(this);
      this._chunks[constants2.TYPE_PLTE] = this._handlePLTE.bind(this);
      this._chunks[constants2.TYPE_tRNS] = this._handleTRNS.bind(this);
      this._chunks[constants2.TYPE_gAMA] = this._handleGAMA.bind(this);
      this.read = dependencies.read;
      this.error = dependencies.error;
      this.metadata = dependencies.metadata;
      this.gamma = dependencies.gamma;
      this.transColor = dependencies.transColor;
      this.palette = dependencies.palette;
      this.parsed = dependencies.parsed;
      this.inflateData = dependencies.inflateData;
      this.finished = dependencies.finished;
      this.simpleTransparency = dependencies.simpleTransparency;
      this.headersFinished = dependencies.headersFinished || function() {
      };
    };
    Parser.prototype.start = function() {
      this.read(constants2.PNG_SIGNATURE.length, this._parseSignature.bind(this));
    };
    Parser.prototype._parseSignature = function(data) {
      let signature = constants2.PNG_SIGNATURE;
      for (let i2 = 0; i2 < signature.length; i2++) {
        if (data[i2] !== signature[i2]) {
          this.error(new Error("Invalid file signature"));
          return;
        }
      }
      this.read(8, this._parseChunkBegin.bind(this));
    };
    Parser.prototype._parseChunkBegin = function(data) {
      let length = data.readUInt32BE(0);
      let type = data.readUInt32BE(4);
      let name = "";
      for (let i2 = 4; i2 < 8; i2++) {
        name += String.fromCharCode(data[i2]);
      }
      let ancillary = Boolean(data[4] & 32);
      if (!this._hasIHDR && type !== constants2.TYPE_IHDR) {
        this.error(new Error("Expected IHDR on beggining"));
        return;
      }
      this._crc = new CrcCalculator();
      this._crc.write(Buffer.from(name));
      if (this._chunks[type]) {
        return this._chunks[type](length);
      }
      if (!ancillary) {
        this.error(new Error("Unsupported critical chunk type " + name));
        return;
      }
      this.read(length + 4, this._skipChunk.bind(this));
    };
    Parser.prototype._skipChunk = function() {
      this.read(8, this._parseChunkBegin.bind(this));
    };
    Parser.prototype._handleChunkEnd = function() {
      this.read(4, this._parseChunkEnd.bind(this));
    };
    Parser.prototype._parseChunkEnd = function(data) {
      let fileCrc = data.readInt32BE(0);
      let calcCrc = this._crc.crc32();
      if (this._options.checkCRC && calcCrc !== fileCrc) {
        this.error(new Error("Crc error - " + fileCrc + " - " + calcCrc));
        return;
      }
      if (!this._hasIEND) {
        this.read(8, this._parseChunkBegin.bind(this));
      }
    };
    Parser.prototype._handleIHDR = function(length) {
      this.read(length, this._parseIHDR.bind(this));
    };
    Parser.prototype._parseIHDR = function(data) {
      this._crc.write(data);
      let width = data.readUInt32BE(0);
      let height = data.readUInt32BE(4);
      let depth = data[8];
      let colorType = data[9];
      let compr = data[10];
      let filter = data[11];
      let interlace = data[12];
      if (depth !== 8 && depth !== 4 && depth !== 2 && depth !== 1 && depth !== 16) {
        this.error(new Error("Unsupported bit depth " + depth));
        return;
      }
      if (!(colorType in constants2.COLORTYPE_TO_BPP_MAP)) {
        this.error(new Error("Unsupported color type"));
        return;
      }
      if (compr !== 0) {
        this.error(new Error("Unsupported compression method"));
        return;
      }
      if (filter !== 0) {
        this.error(new Error("Unsupported filter method"));
        return;
      }
      if (interlace !== 0 && interlace !== 1) {
        this.error(new Error("Unsupported interlace method"));
        return;
      }
      this._colorType = colorType;
      let bpp = constants2.COLORTYPE_TO_BPP_MAP[this._colorType];
      this._hasIHDR = true;
      this.metadata({
        width,
        height,
        depth,
        interlace: Boolean(interlace),
        palette: Boolean(colorType & constants2.COLORTYPE_PALETTE),
        color: Boolean(colorType & constants2.COLORTYPE_COLOR),
        alpha: Boolean(colorType & constants2.COLORTYPE_ALPHA),
        bpp,
        colorType
      });
      this._handleChunkEnd();
    };
    Parser.prototype._handlePLTE = function(length) {
      this.read(length, this._parsePLTE.bind(this));
    };
    Parser.prototype._parsePLTE = function(data) {
      this._crc.write(data);
      let entries = Math.floor(data.length / 3);
      for (let i2 = 0; i2 < entries; i2++) {
        this._palette.push([data[i2 * 3], data[i2 * 3 + 1], data[i2 * 3 + 2], 255]);
      }
      this.palette(this._palette);
      this._handleChunkEnd();
    };
    Parser.prototype._handleTRNS = function(length) {
      this.simpleTransparency();
      this.read(length, this._parseTRNS.bind(this));
    };
    Parser.prototype._parseTRNS = function(data) {
      this._crc.write(data);
      if (this._colorType === constants2.COLORTYPE_PALETTE_COLOR) {
        if (this._palette.length === 0) {
          this.error(new Error("Transparency chunk must be after palette"));
          return;
        }
        if (data.length > this._palette.length) {
          this.error(new Error("More transparent colors than palette size"));
          return;
        }
        for (let i2 = 0; i2 < data.length; i2++) {
          this._palette[i2][3] = data[i2];
        }
        this.palette(this._palette);
      }
      if (this._colorType === constants2.COLORTYPE_GRAYSCALE) {
        this.transColor([data.readUInt16BE(0)]);
      }
      if (this._colorType === constants2.COLORTYPE_COLOR) {
        this.transColor([
          data.readUInt16BE(0),
          data.readUInt16BE(2),
          data.readUInt16BE(4)
        ]);
      }
      this._handleChunkEnd();
    };
    Parser.prototype._handleGAMA = function(length) {
      this.read(length, this._parseGAMA.bind(this));
    };
    Parser.prototype._parseGAMA = function(data) {
      this._crc.write(data);
      this.gamma(data.readUInt32BE(0) / constants2.GAMMA_DIVISION);
      this._handleChunkEnd();
    };
    Parser.prototype._handleIDAT = function(length) {
      if (!this._emittedHeadersFinished) {
        this._emittedHeadersFinished = true;
        this.headersFinished();
      }
      this.read(-length, this._parseIDAT.bind(this, length));
    };
    Parser.prototype._parseIDAT = function(length, data) {
      this._crc.write(data);
      if (this._colorType === constants2.COLORTYPE_PALETTE_COLOR && this._palette.length === 0) {
        throw new Error("Expected palette not found");
      }
      this.inflateData(data);
      let leftOverLength = length - data.length;
      if (leftOverLength > 0) {
        this._handleIDAT(leftOverLength);
      } else {
        this._handleChunkEnd();
      }
    };
    Parser.prototype._handleIEND = function(length) {
      this.read(length, this._parseIEND.bind(this));
    };
    Parser.prototype._parseIEND = function(data) {
      this._crc.write(data);
      this._hasIEND = true;
      this._handleChunkEnd();
      if (this.finished) {
        this.finished();
      }
    };
  }
});

// node_modules/pngjs/lib/bitmapper.js
var require_bitmapper = __commonJS({
  "node_modules/pngjs/lib/bitmapper.js"(exports) {
    "use strict";
    var interlaceUtils = require_interlace();
    var pixelBppMapper = [
      // 0 - dummy entry
      function() {
      },
      // 1 - L
      // 0: 0, 1: 0, 2: 0, 3: 0xff
      function(pxData, data, pxPos, rawPos) {
        if (rawPos === data.length) {
          throw new Error("Ran out of data");
        }
        let pixel = data[rawPos];
        pxData[pxPos] = pixel;
        pxData[pxPos + 1] = pixel;
        pxData[pxPos + 2] = pixel;
        pxData[pxPos + 3] = 255;
      },
      // 2 - LA
      // 0: 0, 1: 0, 2: 0, 3: 1
      function(pxData, data, pxPos, rawPos) {
        if (rawPos + 1 >= data.length) {
          throw new Error("Ran out of data");
        }
        let pixel = data[rawPos];
        pxData[pxPos] = pixel;
        pxData[pxPos + 1] = pixel;
        pxData[pxPos + 2] = pixel;
        pxData[pxPos + 3] = data[rawPos + 1];
      },
      // 3 - RGB
      // 0: 0, 1: 1, 2: 2, 3: 0xff
      function(pxData, data, pxPos, rawPos) {
        if (rawPos + 2 >= data.length) {
          throw new Error("Ran out of data");
        }
        pxData[pxPos] = data[rawPos];
        pxData[pxPos + 1] = data[rawPos + 1];
        pxData[pxPos + 2] = data[rawPos + 2];
        pxData[pxPos + 3] = 255;
      },
      // 4 - RGBA
      // 0: 0, 1: 1, 2: 2, 3: 3
      function(pxData, data, pxPos, rawPos) {
        if (rawPos + 3 >= data.length) {
          throw new Error("Ran out of data");
        }
        pxData[pxPos] = data[rawPos];
        pxData[pxPos + 1] = data[rawPos + 1];
        pxData[pxPos + 2] = data[rawPos + 2];
        pxData[pxPos + 3] = data[rawPos + 3];
      }
    ];
    var pixelBppCustomMapper = [
      // 0 - dummy entry
      function() {
      },
      // 1 - L
      // 0: 0, 1: 0, 2: 0, 3: 0xff
      function(pxData, pixelData, pxPos, maxBit) {
        let pixel = pixelData[0];
        pxData[pxPos] = pixel;
        pxData[pxPos + 1] = pixel;
        pxData[pxPos + 2] = pixel;
        pxData[pxPos + 3] = maxBit;
      },
      // 2 - LA
      // 0: 0, 1: 0, 2: 0, 3: 1
      function(pxData, pixelData, pxPos) {
        let pixel = pixelData[0];
        pxData[pxPos] = pixel;
        pxData[pxPos + 1] = pixel;
        pxData[pxPos + 2] = pixel;
        pxData[pxPos + 3] = pixelData[1];
      },
      // 3 - RGB
      // 0: 0, 1: 1, 2: 2, 3: 0xff
      function(pxData, pixelData, pxPos, maxBit) {
        pxData[pxPos] = pixelData[0];
        pxData[pxPos + 1] = pixelData[1];
        pxData[pxPos + 2] = pixelData[2];
        pxData[pxPos + 3] = maxBit;
      },
      // 4 - RGBA
      // 0: 0, 1: 1, 2: 2, 3: 3
      function(pxData, pixelData, pxPos) {
        pxData[pxPos] = pixelData[0];
        pxData[pxPos + 1] = pixelData[1];
        pxData[pxPos + 2] = pixelData[2];
        pxData[pxPos + 3] = pixelData[3];
      }
    ];
    function bitRetriever(data, depth) {
      let leftOver = [];
      let i2 = 0;
      function split() {
        if (i2 === data.length) {
          throw new Error("Ran out of data");
        }
        let byte = data[i2];
        i2++;
        let byte8, byte7, byte6, byte5, byte4, byte3, byte2, byte1;
        switch (depth) {
          default:
            throw new Error("unrecognised depth");
          case 16:
            byte2 = data[i2];
            i2++;
            leftOver.push((byte << 8) + byte2);
            break;
          case 4:
            byte2 = byte & 15;
            byte1 = byte >> 4;
            leftOver.push(byte1, byte2);
            break;
          case 2:
            byte4 = byte & 3;
            byte3 = byte >> 2 & 3;
            byte2 = byte >> 4 & 3;
            byte1 = byte >> 6 & 3;
            leftOver.push(byte1, byte2, byte3, byte4);
            break;
          case 1:
            byte8 = byte & 1;
            byte7 = byte >> 1 & 1;
            byte6 = byte >> 2 & 1;
            byte5 = byte >> 3 & 1;
            byte4 = byte >> 4 & 1;
            byte3 = byte >> 5 & 1;
            byte2 = byte >> 6 & 1;
            byte1 = byte >> 7 & 1;
            leftOver.push(byte1, byte2, byte3, byte4, byte5, byte6, byte7, byte8);
            break;
        }
      }
      return {
        get: function(count) {
          while (leftOver.length < count) {
            split();
          }
          let returner = leftOver.slice(0, count);
          leftOver = leftOver.slice(count);
          return returner;
        },
        resetAfterLine: function() {
          leftOver.length = 0;
        },
        end: function() {
          if (i2 !== data.length) {
            throw new Error("extra data found");
          }
        }
      };
    }
    function mapImage8Bit(image, pxData, getPxPos, bpp, data, rawPos) {
      let imageWidth = image.width;
      let imageHeight = image.height;
      let imagePass = image.index;
      for (let y = 0; y < imageHeight; y++) {
        for (let x2 = 0; x2 < imageWidth; x2++) {
          let pxPos = getPxPos(x2, y, imagePass);
          pixelBppMapper[bpp](pxData, data, pxPos, rawPos);
          rawPos += bpp;
        }
      }
      return rawPos;
    }
    function mapImageCustomBit(image, pxData, getPxPos, bpp, bits, maxBit) {
      let imageWidth = image.width;
      let imageHeight = image.height;
      let imagePass = image.index;
      for (let y = 0; y < imageHeight; y++) {
        for (let x2 = 0; x2 < imageWidth; x2++) {
          let pixelData = bits.get(bpp);
          let pxPos = getPxPos(x2, y, imagePass);
          pixelBppCustomMapper[bpp](pxData, pixelData, pxPos, maxBit);
        }
        bits.resetAfterLine();
      }
    }
    exports.dataToBitMap = function(data, bitmapInfo) {
      let width = bitmapInfo.width;
      let height = bitmapInfo.height;
      let depth = bitmapInfo.depth;
      let bpp = bitmapInfo.bpp;
      let interlace = bitmapInfo.interlace;
      let bits;
      if (depth !== 8) {
        bits = bitRetriever(data, depth);
      }
      let pxData;
      if (depth <= 8) {
        pxData = Buffer.alloc(width * height * 4);
      } else {
        pxData = new Uint16Array(width * height * 4);
      }
      let maxBit = Math.pow(2, depth) - 1;
      let rawPos = 0;
      let images;
      let getPxPos;
      if (interlace) {
        images = interlaceUtils.getImagePasses(width, height);
        getPxPos = interlaceUtils.getInterlaceIterator(width, height);
      } else {
        let nonInterlacedPxPos = 0;
        getPxPos = function() {
          let returner = nonInterlacedPxPos;
          nonInterlacedPxPos += 4;
          return returner;
        };
        images = [{ width, height }];
      }
      for (let imageIndex = 0; imageIndex < images.length; imageIndex++) {
        if (depth === 8) {
          rawPos = mapImage8Bit(
            images[imageIndex],
            pxData,
            getPxPos,
            bpp,
            data,
            rawPos
          );
        } else {
          mapImageCustomBit(
            images[imageIndex],
            pxData,
            getPxPos,
            bpp,
            bits,
            maxBit
          );
        }
      }
      if (depth === 8) {
        if (rawPos !== data.length) {
          throw new Error("extra data found");
        }
      } else {
        bits.end();
      }
      return pxData;
    };
  }
});

// node_modules/pngjs/lib/format-normaliser.js
var require_format_normaliser = __commonJS({
  "node_modules/pngjs/lib/format-normaliser.js"(exports, module) {
    "use strict";
    function dePalette(indata, outdata, width, height, palette) {
      let pxPos = 0;
      for (let y = 0; y < height; y++) {
        for (let x2 = 0; x2 < width; x2++) {
          let color2 = palette[indata[pxPos]];
          if (!color2) {
            throw new Error("index " + indata[pxPos] + " not in palette");
          }
          for (let i2 = 0; i2 < 4; i2++) {
            outdata[pxPos + i2] = color2[i2];
          }
          pxPos += 4;
        }
      }
    }
    function replaceTransparentColor(indata, outdata, width, height, transColor) {
      let pxPos = 0;
      for (let y = 0; y < height; y++) {
        for (let x2 = 0; x2 < width; x2++) {
          let makeTrans = false;
          if (transColor.length === 1) {
            if (transColor[0] === indata[pxPos]) {
              makeTrans = true;
            }
          } else if (transColor[0] === indata[pxPos] && transColor[1] === indata[pxPos + 1] && transColor[2] === indata[pxPos + 2]) {
            makeTrans = true;
          }
          if (makeTrans) {
            for (let i2 = 0; i2 < 4; i2++) {
              outdata[pxPos + i2] = 0;
            }
          }
          pxPos += 4;
        }
      }
    }
    function scaleDepth(indata, outdata, width, height, depth) {
      let maxOutSample = 255;
      let maxInSample = Math.pow(2, depth) - 1;
      let pxPos = 0;
      for (let y = 0; y < height; y++) {
        for (let x2 = 0; x2 < width; x2++) {
          for (let i2 = 0; i2 < 4; i2++) {
            outdata[pxPos + i2] = Math.floor(
              indata[pxPos + i2] * maxOutSample / maxInSample + 0.5
            );
          }
          pxPos += 4;
        }
      }
    }
    module.exports = function(indata, imageData, skipRescale = false) {
      let depth = imageData.depth;
      let width = imageData.width;
      let height = imageData.height;
      let colorType = imageData.colorType;
      let transColor = imageData.transColor;
      let palette = imageData.palette;
      let outdata = indata;
      if (colorType === 3) {
        dePalette(indata, outdata, width, height, palette);
      } else {
        if (transColor) {
          replaceTransparentColor(indata, outdata, width, height, transColor);
        }
        if (depth !== 8 && !skipRescale) {
          if (depth === 16) {
            outdata = Buffer.alloc(width * height * 4);
          }
          scaleDepth(indata, outdata, width, height, depth);
        }
      }
      return outdata;
    };
  }
});

// node_modules/pngjs/lib/parser-async.js
var require_parser_async = __commonJS({
  "node_modules/pngjs/lib/parser-async.js"(exports, module) {
    "use strict";
    var util = __require("util");
    var zlib = __require("zlib");
    var ChunkStream = require_chunkstream();
    var FilterAsync = require_filter_parse_async();
    var Parser = require_parser();
    var bitmapper = require_bitmapper();
    var formatNormaliser = require_format_normaliser();
    var ParserAsync = module.exports = function(options2) {
      ChunkStream.call(this);
      this._parser = new Parser(options2, {
        read: this.read.bind(this),
        error: this._handleError.bind(this),
        metadata: this._handleMetaData.bind(this),
        gamma: this.emit.bind(this, "gamma"),
        palette: this._handlePalette.bind(this),
        transColor: this._handleTransColor.bind(this),
        finished: this._finished.bind(this),
        inflateData: this._inflateData.bind(this),
        simpleTransparency: this._simpleTransparency.bind(this),
        headersFinished: this._headersFinished.bind(this)
      });
      this._options = options2;
      this.writable = true;
      this._parser.start();
    };
    util.inherits(ParserAsync, ChunkStream);
    ParserAsync.prototype._handleError = function(err2) {
      this.emit("error", err2);
      this.writable = false;
      this.destroy();
      if (this._inflate && this._inflate.destroy) {
        this._inflate.destroy();
      }
      if (this._filter) {
        this._filter.destroy();
        this._filter.on("error", function() {
        });
      }
      this.errord = true;
    };
    ParserAsync.prototype._inflateData = function(data) {
      if (!this._inflate) {
        if (this._bitmapInfo.interlace) {
          this._inflate = zlib.createInflate();
          this._inflate.on("error", this.emit.bind(this, "error"));
          this._filter.on("complete", this._complete.bind(this));
          this._inflate.pipe(this._filter);
        } else {
          let rowSize = (this._bitmapInfo.width * this._bitmapInfo.bpp * this._bitmapInfo.depth + 7 >> 3) + 1;
          let imageSize = rowSize * this._bitmapInfo.height;
          let chunkSize = Math.max(imageSize, zlib.Z_MIN_CHUNK);
          this._inflate = zlib.createInflate({ chunkSize });
          let leftToInflate = imageSize;
          let emitError = this.emit.bind(this, "error");
          this._inflate.on("error", function(err2) {
            if (!leftToInflate) {
              return;
            }
            emitError(err2);
          });
          this._filter.on("complete", this._complete.bind(this));
          let filterWrite = this._filter.write.bind(this._filter);
          this._inflate.on("data", function(chunk) {
            if (!leftToInflate) {
              return;
            }
            if (chunk.length > leftToInflate) {
              chunk = chunk.slice(0, leftToInflate);
            }
            leftToInflate -= chunk.length;
            filterWrite(chunk);
          });
          this._inflate.on("end", this._filter.end.bind(this._filter));
        }
      }
      this._inflate.write(data);
    };
    ParserAsync.prototype._handleMetaData = function(metaData) {
      this._metaData = metaData;
      this._bitmapInfo = Object.create(metaData);
      this._filter = new FilterAsync(this._bitmapInfo);
    };
    ParserAsync.prototype._handleTransColor = function(transColor) {
      this._bitmapInfo.transColor = transColor;
    };
    ParserAsync.prototype._handlePalette = function(palette) {
      this._bitmapInfo.palette = palette;
    };
    ParserAsync.prototype._simpleTransparency = function() {
      this._metaData.alpha = true;
    };
    ParserAsync.prototype._headersFinished = function() {
      this.emit("metadata", this._metaData);
    };
    ParserAsync.prototype._finished = function() {
      if (this.errord) {
        return;
      }
      if (!this._inflate) {
        this.emit("error", "No Inflate block");
      } else {
        this._inflate.end();
      }
    };
    ParserAsync.prototype._complete = function(filteredData) {
      if (this.errord) {
        return;
      }
      let normalisedBitmapData;
      try {
        let bitmapData = bitmapper.dataToBitMap(filteredData, this._bitmapInfo);
        normalisedBitmapData = formatNormaliser(
          bitmapData,
          this._bitmapInfo,
          this._options.skipRescale
        );
        bitmapData = null;
      } catch (ex) {
        this._handleError(ex);
        return;
      }
      this.emit("parsed", normalisedBitmapData);
    };
  }
});

// node_modules/pngjs/lib/bitpacker.js
var require_bitpacker = __commonJS({
  "node_modules/pngjs/lib/bitpacker.js"(exports, module) {
    "use strict";
    var constants2 = require_constants();
    module.exports = function(dataIn, width, height, options2) {
      let outHasAlpha = [constants2.COLORTYPE_COLOR_ALPHA, constants2.COLORTYPE_ALPHA].indexOf(
        options2.colorType
      ) !== -1;
      if (options2.colorType === options2.inputColorType) {
        let bigEndian = (function() {
          let buffer = new ArrayBuffer(2);
          new DataView(buffer).setInt16(
            0,
            256,
            true
            /* littleEndian */
          );
          return new Int16Array(buffer)[0] !== 256;
        })();
        if (options2.bitDepth === 8 || options2.bitDepth === 16 && bigEndian) {
          return dataIn;
        }
      }
      let data = options2.bitDepth !== 16 ? dataIn : new Uint16Array(dataIn.buffer);
      let maxValue = 255;
      let inBpp = constants2.COLORTYPE_TO_BPP_MAP[options2.inputColorType];
      if (inBpp === 4 && !options2.inputHasAlpha) {
        inBpp = 3;
      }
      let outBpp = constants2.COLORTYPE_TO_BPP_MAP[options2.colorType];
      if (options2.bitDepth === 16) {
        maxValue = 65535;
        outBpp *= 2;
      }
      let outData = Buffer.alloc(width * height * outBpp);
      let inIndex = 0;
      let outIndex = 0;
      let bgColor = options2.bgColor || {};
      if (bgColor.red === void 0) {
        bgColor.red = maxValue;
      }
      if (bgColor.green === void 0) {
        bgColor.green = maxValue;
      }
      if (bgColor.blue === void 0) {
        bgColor.blue = maxValue;
      }
      function getRGBA() {
        let red2;
        let green;
        let blue;
        let alpha = maxValue;
        switch (options2.inputColorType) {
          case constants2.COLORTYPE_COLOR_ALPHA:
            alpha = data[inIndex + 3];
            red2 = data[inIndex];
            green = data[inIndex + 1];
            blue = data[inIndex + 2];
            break;
          case constants2.COLORTYPE_COLOR:
            red2 = data[inIndex];
            green = data[inIndex + 1];
            blue = data[inIndex + 2];
            break;
          case constants2.COLORTYPE_ALPHA:
            alpha = data[inIndex + 1];
            red2 = data[inIndex];
            green = red2;
            blue = red2;
            break;
          case constants2.COLORTYPE_GRAYSCALE:
            red2 = data[inIndex];
            green = red2;
            blue = red2;
            break;
          default:
            throw new Error(
              "input color type:" + options2.inputColorType + " is not supported at present"
            );
        }
        if (options2.inputHasAlpha) {
          if (!outHasAlpha) {
            alpha /= maxValue;
            red2 = Math.min(
              Math.max(Math.round((1 - alpha) * bgColor.red + alpha * red2), 0),
              maxValue
            );
            green = Math.min(
              Math.max(Math.round((1 - alpha) * bgColor.green + alpha * green), 0),
              maxValue
            );
            blue = Math.min(
              Math.max(Math.round((1 - alpha) * bgColor.blue + alpha * blue), 0),
              maxValue
            );
          }
        }
        return { red: red2, green, blue, alpha };
      }
      for (let y = 0; y < height; y++) {
        for (let x2 = 0; x2 < width; x2++) {
          let rgba = getRGBA(data, inIndex);
          switch (options2.colorType) {
            case constants2.COLORTYPE_COLOR_ALPHA:
            case constants2.COLORTYPE_COLOR:
              if (options2.bitDepth === 8) {
                outData[outIndex] = rgba.red;
                outData[outIndex + 1] = rgba.green;
                outData[outIndex + 2] = rgba.blue;
                if (outHasAlpha) {
                  outData[outIndex + 3] = rgba.alpha;
                }
              } else {
                outData.writeUInt16BE(rgba.red, outIndex);
                outData.writeUInt16BE(rgba.green, outIndex + 2);
                outData.writeUInt16BE(rgba.blue, outIndex + 4);
                if (outHasAlpha) {
                  outData.writeUInt16BE(rgba.alpha, outIndex + 6);
                }
              }
              break;
            case constants2.COLORTYPE_ALPHA:
            case constants2.COLORTYPE_GRAYSCALE: {
              let grayscale = (rgba.red + rgba.green + rgba.blue) / 3;
              if (options2.bitDepth === 8) {
                outData[outIndex] = grayscale;
                if (outHasAlpha) {
                  outData[outIndex + 1] = rgba.alpha;
                }
              } else {
                outData.writeUInt16BE(grayscale, outIndex);
                if (outHasAlpha) {
                  outData.writeUInt16BE(rgba.alpha, outIndex + 2);
                }
              }
              break;
            }
            default:
              throw new Error("unrecognised color Type " + options2.colorType);
          }
          inIndex += inBpp;
          outIndex += outBpp;
        }
      }
      return outData;
    };
  }
});

// node_modules/pngjs/lib/filter-pack.js
var require_filter_pack = __commonJS({
  "node_modules/pngjs/lib/filter-pack.js"(exports, module) {
    "use strict";
    var paethPredictor = require_paeth_predictor();
    function filterNone(pxData, pxPos, byteWidth, rawData, rawPos) {
      for (let x2 = 0; x2 < byteWidth; x2++) {
        rawData[rawPos + x2] = pxData[pxPos + x2];
      }
    }
    function filterSumNone(pxData, pxPos, byteWidth) {
      let sum = 0;
      let length = pxPos + byteWidth;
      for (let i2 = pxPos; i2 < length; i2++) {
        sum += Math.abs(pxData[i2]);
      }
      return sum;
    }
    function filterSub(pxData, pxPos, byteWidth, rawData, rawPos, bpp) {
      for (let x2 = 0; x2 < byteWidth; x2++) {
        let left = x2 >= bpp ? pxData[pxPos + x2 - bpp] : 0;
        let val = pxData[pxPos + x2] - left;
        rawData[rawPos + x2] = val;
      }
    }
    function filterSumSub(pxData, pxPos, byteWidth, bpp) {
      let sum = 0;
      for (let x2 = 0; x2 < byteWidth; x2++) {
        let left = x2 >= bpp ? pxData[pxPos + x2 - bpp] : 0;
        let val = pxData[pxPos + x2] - left;
        sum += Math.abs(val);
      }
      return sum;
    }
    function filterUp(pxData, pxPos, byteWidth, rawData, rawPos) {
      for (let x2 = 0; x2 < byteWidth; x2++) {
        let up = pxPos > 0 ? pxData[pxPos + x2 - byteWidth] : 0;
        let val = pxData[pxPos + x2] - up;
        rawData[rawPos + x2] = val;
      }
    }
    function filterSumUp(pxData, pxPos, byteWidth) {
      let sum = 0;
      let length = pxPos + byteWidth;
      for (let x2 = pxPos; x2 < length; x2++) {
        let up = pxPos > 0 ? pxData[x2 - byteWidth] : 0;
        let val = pxData[x2] - up;
        sum += Math.abs(val);
      }
      return sum;
    }
    function filterAvg(pxData, pxPos, byteWidth, rawData, rawPos, bpp) {
      for (let x2 = 0; x2 < byteWidth; x2++) {
        let left = x2 >= bpp ? pxData[pxPos + x2 - bpp] : 0;
        let up = pxPos > 0 ? pxData[pxPos + x2 - byteWidth] : 0;
        let val = pxData[pxPos + x2] - (left + up >> 1);
        rawData[rawPos + x2] = val;
      }
    }
    function filterSumAvg(pxData, pxPos, byteWidth, bpp) {
      let sum = 0;
      for (let x2 = 0; x2 < byteWidth; x2++) {
        let left = x2 >= bpp ? pxData[pxPos + x2 - bpp] : 0;
        let up = pxPos > 0 ? pxData[pxPos + x2 - byteWidth] : 0;
        let val = pxData[pxPos + x2] - (left + up >> 1);
        sum += Math.abs(val);
      }
      return sum;
    }
    function filterPaeth(pxData, pxPos, byteWidth, rawData, rawPos, bpp) {
      for (let x2 = 0; x2 < byteWidth; x2++) {
        let left = x2 >= bpp ? pxData[pxPos + x2 - bpp] : 0;
        let up = pxPos > 0 ? pxData[pxPos + x2 - byteWidth] : 0;
        let upleft = pxPos > 0 && x2 >= bpp ? pxData[pxPos + x2 - (byteWidth + bpp)] : 0;
        let val = pxData[pxPos + x2] - paethPredictor(left, up, upleft);
        rawData[rawPos + x2] = val;
      }
    }
    function filterSumPaeth(pxData, pxPos, byteWidth, bpp) {
      let sum = 0;
      for (let x2 = 0; x2 < byteWidth; x2++) {
        let left = x2 >= bpp ? pxData[pxPos + x2 - bpp] : 0;
        let up = pxPos > 0 ? pxData[pxPos + x2 - byteWidth] : 0;
        let upleft = pxPos > 0 && x2 >= bpp ? pxData[pxPos + x2 - (byteWidth + bpp)] : 0;
        let val = pxData[pxPos + x2] - paethPredictor(left, up, upleft);
        sum += Math.abs(val);
      }
      return sum;
    }
    var filters = {
      0: filterNone,
      1: filterSub,
      2: filterUp,
      3: filterAvg,
      4: filterPaeth
    };
    var filterSums = {
      0: filterSumNone,
      1: filterSumSub,
      2: filterSumUp,
      3: filterSumAvg,
      4: filterSumPaeth
    };
    module.exports = function(pxData, width, height, options2, bpp) {
      let filterTypes;
      if (!("filterType" in options2) || options2.filterType === -1) {
        filterTypes = [0, 1, 2, 3, 4];
      } else if (typeof options2.filterType === "number") {
        filterTypes = [options2.filterType];
      } else {
        throw new Error("unrecognised filter types");
      }
      if (options2.bitDepth === 16) {
        bpp *= 2;
      }
      let byteWidth = width * bpp;
      let rawPos = 0;
      let pxPos = 0;
      let rawData = Buffer.alloc((byteWidth + 1) * height);
      let sel = filterTypes[0];
      for (let y = 0; y < height; y++) {
        if (filterTypes.length > 1) {
          let min = Infinity;
          for (let i2 = 0; i2 < filterTypes.length; i2++) {
            let sum = filterSums[filterTypes[i2]](pxData, pxPos, byteWidth, bpp);
            if (sum < min) {
              sel = filterTypes[i2];
              min = sum;
            }
          }
        }
        rawData[rawPos] = sel;
        rawPos++;
        filters[sel](pxData, pxPos, byteWidth, rawData, rawPos, bpp);
        rawPos += byteWidth;
        pxPos += byteWidth;
      }
      return rawData;
    };
  }
});

// node_modules/pngjs/lib/packer.js
var require_packer = __commonJS({
  "node_modules/pngjs/lib/packer.js"(exports, module) {
    "use strict";
    var constants2 = require_constants();
    var CrcStream = require_crc();
    var bitPacker = require_bitpacker();
    var filter = require_filter_pack();
    var zlib = __require("zlib");
    var Packer = module.exports = function(options2) {
      this._options = options2;
      options2.deflateChunkSize = options2.deflateChunkSize || 32 * 1024;
      options2.deflateLevel = options2.deflateLevel != null ? options2.deflateLevel : 9;
      options2.deflateStrategy = options2.deflateStrategy != null ? options2.deflateStrategy : 3;
      options2.inputHasAlpha = options2.inputHasAlpha != null ? options2.inputHasAlpha : true;
      options2.deflateFactory = options2.deflateFactory || zlib.createDeflate;
      options2.bitDepth = options2.bitDepth || 8;
      options2.colorType = typeof options2.colorType === "number" ? options2.colorType : constants2.COLORTYPE_COLOR_ALPHA;
      options2.inputColorType = typeof options2.inputColorType === "number" ? options2.inputColorType : constants2.COLORTYPE_COLOR_ALPHA;
      if ([
        constants2.COLORTYPE_GRAYSCALE,
        constants2.COLORTYPE_COLOR,
        constants2.COLORTYPE_COLOR_ALPHA,
        constants2.COLORTYPE_ALPHA
      ].indexOf(options2.colorType) === -1) {
        throw new Error(
          "option color type:" + options2.colorType + " is not supported at present"
        );
      }
      if ([
        constants2.COLORTYPE_GRAYSCALE,
        constants2.COLORTYPE_COLOR,
        constants2.COLORTYPE_COLOR_ALPHA,
        constants2.COLORTYPE_ALPHA
      ].indexOf(options2.inputColorType) === -1) {
        throw new Error(
          "option input color type:" + options2.inputColorType + " is not supported at present"
        );
      }
      if (options2.bitDepth !== 8 && options2.bitDepth !== 16) {
        throw new Error(
          "option bit depth:" + options2.bitDepth + " is not supported at present"
        );
      }
    };
    Packer.prototype.getDeflateOptions = function() {
      return {
        chunkSize: this._options.deflateChunkSize,
        level: this._options.deflateLevel,
        strategy: this._options.deflateStrategy
      };
    };
    Packer.prototype.createDeflate = function() {
      return this._options.deflateFactory(this.getDeflateOptions());
    };
    Packer.prototype.filterData = function(data, width, height) {
      let packedData = bitPacker(data, width, height, this._options);
      let bpp = constants2.COLORTYPE_TO_BPP_MAP[this._options.colorType];
      let filteredData = filter(packedData, width, height, this._options, bpp);
      return filteredData;
    };
    Packer.prototype._packChunk = function(type, data) {
      let len = data ? data.length : 0;
      let buf = Buffer.alloc(len + 12);
      buf.writeUInt32BE(len, 0);
      buf.writeUInt32BE(type, 4);
      if (data) {
        data.copy(buf, 8);
      }
      buf.writeInt32BE(
        CrcStream.crc32(buf.slice(4, buf.length - 4)),
        buf.length - 4
      );
      return buf;
    };
    Packer.prototype.packGAMA = function(gamma) {
      let buf = Buffer.alloc(4);
      buf.writeUInt32BE(Math.floor(gamma * constants2.GAMMA_DIVISION), 0);
      return this._packChunk(constants2.TYPE_gAMA, buf);
    };
    Packer.prototype.packIHDR = function(width, height) {
      let buf = Buffer.alloc(13);
      buf.writeUInt32BE(width, 0);
      buf.writeUInt32BE(height, 4);
      buf[8] = this._options.bitDepth;
      buf[9] = this._options.colorType;
      buf[10] = 0;
      buf[11] = 0;
      buf[12] = 0;
      return this._packChunk(constants2.TYPE_IHDR, buf);
    };
    Packer.prototype.packIDAT = function(data) {
      return this._packChunk(constants2.TYPE_IDAT, data);
    };
    Packer.prototype.packIEND = function() {
      return this._packChunk(constants2.TYPE_IEND, null);
    };
  }
});

// node_modules/pngjs/lib/packer-async.js
var require_packer_async = __commonJS({
  "node_modules/pngjs/lib/packer-async.js"(exports, module) {
    "use strict";
    var util = __require("util");
    var Stream = __require("stream");
    var constants2 = require_constants();
    var Packer = require_packer();
    var PackerAsync = module.exports = function(opt) {
      Stream.call(this);
      let options2 = opt || {};
      this._packer = new Packer(options2);
      this._deflate = this._packer.createDeflate();
      this.readable = true;
    };
    util.inherits(PackerAsync, Stream);
    PackerAsync.prototype.pack = function(data, width, height, gamma) {
      this.emit("data", Buffer.from(constants2.PNG_SIGNATURE));
      this.emit("data", this._packer.packIHDR(width, height));
      if (gamma) {
        this.emit("data", this._packer.packGAMA(gamma));
      }
      let filteredData = this._packer.filterData(data, width, height);
      this._deflate.on("error", this.emit.bind(this, "error"));
      this._deflate.on(
        "data",
        function(compressedData) {
          this.emit("data", this._packer.packIDAT(compressedData));
        }.bind(this)
      );
      this._deflate.on(
        "end",
        function() {
          this.emit("data", this._packer.packIEND());
          this.emit("end");
        }.bind(this)
      );
      this._deflate.end(filteredData);
    };
  }
});

// node_modules/pngjs/lib/sync-inflate.js
var require_sync_inflate = __commonJS({
  "node_modules/pngjs/lib/sync-inflate.js"(exports, module) {
    "use strict";
    var assert = __require("assert").ok;
    var zlib = __require("zlib");
    var util = __require("util");
    var kMaxLength = __require("buffer").kMaxLength;
    function Inflate(opts) {
      if (!(this instanceof Inflate)) {
        return new Inflate(opts);
      }
      if (opts && opts.chunkSize < zlib.Z_MIN_CHUNK) {
        opts.chunkSize = zlib.Z_MIN_CHUNK;
      }
      zlib.Inflate.call(this, opts);
      this._offset = this._offset === void 0 ? this._outOffset : this._offset;
      this._buffer = this._buffer || this._outBuffer;
      if (opts && opts.maxLength != null) {
        this._maxLength = opts.maxLength;
      }
    }
    function createInflate(opts) {
      return new Inflate(opts);
    }
    function _close(engine, callback) {
      if (callback) {
        process.nextTick(callback);
      }
      if (!engine._handle) {
        return;
      }
      engine._handle.close();
      engine._handle = null;
    }
    Inflate.prototype._processChunk = function(chunk, flushFlag, asyncCb) {
      if (typeof asyncCb === "function") {
        return zlib.Inflate._processChunk.call(this, chunk, flushFlag, asyncCb);
      }
      let self = this;
      let availInBefore = chunk && chunk.length;
      let availOutBefore = this._chunkSize - this._offset;
      let leftToInflate = this._maxLength;
      let inOff = 0;
      let buffers = [];
      let nread = 0;
      let error;
      this.on("error", function(err2) {
        error = err2;
      });
      function handleChunk(availInAfter, availOutAfter) {
        if (self._hadError) {
          return;
        }
        let have = availOutBefore - availOutAfter;
        assert(have >= 0, "have should not go down");
        if (have > 0) {
          let out = self._buffer.slice(self._offset, self._offset + have);
          self._offset += have;
          if (out.length > leftToInflate) {
            out = out.slice(0, leftToInflate);
          }
          buffers.push(out);
          nread += out.length;
          leftToInflate -= out.length;
          if (leftToInflate === 0) {
            return false;
          }
        }
        if (availOutAfter === 0 || self._offset >= self._chunkSize) {
          availOutBefore = self._chunkSize;
          self._offset = 0;
          self._buffer = Buffer.allocUnsafe(self._chunkSize);
        }
        if (availOutAfter === 0) {
          inOff += availInBefore - availInAfter;
          availInBefore = availInAfter;
          return true;
        }
        return false;
      }
      assert(this._handle, "zlib binding closed");
      let res;
      do {
        res = this._handle.writeSync(
          flushFlag,
          chunk,
          // in
          inOff,
          // in_off
          availInBefore,
          // in_len
          this._buffer,
          // out
          this._offset,
          //out_off
          availOutBefore
        );
        res = res || this._writeState;
      } while (!this._hadError && handleChunk(res[0], res[1]));
      if (this._hadError) {
        throw error;
      }
      if (nread >= kMaxLength) {
        _close(this);
        throw new RangeError(
          "Cannot create final Buffer. It would be larger than 0x" + kMaxLength.toString(16) + " bytes"
        );
      }
      let buf = Buffer.concat(buffers, nread);
      _close(this);
      return buf;
    };
    util.inherits(Inflate, zlib.Inflate);
    function zlibBufferSync(engine, buffer) {
      if (typeof buffer === "string") {
        buffer = Buffer.from(buffer);
      }
      if (!(buffer instanceof Buffer)) {
        throw new TypeError("Not a string or buffer");
      }
      let flushFlag = engine._finishFlushFlag;
      if (flushFlag == null) {
        flushFlag = zlib.Z_FINISH;
      }
      return engine._processChunk(buffer, flushFlag);
    }
    function inflateSync(buffer, opts) {
      return zlibBufferSync(new Inflate(opts), buffer);
    }
    module.exports = exports = inflateSync;
    exports.Inflate = Inflate;
    exports.createInflate = createInflate;
    exports.inflateSync = inflateSync;
  }
});

// node_modules/pngjs/lib/sync-reader.js
var require_sync_reader = __commonJS({
  "node_modules/pngjs/lib/sync-reader.js"(exports, module) {
    "use strict";
    var SyncReader = module.exports = function(buffer) {
      this._buffer = buffer;
      this._reads = [];
    };
    SyncReader.prototype.read = function(length, callback) {
      this._reads.push({
        length: Math.abs(length),
        // if length < 0 then at most this length
        allowLess: length < 0,
        func: callback
      });
    };
    SyncReader.prototype.process = function() {
      while (this._reads.length > 0 && this._buffer.length) {
        let read2 = this._reads[0];
        if (this._buffer.length && (this._buffer.length >= read2.length || read2.allowLess)) {
          this._reads.shift();
          let buf = this._buffer;
          this._buffer = buf.slice(read2.length);
          read2.func.call(this, buf.slice(0, read2.length));
        } else {
          break;
        }
      }
      if (this._reads.length > 0) {
        throw new Error("There are some read requests waitng on finished stream");
      }
      if (this._buffer.length > 0) {
        throw new Error("unrecognised content at end of stream");
      }
    };
  }
});

// node_modules/pngjs/lib/filter-parse-sync.js
var require_filter_parse_sync = __commonJS({
  "node_modules/pngjs/lib/filter-parse-sync.js"(exports) {
    "use strict";
    var SyncReader = require_sync_reader();
    var Filter = require_filter_parse();
    exports.process = function(inBuffer, bitmapInfo) {
      let outBuffers = [];
      let reader = new SyncReader(inBuffer);
      let filter = new Filter(bitmapInfo, {
        read: reader.read.bind(reader),
        write: function(bufferPart) {
          outBuffers.push(bufferPart);
        },
        complete: function() {
        }
      });
      filter.start();
      reader.process();
      return Buffer.concat(outBuffers);
    };
  }
});

// node_modules/pngjs/lib/parser-sync.js
var require_parser_sync = __commonJS({
  "node_modules/pngjs/lib/parser-sync.js"(exports, module) {
    "use strict";
    var hasSyncZlib = true;
    var zlib = __require("zlib");
    var inflateSync = require_sync_inflate();
    if (!zlib.deflateSync) {
      hasSyncZlib = false;
    }
    var SyncReader = require_sync_reader();
    var FilterSync = require_filter_parse_sync();
    var Parser = require_parser();
    var bitmapper = require_bitmapper();
    var formatNormaliser = require_format_normaliser();
    module.exports = function(buffer, options2) {
      if (!hasSyncZlib) {
        throw new Error(
          "To use the sync capability of this library in old node versions, please pin pngjs to v2.3.0"
        );
      }
      let err2;
      function handleError(_err_) {
        err2 = _err_;
      }
      let metaData;
      function handleMetaData(_metaData_) {
        metaData = _metaData_;
      }
      function handleTransColor(transColor) {
        metaData.transColor = transColor;
      }
      function handlePalette(palette) {
        metaData.palette = palette;
      }
      function handleSimpleTransparency() {
        metaData.alpha = true;
      }
      let gamma;
      function handleGamma(_gamma_) {
        gamma = _gamma_;
      }
      let inflateDataList = [];
      function handleInflateData(inflatedData2) {
        inflateDataList.push(inflatedData2);
      }
      let reader = new SyncReader(buffer);
      let parser = new Parser(options2, {
        read: reader.read.bind(reader),
        error: handleError,
        metadata: handleMetaData,
        gamma: handleGamma,
        palette: handlePalette,
        transColor: handleTransColor,
        inflateData: handleInflateData,
        simpleTransparency: handleSimpleTransparency
      });
      parser.start();
      reader.process();
      if (err2) {
        throw err2;
      }
      let inflateData = Buffer.concat(inflateDataList);
      inflateDataList.length = 0;
      let inflatedData;
      if (metaData.interlace) {
        inflatedData = zlib.inflateSync(inflateData);
      } else {
        let rowSize = (metaData.width * metaData.bpp * metaData.depth + 7 >> 3) + 1;
        let imageSize = rowSize * metaData.height;
        inflatedData = inflateSync(inflateData, {
          chunkSize: imageSize,
          maxLength: imageSize
        });
      }
      inflateData = null;
      if (!inflatedData || !inflatedData.length) {
        throw new Error("bad png - invalid inflate data response");
      }
      let unfilteredData = FilterSync.process(inflatedData, metaData);
      inflateData = null;
      let bitmapData = bitmapper.dataToBitMap(unfilteredData, metaData);
      unfilteredData = null;
      let normalisedBitmapData = formatNormaliser(
        bitmapData,
        metaData,
        options2.skipRescale
      );
      metaData.data = normalisedBitmapData;
      metaData.gamma = gamma || 0;
      return metaData;
    };
  }
});

// node_modules/pngjs/lib/packer-sync.js
var require_packer_sync = __commonJS({
  "node_modules/pngjs/lib/packer-sync.js"(exports, module) {
    "use strict";
    var hasSyncZlib = true;
    var zlib = __require("zlib");
    if (!zlib.deflateSync) {
      hasSyncZlib = false;
    }
    var constants2 = require_constants();
    var Packer = require_packer();
    module.exports = function(metaData, opt) {
      if (!hasSyncZlib) {
        throw new Error(
          "To use the sync capability of this library in old node versions, please pin pngjs to v2.3.0"
        );
      }
      let options2 = opt || {};
      let packer = new Packer(options2);
      let chunks = [];
      chunks.push(Buffer.from(constants2.PNG_SIGNATURE));
      chunks.push(packer.packIHDR(metaData.width, metaData.height));
      if (metaData.gamma) {
        chunks.push(packer.packGAMA(metaData.gamma));
      }
      let filteredData = packer.filterData(
        metaData.data,
        metaData.width,
        metaData.height
      );
      let compressedData = zlib.deflateSync(
        filteredData,
        packer.getDeflateOptions()
      );
      filteredData = null;
      if (!compressedData || !compressedData.length) {
        throw new Error("bad png - invalid compressed data response");
      }
      chunks.push(packer.packIDAT(compressedData));
      chunks.push(packer.packIEND());
      return Buffer.concat(chunks);
    };
  }
});

// node_modules/pngjs/lib/png-sync.js
var require_png_sync = __commonJS({
  "node_modules/pngjs/lib/png-sync.js"(exports) {
    "use strict";
    var parse = require_parser_sync();
    var pack = require_packer_sync();
    exports.read = function(buffer, options2) {
      return parse(buffer, options2 || {});
    };
    exports.write = function(png, options2) {
      return pack(png, options2);
    };
  }
});

// node_modules/pngjs/lib/png.js
var require_png = __commonJS({
  "node_modules/pngjs/lib/png.js"(exports) {
    "use strict";
    var util = __require("util");
    var Stream = __require("stream");
    var Parser = require_parser_async();
    var Packer = require_packer_async();
    var PNGSync = require_png_sync();
    var PNG = exports.PNG = function(options2) {
      Stream.call(this);
      options2 = options2 || {};
      this.width = options2.width | 0;
      this.height = options2.height | 0;
      this.data = this.width > 0 && this.height > 0 ? Buffer.alloc(4 * this.width * this.height) : null;
      if (options2.fill && this.data) {
        this.data.fill(0);
      }
      this.gamma = 0;
      this.readable = this.writable = true;
      this._parser = new Parser(options2);
      this._parser.on("error", this.emit.bind(this, "error"));
      this._parser.on("close", this._handleClose.bind(this));
      this._parser.on("metadata", this._metadata.bind(this));
      this._parser.on("gamma", this._gamma.bind(this));
      this._parser.on(
        "parsed",
        function(data) {
          this.data = data;
          this.emit("parsed", data);
        }.bind(this)
      );
      this._packer = new Packer(options2);
      this._packer.on("data", this.emit.bind(this, "data"));
      this._packer.on("end", this.emit.bind(this, "end"));
      this._parser.on("close", this._handleClose.bind(this));
      this._packer.on("error", this.emit.bind(this, "error"));
    };
    util.inherits(PNG, Stream);
    PNG.sync = PNGSync;
    PNG.prototype.pack = function() {
      if (!this.data || !this.data.length) {
        this.emit("error", "No data provided");
        return this;
      }
      process.nextTick(
        function() {
          this._packer.pack(this.data, this.width, this.height, this.gamma);
        }.bind(this)
      );
      return this;
    };
    PNG.prototype.parse = function(data, callback) {
      if (callback) {
        let onParsed, onError;
        onParsed = function(parsedData) {
          this.removeListener("error", onError);
          this.data = parsedData;
          callback(null, this);
        }.bind(this);
        onError = function(err2) {
          this.removeListener("parsed", onParsed);
          callback(err2, null);
        }.bind(this);
        this.once("parsed", onParsed);
        this.once("error", onError);
      }
      this.end(data);
      return this;
    };
    PNG.prototype.write = function(data) {
      this._parser.write(data);
      return true;
    };
    PNG.prototype.end = function(data) {
      this._parser.end(data);
    };
    PNG.prototype._metadata = function(metadata) {
      this.width = metadata.width;
      this.height = metadata.height;
      this.emit("metadata", metadata);
    };
    PNG.prototype._gamma = function(gamma) {
      this.gamma = gamma;
    };
    PNG.prototype._handleClose = function() {
      if (!this._parser.writable && !this._packer.readable) {
        this.emit("close");
      }
    };
    PNG.bitblt = function(src, dst, srcX, srcY, width, height, deltaX, deltaY) {
      srcX |= 0;
      srcY |= 0;
      width |= 0;
      height |= 0;
      deltaX |= 0;
      deltaY |= 0;
      if (srcX > src.width || srcY > src.height || srcX + width > src.width || srcY + height > src.height) {
        throw new Error("bitblt reading outside image");
      }
      if (deltaX > dst.width || deltaY > dst.height || deltaX + width > dst.width || deltaY + height > dst.height) {
        throw new Error("bitblt writing outside image");
      }
      for (let y = 0; y < height; y++) {
        src.data.copy(
          dst.data,
          (deltaY + y) * dst.width + deltaX << 2,
          (srcY + y) * src.width + srcX << 2,
          (srcY + y) * src.width + srcX + width << 2
        );
      }
    };
    PNG.prototype.bitblt = function(dst, srcX, srcY, width, height, deltaX, deltaY) {
      PNG.bitblt(this, dst, srcX, srcY, width, height, deltaX, deltaY);
      return this;
    };
    PNG.adjustGamma = function(src) {
      if (src.gamma) {
        for (let y = 0; y < src.height; y++) {
          for (let x2 = 0; x2 < src.width; x2++) {
            let idx = src.width * y + x2 << 2;
            for (let i2 = 0; i2 < 3; i2++) {
              let sample = src.data[idx + i2] / 255;
              sample = Math.pow(sample, 1 / 2.2 / src.gamma);
              src.data[idx + i2] = Math.round(sample * 255);
            }
          }
        }
        src.gamma = 0;
      }
    };
    PNG.prototype.adjustGamma = function() {
      PNG.adjustGamma(this);
    };
  }
});

// src/cli.ts
var import_pngjs = __toESM(require_png(), 1);
import { closeSync, constants, fstatSync, openSync, readSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";

// src/model.ts
var MAX_PATHS = 12e4;
var MAX_POINTS = 48e4;
var MAX_PIXELS = 4194304;
var RECIPE_LIMIT = 64 * 1024;
var PLOT_LIMIT = 24 * 1024 * 1024;
function check(ok, reason) {
  if (!ok) throw new Error(reason);
}
function object(x2, names, label) {
  check(x2 !== null && typeof x2 === "object" && !Array.isArray(x2), "Expected a " + label + " object.");
  const fields = names.split(" ");
  check(
    Object.keys(x2).length === fields.length && fields.every((k) => Object.hasOwn(x2, k)),
    "Missing or unknown field in " + label + "."
  );
}
function numeric(x2, min, max, field2) {
  check(
    typeof x2 === "number" && Number.isFinite(x2) && x2 >= min && x2 <= max,
    field2 + " must be between " + min + " and " + max + "."
  );
}
function flag(value, field2) {
  check(typeof value === "boolean", "Expected a boolean for " + field2 + ".");
}
function color(value) {
  check(typeof value === "string" && /^#[a-f0-9]{6}$/i.test(value), "Use a six-digit hex color.");
}
function validName(value) {
  return typeof value === "string" && value === value.trim() && value.length > 0 && value.length <= 80 && [...value].length <= 40 && !/[\p{Cc}\p{Cs}\u2028\u2029\u202a-\u202e\u2066-\u2069\ufeff\ufffe\uffff]/u.test(value);
}
function defaultRecipe() {
  return {
    format: "hatchatlas.recipe/1",
    paper: { width: 148, height: 210, margin: 14, color: "#fff9e9", marks: true },
    pens: [
      { id: "fjord", name: "Fjord", color: "#124756", width: 0.38, angle: 27 },
      { id: "ember", name: "Ember", color: "#e65532", width: 0.38, angle: -34 }
    ],
    style: "crosshatch",
    spacing: 0.85,
    minStroke: 0.45,
    contrast: 1.1,
    brightness: 0,
    invert: false,
    fit: "contain",
    rotation: 0,
    seed: 2408,
    optimize: true,
    speed: { draw: 35, travel: 90, lift: 0.24, swap: 30 }
  };
}
function validateRecipe(input) {
  object(input, "format paper pens style spacing minStroke contrast brightness invert fit rotation seed optimize speed", "recipe");
  check(input.format === "hatchatlas.recipe/1", "Unsupported recipe format.");
  const { paper: paper2, pens, speed } = input;
  object(paper2, "width height margin color marks", "paper");
  numeric(paper2.width, 60, 600, "Paper width");
  numeric(paper2.height, 60, 600, "Paper height");
  flag(paper2.marks, "marks");
  numeric(paper2.margin, paper2.marks ? 12 : 4, 80, "Margin");
  check(
    Math.min(paper2.width, paper2.height) - paper2.margin * 2 >= 20,
    "Leave at least 20 mm for the drawing after margins."
  );
  color(paper2.color);
  check(Array.isArray(pens) && pens.length >= 1 && pens.length <= 5, "Use one to five pens.");
  const ids = /* @__PURE__ */ new Set();
  for (const pen of pens) {
    object(pen, "id name color width angle", "pen");
    check(
      typeof pen.id === "string" && /^[a-z][a-z0-9-]{0,23}$/.test(pen.id) && !ids.has(pen.id),
      "Each pen needs a unique lowercase ID of up to 24 letters, digits or hyphens, starting with a letter."
    );
    ids.add(pen.id);
    check(validName(pen.name), "Use a trimmed pen name of 1–40 characters without control characters.");
    color(pen.color);
    numeric(pen.width, 0.05, 3, "Pen width");
    numeric(pen.angle, -180, 180, "Hatch angle");
  }
  check(["hatch", "crosshatch", "contour", "stipple"].some((s) => input.style === s), "Unknown plot style.");
  numeric(input.spacing, 0.25, 12, "Spacing");
  numeric(input.minStroke, 0.1, 20, "Minimum stroke");
  numeric(input.contrast, 0.25, 3, "Contrast");
  numeric(input.brightness, -0.75, 0.75, "Brightness");
  flag(input.invert, "invert");
  check(input.fit === "cover" || input.fit === "contain", "Choose cover or contain.");
  check([0, 90, 180, 270].some((n) => n === input.rotation), "Use a clockwise quarter turn.");
  numeric(input.seed, 0, 4294967295, "Seed");
  check(Number.isInteger(input.seed), "Use an integer seed.");
  flag(input.optimize, "optimize");
  object(speed, "draw travel lift swap", "speed");
  numeric(speed.draw, 1, 500, "Drawing speed");
  numeric(speed.travel, 1, 500, "Travel speed");
  numeric(speed.lift, 0, 10, "Lift time");
  numeric(speed.swap, 0, 600, "Pen change time");
  return input;
}
function validateRaster(input) {
  check(input !== null && typeof input === "object", "Expected a raster.");
  const { width, height, data } = input;
  check(Number.isInteger(width) && Number.isInteger(height) && width > 0 && height > 0 && width * height <= MAX_PIXELS, "Resize to at most 4,194,304 pixels before plotting.");
  check(
    data instanceof Uint8ClampedArray && data.length === width * height * 4,
    "Expected one RGBA tuple per pixel."
  );
  return { width, height, data };
}
function drawingArea(recipe) {
  const { margin, width, height } = recipe.paper;
  return { x: margin, y: margin, width: width - 2 * margin, height: height - 2 * margin };
}
var mm = (n) => Math.round(n * 1e3) / 1e3;
function registration(recipe) {
  const { paper: paper2 } = recipe;
  if (!paper2.marks) return [];
  const strokes = [];
  for (const y of [6, mm(paper2.height - 6)]) {
    for (const x2 of [6, mm(paper2.width - 6)]) {
      strokes.push([[mm(x2 - 2), y], [mm(x2 + 2), y]], [[x2, mm(y - 2)], [x2, mm(y + 2)]]);
    }
  }
  return strokes;
}
function distances(strokes) {
  let x2 = 0, y = 0, inkMm = 0, travelMm = 0;
  for (const stroke of strokes) {
    if (stroke.length < 2) throw new Error("Each stroke must have at least two points.");
    for (let i2 = 0; i2 < stroke.length; i2++) {
      const [a, b] = stroke[i2];
      const d = Math.hypot(x2 - a, y - b);
      if (i2) inkMm += d;
      else travelMm += d;
      x2 = a;
      y = b;
    }
  }
  return { inkMm, travelMm };
}
function validCoordinate(x2) {
  return typeof x2 === "number" && Number.isFinite(x2) && Math.abs(x2 - mm(x2)) < 1e-9;
}
function inspect(input) {
  object(input, "format recipe layers", "plot");
  check(input.format === "hatchatlas.plot/1", "Unsupported plot format.");
  const recipe = validateRecipe(input.recipe);
  check(
    Array.isArray(input.layers) && input.layers.length === recipe.pens.length,
    "Use exactly one layer for each pen."
  );
  const marks = registration(recipe);
  const diagonal = Math.hypot(recipe.paper.width, recipe.paper.height);
  const summaries = [];
  let paths2 = 0, totalPoints = 0;
  for (let layerIndex = 0; layerIndex < input.layers.length; layerIndex++) {
    const layer = input.layers[layerIndex];
    const pen = recipe.pens[layerIndex];
    object(layer, "penId strokes beforeMm", "layer");
    check(layer.penId === pen.id, "Layer and pen IDs must match in order.");
    check(Array.isArray(layer.strokes), "Expected a list of strokes.");
    const count = layer.strokes.length;
    paths2 += count;
    check(paths2 <= MAX_PATHS, "Plot exceeds the 120,000 stroke limit.");
    check(!count || count > marks.length, "Empty layers must have no registration marks.");
    const inset = recipe.paper.margin + pen.width / 2 - 50001e-8;
    let points = 0;
    for (let j = 0; j < count; j++) {
      const stroke = layer.strokes[j];
      const mark = marks[j];
      check(Array.isArray(stroke) && stroke.length >= 2, "Each stroke needs at least two points.");
      if (mark) check(stroke.length === mark.length, "Altered registration mark.");
      totalPoints += stroke.length;
      points += stroke.length;
      check(totalPoints <= MAX_POINTS, "Plot exceeds the 480,000 point limit.");
      let prior;
      for (let k = 0; k < stroke.length; k++) {
        const p = stroke[k];
        check(
          Array.isArray(p) && p.length === 2 && validCoordinate(p[0]) && validCoordinate(p[1]),
          "Use finite [x,y] pairs with at most three decimal places."
        );
        const [a, b] = p;
        if (mark) {
          check(a === mark[k][0] && b === mark[k][1], "Registration marks must match the paper.");
        } else {
          check(
            a >= inset && b >= inset && a <= recipe.paper.width - inset && b <= recipe.paper.height - inset,
            "A path extends outside the drawing area."
          );
        }
        check(!prior || prior[0] !== a || prior[1] !== b, "Remove repeated consecutive points.");
        prior = p;
      }
    }
    const { inkMm, travelMm } = distances(layer.strokes);
    numeric(layer.beforeMm, 0, count ? count * diagonal + 1e-6 : 0, "Original travel");
    check(
      layer.beforeMm + 1e-6 >= travelMm && (recipe.optimize || Math.abs(layer.beforeMm - travelMm) <= 1e-6),
      "Original travel is inconsistent with the plotted route."
    );
    const { draw, travel, lift } = recipe.speed;
    summaries.push({
      paths: count,
      points,
      inkMm,
      travelMm,
      beforeMm: layer.beforeMm,
      seconds: inkMm / draw + travelMm / travel + count * lift,
      swaps: 0
    });
  }
  return { plot: input, summaries };
}
function validatePlot(input) {
  return inspect(input).plot;
}
function metrics(plot, layer) {
  const { summaries } = inspect(plot);
  if (layer !== void 0) {
    check(Number.isInteger(layer) && layer >= 0 && layer < summaries.length, "Unknown pen layer.");
    return summaries[layer];
  }
  const result = { paths: 0, points: 0, inkMm: 0, travelMm: 0, beforeMm: 0, seconds: 0, swaps: 0 };
  for (const row of summaries) {
    if (row.paths && result.paths) result.swaps++;
    result.paths += row.paths;
    result.points += row.points;
    result.inkMm += row.inkMm;
    result.travelMm += row.travelMm;
    result.beforeMm += row.beforeMm;
    result.seconds += row.seconds;
  }
  result.seconds += result.swaps * plot.recipe.speed.swap;
  return result;
}
function readFileText(text, limit) {
  check(
    typeof text === "string" && text.length <= limit && new TextEncoder().encode(text).length <= limit,
    "File is too large. Recipes are limited to 64 KiB and plots to 24 MiB."
  );
  if (text.startsWith("\uFEFF")) text = text.slice(1);
  const stack = [];
  let containers = 0, fields = 0;
  try {
    for (let i2 = 0; i2 < text.length; i2++) {
      const c = text[i2];
      if (c === "{" || c === "[") {
        check(
          ++containers < MAX_POINTS + MAX_PATHS + 128 && stack.length < 12,
          "Invalid plot size or nesting."
        );
        stack.push(c === "{" ? /* @__PURE__ */ new Set() : null);
      } else if (c === "]" || c === "}") {
        stack.pop();
      } else if (c === ",") {
        check(++fields <= MAX_POINTS * 2 + MAX_PATHS + 512, "Too many values in the document.");
      } else if (c === '"') {
        const first = i2;
        while (++i2 < text.length && text[i2] !== '"') if (text[i2] === "\\") i2++;
        const keys = stack.at(-1);
        if (keys) {
          let next = i2 + 1;
          while (next < text.length && /[\t\n\r ]/.test(text[next])) next++;
          if (text[next] === ":") {
            const key = JSON.parse(text.slice(first, i2 + 1));
            check(!keys.has(key), "Duplicate property in the file.");
            keys.add(key);
          }
        }
      }
    }
    return JSON.parse(text);
  } catch (error) {
    if (error instanceof SyntaxError) throw new Error("Invalid JSON. Check the document format.");
    throw error;
  }
}
function parseRecipe(text) {
  return validateRecipe(readFileText(text, RECIPE_LIMIT));
}
function parsePlot(text) {
  return validatePlot(readFileText(text, PLOT_LIMIT));
}

// src/samples.ts
var paper = [255, 249, 233];
var deep = [18, 71, 86];
var red = [230, 85, 50];
var tau = 2 * Math.PI;
var mix = (a, t, base = paper) => a.map((v, i2) => Math.round(base[i2] * (1 - t) + v * t));
var polar = (x2, y, angle, r) => [x2 + Math.cos(angle) * r, y + Math.sin(angle) * r];
var Press = class {
  image;
  scale;
  seed = 3317;
  constructor(width) {
    const height = Math.round(width * 1.5);
    this.scale = width / 600;
    this.image = { width, height, data: new Uint8ClampedArray(width * height * 4) };
    for (let y = 0; y < height; y++) this.span(y, 0, width, paper);
  }
  random() {
    this.seed = Math.imul(this.seed, 1664525) + 1013904223 >>> 0;
    return this.seed / 2 ** 32;
  }
  span(y, left, right, color2) {
    const { width, data } = this.image;
    let index = 4 * (y * width + Math.max(0, Math.round(left)));
    const end = 4 * (width * y + Math.min(width, Math.round(right)));
    while (index < end) {
      data[index++] = color2[0];
      data[index++] = color2[1];
      data[index++] = color2[2];
      data[index++] = 255;
    }
  }
  polygon(points, color2) {
    const { scale: s } = this;
    let y0 = this.image.height, y1 = -1;
    for (const [, y] of points) {
      y0 = Math.min(y0, Math.floor(y * s));
      y1 = Math.max(y1, Math.ceil(y * s));
    }
    const xs = [];
    for (let row = Math.max(0, y0); row < Math.min(this.image.height, y1); row++) {
      const y = (row + 0.5) / s;
      let [a, b] = points.at(-1);
      xs.length = 0;
      for (const [x2, y2] of points) {
        if (y2 > y !== b > y) xs.push(s * (a + (x2 - a) * (y - b) / (y2 - b)));
        a = x2;
        b = y2;
      }
      xs.sort((a2, b2) => a2 - b2);
      for (let i2 = 1; i2 < xs.length; i2 += 2) this.span(row, xs[i2 - 1], xs[i2], color2);
    }
  }
  rect(x2, y, w, h, c) {
    this.polygon([[x2, y], [x2 + w, y], [x2 + w, y + h], [x2, y + h]], c);
  }
  oval(x2, y, w, h, c) {
    const s = this.scale;
    for (let row = Math.max(0, Math.floor((y - h) * s)); row < Math.min(this.image.height, Math.ceil((y + h) * s)); row++) {
      const t = ((row + 0.5) / s - y) / h;
      if (Math.abs(t) > 1) continue;
      const d = w * Math.sqrt(1 - t * t);
      this.span(row, (x2 - d) * s, (x2 + d) * s, c);
    }
  }
  disk(x2, y, r, c) {
    this.oval(x2, y, r, r, c);
  }
  line(points, width, c) {
    for (let i2 = 1; i2 < points.length; i2++) {
      const [x2, y] = points[i2 - 1], [u, v] = points[i2], a = Math.atan2(v - y, u - x2) + Math.PI / 2;
      const dx = Math.cos(a) * width / 2, dy = Math.sin(a) * width / 2;
      this.polygon([[x2 + dx, y + dy], [u + dx, v + dy], [u - dx, v - dy], [x2 - dx, y - dy]], c);
      this.disk(x2, y, width / 2, c);
    }
    this.disk(...points.at(-1), width / 2, c);
  }
};
function inlet(p) {
  p.disk(405, 230, 132, red);
  for (const [x2, y, w] of [[315, 161, 120], [367, 177, 158], [525, 250, 175], [494, 262, 99], [376, 327, 188]]) {
    p.rect(x2 - w / 2, y, w, 4, paper);
  }
  for (const [x2, y, s] of [[150, 150, 1], [100, 172, 0.6], [220, 122, 0.85], [236, 173, 0.55]]) {
    p.line([[x2 - 22 * s, y - 5 * s], [x2 - 10 * s, y - 4 * s], [x2, y + 4 * s], [x2 + 10 * s, y - 4 * s], [x2 + 23 * s, y - 9 * s]], 3.5 * s, deep);
  }
  p.polygon([[0, 345], [55, 322], [140, 373], [220, 335], [254, 351], [323, 291], [372, 341], [443, 275], [479, 297], [539, 233], [600, 263], [600, 493], [0, 493]], mix(deep, 0.25));
  p.polygon([[291, 319], [323, 291], [355, 323], [333, 314], [320, 331], [315, 311]], paper);
  p.polygon([[393, 322], [443, 275], [468, 290], [448, 286], [439, 302], [432, 298]], paper);
  p.polygon([[465, 313], [539, 233], [591, 259], [544, 247], [504, 299], [514, 278]], paper);
  p.polygon([[0, 390], [108, 359], [179, 412], [233, 399], [300, 423], [377, 395], [414, 399], [486, 348], [524, 369], [600, 293], [600, 490], [0, 490]], mix(deep, 0.51));
  p.polygon([[327, 457], [444, 437], [482, 403], [508, 412], [556, 368], [600, 361], [600, 475], [328, 473]], mix(deep, 0.81));
  p.rect(0, 475, 600, 425, mix(deep, 0.14));
  for (let i2 = 0; i2 < 134; i2++) {
    const y = 479 + p.random() * 415, x2 = p.random() * 600;
    const glow = Math.abs(458 - x2) < (y - 475) * 0.28 + 22;
    const width = 15 + p.random() * Math.min(103, (y - 475) * 0.16 + 53);
    p.rect(
      x2 - width / 2,
      y,
      width,
      2 + p.random() * ((y - 480) / 111 + 1.6),
      i2 % 3 === 0 ? paper : glow ? mix(red, 0.45 + p.random() * 0.51) : mix(deep, 0.22 + p.random() * 0.38)
    );
  }
  p.polygon([[0, 405], [43, 404], [90, 428], [156, 416], [224, 434], [271, 477], [323, 506], [339, 534], [402, 561], [411, 582], [0, 657]], deep);
  p.polygon([[0, 441], [65, 462], [124, 447], [209, 463], [246, 503], [286, 525], [222, 516], [134, 555], [72, 534], [0, 582]], mix(deep, 0.78));
  p.polygon([[0, 473], [107, 519], [36, 581], [95, 568], [169, 623], [0, 662]], mix(deep, 0.43));
  p.polygon([[302, 539], [379, 577], [296, 574], [274, 551]], mix(deep, 0.46));
  p.line([[112, 463], [161, 458], [241, 488], [283, 512]], 6, mix(red, 0.75));
  p.polygon([[128, 280], [186, 280], [203, 433], [108, 433]], deep);
  p.polygon([[133, 285], [178, 285], [189, 428], [115, 428]], paper);
  p.polygon([[130, 311], [180, 302], [184, 337], [125, 347]], red);
  p.polygon([[121, 378], [185, 367], [188, 400], [117, 412]], red);
  for (const y of [304, 361, 407]) p.rect(150, y, 9, 15, deep);
  p.rect(114, 266, 85, 15, deep);
  p.rect(128, 221, 58, 47, deep);
  p.rect(136, 230, 41, 30, paper);
  p.disk(157, 245, 12, red);
  p.rect(142, 225, 4, 38, deep);
  p.rect(170, 225, 4, 38, deep);
  p.polygon([[116, 222], [157, 187], [198, 222]], deep);
  p.line([[157, 190], [157, 171]], 5, deep);
  p.disk(157, 170, 5.5, red);
  p.line([[111, 268], [111, 250], [124, 250]], 3, deep);
  p.line([[188, 250], [201, 250], [201, 268]], 3, deep);
  p.rect(208, 404, 70, 43, paper);
  p.polygon([[198, 405], [215, 380], [265, 380], [288, 406]], red);
  p.rect(225, 414, 11, 33, deep);
  p.rect(248, 413, 16, 15, mix(deep, 0.75));
  const pine = (x2, y, h, c) => {
    p.rect(x2 - h * 0.021, y - h * 0.8, h * 0.042, h * 0.8, c);
    for (let i2 = 0; i2 < 3; i2++) {
      const b = y - h * (0.52 - 0.218 * i2), w = h * (0.125 + 0.047 * i2);
      p.polygon([[x2 - w, b], [x2, b - h * 0.49], [x2 + w, b], [x2, b - h * 0.053]], c);
    }
  };
  for (const [x2, y, h] of [[18, 440, 140], [65, 448, 104], [91, 445, 63], [294, 503, 83], [323, 523, 56]]) pine(x2, y, h, deep);
  p.polygon([[405, 656], [545, 656], [525, 671], [427, 671]], deep);
  p.line([[473, 543], [473, 658]], 4, deep);
  p.polygon([[467, 556], [419, 647], [467, 647]], red);
  p.polygon([[480, 575], [480, 647], [536, 647]], paper);
  p.rect(444, 677, 78, 5, deep);
  p.polygon([[0, 686], [78, 714], [104, 754], [154, 735], [197, 788], [278, 797], [344, 861], [408, 900], [0, 900]], deep);
  p.polygon([[600, 754], [548, 780], [523, 834], [463, 849], [410, 900], [600, 900]], mix(deep, 0.84));
  pine(34, 789, 231, deep);
  pine(91, 813, 158, deep);
  pine(186, 870, 139, deep);
  pine(555, 896, 182, deep);
  p.polygon([[0, 809], [103, 842], [128, 877], [235, 900], [0, 900]], mix(red, 0.88));
  p.polygon([[600, 854], [528, 900], [600, 900]], red);
}
function fern(p) {
  p.disk(330, 335, 233, mix(red, 0.25));
  p.disk(439, 180, 81, mix(red, 0.9));
  function leaf(a, b, w, c) {
    const dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy);
    const edge = (t, side) => {
      const bend = Math.sin(t * Math.PI) * (side + 0.27) * w;
      return [a[0] + t * dx + bend * dy / length, a[1] + t * dy - bend * dx / length];
    };
    const sides = [];
    for (let j = 0; j <= 13; j++) sides.push(edge(j / 13, 1));
    for (let j = 12; j > 0; j--) sides.push(edge(j / 13, -1));
    p.polygon(sides, c);
    p.line([a, edge(0.44, 0), edge(0.8, 0)], Math.max(1.6, w / 10), mix(paper, 0.82, c));
  }
  function stalk(base, theta, length, turn, wide) {
    const at = (t) => polar(...base, theta + turn * t, length * t);
    p.line(Array.from({ length: 45 }, (_, i2) => at(i2 / 44)), 5, deep);
    for (let j = 0; j < 11; j++) {
      const t = 0.19 + j * 0.069;
      for (const side of [-1, 1]) {
        const root = at(t + side * 0.011);
        const d = wide * (0.33 + 0.76 * Math.sin(Math.PI * t));
        const end = polar(...root, theta + 2 * turn * t + side * (1.11 - 0.52 * t), d);
        leaf(root, end, d * (0.15 + 0.035 * p.random()), mix(deep, 0.58 + 0.42 * p.random()));
      }
    }
    leaf(at(0.92), polar(...at(1), theta + turn * 2, 62), 17, deep);
  }
  stalk([268, 846], -2.25, 476, 0.23, 99);
  stalk([239, 836], -1.385, 687, -0.205, 134);
  stalk([216, 866], -1.063, 540, 0.085, 114);
  p.line([[134, 845], [253, 799], [307, 746], [365, 716], [439, 724], [492, 774]], 6, red);
  for (let j = 0; j < 9; j++) {
    const x2 = 316 + j * 21, y = 728 + Math.pow(0.29 * j - 1.03, 2) * 24;
    p.line([[x2, y], [x2 + 5, y + 29]], 4, deep);
    p.disk(x2 + 6, y + 38, 14 + p.random() * 5, mix(red, 0.75 + p.random() * 0.25));
  }
}
function orbit(p) {
  const ring = (x2, y, r, h, a, color2, width, from = 0, to = tau) => {
    const points = [];
    for (let j = 0; j <= 180; j++) {
      const t = from + (to - from) * j / 180;
      const u = Math.cos(t) * r, v = Math.sin(t) * h;
      points.push([x2 + u * Math.cos(a) - v * Math.sin(a), y + v * Math.cos(a) + u * Math.sin(a)]);
    }
    p.line(points, width, color2);
  };
  for (let i2 = 0; i2 < 13; i2++) ring(276, 420, 242 - i2 * 8, 318 - i2 * 9, 0.27, mix(deep, 0.23 + i2 * 0.04), 3, 0.12, 4.5);
  p.disk(305, 438, 147, deep);
  p.disk(344, 406, 98, paper);
  p.disk(344, 406, 74, red);
  p.disk(323, 377, 41, mix(red, 0.43));
  for (let i2 = 0; i2 < 6; i2++) ring(299, 447, 278 - i2 * 7, 92 - i2 * 6, -0.55, i2 % 2 ? red : mix(red, 0.45), 4, 0, Math.PI * 1.13);
  p.disk(155, 170, 56, red);
  p.disk(460, 677, 63, mix(deep, 0.78));
  p.disk(474, 662, 31, paper);
  for (let i2 = 0; i2 < 140; i2++) {
    const x2 = 30 + p.random() * 540, y = 35 + p.random() * 830;
    if (Math.hypot(x2 - 305, y - 438) < 160) continue;
    if (i2 % 9 === 0) {
      p.rect(x2 - 8, y - 1, 16, 2, deep);
      p.rect(x2 - 1, y - 8, 2, 16, deep);
    } else p.disk(x2, y, 1.7 + p.random() * 3, i2 % 3 ? deep : red);
  }
  for (let i2 = 0; i2 < 12; i2++) p.rect(34 + i2 * 14, 806, 6, 23 + i2 % 3 * 8, i2 % 4 ? deep : red);
}
function sampleImage(sample, width = 720) {
  if (!Number.isInteger(width) || width < 96 || width > 1600)
    throw new Error("Use a sample width of 96–1600 pixels.");
  const canvas = new Press(width);
  switch (sample) {
    case "inlet":
      inlet(canvas);
      break;
    case "fern":
      fern(canvas);
      break;
    case "orbit":
      orbit(canvas);
      break;
    default:
      throw new Error("Unknown sample.");
  }
  return canvas.image;
}

// src/engine/geometry.ts
function tooDense(limit) {
  throw new Error("Dense plot exceeds " + limit + ". Increase spacing, use fewer pens or choose a smaller page.");
}
var Budget = class {
  paths = 0;
  points = 0;
  remaining = 64e6;
  work(n) {
    this.remaining -= n;
    if (this.remaining < 0) tooDense("64 million sampling and tracing steps");
  }
  add(stroke) {
    this.points += stroke.length;
    if (++this.paths > MAX_PATHS) tooDense("120,000 strokes");
    if (this.points > MAX_POINTS) tooDense("480,000 points");
  }
};
function point(x2, y) {
  return [Math.round(x2 * 1e3) / 1e3, Math.round(y * 1e3) / 1e3];
}

// src/engine/contour.ts
function simplify(path, tolerance, budget) {
  const last = path.length - 1;
  const pending = [0, last];
  const keep = new Uint8Array(path.length);
  keep[0] = keep[last] = 1;
  while (pending.length) {
    const end = pending.pop(), start = pending.pop();
    const [x2, y] = path[start];
    const dx = path[end][0] - x2, dy = path[end][1] - y;
    const norm = dx * dx + dy * dy;
    let at = 0, farthest = tolerance * tolerance;
    budget.work(end - start);
    for (let i2 = start + 1; i2 < end; i2++) {
      const u = path[i2][0] - x2, v = path[i2][1] - y;
      const t = norm ? Math.max(0, Math.min(1, (u * dx + v * dy) / norm)) : 0;
      const d = (u - t * dx) ** 2 + (v - t * dy) ** 2;
      if (d > farthest) {
        farthest = d;
        at = i2;
      }
    }
    if (at) {
      keep[at] = 1;
      pending.push(start, at, at, end);
    }
  }
  return path.filter((_, i2) => keep[i2]);
}
function limitSlope(v, stride, sx, sy) {
  const diagonal = Math.hypot(sx, sy);
  for (const dir of [1, -1]) {
    const begin = dir === 1 ? stride + 1 : v.length - stride - 2;
    const end = v.length - 1 - begin;
    for (let i2 = begin; i2 !== end; i2 += dir) {
      const j = i2 - dir * stride;
      v[i2] = Math.min(
        v[i2],
        v[i2 - dir] + sx,
        v[j] + sy,
        v[j - 1] + diagonal,
        v[j + 1] + diagonal
      );
    }
  }
}
function contour(f, recipe, pen, budget, emit) {
  const step = Math.max(0.12, Math.min(0.4, recipe.spacing / 4));
  const nx = Math.ceil((f.right - f.left) / step), ny = Math.ceil((f.bottom - f.top) / step);
  const dx = (f.right - f.left) / nx, dy = (f.bottom - f.top) / ny;
  const stride = nx + 3, size = stride * (ny + 3);
  if (size > 25e5) tooDense("2.5 million contour grid nodes per pen");
  budget.work(size * 3);
  const values = new Float32Array(size);
  for (let y = 0; y <= ny; y++) {
    for (let x2 = 0; x2 <= nx; x2++) {
      values[(y + 1) * stride + x2 + 1] = f.at(f.left + x2 * dx, f.top + y * dy);
    }
  }
  const levels = Math.min(32, Math.max(3, Math.round(14 / recipe.spacing)));
  const ramp = levels * Math.max(recipe.spacing * 0.82, pen.width * 1.15);
  limitSlope(values, stride, dx / ramp, dy / ramp);
  let peak = 0;
  for (let i2 = 0; i2 < size; i2++) peak = Math.max(peak, values[i2]);
  const tolerance = Math.min(0.18, step * 0.4, pen.width * 0.28 + 0.04);
  const next = new Uint32Array(2 * size);
  for (let k = 0; k < levels; k++) {
    const level = (k + 0.2) / levels;
    if (level > peak) break;
    budget.work(size);
    for (let y = 0; y < ny + 2; y++) {
      for (let i2 = y * stride, end = i2 + nx + 2; i2 < end; i2++) {
        const a = values[i2], b = values[i2 + 1], c = values[i2 + stride + 1], d = values[i2 + stride];
        const mask = +(a >= level) | +(b >= level) << 1 | +(c >= level) << 2 | +(d >= level) << 3;
        if (mask === 0 || mask === 15) continue;
        const top = 2 * i2, left = top + 1, right = top + 3, bottom = top + 2 * stride;
        switch (mask) {
          case 1:
            next[top] = left;
            break;
          case 2:
            next[right] = top;
            break;
          case 3:
            next[right] = left;
            break;
          case 4:
            next[bottom] = right;
            break;
          case 5:
            if ((a - level) * (c - level) > (b - level) * (d - level)) {
              next[top] = right;
              next[bottom] = left;
            } else {
              next[top] = left;
              next[bottom] = right;
            }
            break;
          case 6:
            next[bottom] = top;
            break;
          case 7:
            next[bottom] = left;
            break;
          case 8:
            next[left] = bottom;
            break;
          case 9:
            next[top] = bottom;
            break;
          case 10:
            if ((b - level) * (d - level) > (a - level) * (c - level)) {
              next[right] = bottom;
              next[left] = top;
            } else {
              next[right] = top;
              next[left] = bottom;
            }
            break;
          case 11:
            next[right] = bottom;
            break;
          case 12:
            next[left] = right;
            break;
          case 13:
            next[top] = right;
            break;
          case 14:
            next[left] = top;
            break;
        }
      }
    }
    for (let start = 2; start < next.length; start += 2) {
      if (!next[start]) continue;
      const path = [];
      let edge = start;
      do {
        const i2 = edge >> 1, vertical = edge & 1;
        const t = (level - values[i2]) / (values[i2 + (vertical ? stride : 1)] - values[i2]);
        const x2 = i2 % stride - 1 + (vertical ? 0 : t);
        const y = Math.floor(i2 / stride) - 1 + (vertical ? t : 0);
        const p = point(f.left + dx * Math.max(0, Math.min(nx, x2)), f.top + dy * Math.max(0, Math.min(ny, y)));
        const prev = path.at(-1);
        if (!prev || prev[0] !== p[0] || prev[1] !== p[1]) path.push(p);
        if (path.length > 2e5) tooDense("200,000 vertices in one unsimplified contour");
        const successor = next[edge];
        next[edge] = 0;
        edge = successor;
      } while (edge !== start);
      if (path.length < 3) continue;
      if (path[0][0] !== path.at(-1)[0] || path[0][1] !== path.at(-1)[1]) path.push(path[0]);
      const clean = simplify(path, tolerance, budget);
      if (clean.length >= 4) emit(clean);
    }
  }
}

// src/engine/ink.ts
var clamp = (n) => Math.min(1, Math.max(0, n));
function rgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
}
function separate(image, recipe) {
  const paper2 = rgb(recipe.paper.color);
  const inks = recipe.pens.map((pen) => {
    const [r, g, b] = rgb(pen.color).map((v, i2) => paper2[i2] - v);
    const norm = r * r + g * g + b * b;
    return { r, g, b, norm, inverse: 0, amount: 0, plane: new Uint8Array(image.width * image.height) };
  });
  const curve = Float64Array.from({ length: 256 }, (_, v) => clamp((v / 255 - 0.5) * (recipe.invert ? -recipe.contrast : recipe.contrast) + 0.5 + recipe.brightness));
  const { data } = image;
  for (let p = 0, i2 = 0; p < data.length; p += 4, i2++) {
    const alpha = data[p + 3];
    if (!alpha) continue;
    let r = paper2[0] - curve[data[p]];
    let g = paper2[1] - curve[data[p + 1]];
    let b = paper2[2] - curve[data[p + 2]];
    const target = r * r + g * g + b * b;
    if (target < 1e-12) continue;
    if (inks.length === 1) {
      const ink = inks[0];
      if (ink.norm) ink.plane[i2] = Math.round(alpha * clamp((ink.r * r + ink.g * g + ink.b * b) / ink.norm));
      continue;
    }
    let best = 0, first = inks[0], initial = 0;
    for (const ink of inks) {
      const dot = ink.r * r + ink.g * g + ink.b * b;
      ink.amount = 0;
      ink.inverse = 0;
      if (dot <= 0) continue;
      const match = dot * dot / (target * ink.norm);
      ink.inverse = 1 / (ink.norm * (1 + 0.55 * (1 - match)));
      const amount = clamp(dot * ink.inverse);
      const gain = amount * (2 * dot - amount * ink.norm);
      if (gain > best) {
        best = gain;
        first = ink;
        initial = amount;
      }
    }
    if (!best) continue;
    first.amount = initial;
    r -= initial * first.r;
    g -= initial * first.g;
    b -= initial * first.b;
    for (let pass = 0; pass < 8 && target - best > 1e-9; pass++) {
      let maxDelta = 0;
      for (const ink of inks) {
        if (!ink.inverse) continue;
        const next = clamp((r * ink.r + g * ink.g + b * ink.b + ink.norm * ink.amount) * ink.inverse);
        const delta = next - ink.amount;
        maxDelta = Math.max(maxDelta, Math.abs(delta));
        ink.amount = next;
        r -= delta * ink.r;
        g -= delta * ink.g;
        b -= delta * ink.b;
      }
      if (maxDelta < 1e-3) break;
    }
    let peak = 0;
    for (const ink of inks) peak = Math.max(peak, ink.amount);
    for (const ink of inks) {
      const strength = peak ? clamp((ink.amount / peak - 0.035) / 0.055) : 0;
      ink.plane[i2] = Math.round(alpha * ink.amount * strength);
    }
  }
  return inks.map((ink) => ink.plane);
}
function field(image, plane, recipe, pen) {
  const { width: w, height: h } = image;
  const { rotation } = recipe;
  const [width, height] = rotation % 180 ? [h, w] : [w, h];
  const [base, sx, sy] = rotation === 90 ? [w * (h - 1), -w, 1] : rotation === 180 ? [w * h - 1, -1, -w] : rotation === 270 ? [w - 1, w, -1] : [0, 1, w];
  const area = drawingArea(recipe);
  const fit = recipe.fit === "cover" ? Math.max : Math.min;
  const scale2 = fit(area.width / width, area.height / height);
  const x0 = (recipe.paper.width - scale2 * width) / 2;
  const y0 = (recipe.paper.height - scale2 * height) / 2;
  const left = Math.ceil((Math.max(area.x, x0) + pen.width / 2) * 1e3) / 1e3;
  const top = Math.ceil((Math.max(area.y, y0) + pen.width / 2) * 1e3) / 1e3;
  const right = Math.floor((recipe.paper.width - left) * 1e3) / 1e3;
  const bottom = Math.floor((recipe.paper.height - top) * 1e3) / 1e3;
  if (left >= right || top >= bottom || !plane.some(Boolean)) return;
  return {
    left,
    top,
    right,
    bottom,
    at(x2, y) {
      const u = Math.max(0, Math.min(width - 1, (x2 - x0) / scale2 - 0.5));
      const v = Math.max(0, Math.min(height - 1, (y - y0) / scale2 - 0.5));
      const i2 = Math.floor(u), j = Math.floor(v);
      const a = base + i2 * sx + j * sy;
      const dx = i2 + 1 < width ? sx : 0, dy = j + 1 < height ? sy : 0;
      const upper = plane[a] + (u - i2) * (plane[a + dx] - plane[a]);
      const lower = plane[a + dy] + (u - i2) * (plane[a + dy + dx] - plane[a + dy]);
      return (upper + (v - j) * (lower - upper)) / 255;
    }
  };
}

// src/engine/marks.ts
function randomStream(seed) {
  return () => {
    seed = seed + 2654435769 >>> 0;
    let x2 = seed;
    x2 = Math.imul(x2 ^ x2 >>> 16, 569420461);
    x2 = Math.imul(x2 ^ x2 >>> 15, 1935289751);
    return ((x2 ^ x2 >>> 15) >>> 0) / 4294967296;
  };
}
function hatch(f, recipe, pen, index, budget, emit) {
  const random = randomStream(recipe.seed + index * 997);
  const cx = (f.left + f.right) / 2, cy = (f.top + f.bottom) / 2;
  const w = f.right - f.left, h = f.bottom - f.top;
  const pitch = Math.max(recipe.spacing, pen.width * 1.05);
  const step = Math.max(0.09, Math.min(0.28, pitch * 0.25, recipe.minStroke * 0.45));
  function sweep(angle, gap, low, high) {
    const theta = angle * Math.PI / 180;
    const dx = Math.cos(theta), dy = Math.sin(theta);
    const span = w * Math.abs(dy) + h * Math.abs(dx);
    const rows = Math.max(1, Math.floor(span / gap));
    const phase = random();
    for (let row = 0; row < rows; row++) {
      const rank = (phase + row * 0.61803398875) % 1;
      const level = low + (high - low) * (5e-3 + 0.99 * rank);
      const offset = (row - (rows - 1) / 2) * gap;
      const x2 = cx - dy * offset, y = cy + dx * offset;
      let start = -Infinity, end = Infinity;
      if (Math.abs(dx) > 1e-10) {
        const a = (f.left - x2) / dx, b = (f.right - x2) / dx;
        start = Math.min(a, b);
        end = Math.max(a, b);
      }
      if (Math.abs(dy) > 1e-10) {
        const a = (f.top - y) / dy, b = (f.bottom - y) / dy;
        start = Math.max(start, Math.min(a, b));
        end = Math.min(end, Math.max(a, b));
      }
      if (end - start < recipe.minStroke) continue;
      const n = Math.ceil((end - start) / step);
      const dt = (end - start) / n;
      budget.work(n + 1);
      let prev = f.at(x2 + start * dx, y + start * dy);
      let from = start;
      for (let j = 1; j <= n; j++) {
        const t = start + dt * j;
        const value = f.at(x2 + t * dx, y + t * dy);
        if (value >= level !== prev >= level) {
          const cut = t - dt * (value - level) / (value - prev);
          if (value >= level) from = cut;
          else emit([point(x2 + from * dx, y + from * dy), point(x2 + cut * dx, y + cut * dy)]);
        }
        prev = value;
      }
      if (prev >= level) emit([point(x2 + from * dx, y + from * dy), point(x2 + end * dx, y + end * dy)]);
    }
  }
  if (recipe.style === "hatch") sweep(pen.angle, pitch, 0, 1);
  else {
    sweep(pen.angle, pitch, 0, 0.83);
    sweep(pen.angle + 90, pitch, 0.22, 1);
    sweep(pen.angle + 45, pitch * 1.65, 0.68, 1);
  }
}
function stipple(f, recipe, pen, index, budget, emit) {
  const random = randomStream(recipe.seed + index * 997);
  const dash = Math.max(recipe.minStroke, 0.55 * pen.width) + 2e-3;
  const pitch = Math.max(recipe.spacing, 1.25 * pen.width, 1.2 * dash);
  const dy = pitch * Math.sqrt(3) / 2;
  const theta = pen.angle * Math.PI / 180;
  const dxPen = Math.cos(theta) * dash / 2, dyPen = Math.sin(theta) * dash / 2;
  const intervals = Math.ceil(dash / 0.25);
  const phase = random(), offset = random();
  for (let row = 0; row * dy < f.bottom - f.top + dy; row++) {
    const y = f.top + (row + offset) * dy;
    budget.work(Math.ceil((f.right - f.left) / pitch) + 2);
    site: for (let x2 = f.left + (row % 2 * 0.5 + phase - 1) * pitch; x2 <= f.right + pitch * 0.2; x2 += pitch) {
      const a = random() * 2 * Math.PI;
      const r = 0.2 * pitch * Math.sqrt(random());
      const u = x2 + r * Math.cos(a), v = y + r * Math.sin(a);
      if (u < f.left + Math.abs(dxPen) || u > f.right - Math.abs(dxPen) || v < f.top + Math.abs(dyPen) || v > f.bottom - Math.abs(dyPen)) continue;
      if (random() >= f.at(u, v)) continue;
      budget.work(intervals + 1);
      for (let i2 = 0; i2 <= intervals; i2++) {
        const t = 2 * i2 / intervals - 1;
        if (!f.at(u + t * dxPen, v + t * dyPen)) continue site;
      }
      emit([point(u - dxPen, v - dyPen), point(u + dxPen, v + dyPen)]);
    }
  }
}

// src/engine/route.ts
function route(marks, art, optimize, width, height) {
  const original = marks.concat(art);
  const travel = distances(original).travelMm;
  const beforeMm = Number(travel.toFixed(8));
  if (!optimize || !art.length) return { strokes: original, beforeMm };
  let leaves = 1;
  while (leaves < art.length) leaves *= 4;
  const firstLeaf = (leaves - 1) / 3;
  const count = new Uint32Array(firstLeaf + leaves);
  const buckets = new Array(leaves);
  const leafOf = new Uint32Array(2 * art.length);
  const position = new Uint32Array(2 * art.length);
  const endpoints = [];
  for (const path of art) {
    for (const p of [path[0], path[path.length - 1]]) {
      let node = 0, x2 = p[0] / width, y = p[1] / height;
      while (node < firstLeaf) {
        count[node]++;
        const right = +(x2 >= 0.5), bottom = +(y >= 0.5);
        node = 4 * node + 1 + right + 2 * bottom;
        x2 = 2 * x2 - right;
        y = 2 * y - bottom;
      }
      count[node]++;
      const bucket = buckets[node - firstLeaf] ??= [];
      leafOf[endpoints.length] = node;
      position[endpoints.length] = bucket.length;
      bucket.push(endpoints.length);
      endpoints.push(p);
    }
  }
  function remove(id) {
    const leaf = leafOf[id];
    const bucket = buckets[leaf - firstLeaf];
    const last = bucket.pop();
    if (last !== id) {
      bucket[position[id]] = last;
      position[last] = position[id];
    }
    for (let node = leaf; node >= 0; node = node - 1 >> 2) count[node]--;
  }
  let tip = marks.at(-1)?.at(-1) ?? [0, 0];
  let best = 0, nearest = Infinity, nodes = 0, probes = 0;
  function search(node, x2, y, w, h) {
    if (!count[node] || nodes >= 128 || probes >= 128) return;
    const dx = Math.max(0, x2 - tip[0], tip[0] - x2 - w);
    const dy = Math.max(0, y - tip[1], tip[1] - y - h);
    if (dx * dx + dy * dy >= nearest) return;
    nodes++;
    if (node >= firstLeaf) {
      for (const id of buckets[node - firstLeaf]) {
        const p = endpoints[id];
        const d = (tip[0] - p[0]) ** 2 + (tip[1] - p[1]) ** 2;
        if (d < nearest) {
          nearest = d;
          best = id;
        }
        if (++probes >= 128) break;
      }
      return;
    }
    const hw = w / 2, hh = h / 2;
    const u = tip[0] - x2 - hw, v = tip[1] - y - hh;
    const near = +(u >= 0) + 2 * +(v >= 0);
    const axis = Math.abs(u) <= Math.abs(v) ? 1 : 2;
    for (let i2 = 0; i2 < 4; i2++) {
      const q = near ^ (i2 === 1 ? axis : i2 === 2 ? 3 - axis : i2);
      search(4 * node + 1 + q, x2 + (q & 1) * hw, y + (q >> 1) * hh, hw, hh);
    }
  }
  const candidate = marks.slice();
  for (let i2 = 0; i2 < art.length; i2++) {
    nearest = Infinity;
    probes = nodes = 0;
    search(0, 0, 0, width, height);
    const path = art[best >> 1];
    candidate.push(best & 1 ? path.slice().reverse() : path);
    tip = endpoints[best ^ 1];
    remove(best);
    remove(best ^ 1);
  }
  const strokes = distances(candidate).travelMm < travel ? candidate : original;
  return { strokes, beforeMm };
}

// src/engine.ts
function renderPlot(image, recipe, progress) {
  image = validateRaster(image);
  recipe = structuredClone(validateRecipe(recipe));
  progress?.(0);
  const planes = separate(image, recipe);
  const budget = new Budget();
  const layers = [];
  progress?.(0.2);
  for (const [index, pen] of recipe.pens.entries()) {
    const art = [];
    const emit = (stroke) => {
      let length = 0;
      for (let i2 = 1; i2 < stroke.length; i2++) {
        length += Math.hypot(stroke[i2][0] - stroke[i2 - 1][0], stroke[i2][1] - stroke[i2 - 1][1]);
      }
      if (length < recipe.minStroke) return;
      budget.add(stroke);
      art.push(stroke);
    };
    const f = field(image, planes[index], recipe, pen);
    if (f) {
      switch (recipe.style) {
        case "contour":
          contour(f, recipe, pen, budget, emit);
          break;
        case "stipple":
          stipple(f, recipe, pen, index, budget, emit);
          break;
        default:
          hatch(f, recipe, pen, index, budget, emit);
      }
    }
    progress?.(0.2 + 0.76 * (index + 0.75) / recipe.pens.length);
    const marks = art.length ? registration(recipe) : [];
    for (const mark of marks) budget.add(mark);
    const plan = route(marks, art, recipe.optimize, recipe.paper.width, recipe.paper.height);
    layers.push({ penId: pen.id, ...plan });
    progress?.(0.2 + 0.76 * (index + 1) / recipe.pens.length);
  }
  const result = validatePlot({ format: "hatchatlas.plot/1", recipe, layers });
  progress?.(1);
  return result;
}

// node_modules/fflate/esm/index.mjs
import { createRequire } from "module";
var require2 = createRequire("/");
var _a;
var Worker;
var isMarkedAsUntransferable;
try {
  _a = require2("worker_threads"), Worker = _a.Worker, isMarkedAsUntransferable = _a.isMarkedAsUntransferable;
} catch (e) {
}
var u8 = Uint8Array;
var u16 = Uint16Array;
var i32 = Int32Array;
var fleb = new u8([
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  1,
  1,
  1,
  1,
  2,
  2,
  2,
  2,
  3,
  3,
  3,
  3,
  4,
  4,
  4,
  4,
  5,
  5,
  5,
  5,
  0,
  /* unused */
  0,
  0,
  /* impossible */
  0
]);
var fdeb = new u8([
  0,
  0,
  0,
  0,
  1,
  1,
  2,
  2,
  3,
  3,
  4,
  4,
  5,
  5,
  6,
  6,
  7,
  7,
  8,
  8,
  9,
  9,
  10,
  10,
  11,
  11,
  12,
  12,
  13,
  13,
  /* unused */
  0,
  0
]);
var clim = new u8([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]);
var freb = function(eb, start) {
  var b = new u16(31);
  for (var i2 = 0; i2 < 31; ++i2) {
    b[i2] = start += 1 << eb[i2 - 1];
  }
  var r = new i32(b[30]);
  for (var i2 = 1; i2 < 30; ++i2) {
    for (var j = b[i2]; j < b[i2 + 1]; ++j) {
      r[j] = j - b[i2] << 5 | i2;
    }
  }
  return { b, r };
};
var _a = freb(fleb, 2);
var fl = _a.b;
var revfl = _a.r;
fl[28] = 258, revfl[258] = 28;
var _b = freb(fdeb, 0);
var fd = _b.b;
var revfd = _b.r;
var rev = new u16(32768);
for (i = 0; i < 32768; ++i) {
  x = (i & 43690) >> 1 | (i & 21845) << 1;
  x = (x & 52428) >> 2 | (x & 13107) << 2;
  x = (x & 61680) >> 4 | (x & 3855) << 4;
  rev[i] = ((x & 65280) >> 8 | (x & 255) << 8) >> 1;
}
var x;
var i;
var hMap = (function(cd, mb, r) {
  var s = cd.length;
  var i2 = 0;
  var l = new u16(mb);
  for (; i2 < s; ++i2) {
    if (cd[i2])
      ++l[cd[i2] - 1];
  }
  var le = new u16(mb);
  for (i2 = 1; i2 < mb; ++i2) {
    le[i2] = le[i2 - 1] + l[i2 - 1] << 1;
  }
  var co;
  if (r) {
    co = new u16(1 << mb);
    var rvb = 15 - mb;
    for (i2 = 0; i2 < s; ++i2) {
      if (cd[i2]) {
        var sv = i2 << 4 | cd[i2];
        var r_1 = mb - cd[i2];
        var v = le[cd[i2] - 1]++ << r_1;
        for (var m = v | (1 << r_1) - 1; v <= m; ++v) {
          co[rev[v] >> rvb] = sv;
        }
      }
    }
  } else {
    co = new u16(s);
    for (i2 = 0; i2 < s; ++i2) {
      if (cd[i2]) {
        co[i2] = rev[le[cd[i2] - 1]++] >> 15 - cd[i2];
      }
    }
  }
  return co;
});
var flt = new u8(288);
for (i = 0; i < 144; ++i)
  flt[i] = 8;
var i;
for (i = 144; i < 256; ++i)
  flt[i] = 9;
var i;
for (i = 256; i < 280; ++i)
  flt[i] = 7;
var i;
for (i = 280; i < 288; ++i)
  flt[i] = 8;
var i;
var fdt = new u8(32);
for (i = 0; i < 32; ++i)
  fdt[i] = 5;
var i;
var flm = /* @__PURE__ */ hMap(flt, 9, 0);
var fdm = /* @__PURE__ */ hMap(fdt, 5, 0);
var shft = function(p) {
  return (p + 7) / 8 | 0;
};
var slc = function(v, s, e) {
  if (s == null || s < 0)
    s = 0;
  if (e == null || e > v.length)
    e = v.length;
  return new u8(v.subarray(s, e));
};
var ec = [
  "unexpected EOF",
  "invalid block type",
  "invalid length/literal",
  "invalid distance",
  "stream finished",
  "no stream handler",
  ,
  // determined by compression function
  "no callback",
  "invalid UTF-8 data",
  "invalid extra field",
  "date not in range 1980-2099",
  "filename too long",
  "stream finishing",
  "invalid zip data",
  // determined by unknown compression method
  "comment too long"
];
var err = function(ind, msg, nt) {
  var e = new Error(msg || ec[ind]);
  e.code = ind;
  if (Error.captureStackTrace)
    Error.captureStackTrace(e, err);
  if (!nt)
    throw e;
  return e;
};
var wbits = function(d, p, v) {
  v <<= p & 7;
  var o = p / 8 | 0;
  d[o] |= v;
  d[o + 1] |= v >> 8;
};
var wbits16 = function(d, p, v) {
  v <<= p & 7;
  var o = p / 8 | 0;
  d[o] |= v;
  d[o + 1] |= v >> 8;
  d[o + 2] |= v >> 16;
};
var hTree = function(d, mb) {
  var t = [];
  for (var i2 = 0; i2 < d.length; ++i2) {
    if (d[i2])
      t.push({ s: i2, f: d[i2] });
  }
  var s = t.length;
  var t2 = t.slice();
  if (s <= 1) {
    var c = s && t[0].s;
    var v = new u8(c + 1);
    v[c] = 1;
    return { t: v, l: 1 };
  }
  t.sort(function(a, b) {
    return a.f - b.f;
  });
  t.push({ s: -1, f: 25001 });
  var l = t[0], r = t[1], i0 = 0, i1 = 1, i22 = 2;
  t[0] = { s: -1, f: l.f + r.f, l, r };
  while (i1 != s - 1) {
    l = t[t[i0].f < t[i22].f ? i0++ : i22++];
    r = t[i0 != i1 && t[i0].f < t[i22].f ? i0++ : i22++];
    t[i1++] = { s: -1, f: l.f + r.f, l, r };
  }
  var maxSym = t2[0].s;
  for (var i2 = 1; i2 < s; ++i2) {
    if (t2[i2].s > maxSym)
      maxSym = t2[i2].s;
  }
  var tr = new u16(maxSym + 1);
  var mbt = ln(t[i1 - 1], tr, 0);
  if (mbt > mb) {
    var i2 = 0, dt = 0;
    var lft = mbt - mb, cst = 1 << lft;
    t2.sort(function(a, b) {
      return tr[b.s] - tr[a.s] || a.f - b.f;
    });
    for (; i2 < s; ++i2) {
      var i2_1 = t2[i2].s;
      if (tr[i2_1] > mb) {
        dt += cst - (1 << mbt - tr[i2_1]);
        tr[i2_1] = mb;
      } else
        break;
    }
    dt >>= lft;
    while (dt > 0) {
      var i2_2 = t2[i2].s;
      if (tr[i2_2] < mb)
        dt -= 1 << mb - tr[i2_2]++ - 1;
      else
        ++i2;
    }
    for (; i2 >= 0 && dt; --i2) {
      var i2_3 = t2[i2].s;
      if (tr[i2_3] == mb) {
        --tr[i2_3];
        ++dt;
      }
    }
    mbt = mb;
  }
  return { t: new u8(tr), l: mbt };
};
var ln = function(n, l, d) {
  return n.s == -1 ? Math.max(ln(n.l, l, d + 1), ln(n.r, l, d + 1)) : l[n.s] = d;
};
var lc = function(c) {
  var s = c.length;
  while (s && !c[--s])
    ;
  var cl = new u16(++s);
  var cli = 0, cln = c[0], cls = 1;
  var w = function(v) {
    cl[cli++] = v;
  };
  for (var i2 = 1; i2 <= s; ++i2) {
    if (c[i2] == cln && i2 != s)
      ++cls;
    else {
      if (!cln && cls > 2) {
        for (; cls > 138; cls -= 138)
          w(32754);
        if (cls > 2) {
          w(cls > 10 ? cls - 11 << 5 | 28690 : cls - 3 << 5 | 12305);
          cls = 0;
        }
      } else if (cls > 3) {
        w(cln), --cls;
        for (; cls > 6; cls -= 6)
          w(8304);
        if (cls > 2)
          w(cls - 3 << 5 | 8208), cls = 0;
      }
      while (cls--)
        w(cln);
      cls = 1;
      cln = c[i2];
    }
  }
  return { c: cl.subarray(0, cli), n: s };
};
var clen = function(cf, cl) {
  var l = 0;
  for (var i2 = 0; i2 < cl.length; ++i2)
    l += cf[i2] * cl[i2];
  return l;
};
var wfblk = function(out, pos, dat) {
  var s = dat.length;
  var o = shft(pos + 2);
  out[o] = s;
  out[o + 1] = s >> 8;
  out[o + 2] = out[o] ^ 255;
  out[o + 3] = out[o + 1] ^ 255;
  for (var i2 = 0; i2 < s; ++i2)
    out[o + i2 + 4] = dat[i2];
  return (o + 4 + s) * 8;
};
var wblk = function(dat, out, final, syms, lf, df, eb, li, bs, bl, p) {
  wbits(out, p++, final);
  ++lf[256];
  var _a2 = hTree(lf, 15), dlt = _a2.t, mlb = _a2.l;
  var _b2 = hTree(df, 15), ddt = _b2.t, mdb = _b2.l;
  var _c = lc(dlt), lclt = _c.c, nlc = _c.n;
  var _d = lc(ddt), lcdt = _d.c, ndc = _d.n;
  var lcfreq = new u16(19);
  for (var i2 = 0; i2 < lclt.length; ++i2)
    ++lcfreq[lclt[i2] & 31];
  for (var i2 = 0; i2 < lcdt.length; ++i2)
    ++lcfreq[lcdt[i2] & 31];
  var _e = hTree(lcfreq, 7), lct = _e.t, mlcb = _e.l;
  var nlcc = 19;
  for (; nlcc > 4 && !lct[clim[nlcc - 1]]; --nlcc)
    ;
  var flen = bl + 5 << 3;
  var ftlen = clen(lf, flt) + clen(df, fdt) + eb;
  var dtlen = clen(lf, dlt) + clen(df, ddt) + eb + 14 + 3 * nlcc + clen(lcfreq, lct) + 2 * lcfreq[16] + 3 * lcfreq[17] + 7 * lcfreq[18];
  if (bs >= 0 && flen <= ftlen && flen <= dtlen)
    return wfblk(out, p, dat.subarray(bs, bs + bl));
  var lm, ll, dm, dl;
  wbits(out, p, 1 + (dtlen < ftlen)), p += 2;
  if (dtlen < ftlen) {
    lm = hMap(dlt, mlb, 0), ll = dlt, dm = hMap(ddt, mdb, 0), dl = ddt;
    var llm = hMap(lct, mlcb, 0);
    wbits(out, p, nlc - 257);
    wbits(out, p + 5, ndc - 1);
    wbits(out, p + 10, nlcc - 4);
    p += 14;
    for (var i2 = 0; i2 < nlcc; ++i2)
      wbits(out, p + 3 * i2, lct[clim[i2]]);
    p += 3 * nlcc;
    var lcts = [lclt, lcdt];
    for (var it = 0; it < 2; ++it) {
      var clct = lcts[it];
      for (var i2 = 0; i2 < clct.length; ++i2) {
        var len = clct[i2] & 31;
        wbits(out, p, llm[len]), p += lct[len];
        if (len > 15)
          wbits(out, p, clct[i2] >> 5 & 127), p += clct[i2] >> 12;
      }
    }
  } else {
    lm = flm, ll = flt, dm = fdm, dl = fdt;
  }
  for (var i2 = 0; i2 < li; ++i2) {
    var sym = syms[i2];
    if (sym > 255) {
      var len = sym >> 18 & 31;
      wbits16(out, p, lm[len + 257]), p += ll[len + 257];
      if (len > 7)
        wbits(out, p, sym >> 23 & 31), p += fleb[len];
      var dst = sym & 31;
      wbits16(out, p, dm[dst]), p += dl[dst];
      if (dst > 3)
        wbits16(out, p, sym >> 5 & 8191), p += fdeb[dst];
    } else {
      wbits16(out, p, lm[sym]), p += ll[sym];
    }
  }
  wbits16(out, p, lm[256]);
  return p + ll[256];
};
var deo = /* @__PURE__ */ new i32([65540, 131080, 131088, 131104, 262176, 1048704, 1048832, 2114560, 2117632]);
var et = /* @__PURE__ */ new u8(0);
var dflt = function(dat, lvl, plvl, pre, post, st) {
  var s = st.z == null ? dat.length : st.z;
  var o = new u8(pre + s + 5 * (1 + Math.ceil(s / 7e3)) + post);
  var w = o.subarray(pre, o.length - post);
  var lst = st.l;
  var pos = (st.r || 0) & 7, wi = st.w || 0;
  if (lvl) {
    if (pos)
      w[0] = st.r >> 3;
    var opt = deo[lvl - 1];
    var n = opt >> 13, c = opt & 8191;
    var msk_1 = (1 << plvl) - 1;
    var prev = st.p || new u16(32768), head = st.h || new u16(msk_1 + 1);
    var bs1_1 = Math.ceil(plvl / 3), bs2_1 = 2 * bs1_1;
    var hsh = function(i3) {
      return (dat[i3] ^ dat[i3 + 1] << bs1_1 ^ dat[i3 + 2] << bs2_1) & msk_1;
    };
    var syms = new i32(25e3);
    var lf = new u16(288), df = new u16(32);
    var lc_1 = 0, eb = 0, i2 = st.i || 0, li = 0, bs = wi;
    for (; i2 + 2 < s; ++i2) {
      var hv = hsh(i2);
      var imod = i2 & 32767, pimod = head[hv];
      prev[imod] = pimod;
      head[hv] = imod;
      if (wi <= i2) {
        var rem = s - i2;
        if ((lc_1 > 7e3 || li > 24576) && (rem > 423 || !lst)) {
          pos = wblk(dat, w, 0, syms, lf, df, eb, li, bs, i2 - bs, pos);
          li = lc_1 = eb = 0, bs = i2;
          for (var j = 0; j < 286; ++j)
            lf[j] = 0;
          for (var j = 0; j < 30; ++j)
            df[j] = 0;
        }
        var l = 2, d = 0, ch_1 = c, dif = imod - pimod & 32767;
        if (rem > 2 && hv == hsh(i2 - dif)) {
          var maxn = Math.min(n, rem) - 1;
          var maxd = Math.min(32767, i2);
          var ml = Math.min(258, rem);
          while (dif <= maxd && --ch_1 && imod != pimod) {
            if (dat[i2 + l] == dat[i2 + l - dif]) {
              var nl = 0;
              for (; nl < ml && dat[i2 + nl] == dat[i2 + nl - dif]; ++nl)
                ;
              if (nl > l) {
                l = nl, d = dif;
                if (nl > maxn)
                  break;
                var mmd = Math.min(dif, nl - 2);
                var md = 0;
                for (var j = 0; j < mmd; ++j) {
                  var ti = i2 - dif + j & 32767;
                  var pti = prev[ti];
                  var cd = ti - pti & 32767;
                  if (cd > md)
                    md = cd, pimod = ti;
                }
              }
            }
            imod = pimod, pimod = prev[imod];
            dif += imod - pimod & 32767;
          }
        }
        if (d) {
          syms[li++] = 268435456 | revfl[l] << 18 | revfd[d];
          var lin = revfl[l] & 31, din = revfd[d] & 31;
          eb += fleb[lin] + fdeb[din];
          ++lf[257 + lin];
          ++df[din];
          wi = i2 + l;
          ++lc_1;
        } else {
          syms[li++] = dat[i2];
          ++lf[dat[i2]];
        }
      }
    }
    for (i2 = Math.max(i2, wi); i2 < s; ++i2) {
      syms[li++] = dat[i2];
      ++lf[dat[i2]];
    }
    pos = wblk(dat, w, lst, syms, lf, df, eb, li, bs, i2 - bs, pos);
    if (!lst) {
      st.r = pos & 7 | w[pos / 8 | 0] << 3;
      pos -= 7;
      st.h = head, st.p = prev, st.i = i2;
    }
  } else {
    var z = Math.max(s, wi + lst);
    for (var i2 = wi; i2 < z; i2 += 65535) {
      var e = i2 + 65535;
      if (e >= s) {
        w[pos / 8 | 0] = lst;
        e = s;
      }
      pos = wfblk(w, pos + 1, dat.subarray(i2, e));
    }
    st.i = s;
  }
  return slc(o, 0, pre + shft(pos) + post);
};
var crct = /* @__PURE__ */ (function() {
  var t = new Int32Array(256);
  for (var i2 = 0; i2 < 256; ++i2) {
    var c = i2, k = 9;
    while (--k)
      c = (c & 1 && -306674912) ^ c >>> 1;
    t[i2] = c;
  }
  return t;
})();
var crc = function() {
  var c = -1;
  return {
    p: function(d) {
      var cr = c;
      for (var i2 = 0; i2 < d.length; ++i2)
        cr = crct[cr & 255 ^ d[i2]] ^ cr >>> 8;
      c = cr;
    },
    d: function() {
      return ~c;
    }
  };
};
var adler = function() {
  var a = 1, b = 0;
  return {
    p: function(d) {
      var n = a, m = b;
      var l = d.length | 0;
      for (var i2 = 0; i2 != l; ) {
        var e = Math.min(i2 + 2655, l);
        for (; i2 < e; ++i2)
          m += n += d[i2];
        n = (n & 65535) + 15 * (n >> 16), m = (m & 65535) + 15 * (m >> 16);
      }
      a = n, b = m;
    },
    d: function() {
      a %= 65521, b %= 65521;
      return (a & 255) << 24 | (a & 65280) << 8 | (b & 255) << 8 | b >> 8;
    }
  };
};
var dopt = function(dat, opt, pre, post, st) {
  if (!st) {
    st = { l: 1 };
    if (opt.dictionary) {
      var dict = opt.dictionary.subarray(-32768);
      var newDat = new u8(dict.length + dat.length);
      newDat.set(dict);
      newDat.set(dat, dict.length);
      dat = newDat;
      st.w = dict.length;
    }
  }
  return dflt(dat, opt.level == null ? 6 : opt.level, opt.mem == null ? st.l ? Math.ceil(Math.max(8, Math.min(13, Math.log(dat.length))) * 1.5) : 20 : 12 + opt.mem, pre, post, st);
};
var mrg = function(a, b) {
  var o = {};
  for (var k in a)
    o[k] = a[k];
  for (var k in b)
    o[k] = b[k];
  return o;
};
var wbytes = function(d, b, v) {
  for (; v; ++b)
    d[b] = v, v >>>= 8;
};
var wbytes8 = function(d, b, v) {
  for (; v; ++b)
    v -= d[b] = v % 256, v /= 256;
};
var zlh = function(c, o) {
  var lv = o.level, fl2 = lv == 0 ? 0 : lv < 6 ? 1 : lv == 9 ? 3 : 2;
  c[0] = 120, c[1] = fl2 << 6 | (o.dictionary && 32);
  c[1] |= 31 - (c[0] << 8 | c[1]) % 31;
  if (o.dictionary) {
    var h = adler();
    h.p(o.dictionary);
    wbytes(c, 2, h.d());
  }
};
function deflateSync(data, opts) {
  return dopt(data, opts || {}, 0, 0);
}
function zlibSync(data, opts) {
  if (!opts)
    opts = {};
  var a = adler();
  a.p(data);
  var d = dopt(data, opts, opts.dictionary ? 6 : 2, 4);
  return zlh(d, opts), wbytes(d, d.length - 4, a.d()), d;
}
var fltn = function(d, p, t, o) {
  for (var k in d) {
    var val = d[k], n = p + k, op = o;
    if (Array.isArray(val))
      op = mrg(o, val[1]), val = val[0];
    if (ArrayBuffer.isView(val))
      t[n] = [val, op];
    else {
      t[n += "/"] = [new u8(0), op];
      fltn(val, n, t, o);
    }
  }
};
var te = typeof TextEncoder != "undefined" && /* @__PURE__ */ new TextEncoder();
var td = typeof TextDecoder != "undefined" && /* @__PURE__ */ new TextDecoder();
var tds = 0;
try {
  td.decode(et, { stream: true });
  tds = 1;
} catch (e) {
}
function strToU8(str, latin1) {
  if (latin1) {
    var ar_1 = new u8(str.length);
    for (var i2 = 0; i2 < str.length; ++i2)
      ar_1[i2] = str.charCodeAt(i2);
    return ar_1;
  }
  if (te)
    return te.encode(str);
  var l = str.length;
  var ar = new u8(str.length + (str.length >> 1));
  var ai = 0;
  var w = function(v) {
    ar[ai++] = v;
  };
  for (var i2 = 0; i2 < l; ++i2) {
    if (ai + 5 > ar.length) {
      var n = new u8(ai + 8 + (l - i2 << 1));
      n.set(ar);
      ar = n;
    }
    var c = str.charCodeAt(i2);
    if (c < 128 || latin1)
      w(c);
    else if (c < 2048)
      w(192 | c >> 6), w(128 | c & 63);
    else if (c > 55295 && c < 57344)
      c = 65536 + ((c & 1023) << 10) | str.charCodeAt(++i2) & 1023, w(240 | c >> 18), w(128 | c >> 12 & 63), w(128 | c >> 6 & 63), w(128 | c & 63);
    else
      w(224 | c >> 12), w(128 | c >> 6 & 63), w(128 | c & 63);
  }
  return slc(ar, 0, ai);
}
var exfl = function(ex) {
  var le = 0;
  if (ex) {
    for (var k in ex) {
      var l = ex[k].length;
      le += l + 4;
    }
  }
  if (le > 65535)
    err(9);
  return le;
};
var z64es = function(su, sc, lh) {
  return Math.max(su, sc, lh) > 4294967295 ? lh < 0 ? 20 : 28 : 0;
};
var wzh = function(d, b, f, fn, u, c, ce, co) {
  var fl2 = fn.length, col = co && co.length;
  var ex = f.extra, su = f.size;
  if (ex && ex[1])
    err(9);
  wbytes(d, b, ce >= 0 ? 33639248 : 67324752), b += 4;
  if (ce >= 0)
    d[b++] = 20, d[b++] = f.os;
  d[b] = 20, b += 2;
  d[b++] = f.flag << 1 | (c < 0 && 8), d[b++] = u && 8;
  d[b++] = f.compression, d[b++] = f.compression >> 8;
  var dt = new Date(f.mtime == null ? Date.now() : f.mtime), y = dt.getFullYear() - 1980;
  if (y < 0 || y > 119)
    err(10);
  wbytes(d, b, y << 25 | dt.getMonth() + 1 << 21 | dt.getDate() << 16 | dt.getHours() << 11 | dt.getMinutes() << 5 | dt.getSeconds() >> 1), b += 4;
  if (c >= 0) {
    var z64s = z64es(su, c, ce);
    if (z64s) {
      var z64e = new u8(z64s - 4);
      ex = mrg(ex || {}, { 1: z64e });
      wbytes8(z64e, 0, su);
      wbytes8(z64e, 8, c);
      if (ce >= 0) {
        wbytes8(z64e, 16, ce);
        ce = 4294967295;
      }
      su = c = 4294967295;
    }
    wbytes(d, b, f.crc);
    wbytes(d, b + 4, c);
    wbytes(d, b + 8, su);
  }
  wbytes(d, b + 12, fl2);
  wbytes(d, b + 14, exfl(ex)), b += 16;
  if (ce >= 0) {
    wbytes(d, b, col);
    wbytes(d, b + 6, f.attrs);
    wbytes(d, b + 10, ce), b += 14;
  }
  d.set(fn, b);
  b += fl2;
  for (var k in ex) {
    var exf = ex[k], l = exf.length;
    wbytes(d, b, +k);
    wbytes(d, b + 2, l);
    d.set(exf, b + 4), b += 4 + l;
  }
  if (col)
    d.set(co, b), b += col;
  return b;
};
var zfl = function(c, e) {
  return c > 65535 || e > 4294967295 ? 98 : 22;
};
var wzf = function(o, b, p, c, d, e) {
  if (c > 65535 || e > 4294967295) {
    wbytes(o, b, 101075792);
    o[b + 4] = 44;
    o[b + 12] = o[b + 14] = 45;
    wbytes8(o, b + 24, c);
    wbytes8(o, b + 32, c);
    wbytes8(o, b + 40, d);
    wbytes8(o, b + 48, e);
    wbytes(o, b + 56, 117853008);
    wbytes8(o, b + 64, b + p);
    o[b + 72] = 1;
    c = 65535, d = e = 4294967295, b += 76;
  }
  wbytes(o, b, 101010256);
  wbytes(o, b + 8, c);
  wbytes(o, b + 10, c);
  wbytes(o, b + 12, d);
  wbytes(o, b + 16, e);
};
function zipSync(data, opts) {
  if (!opts)
    opts = {};
  var r = /* @__PURE__ */ Object.create(null);
  var files = [];
  fltn(data, "", r, opts);
  var o = 0;
  var tot = 0;
  for (var fn in r) {
    var _a2 = r[fn], file = _a2[0], p = _a2[1];
    var compression = p.level == 0 ? 0 : 8;
    var f = strToU8(fn), s = f.length;
    var com = p.comment, m = com && strToU8(com), ms = m ? m.length : 0;
    var exl = exfl(p.extra);
    if (s > 65535)
      err(11);
    if (ms > 65535)
      err(15);
    var d = compression ? deflateSync(file, p) : file, l = d.length;
    var c = crc();
    c.p(file);
    files.push(mrg(p, {
      size: file.length,
      crc: c.d(),
      c: d,
      f,
      m,
      u: s != fn.length || m && com.length != ms,
      o,
      compression
    }));
    var linc = 30 + s + exl + z64es(file.length, l, -1) + l;
    tot += linc + 46 + s + exl + z64es(file.length, l, o) + ms;
    o += linc;
  }
  var out = new u8(tot + zfl(files.length, o)), oe = o, cdl = tot - o;
  for (var i2 = 0; i2 < files.length; ++i2) {
    var f = files[i2];
    out.set(f.c, wzh(out, f.o, f, f.f, f.u, f.c.length, -1));
    o = wzh(out, o, f, f.f, f.u, f.c.length, f.o, f.m);
  }
  wzf(out, o, 0, files.length, cdl, oe);
  return out;
}

// src/export/paths.ts
function paths(strokes, format) {
  const svg2 = format === "svg";
  const chunks = [];
  const batch = [];
  for (const stroke of strokes) {
    if (svg2) batch.push('    <path d="');
    for (let i2 = 0; i2 < stroke.length; i2++) {
      const [x2, y] = stroke[i2];
      if (svg2) batch.push(i2 ? "L" : "M", x2, " ", y);
      else batch.push(x2, " ", y, i2 ? " l\n" : " m\n");
      if (batch.length >= 16384) {
        chunks.push(batch.join(""));
        batch.length = 0;
      }
    }
    batch.push(svg2 ? '"/>\n' : "S\n");
  }
  chunks.push(batch.join(""));
  return chunks.join("");
}

// src/export/pdf.ts
var encoder = new TextEncoder();
var scale = 72 / 25.4;
function decimal(value) {
  return String(Number(value.toFixed(7)));
}
function rgb2(hex) {
  return [1, 3, 5].map((i2) => decimal(parseInt(hex.slice(i2, i2 + 2), 16) / 255)).join(" ");
}
function pdf(paper2, pages, calibration2 = false) {
  const width = decimal(paper2.width * scale), height = decimal(paper2.height * scale);
  const transform = `q
${decimal(scale)} 0 0 -${decimal(scale)} 0 ${height} cm
1 J 1 j
`;
  const pieces = [];
  const offsets = [0];
  let length = 0;
  function write(data) {
    const chunk = typeof data === "string" ? encoder.encode(data) : data;
    pieces.push(chunk);
    length += chunk.length;
  }
  function object2(body, stream) {
    const id = offsets.length;
    offsets.push(length);
    write(`${id} 0 obj
${body}
`);
    if (stream) {
      write("stream\n");
      write(stream);
      write("\nendstream\n");
    }
    write("endobj\n");
  }
  write("%PDF-1.4\n%âãÏÓ\n");
  const labels = calibration2 ? "0 << /P (Calibration ) /S /D >>" : "0 << /P (Composite) >> 1 << /P (Pen ) /S /D >>";
  object2(`<< /Type /Catalog /Pages 2 0 R /PageLabels << /Nums [${labels}] >> >>`);
  const kids = pages.map((_, i2) => `${i2 + 3} 0 R`).join(" ");
  object2(`<< /Type /Pages /Count ${pages.length} /Kids [${kids}] >>`);
  const resources = calibration2 ? "/Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> /F2 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >> >>" : "";
  const streams = /* @__PURE__ */ new Map();
  for (const page of pages) {
    const refs = page.map((content) => {
      if (!streams.has(content)) streams.set(content, `${3 + pages.length + streams.size} 0 R`);
      return streams.get(content);
    });
    object2(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << ${resources} >> /Contents [${refs.join(" ")}] >>`);
  }
  for (const stream of streams.keys()) {
    const data = zlibSync(encoder.encode(transform + stream + "\nQ\n"), { level: 6 });
    object2(`<< /Length ${data.length} /Filter /FlateDecode >>`, data);
  }
  const xref = length;
  write(`xref
0 ${offsets.length}
0000000000 65535 f 
`);
  for (const offset of offsets.slice(1)) write(`${String(offset).padStart(10, "0")} 00000 n 
`);
  write(`trailer
<< /Size ${offsets.length} /Root 1 0 R >>
startxref
${xref}
%%EOF
`);
  const bytes = new Uint8Array(length);
  let position = 0;
  for (const piece of pieces) {
    bytes.set(piece, position);
    position += piece.length;
  }
  return bytes;
}
function proof(plot) {
  const { paper: paper2, pens } = plot.recipe;
  const background = `${rgb2(paper2.color)} rg
0 0 ${paper2.width} ${paper2.height} re f
`;
  const inks = plot.layers.map(({ strokes }, i2) => `${rgb2(pens[i2].color)} RG
${pens[i2].width} w
` + paths(strokes, "pdf"));
  return pdf(paper2, [[background, ...inks], ...inks.map((ink) => [background, ink])]);
}

// src/export/calibration.ts
var dark = "#182e34";
var accent = "#007064";
var muted = "#435960";
var hairline = "#bccbc9";
var clamp2 = (lo, v, hi) => Math.max(lo, Math.min(v, hi));
var mm2 = (v) => Math.round(v * 1e3) / 1e3 + " mm";
function samples(spacing, pens) {
  const ratios = spacing * 0.75 < 0.25 ? [1, 1.25, 1.5] : spacing * 1.25 > 12 ? [0.5, 0.75, 1] : [0.75, 1, 1.25];
  const values = ratios.map((r) => r === 1 ? spacing : Math.round(spacing * r * 1e3) / 1e3);
  const widest = Math.max(...pens.map((pen) => pen.width));
  if (values[2] <= widest) values[2] = Math.round(widest * 1250) / 1e3;
  return values;
}
var Sheet = class {
  content = "";
  guides = false;
  // Only fixed ASCII copy and formatted numbers enter the PDF.
  text(x2, y, size, label, bold = false, color2 = dark) {
    const value = label.replace(/[()\\]/g, "\\$&");
    this.content += `${rgb2(color2)} rg BT /${bold ? "F2" : "F1"} ${decimal(size)} Tf 1 0 0 -1 ${decimal(x2)} ${decimal(y)} Tm (${value}) Tj ET
`;
  }
  line(x2, y, a, b, weight, color2) {
    this.content += `${rgb2(color2)} RG ${decimal(weight)} w ${decimal(x2)} ${decimal(y)} m ${decimal(a)} ${decimal(b)} l S
`;
  }
  ruler(x2, y, width, scale2) {
    const length = Math.floor((width - 10 * scale2) / 10) * 10;
    const size = Math.min(4, scale2 * 2.55);
    this.line(x2, y, x2 + length, y, 0.22, dark);
    for (let i2 = 0; i2 <= length; i2++) {
      const major = i2 % 10 === 0;
      this.line(x2 + i2, y, x2 + i2, y + (major ? 3 : i2 % 5 === 0 ? 2 : 1.25) * scale2, major ? 0.24 : 0.14, dark);
      if (major) {
        const label = String(i2);
        this.text(x2 + i2 - label.length * size * 0.278, y + 6.1 * scale2, size, label, false, muted);
      }
    }
    this.text(x2 + length + 3.8 * scale2, y + 6.1 * scale2, size, "mm", true, muted);
  }
  // Keep light inks visible. These are line-width references, not a
  // simulation of ink on paper (the proof uses the recipe background).
  field(x2, y, w, h, pen, pitch) {
    if (pitch !== void 0 && h >= 24) {
      this.guides = true;
      this.field(x2, y, w, Math.min(14, h * 0.4), pen, pitch);
      this.field(x2, y + h - 5, w, 5, pen, pitch);
      return;
    }
    const [r, g, b] = [1, 3, 5].map((i2) => parseInt(pen.color.slice(i2, i2 + 2), 16));
    if (0.299 * r + 0.587 * g + 0.114 * b > 165)
      this.content += `${rgb2(dark)} rg ${decimal(x2)} ${decimal(y)} ${decimal(w)} ${decimal(h)} re f
`;
    this.content += `${rgb2(pen.color)} RG ${pen.width} w
`;
    const inset = pen.width / 2 + 0.4;
    if (pitch === void 0) {
      const mid = decimal(y + h / 2);
      this.content += `${decimal(x2 + inset)} ${mid} m ${decimal(x2 + w - inset)} ${mid} l S
`;
    } else {
      const intervals = Math.floor((w - 2 * inset) / pitch);
      for (let i2 = 0; i2 <= intervals; i2++) {
        const at = decimal(x2 + w / 2 + (i2 - intervals / 2) * pitch);
        this.content += `${at} ${decimal(y + inset)} m ${at} ${decimal(y + h - inset)} l S
`;
      }
    }
  }
};
function calibration(recipe) {
  const { paper: paper2, pens, spacing } = recipe;
  const pitches = samples(spacing, pens);
  const { width, height } = paper2;
  const narrow = width < 104;
  const margin = Math.max(9, Math.min(width, height) * 0.083);
  const w = width - 2 * margin, h = height - 2 * margin;
  const rowUnits = narrow ? 26 : 19;
  const required = (narrow ? 39 : 48) + rowUnits * pens.length;
  const s = clamp2(0.82, Math.min(width / (narrow ? 78 : 128), h / required), 2.6);
  const header = clamp2(11 * s, h * 0.13, 17 * s);
  const ruler = clamp2(8 * s, h * 0.08, 11 * s);
  const footer = clamp2(7 * s, h * 0.09, 11 * s);
  const legend = narrow ? 0 : clamp2(6 * s, h * 0.055, 9 * s);
  const area = h - header - ruler - footer - legend;
  const rows = Math.max(1, Math.floor(area / (rowUnits * s) + 1e-9));
  const gutter = 6 * s;
  const columns = narrow ? 1 : Math.min(
    Math.ceil(pens.length / rows),
    Math.max(1, Math.floor((w + gutter) / (Math.max(86, 88 * s) + gutter)))
  );
  const capacity = rows * columns;
  const columnWidth = (w - gutter * (columns - 1)) / columns;
  const count = Math.ceil(pens.length / capacity);
  const crosses = registration({ ...recipe, paper: { ...paper2, marks: true } });
  const pages = [];
  for (let page = 0; page < count; page++) {
    let pitchLabel2 = function(x2, y, pitch) {
      const current = pitch === spacing;
      sheet.text(x2, y, 2.8 * s, mm2(pitch), current, current ? accent : muted);
    };
    var pitchLabel = pitchLabel2;
    const sheet = new Sheet();
    sheet.content = `${rgb2(dark)} RG 0.2 w
` + paths(crosses, "pdf");
    const first = page * capacity;
    const batch = pens.slice(first, first + capacity);
    const rowHeight = area / Math.ceil(batch.length / columns);
    const title = Math.min(7.2 * s, header * 0.43);
    const baseline = margin + title * 0.8;
    for (let i2 = 0; i2 < 4; i2++) {
      const x2 = margin + i2 * title * 0.29;
      sheet.line(x2, baseline, x2 + title * 0.35, baseline - title * 0.71, title * 0.14, accent);
    }
    sheet.text(margin + 1.55 * title, baseline, title, narrow ? "Pen test" : "Pen calibration", true);
    sheet.text(margin + w - 8 * s, baseline, 2.9 * s, `${page + 1} / ${count}`, true, muted);
    sheet.text(margin, margin + header * 0.74, 2.85 * s, narrow ? "Print at 100%. Align crosses." : "Print at 100%. Check the ruler and align the crosses.", false, muted);
    sheet.ruler(margin, margin + header, w, s);
    const top = margin + header + ruler;
    const labelWidth = (narrow ? 15 : 21) * s;
    const gap = 3 * s;
    const swatch = (columnWidth - labelWidth - 2 * gap) / 3;
    for (const [index, pen] of batch.entries()) {
      const x2 = margin + index % columns * (columnWidth + gutter);
      const y = top + legend + Math.floor(index / columns) * rowHeight;
      const number = "P" + String(first + index + 1).padStart(2, "0");
      sheet.line(x2, y, x2 + columnWidth, y, 0.2, hairline);
      if (narrow) {
        const band = Math.max(5.6 * s, 4.6);
        sheet.text(x2, y + band * 0.69, 3 * s, number, true);
        sheet.text(x2 + 8 * s, y + band * 0.69, 2.8 * s, mm2(pen.width));
        sheet.field(x2 + 24 * s, y + 0.3, columnWidth - 24 * s, band - 0.6, pen);
        const row = (rowHeight - band) / 3;
        pitches.forEach((pitch, k) => {
          const start = y + band + k * row;
          pitchLabel2(x2, start + row / 2 + s, pitch);
          sheet.field(x2 + labelWidth, start + s * 0.6, columnWidth - labelWidth, row - 1.2 * s, pen, pitch);
        });
      } else {
        const pad = Math.min(4 * s, rowHeight * 0.15);
        if (index < columns) sheet.text(x2, y - 2 * s, 2.7 * s, "PEN / NIB", true, muted);
        sheet.text(x2, y + pad + 3 * s, 3.8 * s, number, true);
        sheet.text(x2, y + pad + 7 * s, 2.8 * s, mm2(pen.width));
        sheet.field(x2, y + rowHeight - pad - 4.5 * s, labelWidth - gap, 4.5 * s, pen);
        pitches.forEach((pitch, k) => {
          const left = x2 + labelWidth + k * (swatch + gap);
          if (index < columns) pitchLabel2(left, y - 2 * s, pitch);
          sheet.field(left, y + pad, swatch, rowHeight - 2 * pad, pen, pitch);
        });
      }
    }
    const bottom = height - margin;
    sheet.line(margin, bottom - footer, margin + w, bottom - footer, 0.2, hairline);
    sheet.text(
      margin,
      bottom - footer * 0.48,
      2.7 * s,
      narrow ? "Bold = set spacing." : "Bold shows the set spacing, measured center to center.",
      true,
      accent
    );
    const tip = sheet.guides ? narrow ? "Join the ticks. Check dry lines." : "Join the ticks with your pen. Pick the closest lines still separate when dry." : narrow ? "Pick the closest distinct lines." : "Try real ink. Pick the closest lines that stay separate when dry.";
    sheet.text(margin, bottom, 2.7 * s, tip, false, muted);
    pages.push([sheet.content]);
  }
  return pdf(paper2, pages, true);
}

// src/export.ts
function penNumber(i2) {
  return String(i2 + 1).padStart(2, "0");
}
function layerName(pen, i2) {
  return `pen-${penNumber(i2)}-${pen.id}`;
}
function xml(name) {
  return name.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");
}
function group(plot, i2) {
  const pen = plot.recipe.pens[i2];
  const label = `${penNumber(i2)} ${xml(pen.name)}`;
  return `  <g id="${layerName(pen, i2)}" inkscape:groupmode="layer" inkscape:label="${label}" stroke="${pen.color}" stroke-width="${pen.width}">
` + paths(plot.layers[i2].strokes, "svg") + "  </g>\n";
}
function svg({ width, height }, groups) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" width="${width}mm" height="${height}mm" viewBox="0 0 ${width} ${height}" fill="none" stroke-linecap="round" stroke-linejoin="round">
` + groups + "</svg>\n";
}
function renderSVG(plot, layer) {
  validatePlot(plot);
  if (layer !== void 0 && (!Number.isInteger(layer) || layer < 0 || layer >= plot.layers.length))
    throw new Error("Unknown pen layer.");
  const groups = layer === void 0 ? plot.layers.map((_, i2) => group(plot, i2)).join("") : group(plot, layer);
  return svg(plot.recipe.paper, groups);
}
function proofPDF(plot) {
  return proof(validatePlot(plot));
}
function calibrationPDF(recipe) {
  return calibration(validateRecipe(recipe));
}
function stats(m) {
  return `${m.paths} ${m.paths === 1 ? "path" : "paths"}, ${m.points} points, ${m.inkMm.toFixed(2)} mm ink, ${m.travelMm.toFixed(2)} mm travel (was ${m.beforeMm.toFixed(2)} mm), ~${m.seconds.toFixed(1)} s`;
}
function guide(plot, total) {
  const { paper: paper2, pens, speed } = plot.recipe;
  const layers = pens.map((pen, i2) => [
    `P${penNumber(i2)}  ${JSON.stringify(pen.name)}  ${pen.color}  ${pen.width} mm nib`,
    `    ${layerName(pen, i2)}.svg  /  proof page ${i2 + 2}`,
    `    ${stats(metrics(plot, i2))}`
  ].join("\n"));
  return `HatchAtlas  /  Plot kit
${paper2.width} x ${paper2.height} mm  /  paper ${paper2.color}  /  margin ${paper2.margin} mm
Registration crosses ${paper2.marks ? "on each nonempty layer" : "off in the artwork"}.

1. Print calibration.pdf at 100% (actual size). Disable fit to page.
   Measure the ruler. Align the crosses and compare the samples with
   real ink on your paper. Bold marks the recipe spacing. Join matching
   ticks across the blank strips on taller sheets to test your nib.
2. Check proof.pdf. Page 1 shows the composite. Each following page
   shows one pen. Paper color is simulated. Ink, bleed and overprint
   can look different on your machine.
3. Import master.svg once OR use the separate SVGs in order below.
   Keep the page size, origin and orientation. Skip empty pens.
   Use centerline paths without fill or stroke expansion.
   Check machine limits, travel, clearance, pen order and registration
   in your plotting software. These files send no device commands.

Pen order
${layers.join("\n\n")}

Total  /  ${stats(total)}, ${total.swaps} ${total.swaps === 1 ? "swap" : "swaps"}
Estimates use ${speed.draw} mm/s drawing, ${speed.travel} mm/s travel, ${speed.lift} s per lift
and ${speed.swap} s per swap. Acceleration and drying time are excluded.
HatchAtlas accepts 1-5 pens, up to ${MAX_PATHS} paths and ${MAX_POINTS} points.
Your plotting software and machine may have lower limits.

recipe.json stores settings. plot.json includes settings and ordered
paths in millimetres from the top left. Neither stores source pixels
or photo metadata. Paths and pen names can still identify the subject.
Review the kit before sharing.
`;
}
function plotKit(plot) {
  const total = metrics(plot);
  const encoder2 = new TextEncoder();
  const { paper: paper2, pens } = plot.recipe;
  const groups = pens.map((_, i2) => group(plot, i2));
  const master = encoder2.encode(svg(paper2, groups.join("")));
  const files = { "master.svg": master };
  for (const [i2, pen] of pens.entries())
    files[layerName(pen, i2) + ".svg"] = pens.length === 1 ? master : encoder2.encode(svg(paper2, groups[i2]));
  files["proof.pdf"] = [proof(plot), { level: 0 }];
  files["calibration.pdf"] = calibration(plot.recipe);
  files["recipe.json"] = encoder2.encode(JSON.stringify(plot.recipe, null, 2) + "\n");
  files["plot.json"] = encoder2.encode(JSON.stringify(plot) + "\n");
  files["README.txt"] = encoder2.encode(guide(plot, total));
  return zipSync(files, { mtime: new Date(2e3, 0, 1, 12), level: 6 });
}

// src/cli.ts
var usage = `HatchAtlas 0.1.0 · Draw a page with real pen paths

  hatchatlas init --out recipe.json
  hatchatlas sample --sample inlet --out inlet.png
  hatchatlas render --sample fern --style contour --out fern.zip
  hatchatlas render --png coast.png --recipe recipe.json --out coast.zip
  hatchatlas render --plot plot.json --format svg --pen ember --out layer.svg
  hatchatlas inspect --plot plot.json
  hatchatlas calibrate --recipe recipe.json --out calibration.pdf

render takes one of --sample inlet|fern|orbit, --png FILE or --plot FILE.
  --format kit|svg|proof|plot       ZIP by default
  --pen ID                         A single layer of SVG
  --style hatch|crosshatch|contour|stipple
  --recipe FILE                    Overrides the default recipe

A saved plot already defines every path. Do not add --recipe or --style to it.
PNG input is a static non-interlaced PNG up to 4,194,304 pixels and 32 MiB.
Use the browser for larger photos, JPEG or WebP. Files stay local.
The command creates new files only. Inspect prints JSON to stdout.`;
function requireValue(ok, message) {
  if (!ok) throw new Error(message);
}
var commands = /* @__PURE__ */ new Map([
  ["init", ["out"]],
  ["sample", ["sample", "out"]],
  ["inspect", ["plot"]],
  ["calibrate", ["out", "recipe"]],
  ["render", ["sample", "png", "plot", "recipe", "style", "pen", "format", "out"]]
]);
function options(command, args) {
  const fields = commands.get(command);
  requireValue(fields, "Choose an action. See hatchatlas --help.");
  const available = Object.fromEntries(fields.map((field2) => [field2, { type: "string", multiple: true }]));
  const { values } = parseArgs({ options: available, args, strict: true, allowPositionals: false });
  const result = /* @__PURE__ */ new Map();
  for (const [field2, list] of Object.entries(values)) {
    requireValue(list && list.length === 1 && list[0], "Use --" + field2 + " once with a value.");
    result.set(field2, list[0]);
  }
  return result;
}
function read(path, maxBytes) {
  const fd2 = openSync(path, constants.O_RDONLY | (constants.O_NONBLOCK ?? 0));
  try {
    const info = fstatSync(fd2);
    requireValue(info.isFile() && info.size > 0 && info.size <= maxBytes, "Expected a nonempty regular file within the size limit.");
    const bytes = Buffer.alloc(info.size + 1);
    let pos = 0;
    while (pos < bytes.length) {
      const n = readSync(fd2, bytes, pos, bytes.length - pos, null);
      if (!n) break;
      pos += n;
    }
    requireValue(pos === info.size && fstatSync(fd2).mtimeMs === info.mtimeMs, "File changed while reading.");
    return bytes.subarray(0, pos);
  } finally {
    closeSync(fd2);
  }
}
function jsonFile(path, max) {
  return new TextDecoder("utf-8", { fatal: true }).decode(read(path, max));
}
function inputPNG(file) {
  const buffer = read(file, 32 * 1024 * 1024);
  const error = "Choose a complete static, non-interlaced PNG.";
  requireValue(buffer.length >= 45 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])), error);
  const width = buffer.readUInt32BE(16), height = buffer.readUInt32BE(20);
  requireValue(width > 0 && height > 0 && width * height <= MAX_PIXELS, "PNG dimensions exceed the pixel budget or are empty.");
  let count = 0, offset = 8, data = false, finished = false;
  while (offset < buffer.length) {
    requireValue(++count <= 8192 && offset + 12 <= buffer.length && !finished, error);
    const length = buffer.readUInt32BE(offset);
    const kind = buffer.toString("latin1", offset + 4, offset + 8);
    requireValue(offset + length + 12 <= buffer.length && /^[a-zA-Z]{4}$/.test(kind), error);
    if (offset === 8) {
      requireValue(kind === "IHDR" && length === 13 && buffer[26] === 0 && buffer[27] === 0 && buffer[28] === 0, error);
      const allowed = /* @__PURE__ */ new Map([[0, [1, 2, 4, 8, 16]], [2, [8, 16]], [3, [1, 2, 4, 8]], [4, [8, 16]], [6, [8, 16]]]);
      requireValue(allowed.get(buffer[25])?.includes(buffer[24]), "Unsupported PNG depth or color type.");
    } else {
      requireValue(!["IHDR", "acTL", "fcTL", "fdAT"].includes(kind), error);
      if (kind === "IDAT") data = true;
      if (kind === "IEND") {
        requireValue(data && length === 0, error);
        finished = true;
      }
    }
    offset += length + 12;
  }
  requireValue(finished, error);
  let decoded;
  try {
    decoded = import_pngjs.default.PNG.sync.read(buffer, { checkCRC: true });
  } catch {
    throw new Error("Unable to decode this PNG. Re-export a static copy.");
  }
  requireValue(width === decoded.width && height === decoded.height && decoded.data.length === width * height * 4, error);
  return { width, height, data: new Uint8ClampedArray(decoded.data) };
}
function main(args) {
  if (args.length === 1 && args[0] === "--version") return console.log("0.1.0");
  if (args.length === 1 && ["-h", "--help"].includes(args[0])) return process.stdout.write(usage + "\n");
  const [command, ...tail] = args;
  const opt = options(command, tail);
  const get = (key) => {
    const value = opt.get(key);
    requireValue(value, "Missing --" + key + ".");
    return value;
  };
  const recipe = () => opt.has("recipe") ? parseRecipe(jsonFile(get("recipe"), 65536)) : defaultRecipe();
  const saved = () => parsePlot(jsonFile(get("plot"), 24 * 1024 * 1024));
  if (command === "inspect") {
    const plot2 = saved();
    const pens = plot2.layers.map((layer, i2) => ({ id: layer.penId, ...metrics(plot2, i2) }));
    return console.log(JSON.stringify({ total: metrics(plot2), pens }, null, 2));
  }
  const out = get("out");
  const save = (content) => writeFileSync(out, content, { flag: "wx", mode: 384, flush: true });
  if (command === "init") return save(JSON.stringify(defaultRecipe(), null, 2) + "\n");
  if (command === "calibrate") return save(calibrationPDF(recipe()));
  const sample = () => sampleImage(get("sample"));
  if (command === "sample") {
    const { width, height, data } = sample();
    const image = new import_pngjs.default.PNG({ width, height });
    image.data.set(data);
    return save(import_pngjs.default.PNG.sync.write(image));
  }
  const format = opt.get("format") ?? "kit";
  requireValue(["svg", "kit", "proof", "plot"].includes(format), "Use --format svg, kit, proof or plot.");
  requireValue(!opt.has("pen") || format === "svg", "--pen requires --format svg.");
  requireValue(["sample", "png", "plot"].filter((k) => opt.has(k)).length === 1, "Select exactly one of --sample, --png and --plot.");
  let plot;
  if (opt.has("plot")) {
    requireValue(!opt.has("recipe") && !opt.has("style"), "A plot contains the finished geometry. Render the source image to change the recipe.");
    plot = saved();
  } else {
    const r = recipe();
    if (opt.has("style")) r.style = get("style");
    const image = opt.has("png") ? inputPNG(get("png")) : sample();
    plot = renderPlot(image, r);
  }
  if (format === "svg") {
    const layer = opt.has("pen") ? plot.layers.findIndex((x2) => x2.penId === get("pen")) : void 0;
    requireValue(layer !== -1, "No matching pen ID.");
    return save(renderSVG(plot, layer));
  }
  if (format === "proof") return save(proofPDF(plot));
  if (format === "plot") return save(JSON.stringify(plot) + "\n");
  return save(plotKit(plot));
}
try {
  main(process.argv.slice(2));
} catch (error) {
  const message = error instanceof Error ? error.message : "Unable to process this input.";
  const clean = JSON.stringify(message.slice(0, 420)).slice(1, -1).replace(/[\u007f-\u009f\u2028-\u202e\u2066-\u2069]/g, "?");
  process.stderr.write("hatchatlas: " + clean + "\n");
  process.exitCode = 2;
}
