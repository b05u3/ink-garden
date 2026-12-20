var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/core.js
var require_core = __commonJS({
  "src/core.js"(exports2, module2) {
    var day2 = (d) => [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, "0"),
      String(d.getDate()).padStart(2, "0")
    ].join("-");
    function shift(d, n) {
      return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
    }
    var fmt2 = (n) => n.toLocaleString();
    var words = (s) => (s.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}'’]*/gu) || []).length;
    function added2(tr) {
      if (!tr.docChanged || !["input", "delete", "move", "undo", "redo"].some(
        (t2) => tr.isUserEvent(t2)
      ) || tr.isUserEvent("undo") || tr.isUserEvent("redo") || tr.isUserEvent("move"))
        return 0;
      let n = 0;
      tr.changes.iterChanges((a, b, c, d, insert) => {
        if (c === d) return;
        const doc = tr.startState.doc;
        const l = doc.sliceString(Math.max(0, a - 2), a), r = doc.sliceString(b, b + 2);
        n += Math.max(
          0,
          words(l + insert.toString() + r) - words(l + doc.sliceString(a, b) + r)
        );
      });
      return n;
    }
    function periodBounds(today, period, anchor, weekStart = 1) {
      const d = anchor || today;
      if (period === "month")
        return [
          new Date(d.getFullYear(), d.getMonth(), 1, 12),
          new Date(d.getFullYear(), d.getMonth() + 1, 0, 12)
        ];
      if (period === "week") {
        const first = shift(d, -((d.getDay() + 7 - weekStart) % 7));
        return [first, shift(first, 6)];
      }
      if (period === "today") return [d, d];
      if (["3", "6", "rolling"].includes(period)) {
        const months = period === "rolling" ? 12 : +period;
        const last = new Date(
          today.getFullYear(),
          today.getMonth() - months + 1,
          0,
          12
        );
        return [
          shift(
            new Date(
              last.getFullYear(),
              last.getMonth(),
              Math.min(last.getDate(), today.getDate()),
              12
            ),
            1
          ),
          today
        ];
      }
      return [new Date(+period, 0, 1, 12), new Date(+period, 11, 31, 12)];
    }
    var parse = (k) => /* @__PURE__ */ new Date(k + "T12:00:00");
    function logEdit2(data, path, n, time = Date.now()) {
      const k = day2(new Date(time)), record = data.activity[k] ??= { files: {}, sessions: [] };
      data.days[k] = (data.days[k] || 0) + n;
      record.files[path] = (record.files[path] || 0) + n;
      const hour = new Date(time).getHours();
      record.hours ??= {};
      record.hours[hour] = (record.hours[hour] || 0) + n;
      const prev = record.sessions.at(-1);
      if (prev && time >= prev.end && time - prev.end <= 12e4) {
        prev.end = time;
        prev.words += n;
      } else record.sessions.push({ start: time, end: time, words: n });
    }
    function summarize(data, start, end) {
      const series = [], folders = /* @__PURE__ */ new Map();
      let total = 0, active = 0, ms = 0, sessions = 0, known = 0;
      for (let d = start; d <= end; d = shift(d, 1)) {
        const key = day2(d), n = data.days[key] || 0, detail = data.activity[key];
        series.push([key, n]);
        total += n;
        if (n) active++;
        for (const [path, count] of Object.entries(detail?.files || {})) {
          const folder = path.includes("/") ? path.split("/")[0] : "/";
          folders.set(folder, (folders.get(folder) || 0) + count);
          known += count;
        }
        for (const s of detail?.sessions || []) {
          sessions++;
          ms += s.end - s.start;
        }
      }
      return {
        series,
        folders: [...folders].sort((a, b) => b[1] - a[1]),
        total,
        active,
        ms,
        sessions,
        unknown: Math.max(0, total - known)
      };
    }
    function records(days, today) {
      let best = ["", 0], longest = 0, run = 0, last = "", sum = 0;
      const months = /* @__PURE__ */ new Map();
      for (const k of Object.keys(days).sort()) {
        if (!days[k] || k > day2(today)) continue;
        if (days[k] > best[1]) best = [k, days[k]];
        sum += days[k];
        run = last === day2(shift(parse(k), -1)) ? run + 1 : 1;
        longest = Math.max(longest, run);
        last = k;
        const m = k.slice(0, 7);
        months.set(m, (months.get(m) || 0) + days[k]);
      }
      return {
        best,
        longest,
        sum,
        month: [...months].sort((a, b) => b[1] - a[1])[0] || ["", 0],
        streak: last === day2(today) || last === day2(shift(today, -1)) ? run : 0
      };
    }
    module2.exports = {
      day: day2,
      shift,
      fmt: fmt2,
      added: added2,
      periodBounds,
      parse,
      logEdit: logEdit2,
      summarize,
      records
    };
  }
});

// node_modules/base64-js/index.js
var require_base64_js = __commonJS({
  "node_modules/base64-js/index.js"(exports2) {
    "use strict";
    exports2.byteLength = byteLength;
    exports2.toByteArray = toByteArray;
    exports2.fromByteArray = fromByteArray;
    var lookup = [];
    var revLookup = [];
    var Arr = typeof Uint8Array !== "undefined" ? Uint8Array : Array;
    var code = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    for (i = 0, len = code.length; i < len; ++i) {
      lookup[i] = code[i];
      revLookup[code.charCodeAt(i)] = i;
    }
    var i;
    var len;
    revLookup["-".charCodeAt(0)] = 62;
    revLookup["_".charCodeAt(0)] = 63;
    function getLens(b64) {
      var len2 = b64.length;
      if (len2 % 4 > 0) {
        throw new Error("Invalid string. Length must be a multiple of 4");
      }
      var validLen = b64.indexOf("=");
      if (validLen === -1) validLen = len2;
      var placeHoldersLen = validLen === len2 ? 0 : 4 - validLen % 4;
      return [validLen, placeHoldersLen];
    }
    function byteLength(b64) {
      var lens = getLens(b64);
      var validLen = lens[0];
      var placeHoldersLen = lens[1];
      return (validLen + placeHoldersLen) * 3 / 4 - placeHoldersLen;
    }
    function _byteLength(b64, validLen, placeHoldersLen) {
      return (validLen + placeHoldersLen) * 3 / 4 - placeHoldersLen;
    }
    function toByteArray(b64) {
      var tmp;
      var lens = getLens(b64);
      var validLen = lens[0];
      var placeHoldersLen = lens[1];
      var arr = new Arr(_byteLength(b64, validLen, placeHoldersLen));
      var curByte = 0;
      var len2 = placeHoldersLen > 0 ? validLen - 4 : validLen;
      var i2;
      for (i2 = 0; i2 < len2; i2 += 4) {
        tmp = revLookup[b64.charCodeAt(i2)] << 18 | revLookup[b64.charCodeAt(i2 + 1)] << 12 | revLookup[b64.charCodeAt(i2 + 2)] << 6 | revLookup[b64.charCodeAt(i2 + 3)];
        arr[curByte++] = tmp >> 16 & 255;
        arr[curByte++] = tmp >> 8 & 255;
        arr[curByte++] = tmp & 255;
      }
      if (placeHoldersLen === 2) {
        tmp = revLookup[b64.charCodeAt(i2)] << 2 | revLookup[b64.charCodeAt(i2 + 1)] >> 4;
        arr[curByte++] = tmp & 255;
      }
      if (placeHoldersLen === 1) {
        tmp = revLookup[b64.charCodeAt(i2)] << 10 | revLookup[b64.charCodeAt(i2 + 1)] << 4 | revLookup[b64.charCodeAt(i2 + 2)] >> 2;
        arr[curByte++] = tmp >> 8 & 255;
        arr[curByte++] = tmp & 255;
      }
      return arr;
    }
    function tripletToBase64(num) {
      return lookup[num >> 18 & 63] + lookup[num >> 12 & 63] + lookup[num >> 6 & 63] + lookup[num & 63];
    }
    function encodeChunk(uint8, start, end) {
      var tmp;
      var output = [];
      for (var i2 = start; i2 < end; i2 += 3) {
        tmp = (uint8[i2] << 16 & 16711680) + (uint8[i2 + 1] << 8 & 65280) + (uint8[i2 + 2] & 255);
        output.push(tripletToBase64(tmp));
      }
      return output.join("");
    }
    function fromByteArray(uint8) {
      var tmp;
      var len2 = uint8.length;
      var extraBytes = len2 % 3;
      var parts = [];
      var maxChunkLength = 16383;
      for (var i2 = 0, len22 = len2 - extraBytes; i2 < len22; i2 += maxChunkLength) {
        parts.push(encodeChunk(uint8, i2, i2 + maxChunkLength > len22 ? len22 : i2 + maxChunkLength));
      }
      if (extraBytes === 1) {
        tmp = uint8[len2 - 1];
        parts.push(
          lookup[tmp >> 2] + lookup[tmp << 4 & 63] + "=="
        );
      } else if (extraBytes === 2) {
        tmp = (uint8[len2 - 2] << 8) + uint8[len2 - 1];
        parts.push(
          lookup[tmp >> 10] + lookup[tmp >> 4 & 63] + lookup[tmp << 2 & 63] + "="
        );
      }
      return parts.join("");
    }
  }
});

// node_modules/ieee754/index.js
var require_ieee754 = __commonJS({
  "node_modules/ieee754/index.js"(exports2) {
    exports2.read = function(buffer, offset, isLE, mLen, nBytes) {
      var e, m;
      var eLen = nBytes * 8 - mLen - 1;
      var eMax = (1 << eLen) - 1;
      var eBias = eMax >> 1;
      var nBits = -7;
      var i = isLE ? nBytes - 1 : 0;
      var d = isLE ? -1 : 1;
      var s = buffer[offset + i];
      i += d;
      e = s & (1 << -nBits) - 1;
      s >>= -nBits;
      nBits += eLen;
      for (; nBits > 0; e = e * 256 + buffer[offset + i], i += d, nBits -= 8) {
      }
      m = e & (1 << -nBits) - 1;
      e >>= -nBits;
      nBits += mLen;
      for (; nBits > 0; m = m * 256 + buffer[offset + i], i += d, nBits -= 8) {
      }
      if (e === 0) {
        e = 1 - eBias;
      } else if (e === eMax) {
        return m ? NaN : (s ? -1 : 1) * Infinity;
      } else {
        m = m + Math.pow(2, mLen);
        e = e - eBias;
      }
      return (s ? -1 : 1) * m * Math.pow(2, e - mLen);
    };
    exports2.write = function(buffer, value, offset, isLE, mLen, nBytes) {
      var e, m, c;
      var eLen = nBytes * 8 - mLen - 1;
      var eMax = (1 << eLen) - 1;
      var eBias = eMax >> 1;
      var rt = mLen === 23 ? Math.pow(2, -24) - Math.pow(2, -77) : 0;
      var i = isLE ? 0 : nBytes - 1;
      var d = isLE ? 1 : -1;
      var s = value < 0 || value === 0 && 1 / value < 0 ? 1 : 0;
      value = Math.abs(value);
      if (isNaN(value) || value === Infinity) {
        m = isNaN(value) ? 1 : 0;
        e = eMax;
      } else {
        e = Math.floor(Math.log(value) / Math.LN2);
        if (value * (c = Math.pow(2, -e)) < 1) {
          e--;
          c *= 2;
        }
        if (e + eBias >= 1) {
          value += rt / c;
        } else {
          value += rt * Math.pow(2, 1 - eBias);
        }
        if (value * c >= 2) {
          e++;
          c /= 2;
        }
        if (e + eBias >= eMax) {
          m = 0;
          e = eMax;
        } else if (e + eBias >= 1) {
          m = (value * c - 1) * Math.pow(2, mLen);
          e = e + eBias;
        } else {
          m = value * Math.pow(2, eBias - 1) * Math.pow(2, mLen);
          e = 0;
        }
      }
      for (; mLen >= 8; buffer[offset + i] = m & 255, i += d, m /= 256, mLen -= 8) {
      }
      e = e << mLen | m;
      eLen += mLen;
      for (; eLen > 0; buffer[offset + i] = e & 255, i += d, e /= 256, eLen -= 8) {
      }
      buffer[offset + i - d] |= s * 128;
    };
  }
});

// node_modules/buffer/index.js
var require_buffer = __commonJS({
  "node_modules/buffer/index.js"(exports2) {
    "use strict";
    var base64 = require_base64_js();
    var ieee754 = require_ieee754();
    var customInspectSymbol = typeof Symbol === "function" && typeof Symbol["for"] === "function" ? Symbol["for"]("nodejs.util.inspect.custom") : null;
    exports2.Buffer = Buffer2;
    exports2.SlowBuffer = SlowBuffer;
    exports2.INSPECT_MAX_BYTES = 50;
    var K_MAX_LENGTH = 2147483647;
    exports2.kMaxLength = K_MAX_LENGTH;
    Buffer2.TYPED_ARRAY_SUPPORT = typedArraySupport();
    if (!Buffer2.TYPED_ARRAY_SUPPORT && typeof console !== "undefined" && typeof console.error === "function") {
      console.error(
        "This browser lacks typed array (Uint8Array) support which is required by `buffer` v5.x. Use `buffer` v4.x if you require old browser support."
      );
    }
    function typedArraySupport() {
      try {
        const arr = new Uint8Array(1);
        const proto = { foo: function() {
          return 42;
        } };
        Object.setPrototypeOf(proto, Uint8Array.prototype);
        Object.setPrototypeOf(arr, proto);
        return arr.foo() === 42;
      } catch (e) {
        return false;
      }
    }
    Object.defineProperty(Buffer2.prototype, "parent", {
      enumerable: true,
      get: function() {
        if (!Buffer2.isBuffer(this)) return void 0;
        return this.buffer;
      }
    });
    Object.defineProperty(Buffer2.prototype, "offset", {
      enumerable: true,
      get: function() {
        if (!Buffer2.isBuffer(this)) return void 0;
        return this.byteOffset;
      }
    });
    function createBuffer(length) {
      if (length > K_MAX_LENGTH) {
        throw new RangeError('The value "' + length + '" is invalid for option "size"');
      }
      const buf = new Uint8Array(length);
      Object.setPrototypeOf(buf, Buffer2.prototype);
      return buf;
    }
    function Buffer2(arg, encodingOrOffset, length) {
      if (typeof arg === "number") {
        if (typeof encodingOrOffset === "string") {
          throw new TypeError(
            'The "string" argument must be of type string. Received type number'
          );
        }
        return allocUnsafe(arg);
      }
      return from(arg, encodingOrOffset, length);
    }
    Buffer2.poolSize = 8192;
    function from(value, encodingOrOffset, length) {
      if (typeof value === "string") {
        return fromString(value, encodingOrOffset);
      }
      if (ArrayBuffer.isView(value)) {
        return fromArrayView(value);
      }
      if (value == null) {
        throw new TypeError(
          "The first argument must be one of type string, Buffer, ArrayBuffer, Array, or Array-like Object. Received type " + typeof value
        );
      }
      if (isInstance(value, ArrayBuffer) || value && isInstance(value.buffer, ArrayBuffer)) {
        return fromArrayBuffer(value, encodingOrOffset, length);
      }
      if (typeof SharedArrayBuffer !== "undefined" && (isInstance(value, SharedArrayBuffer) || value && isInstance(value.buffer, SharedArrayBuffer))) {
        return fromArrayBuffer(value, encodingOrOffset, length);
      }
      if (typeof value === "number") {
        throw new TypeError(
          'The "value" argument must not be of type number. Received type number'
        );
      }
      const valueOf = value.valueOf && value.valueOf();
      if (valueOf != null && valueOf !== value) {
        return Buffer2.from(valueOf, encodingOrOffset, length);
      }
      const b = fromObject(value);
      if (b) return b;
      if (typeof Symbol !== "undefined" && Symbol.toPrimitive != null && typeof value[Symbol.toPrimitive] === "function") {
        return Buffer2.from(value[Symbol.toPrimitive]("string"), encodingOrOffset, length);
      }
      throw new TypeError(
        "The first argument must be one of type string, Buffer, ArrayBuffer, Array, or Array-like Object. Received type " + typeof value
      );
    }
    Buffer2.from = function(value, encodingOrOffset, length) {
      return from(value, encodingOrOffset, length);
    };
    Object.setPrototypeOf(Buffer2.prototype, Uint8Array.prototype);
    Object.setPrototypeOf(Buffer2, Uint8Array);
    function assertSize(size) {
      if (typeof size !== "number") {
        throw new TypeError('"size" argument must be of type number');
      } else if (size < 0) {
        throw new RangeError('The value "' + size + '" is invalid for option "size"');
      }
    }
    function alloc(size, fill, encoding) {
      assertSize(size);
      if (size <= 0) {
        return createBuffer(size);
      }
      if (fill !== void 0) {
        return typeof encoding === "string" ? createBuffer(size).fill(fill, encoding) : createBuffer(size).fill(fill);
      }
      return createBuffer(size);
    }
    Buffer2.alloc = function(size, fill, encoding) {
      return alloc(size, fill, encoding);
    };
    function allocUnsafe(size) {
      assertSize(size);
      return createBuffer(size < 0 ? 0 : checked(size) | 0);
    }
    Buffer2.allocUnsafe = function(size) {
      return allocUnsafe(size);
    };
    Buffer2.allocUnsafeSlow = function(size) {
      return allocUnsafe(size);
    };
    function fromString(string, encoding) {
      if (typeof encoding !== "string" || encoding === "") {
        encoding = "utf8";
      }
      if (!Buffer2.isEncoding(encoding)) {
        throw new TypeError("Unknown encoding: " + encoding);
      }
      const length = byteLength(string, encoding) | 0;
      let buf = createBuffer(length);
      const actual = buf.write(string, encoding);
      if (actual !== length) {
        buf = buf.slice(0, actual);
      }
      return buf;
    }
    function fromArrayLike(array) {
      const length = array.length < 0 ? 0 : checked(array.length) | 0;
      const buf = createBuffer(length);
      for (let i = 0; i < length; i += 1) {
        buf[i] = array[i] & 255;
      }
      return buf;
    }
    function fromArrayView(arrayView) {
      if (isInstance(arrayView, Uint8Array)) {
        const copy = new Uint8Array(arrayView);
        return fromArrayBuffer(copy.buffer, copy.byteOffset, copy.byteLength);
      }
      return fromArrayLike(arrayView);
    }
    function fromArrayBuffer(array, byteOffset, length) {
      if (byteOffset < 0 || array.byteLength < byteOffset) {
        throw new RangeError('"offset" is outside of buffer bounds');
      }
      if (array.byteLength < byteOffset + (length || 0)) {
        throw new RangeError('"length" is outside of buffer bounds');
      }
      let buf;
      if (byteOffset === void 0 && length === void 0) {
        buf = new Uint8Array(array);
      } else if (length === void 0) {
        buf = new Uint8Array(array, byteOffset);
      } else {
        buf = new Uint8Array(array, byteOffset, length);
      }
      Object.setPrototypeOf(buf, Buffer2.prototype);
      return buf;
    }
    function fromObject(obj) {
      if (Buffer2.isBuffer(obj)) {
        const len = checked(obj.length) | 0;
        const buf = createBuffer(len);
        if (buf.length === 0) {
          return buf;
        }
        obj.copy(buf, 0, 0, len);
        return buf;
      }
      if (obj.length !== void 0) {
        if (typeof obj.length !== "number" || numberIsNaN(obj.length)) {
          return createBuffer(0);
        }
        return fromArrayLike(obj);
      }
      if (obj.type === "Buffer" && Array.isArray(obj.data)) {
        return fromArrayLike(obj.data);
      }
    }
    function checked(length) {
      if (length >= K_MAX_LENGTH) {
        throw new RangeError("Attempt to allocate Buffer larger than maximum size: 0x" + K_MAX_LENGTH.toString(16) + " bytes");
      }
      return length | 0;
    }
    function SlowBuffer(length) {
      if (+length != length) {
        length = 0;
      }
      return Buffer2.alloc(+length);
    }
    Buffer2.isBuffer = function isBuffer(b) {
      return b != null && b._isBuffer === true && b !== Buffer2.prototype;
    };
    Buffer2.compare = function compare(a, b) {
      if (isInstance(a, Uint8Array)) a = Buffer2.from(a, a.offset, a.byteLength);
      if (isInstance(b, Uint8Array)) b = Buffer2.from(b, b.offset, b.byteLength);
      if (!Buffer2.isBuffer(a) || !Buffer2.isBuffer(b)) {
        throw new TypeError(
          'The "buf1", "buf2" arguments must be one of type Buffer or Uint8Array'
        );
      }
      if (a === b) return 0;
      let x = a.length;
      let y = b.length;
      for (let i = 0, len = Math.min(x, y); i < len; ++i) {
        if (a[i] !== b[i]) {
          x = a[i];
          y = b[i];
          break;
        }
      }
      if (x < y) return -1;
      if (y < x) return 1;
      return 0;
    };
    Buffer2.isEncoding = function isEncoding(encoding) {
      switch (String(encoding).toLowerCase()) {
        case "hex":
        case "utf8":
        case "utf-8":
        case "ascii":
        case "latin1":
        case "binary":
        case "base64":
        case "ucs2":
        case "ucs-2":
        case "utf16le":
        case "utf-16le":
          return true;
        default:
          return false;
      }
    };
    Buffer2.concat = function concat(list, length) {
      if (!Array.isArray(list)) {
        throw new TypeError('"list" argument must be an Array of Buffers');
      }
      if (list.length === 0) {
        return Buffer2.alloc(0);
      }
      let i;
      if (length === void 0) {
        length = 0;
        for (i = 0; i < list.length; ++i) {
          length += list[i].length;
        }
      }
      const buffer = Buffer2.allocUnsafe(length);
      let pos = 0;
      for (i = 0; i < list.length; ++i) {
        let buf = list[i];
        if (isInstance(buf, Uint8Array)) {
          if (pos + buf.length > buffer.length) {
            if (!Buffer2.isBuffer(buf)) buf = Buffer2.from(buf);
            buf.copy(buffer, pos);
          } else {
            Uint8Array.prototype.set.call(
              buffer,
              buf,
              pos
            );
          }
        } else if (!Buffer2.isBuffer(buf)) {
          throw new TypeError('"list" argument must be an Array of Buffers');
        } else {
          buf.copy(buffer, pos);
        }
        pos += buf.length;
      }
      return buffer;
    };
    function byteLength(string, encoding) {
      if (Buffer2.isBuffer(string)) {
        return string.length;
      }
      if (ArrayBuffer.isView(string) || isInstance(string, ArrayBuffer)) {
        return string.byteLength;
      }
      if (typeof string !== "string") {
        throw new TypeError(
          'The "string" argument must be one of type string, Buffer, or ArrayBuffer. Received type ' + typeof string
        );
      }
      const len = string.length;
      const mustMatch = arguments.length > 2 && arguments[2] === true;
      if (!mustMatch && len === 0) return 0;
      let loweredCase = false;
      for (; ; ) {
        switch (encoding) {
          case "ascii":
          case "latin1":
          case "binary":
            return len;
          case "utf8":
          case "utf-8":
            return utf8ToBytes(string).length;
          case "ucs2":
          case "ucs-2":
          case "utf16le":
          case "utf-16le":
            return len * 2;
          case "hex":
            return len >>> 1;
          case "base64":
            return base64ToBytes(string).length;
          default:
            if (loweredCase) {
              return mustMatch ? -1 : utf8ToBytes(string).length;
            }
            encoding = ("" + encoding).toLowerCase();
            loweredCase = true;
        }
      }
    }
    Buffer2.byteLength = byteLength;
    function slowToString(encoding, start, end) {
      let loweredCase = false;
      if (start === void 0 || start < 0) {
        start = 0;
      }
      if (start > this.length) {
        return "";
      }
      if (end === void 0 || end > this.length) {
        end = this.length;
      }
      if (end <= 0) {
        return "";
      }
      end >>>= 0;
      start >>>= 0;
      if (end <= start) {
        return "";
      }
      if (!encoding) encoding = "utf8";
      while (true) {
        switch (encoding) {
          case "hex":
            return hexSlice(this, start, end);
          case "utf8":
          case "utf-8":
            return utf8Slice(this, start, end);
          case "ascii":
            return asciiSlice(this, start, end);
          case "latin1":
          case "binary":
            return latin1Slice(this, start, end);
          case "base64":
            return base64Slice(this, start, end);
          case "ucs2":
          case "ucs-2":
          case "utf16le":
          case "utf-16le":
            return utf16leSlice(this, start, end);
          default:
            if (loweredCase) throw new TypeError("Unknown encoding: " + encoding);
            encoding = (encoding + "").toLowerCase();
            loweredCase = true;
        }
      }
    }
    Buffer2.prototype._isBuffer = true;
    function swap(b, n, m) {
      const i = b[n];
      b[n] = b[m];
      b[m] = i;
    }
    Buffer2.prototype.swap16 = function swap16() {
      const len = this.length;
      if (len % 2 !== 0) {
        throw new RangeError("Buffer size must be a multiple of 16-bits");
      }
      for (let i = 0; i < len; i += 2) {
        swap(this, i, i + 1);
      }
      return this;
    };
    Buffer2.prototype.swap32 = function swap32() {
      const len = this.length;
      if (len % 4 !== 0) {
        throw new RangeError("Buffer size must be a multiple of 32-bits");
      }
      for (let i = 0; i < len; i += 4) {
        swap(this, i, i + 3);
        swap(this, i + 1, i + 2);
      }
      return this;
    };
    Buffer2.prototype.swap64 = function swap64() {
      const len = this.length;
      if (len % 8 !== 0) {
        throw new RangeError("Buffer size must be a multiple of 64-bits");
      }
      for (let i = 0; i < len; i += 8) {
        swap(this, i, i + 7);
        swap(this, i + 1, i + 6);
        swap(this, i + 2, i + 5);
        swap(this, i + 3, i + 4);
      }
      return this;
    };
    Buffer2.prototype.toString = function toString() {
      const length = this.length;
      if (length === 0) return "";
      if (arguments.length === 0) return utf8Slice(this, 0, length);
      return slowToString.apply(this, arguments);
    };
    Buffer2.prototype.toLocaleString = Buffer2.prototype.toString;
    Buffer2.prototype.equals = function equals(b) {
      if (!Buffer2.isBuffer(b)) throw new TypeError("Argument must be a Buffer");
      if (this === b) return true;
      return Buffer2.compare(this, b) === 0;
    };
    Buffer2.prototype.inspect = function inspect() {
      let str = "";
      const max = exports2.INSPECT_MAX_BYTES;
      str = this.toString("hex", 0, max).replace(/(.{2})/g, "$1 ").trim();
      if (this.length > max) str += " ... ";
      return "<Buffer " + str + ">";
    };
    if (customInspectSymbol) {
      Buffer2.prototype[customInspectSymbol] = Buffer2.prototype.inspect;
    }
    Buffer2.prototype.compare = function compare(target, start, end, thisStart, thisEnd) {
      if (isInstance(target, Uint8Array)) {
        target = Buffer2.from(target, target.offset, target.byteLength);
      }
      if (!Buffer2.isBuffer(target)) {
        throw new TypeError(
          'The "target" argument must be one of type Buffer or Uint8Array. Received type ' + typeof target
        );
      }
      if (start === void 0) {
        start = 0;
      }
      if (end === void 0) {
        end = target ? target.length : 0;
      }
      if (thisStart === void 0) {
        thisStart = 0;
      }
      if (thisEnd === void 0) {
        thisEnd = this.length;
      }
      if (start < 0 || end > target.length || thisStart < 0 || thisEnd > this.length) {
        throw new RangeError("out of range index");
      }
      if (thisStart >= thisEnd && start >= end) {
        return 0;
      }
      if (thisStart >= thisEnd) {
        return -1;
      }
      if (start >= end) {
        return 1;
      }
      start >>>= 0;
      end >>>= 0;
      thisStart >>>= 0;
      thisEnd >>>= 0;
      if (this === target) return 0;
      let x = thisEnd - thisStart;
      let y = end - start;
      const len = Math.min(x, y);
      const thisCopy = this.slice(thisStart, thisEnd);
      const targetCopy = target.slice(start, end);
      for (let i = 0; i < len; ++i) {
        if (thisCopy[i] !== targetCopy[i]) {
          x = thisCopy[i];
          y = targetCopy[i];
          break;
        }
      }
      if (x < y) return -1;
      if (y < x) return 1;
      return 0;
    };
    function bidirectionalIndexOf(buffer, val, byteOffset, encoding, dir) {
      if (buffer.length === 0) return -1;
      if (typeof byteOffset === "string") {
        encoding = byteOffset;
        byteOffset = 0;
      } else if (byteOffset > 2147483647) {
        byteOffset = 2147483647;
      } else if (byteOffset < -2147483648) {
        byteOffset = -2147483648;
      }
      byteOffset = +byteOffset;
      if (numberIsNaN(byteOffset)) {
        byteOffset = dir ? 0 : buffer.length - 1;
      }
      if (byteOffset < 0) byteOffset = buffer.length + byteOffset;
      if (byteOffset >= buffer.length) {
        if (dir) return -1;
        else byteOffset = buffer.length - 1;
      } else if (byteOffset < 0) {
        if (dir) byteOffset = 0;
        else return -1;
      }
      if (typeof val === "string") {
        val = Buffer2.from(val, encoding);
      }
      if (Buffer2.isBuffer(val)) {
        if (val.length === 0) {
          return -1;
        }
        return arrayIndexOf(buffer, val, byteOffset, encoding, dir);
      } else if (typeof val === "number") {
        val = val & 255;
        if (typeof Uint8Array.prototype.indexOf === "function") {
          if (dir) {
            return Uint8Array.prototype.indexOf.call(buffer, val, byteOffset);
          } else {
            return Uint8Array.prototype.lastIndexOf.call(buffer, val, byteOffset);
          }
        }
        return arrayIndexOf(buffer, [val], byteOffset, encoding, dir);
      }
      throw new TypeError("val must be string, number or Buffer");
    }
    function arrayIndexOf(arr, val, byteOffset, encoding, dir) {
      let indexSize = 1;
      let arrLength = arr.length;
      let valLength = val.length;
      if (encoding !== void 0) {
        encoding = String(encoding).toLowerCase();
        if (encoding === "ucs2" || encoding === "ucs-2" || encoding === "utf16le" || encoding === "utf-16le") {
          if (arr.length < 2 || val.length < 2) {
            return -1;
          }
          indexSize = 2;
          arrLength /= 2;
          valLength /= 2;
          byteOffset /= 2;
        }
      }
      function read(buf, i2) {
        if (indexSize === 1) {
          return buf[i2];
        } else {
          return buf.readUInt16BE(i2 * indexSize);
        }
      }
      let i;
      if (dir) {
        let foundIndex = -1;
        for (i = byteOffset; i < arrLength; i++) {
          if (read(arr, i) === read(val, foundIndex === -1 ? 0 : i - foundIndex)) {
            if (foundIndex === -1) foundIndex = i;
            if (i - foundIndex + 1 === valLength) return foundIndex * indexSize;
          } else {
            if (foundIndex !== -1) i -= i - foundIndex;
            foundIndex = -1;
          }
        }
      } else {
        if (byteOffset + valLength > arrLength) byteOffset = arrLength - valLength;
        for (i = byteOffset; i >= 0; i--) {
          let found = true;
          for (let j = 0; j < valLength; j++) {
            if (read(arr, i + j) !== read(val, j)) {
              found = false;
              break;
            }
          }
          if (found) return i;
        }
      }
      return -1;
    }
    Buffer2.prototype.includes = function includes(val, byteOffset, encoding) {
      return this.indexOf(val, byteOffset, encoding) !== -1;
    };
    Buffer2.prototype.indexOf = function indexOf(val, byteOffset, encoding) {
      return bidirectionalIndexOf(this, val, byteOffset, encoding, true);
    };
    Buffer2.prototype.lastIndexOf = function lastIndexOf(val, byteOffset, encoding) {
      return bidirectionalIndexOf(this, val, byteOffset, encoding, false);
    };
    function hexWrite(buf, string, offset, length) {
      offset = Number(offset) || 0;
      const remaining = buf.length - offset;
      if (!length) {
        length = remaining;
      } else {
        length = Number(length);
        if (length > remaining) {
          length = remaining;
        }
      }
      const strLen = string.length;
      if (length > strLen / 2) {
        length = strLen / 2;
      }
      let i;
      for (i = 0; i < length; ++i) {
        const parsed = parseInt(string.substr(i * 2, 2), 16);
        if (numberIsNaN(parsed)) return i;
        buf[offset + i] = parsed;
      }
      return i;
    }
    function utf8Write(buf, string, offset, length) {
      return blitBuffer(utf8ToBytes(string, buf.length - offset), buf, offset, length);
    }
    function asciiWrite(buf, string, offset, length) {
      return blitBuffer(asciiToBytes(string), buf, offset, length);
    }
    function base64Write(buf, string, offset, length) {
      return blitBuffer(base64ToBytes(string), buf, offset, length);
    }
    function ucs2Write(buf, string, offset, length) {
      return blitBuffer(utf16leToBytes(string, buf.length - offset), buf, offset, length);
    }
    Buffer2.prototype.write = function write(string, offset, length, encoding) {
      if (offset === void 0) {
        encoding = "utf8";
        length = this.length;
        offset = 0;
      } else if (length === void 0 && typeof offset === "string") {
        encoding = offset;
        length = this.length;
        offset = 0;
      } else if (isFinite(offset)) {
        offset = offset >>> 0;
        if (isFinite(length)) {
          length = length >>> 0;
          if (encoding === void 0) encoding = "utf8";
        } else {
          encoding = length;
          length = void 0;
        }
      } else {
        throw new Error(
          "Buffer.write(string, encoding, offset[, length]) is no longer supported"
        );
      }
      const remaining = this.length - offset;
      if (length === void 0 || length > remaining) length = remaining;
      if (string.length > 0 && (length < 0 || offset < 0) || offset > this.length) {
        throw new RangeError("Attempt to write outside buffer bounds");
      }
      if (!encoding) encoding = "utf8";
      let loweredCase = false;
      for (; ; ) {
        switch (encoding) {
          case "hex":
            return hexWrite(this, string, offset, length);
          case "utf8":
          case "utf-8":
            return utf8Write(this, string, offset, length);
          case "ascii":
          case "latin1":
          case "binary":
            return asciiWrite(this, string, offset, length);
          case "base64":
            return base64Write(this, string, offset, length);
          case "ucs2":
          case "ucs-2":
          case "utf16le":
          case "utf-16le":
            return ucs2Write(this, string, offset, length);
          default:
            if (loweredCase) throw new TypeError("Unknown encoding: " + encoding);
            encoding = ("" + encoding).toLowerCase();
            loweredCase = true;
        }
      }
    };
    Buffer2.prototype.toJSON = function toJSON() {
      return {
        type: "Buffer",
        data: Array.prototype.slice.call(this._arr || this, 0)
      };
    };
    function base64Slice(buf, start, end) {
      if (start === 0 && end === buf.length) {
        return base64.fromByteArray(buf);
      } else {
        return base64.fromByteArray(buf.slice(start, end));
      }
    }
    function utf8Slice(buf, start, end) {
      end = Math.min(buf.length, end);
      const res = [];
      let i = start;
      while (i < end) {
        const firstByte = buf[i];
        let codePoint = null;
        let bytesPerSequence = firstByte > 239 ? 4 : firstByte > 223 ? 3 : firstByte > 191 ? 2 : 1;
        if (i + bytesPerSequence <= end) {
          let secondByte, thirdByte, fourthByte, tempCodePoint;
          switch (bytesPerSequence) {
            case 1:
              if (firstByte < 128) {
                codePoint = firstByte;
              }
              break;
            case 2:
              secondByte = buf[i + 1];
              if ((secondByte & 192) === 128) {
                tempCodePoint = (firstByte & 31) << 6 | secondByte & 63;
                if (tempCodePoint > 127) {
                  codePoint = tempCodePoint;
                }
              }
              break;
            case 3:
              secondByte = buf[i + 1];
              thirdByte = buf[i + 2];
              if ((secondByte & 192) === 128 && (thirdByte & 192) === 128) {
                tempCodePoint = (firstByte & 15) << 12 | (secondByte & 63) << 6 | thirdByte & 63;
                if (tempCodePoint > 2047 && (tempCodePoint < 55296 || tempCodePoint > 57343)) {
                  codePoint = tempCodePoint;
                }
              }
              break;
            case 4:
              secondByte = buf[i + 1];
              thirdByte = buf[i + 2];
              fourthByte = buf[i + 3];
              if ((secondByte & 192) === 128 && (thirdByte & 192) === 128 && (fourthByte & 192) === 128) {
                tempCodePoint = (firstByte & 15) << 18 | (secondByte & 63) << 12 | (thirdByte & 63) << 6 | fourthByte & 63;
                if (tempCodePoint > 65535 && tempCodePoint < 1114112) {
                  codePoint = tempCodePoint;
                }
              }
          }
        }
        if (codePoint === null) {
          codePoint = 65533;
          bytesPerSequence = 1;
        } else if (codePoint > 65535) {
          codePoint -= 65536;
          res.push(codePoint >>> 10 & 1023 | 55296);
          codePoint = 56320 | codePoint & 1023;
        }
        res.push(codePoint);
        i += bytesPerSequence;
      }
      return decodeCodePointsArray(res);
    }
    var MAX_ARGUMENTS_LENGTH = 4096;
    function decodeCodePointsArray(codePoints) {
      const len = codePoints.length;
      if (len <= MAX_ARGUMENTS_LENGTH) {
        return String.fromCharCode.apply(String, codePoints);
      }
      let res = "";
      let i = 0;
      while (i < len) {
        res += String.fromCharCode.apply(
          String,
          codePoints.slice(i, i += MAX_ARGUMENTS_LENGTH)
        );
      }
      return res;
    }
    function asciiSlice(buf, start, end) {
      let ret = "";
      end = Math.min(buf.length, end);
      for (let i = start; i < end; ++i) {
        ret += String.fromCharCode(buf[i] & 127);
      }
      return ret;
    }
    function latin1Slice(buf, start, end) {
      let ret = "";
      end = Math.min(buf.length, end);
      for (let i = start; i < end; ++i) {
        ret += String.fromCharCode(buf[i]);
      }
      return ret;
    }
    function hexSlice(buf, start, end) {
      const len = buf.length;
      if (!start || start < 0) start = 0;
      if (!end || end < 0 || end > len) end = len;
      let out = "";
      for (let i = start; i < end; ++i) {
        out += hexSliceLookupTable[buf[i]];
      }
      return out;
    }
    function utf16leSlice(buf, start, end) {
      const bytes = buf.slice(start, end);
      let res = "";
      for (let i = 0; i < bytes.length - 1; i += 2) {
        res += String.fromCharCode(bytes[i] + bytes[i + 1] * 256);
      }
      return res;
    }
    Buffer2.prototype.slice = function slice(start, end) {
      const len = this.length;
      start = ~~start;
      end = end === void 0 ? len : ~~end;
      if (start < 0) {
        start += len;
        if (start < 0) start = 0;
      } else if (start > len) {
        start = len;
      }
      if (end < 0) {
        end += len;
        if (end < 0) end = 0;
      } else if (end > len) {
        end = len;
      }
      if (end < start) end = start;
      const newBuf = this.subarray(start, end);
      Object.setPrototypeOf(newBuf, Buffer2.prototype);
      return newBuf;
    };
    function checkOffset(offset, ext, length) {
      if (offset % 1 !== 0 || offset < 0) throw new RangeError("offset is not uint");
      if (offset + ext > length) throw new RangeError("Trying to access beyond buffer length");
    }
    Buffer2.prototype.readUintLE = Buffer2.prototype.readUIntLE = function readUIntLE(offset, byteLength2, noAssert) {
      offset = offset >>> 0;
      byteLength2 = byteLength2 >>> 0;
      if (!noAssert) checkOffset(offset, byteLength2, this.length);
      let val = this[offset];
      let mul = 1;
      let i = 0;
      while (++i < byteLength2 && (mul *= 256)) {
        val += this[offset + i] * mul;
      }
      return val;
    };
    Buffer2.prototype.readUintBE = Buffer2.prototype.readUIntBE = function readUIntBE(offset, byteLength2, noAssert) {
      offset = offset >>> 0;
      byteLength2 = byteLength2 >>> 0;
      if (!noAssert) {
        checkOffset(offset, byteLength2, this.length);
      }
      let val = this[offset + --byteLength2];
      let mul = 1;
      while (byteLength2 > 0 && (mul *= 256)) {
        val += this[offset + --byteLength2] * mul;
      }
      return val;
    };
    Buffer2.prototype.readUint8 = Buffer2.prototype.readUInt8 = function readUInt8(offset, noAssert) {
      offset = offset >>> 0;
      if (!noAssert) checkOffset(offset, 1, this.length);
      return this[offset];
    };
    Buffer2.prototype.readUint16LE = Buffer2.prototype.readUInt16LE = function readUInt16LE(offset, noAssert) {
      offset = offset >>> 0;
      if (!noAssert) checkOffset(offset, 2, this.length);
      return this[offset] | this[offset + 1] << 8;
    };
    Buffer2.prototype.readUint16BE = Buffer2.prototype.readUInt16BE = function readUInt16BE(offset, noAssert) {
      offset = offset >>> 0;
      if (!noAssert) checkOffset(offset, 2, this.length);
      return this[offset] << 8 | this[offset + 1];
    };
    Buffer2.prototype.readUint32LE = Buffer2.prototype.readUInt32LE = function readUInt32LE(offset, noAssert) {
      offset = offset >>> 0;
      if (!noAssert) checkOffset(offset, 4, this.length);
      return (this[offset] | this[offset + 1] << 8 | this[offset + 2] << 16) + this[offset + 3] * 16777216;
    };
    Buffer2.prototype.readUint32BE = Buffer2.prototype.readUInt32BE = function readUInt32BE(offset, noAssert) {
      offset = offset >>> 0;
      if (!noAssert) checkOffset(offset, 4, this.length);
      return this[offset] * 16777216 + (this[offset + 1] << 16 | this[offset + 2] << 8 | this[offset + 3]);
    };
    Buffer2.prototype.readBigUInt64LE = defineBigIntMethod(function readBigUInt64LE(offset) {
      offset = offset >>> 0;
      validateNumber(offset, "offset");
      const first = this[offset];
      const last = this[offset + 7];
      if (first === void 0 || last === void 0) {
        boundsError(offset, this.length - 8);
      }
      const lo = first + this[++offset] * 2 ** 8 + this[++offset] * 2 ** 16 + this[++offset] * 2 ** 24;
      const hi = this[++offset] + this[++offset] * 2 ** 8 + this[++offset] * 2 ** 16 + last * 2 ** 24;
      return BigInt(lo) + (BigInt(hi) << BigInt(32));
    });
    Buffer2.prototype.readBigUInt64BE = defineBigIntMethod(function readBigUInt64BE(offset) {
      offset = offset >>> 0;
      validateNumber(offset, "offset");
      const first = this[offset];
      const last = this[offset + 7];
      if (first === void 0 || last === void 0) {
        boundsError(offset, this.length - 8);
      }
      const hi = first * 2 ** 24 + this[++offset] * 2 ** 16 + this[++offset] * 2 ** 8 + this[++offset];
      const lo = this[++offset] * 2 ** 24 + this[++offset] * 2 ** 16 + this[++offset] * 2 ** 8 + last;
      return (BigInt(hi) << BigInt(32)) + BigInt(lo);
    });
    Buffer2.prototype.readIntLE = function readIntLE(offset, byteLength2, noAssert) {
      offset = offset >>> 0;
      byteLength2 = byteLength2 >>> 0;
      if (!noAssert) checkOffset(offset, byteLength2, this.length);
      let val = this[offset];
      let mul = 1;
      let i = 0;
      while (++i < byteLength2 && (mul *= 256)) {
        val += this[offset + i] * mul;
      }
      mul *= 128;
      if (val >= mul) val -= Math.pow(2, 8 * byteLength2);
      return val;
    };
    Buffer2.prototype.readIntBE = function readIntBE(offset, byteLength2, noAssert) {
      offset = offset >>> 0;
      byteLength2 = byteLength2 >>> 0;
      if (!noAssert) checkOffset(offset, byteLength2, this.length);
      let i = byteLength2;
      let mul = 1;
      let val = this[offset + --i];
      while (i > 0 && (mul *= 256)) {
        val += this[offset + --i] * mul;
      }
      mul *= 128;
      if (val >= mul) val -= Math.pow(2, 8 * byteLength2);
      return val;
    };
    Buffer2.prototype.readInt8 = function readInt8(offset, noAssert) {
      offset = offset >>> 0;
      if (!noAssert) checkOffset(offset, 1, this.length);
      if (!(this[offset] & 128)) return this[offset];
      return (255 - this[offset] + 1) * -1;
    };
    Buffer2.prototype.readInt16LE = function readInt16LE(offset, noAssert) {
      offset = offset >>> 0;
      if (!noAssert) checkOffset(offset, 2, this.length);
      const val = this[offset] | this[offset + 1] << 8;
      return val & 32768 ? val | 4294901760 : val;
    };
    Buffer2.prototype.readInt16BE = function readInt16BE(offset, noAssert) {
      offset = offset >>> 0;
      if (!noAssert) checkOffset(offset, 2, this.length);
      const val = this[offset + 1] | this[offset] << 8;
      return val & 32768 ? val | 4294901760 : val;
    };
    Buffer2.prototype.readInt32LE = function readInt32LE(offset, noAssert) {
      offset = offset >>> 0;
      if (!noAssert) checkOffset(offset, 4, this.length);
      return this[offset] | this[offset + 1] << 8 | this[offset + 2] << 16 | this[offset + 3] << 24;
    };
    Buffer2.prototype.readInt32BE = function readInt32BE(offset, noAssert) {
      offset = offset >>> 0;
      if (!noAssert) checkOffset(offset, 4, this.length);
      return this[offset] << 24 | this[offset + 1] << 16 | this[offset + 2] << 8 | this[offset + 3];
    };
    Buffer2.prototype.readBigInt64LE = defineBigIntMethod(function readBigInt64LE(offset) {
      offset = offset >>> 0;
      validateNumber(offset, "offset");
      const first = this[offset];
      const last = this[offset + 7];
      if (first === void 0 || last === void 0) {
        boundsError(offset, this.length - 8);
      }
      const val = this[offset + 4] + this[offset + 5] * 2 ** 8 + this[offset + 6] * 2 ** 16 + (last << 24);
      return (BigInt(val) << BigInt(32)) + BigInt(first + this[++offset] * 2 ** 8 + this[++offset] * 2 ** 16 + this[++offset] * 2 ** 24);
    });
    Buffer2.prototype.readBigInt64BE = defineBigIntMethod(function readBigInt64BE(offset) {
      offset = offset >>> 0;
      validateNumber(offset, "offset");
      const first = this[offset];
      const last = this[offset + 7];
      if (first === void 0 || last === void 0) {
        boundsError(offset, this.length - 8);
      }
      const val = (first << 24) + // Overflow
      this[++offset] * 2 ** 16 + this[++offset] * 2 ** 8 + this[++offset];
      return (BigInt(val) << BigInt(32)) + BigInt(this[++offset] * 2 ** 24 + this[++offset] * 2 ** 16 + this[++offset] * 2 ** 8 + last);
    });
    Buffer2.prototype.readFloatLE = function readFloatLE(offset, noAssert) {
      offset = offset >>> 0;
      if (!noAssert) checkOffset(offset, 4, this.length);
      return ieee754.read(this, offset, true, 23, 4);
    };
    Buffer2.prototype.readFloatBE = function readFloatBE(offset, noAssert) {
      offset = offset >>> 0;
      if (!noAssert) checkOffset(offset, 4, this.length);
      return ieee754.read(this, offset, false, 23, 4);
    };
    Buffer2.prototype.readDoubleLE = function readDoubleLE(offset, noAssert) {
      offset = offset >>> 0;
      if (!noAssert) checkOffset(offset, 8, this.length);
      return ieee754.read(this, offset, true, 52, 8);
    };
    Buffer2.prototype.readDoubleBE = function readDoubleBE(offset, noAssert) {
      offset = offset >>> 0;
      if (!noAssert) checkOffset(offset, 8, this.length);
      return ieee754.read(this, offset, false, 52, 8);
    };
    function checkInt(buf, value, offset, ext, max, min) {
      if (!Buffer2.isBuffer(buf)) throw new TypeError('"buffer" argument must be a Buffer instance');
      if (value > max || value < min) throw new RangeError('"value" argument is out of bounds');
      if (offset + ext > buf.length) throw new RangeError("Index out of range");
    }
    Buffer2.prototype.writeUintLE = Buffer2.prototype.writeUIntLE = function writeUIntLE(value, offset, byteLength2, noAssert) {
      value = +value;
      offset = offset >>> 0;
      byteLength2 = byteLength2 >>> 0;
      if (!noAssert) {
        const maxBytes = Math.pow(2, 8 * byteLength2) - 1;
        checkInt(this, value, offset, byteLength2, maxBytes, 0);
      }
      let mul = 1;
      let i = 0;
      this[offset] = value & 255;
      while (++i < byteLength2 && (mul *= 256)) {
        this[offset + i] = value / mul & 255;
      }
      return offset + byteLength2;
    };
    Buffer2.prototype.writeUintBE = Buffer2.prototype.writeUIntBE = function writeUIntBE(value, offset, byteLength2, noAssert) {
      value = +value;
      offset = offset >>> 0;
      byteLength2 = byteLength2 >>> 0;
      if (!noAssert) {
        const maxBytes = Math.pow(2, 8 * byteLength2) - 1;
        checkInt(this, value, offset, byteLength2, maxBytes, 0);
      }
      let i = byteLength2 - 1;
      let mul = 1;
      this[offset + i] = value & 255;
      while (--i >= 0 && (mul *= 256)) {
        this[offset + i] = value / mul & 255;
      }
      return offset + byteLength2;
    };
    Buffer2.prototype.writeUint8 = Buffer2.prototype.writeUInt8 = function writeUInt8(value, offset, noAssert) {
      value = +value;
      offset = offset >>> 0;
      if (!noAssert) checkInt(this, value, offset, 1, 255, 0);
      this[offset] = value & 255;
      return offset + 1;
    };
    Buffer2.prototype.writeUint16LE = Buffer2.prototype.writeUInt16LE = function writeUInt16LE(value, offset, noAssert) {
      value = +value;
      offset = offset >>> 0;
      if (!noAssert) checkInt(this, value, offset, 2, 65535, 0);
      this[offset] = value & 255;
      this[offset + 1] = value >>> 8;
      return offset + 2;
    };
    Buffer2.prototype.writeUint16BE = Buffer2.prototype.writeUInt16BE = function writeUInt16BE(value, offset, noAssert) {
      value = +value;
      offset = offset >>> 0;
      if (!noAssert) checkInt(this, value, offset, 2, 65535, 0);
      this[offset] = value >>> 8;
      this[offset + 1] = value & 255;
      return offset + 2;
    };
    Buffer2.prototype.writeUint32LE = Buffer2.prototype.writeUInt32LE = function writeUInt32LE(value, offset, noAssert) {
      value = +value;
      offset = offset >>> 0;
      if (!noAssert) checkInt(this, value, offset, 4, 4294967295, 0);
      this[offset + 3] = value >>> 24;
      this[offset + 2] = value >>> 16;
      this[offset + 1] = value >>> 8;
      this[offset] = value & 255;
      return offset + 4;
    };
    Buffer2.prototype.writeUint32BE = Buffer2.prototype.writeUInt32BE = function writeUInt32BE(value, offset, noAssert) {
      value = +value;
      offset = offset >>> 0;
      if (!noAssert) checkInt(this, value, offset, 4, 4294967295, 0);
      this[offset] = value >>> 24;
      this[offset + 1] = value >>> 16;
      this[offset + 2] = value >>> 8;
      this[offset + 3] = value & 255;
      return offset + 4;
    };
    function wrtBigUInt64LE(buf, value, offset, min, max) {
      checkIntBI(value, min, max, buf, offset, 7);
      let lo = Number(value & BigInt(4294967295));
      buf[offset++] = lo;
      lo = lo >> 8;
      buf[offset++] = lo;
      lo = lo >> 8;
      buf[offset++] = lo;
      lo = lo >> 8;
      buf[offset++] = lo;
      let hi = Number(value >> BigInt(32) & BigInt(4294967295));
      buf[offset++] = hi;
      hi = hi >> 8;
      buf[offset++] = hi;
      hi = hi >> 8;
      buf[offset++] = hi;
      hi = hi >> 8;
      buf[offset++] = hi;
      return offset;
    }
    function wrtBigUInt64BE(buf, value, offset, min, max) {
      checkIntBI(value, min, max, buf, offset, 7);
      let lo = Number(value & BigInt(4294967295));
      buf[offset + 7] = lo;
      lo = lo >> 8;
      buf[offset + 6] = lo;
      lo = lo >> 8;
      buf[offset + 5] = lo;
      lo = lo >> 8;
      buf[offset + 4] = lo;
      let hi = Number(value >> BigInt(32) & BigInt(4294967295));
      buf[offset + 3] = hi;
      hi = hi >> 8;
      buf[offset + 2] = hi;
      hi = hi >> 8;
      buf[offset + 1] = hi;
      hi = hi >> 8;
      buf[offset] = hi;
      return offset + 8;
    }
    Buffer2.prototype.writeBigUInt64LE = defineBigIntMethod(function writeBigUInt64LE(value, offset = 0) {
      return wrtBigUInt64LE(this, value, offset, BigInt(0), BigInt("0xffffffffffffffff"));
    });
    Buffer2.prototype.writeBigUInt64BE = defineBigIntMethod(function writeBigUInt64BE(value, offset = 0) {
      return wrtBigUInt64BE(this, value, offset, BigInt(0), BigInt("0xffffffffffffffff"));
    });
    Buffer2.prototype.writeIntLE = function writeIntLE(value, offset, byteLength2, noAssert) {
      value = +value;
      offset = offset >>> 0;
      if (!noAssert) {
        const limit = Math.pow(2, 8 * byteLength2 - 1);
        checkInt(this, value, offset, byteLength2, limit - 1, -limit);
      }
      let i = 0;
      let mul = 1;
      let sub = 0;
      this[offset] = value & 255;
      while (++i < byteLength2 && (mul *= 256)) {
        if (value < 0 && sub === 0 && this[offset + i - 1] !== 0) {
          sub = 1;
        }
        this[offset + i] = (value / mul >> 0) - sub & 255;
      }
      return offset + byteLength2;
    };
    Buffer2.prototype.writeIntBE = function writeIntBE(value, offset, byteLength2, noAssert) {
      value = +value;
      offset = offset >>> 0;
      if (!noAssert) {
        const limit = Math.pow(2, 8 * byteLength2 - 1);
        checkInt(this, value, offset, byteLength2, limit - 1, -limit);
      }
      let i = byteLength2 - 1;
      let mul = 1;
      let sub = 0;
      this[offset + i] = value & 255;
      while (--i >= 0 && (mul *= 256)) {
        if (value < 0 && sub === 0 && this[offset + i + 1] !== 0) {
          sub = 1;
        }
        this[offset + i] = (value / mul >> 0) - sub & 255;
      }
      return offset + byteLength2;
    };
    Buffer2.prototype.writeInt8 = function writeInt8(value, offset, noAssert) {
      value = +value;
      offset = offset >>> 0;
      if (!noAssert) checkInt(this, value, offset, 1, 127, -128);
      if (value < 0) value = 255 + value + 1;
      this[offset] = value & 255;
      return offset + 1;
    };
    Buffer2.prototype.writeInt16LE = function writeInt16LE(value, offset, noAssert) {
      value = +value;
      offset = offset >>> 0;
      if (!noAssert) checkInt(this, value, offset, 2, 32767, -32768);
      this[offset] = value & 255;
      this[offset + 1] = value >>> 8;
      return offset + 2;
    };
    Buffer2.prototype.writeInt16BE = function writeInt16BE(value, offset, noAssert) {
      value = +value;
      offset = offset >>> 0;
      if (!noAssert) checkInt(this, value, offset, 2, 32767, -32768);
      this[offset] = value >>> 8;
      this[offset + 1] = value & 255;
      return offset + 2;
    };
    Buffer2.prototype.writeInt32LE = function writeInt32LE(value, offset, noAssert) {
      value = +value;
      offset = offset >>> 0;
      if (!noAssert) checkInt(this, value, offset, 4, 2147483647, -2147483648);
      this[offset] = value & 255;
      this[offset + 1] = value >>> 8;
      this[offset + 2] = value >>> 16;
      this[offset + 3] = value >>> 24;
      return offset + 4;
    };
    Buffer2.prototype.writeInt32BE = function writeInt32BE(value, offset, noAssert) {
      value = +value;
      offset = offset >>> 0;
      if (!noAssert) checkInt(this, value, offset, 4, 2147483647, -2147483648);
      if (value < 0) value = 4294967295 + value + 1;
      this[offset] = value >>> 24;
      this[offset + 1] = value >>> 16;
      this[offset + 2] = value >>> 8;
      this[offset + 3] = value & 255;
      return offset + 4;
    };
    Buffer2.prototype.writeBigInt64LE = defineBigIntMethod(function writeBigInt64LE(value, offset = 0) {
      return wrtBigUInt64LE(this, value, offset, -BigInt("0x8000000000000000"), BigInt("0x7fffffffffffffff"));
    });
    Buffer2.prototype.writeBigInt64BE = defineBigIntMethod(function writeBigInt64BE(value, offset = 0) {
      return wrtBigUInt64BE(this, value, offset, -BigInt("0x8000000000000000"), BigInt("0x7fffffffffffffff"));
    });
    function checkIEEE754(buf, value, offset, ext, max, min) {
      if (offset + ext > buf.length) throw new RangeError("Index out of range");
      if (offset < 0) throw new RangeError("Index out of range");
    }
    function writeFloat(buf, value, offset, littleEndian, noAssert) {
      value = +value;
      offset = offset >>> 0;
      if (!noAssert) {
        checkIEEE754(buf, value, offset, 4, 34028234663852886e22, -34028234663852886e22);
      }
      ieee754.write(buf, value, offset, littleEndian, 23, 4);
      return offset + 4;
    }
    Buffer2.prototype.writeFloatLE = function writeFloatLE(value, offset, noAssert) {
      return writeFloat(this, value, offset, true, noAssert);
    };
    Buffer2.prototype.writeFloatBE = function writeFloatBE(value, offset, noAssert) {
      return writeFloat(this, value, offset, false, noAssert);
    };
    function writeDouble(buf, value, offset, littleEndian, noAssert) {
      value = +value;
      offset = offset >>> 0;
      if (!noAssert) {
        checkIEEE754(buf, value, offset, 8, 17976931348623157e292, -17976931348623157e292);
      }
      ieee754.write(buf, value, offset, littleEndian, 52, 8);
      return offset + 8;
    }
    Buffer2.prototype.writeDoubleLE = function writeDoubleLE(value, offset, noAssert) {
      return writeDouble(this, value, offset, true, noAssert);
    };
    Buffer2.prototype.writeDoubleBE = function writeDoubleBE(value, offset, noAssert) {
      return writeDouble(this, value, offset, false, noAssert);
    };
    Buffer2.prototype.copy = function copy(target, targetStart, start, end) {
      if (!Buffer2.isBuffer(target)) throw new TypeError("argument should be a Buffer");
      if (!start) start = 0;
      if (!end && end !== 0) end = this.length;
      if (targetStart >= target.length) targetStart = target.length;
      if (!targetStart) targetStart = 0;
      if (end > 0 && end < start) end = start;
      if (end === start) return 0;
      if (target.length === 0 || this.length === 0) return 0;
      if (targetStart < 0) {
        throw new RangeError("targetStart out of bounds");
      }
      if (start < 0 || start >= this.length) throw new RangeError("Index out of range");
      if (end < 0) throw new RangeError("sourceEnd out of bounds");
      if (end > this.length) end = this.length;
      if (target.length - targetStart < end - start) {
        end = target.length - targetStart + start;
      }
      const len = end - start;
      if (this === target && typeof Uint8Array.prototype.copyWithin === "function") {
        this.copyWithin(targetStart, start, end);
      } else {
        Uint8Array.prototype.set.call(
          target,
          this.subarray(start, end),
          targetStart
        );
      }
      return len;
    };
    Buffer2.prototype.fill = function fill(val, start, end, encoding) {
      if (typeof val === "string") {
        if (typeof start === "string") {
          encoding = start;
          start = 0;
          end = this.length;
        } else if (typeof end === "string") {
          encoding = end;
          end = this.length;
        }
        if (encoding !== void 0 && typeof encoding !== "string") {
          throw new TypeError("encoding must be a string");
        }
        if (typeof encoding === "string" && !Buffer2.isEncoding(encoding)) {
          throw new TypeError("Unknown encoding: " + encoding);
        }
        if (val.length === 1) {
          const code = val.charCodeAt(0);
          if (encoding === "utf8" && code < 128 || encoding === "latin1") {
            val = code;
          }
        }
      } else if (typeof val === "number") {
        val = val & 255;
      } else if (typeof val === "boolean") {
        val = Number(val);
      }
      if (start < 0 || this.length < start || this.length < end) {
        throw new RangeError("Out of range index");
      }
      if (end <= start) {
        return this;
      }
      start = start >>> 0;
      end = end === void 0 ? this.length : end >>> 0;
      if (!val) val = 0;
      let i;
      if (typeof val === "number") {
        for (i = start; i < end; ++i) {
          this[i] = val;
        }
      } else {
        const bytes = Buffer2.isBuffer(val) ? val : Buffer2.from(val, encoding);
        const len = bytes.length;
        if (len === 0) {
          throw new TypeError('The value "' + val + '" is invalid for argument "value"');
        }
        for (i = 0; i < end - start; ++i) {
          this[i + start] = bytes[i % len];
        }
      }
      return this;
    };
    var errors = {};
    function E(sym, getMessage, Base) {
      errors[sym] = class NodeError extends Base {
        constructor() {
          super();
          Object.defineProperty(this, "message", {
            value: getMessage.apply(this, arguments),
            writable: true,
            configurable: true
          });
          this.name = `${this.name} [${sym}]`;
          this.stack;
          delete this.name;
        }
        get code() {
          return sym;
        }
        set code(value) {
          Object.defineProperty(this, "code", {
            configurable: true,
            enumerable: true,
            value,
            writable: true
          });
        }
        toString() {
          return `${this.name} [${sym}]: ${this.message}`;
        }
      };
    }
    E(
      "ERR_BUFFER_OUT_OF_BOUNDS",
      function(name) {
        if (name) {
          return `${name} is outside of buffer bounds`;
        }
        return "Attempt to access memory outside buffer bounds";
      },
      RangeError
    );
    E(
      "ERR_INVALID_ARG_TYPE",
      function(name, actual) {
        return `The "${name}" argument must be of type number. Received type ${typeof actual}`;
      },
      TypeError
    );
    E(
      "ERR_OUT_OF_RANGE",
      function(str, range, input) {
        let msg = `The value of "${str}" is out of range.`;
        let received = input;
        if (Number.isInteger(input) && Math.abs(input) > 2 ** 32) {
          received = addNumericalSeparator(String(input));
        } else if (typeof input === "bigint") {
          received = String(input);
          if (input > BigInt(2) ** BigInt(32) || input < -(BigInt(2) ** BigInt(32))) {
            received = addNumericalSeparator(received);
          }
          received += "n";
        }
        msg += ` It must be ${range}. Received ${received}`;
        return msg;
      },
      RangeError
    );
    function addNumericalSeparator(val) {
      let res = "";
      let i = val.length;
      const start = val[0] === "-" ? 1 : 0;
      for (; i >= start + 4; i -= 3) {
        res = `_${val.slice(i - 3, i)}${res}`;
      }
      return `${val.slice(0, i)}${res}`;
    }
    function checkBounds(buf, offset, byteLength2) {
      validateNumber(offset, "offset");
      if (buf[offset] === void 0 || buf[offset + byteLength2] === void 0) {
        boundsError(offset, buf.length - (byteLength2 + 1));
      }
    }
    function checkIntBI(value, min, max, buf, offset, byteLength2) {
      if (value > max || value < min) {
        const n = typeof min === "bigint" ? "n" : "";
        let range;
        if (byteLength2 > 3) {
          if (min === 0 || min === BigInt(0)) {
            range = `>= 0${n} and < 2${n} ** ${(byteLength2 + 1) * 8}${n}`;
          } else {
            range = `>= -(2${n} ** ${(byteLength2 + 1) * 8 - 1}${n}) and < 2 ** ${(byteLength2 + 1) * 8 - 1}${n}`;
          }
        } else {
          range = `>= ${min}${n} and <= ${max}${n}`;
        }
        throw new errors.ERR_OUT_OF_RANGE("value", range, value);
      }
      checkBounds(buf, offset, byteLength2);
    }
    function validateNumber(value, name) {
      if (typeof value !== "number") {
        throw new errors.ERR_INVALID_ARG_TYPE(name, "number", value);
      }
    }
    function boundsError(value, length, type) {
      if (Math.floor(value) !== value) {
        validateNumber(value, type);
        throw new errors.ERR_OUT_OF_RANGE(type || "offset", "an integer", value);
      }
      if (length < 0) {
        throw new errors.ERR_BUFFER_OUT_OF_BOUNDS();
      }
      throw new errors.ERR_OUT_OF_RANGE(
        type || "offset",
        `>= ${type ? 1 : 0} and <= ${length}`,
        value
      );
    }
    var INVALID_BASE64_RE = /[^+/0-9A-Za-z-_]/g;
    function base64clean(str) {
      str = str.split("=")[0];
      str = str.trim().replace(INVALID_BASE64_RE, "");
      if (str.length < 2) return "";
      while (str.length % 4 !== 0) {
        str = str + "=";
      }
      return str;
    }
    function utf8ToBytes(string, units) {
      units = units || Infinity;
      let codePoint;
      const length = string.length;
      let leadSurrogate = null;
      const bytes = [];
      for (let i = 0; i < length; ++i) {
        codePoint = string.charCodeAt(i);
        if (codePoint > 55295 && codePoint < 57344) {
          if (!leadSurrogate) {
            if (codePoint > 56319) {
              if ((units -= 3) > -1) bytes.push(239, 191, 189);
              continue;
            } else if (i + 1 === length) {
              if ((units -= 3) > -1) bytes.push(239, 191, 189);
              continue;
            }
            leadSurrogate = codePoint;
            continue;
          }
          if (codePoint < 56320) {
            if ((units -= 3) > -1) bytes.push(239, 191, 189);
            leadSurrogate = codePoint;
            continue;
          }
          codePoint = (leadSurrogate - 55296 << 10 | codePoint - 56320) + 65536;
        } else if (leadSurrogate) {
          if ((units -= 3) > -1) bytes.push(239, 191, 189);
        }
        leadSurrogate = null;
        if (codePoint < 128) {
          if ((units -= 1) < 0) break;
          bytes.push(codePoint);
        } else if (codePoint < 2048) {
          if ((units -= 2) < 0) break;
          bytes.push(
            codePoint >> 6 | 192,
            codePoint & 63 | 128
          );
        } else if (codePoint < 65536) {
          if ((units -= 3) < 0) break;
          bytes.push(
            codePoint >> 12 | 224,
            codePoint >> 6 & 63 | 128,
            codePoint & 63 | 128
          );
        } else if (codePoint < 1114112) {
          if ((units -= 4) < 0) break;
          bytes.push(
            codePoint >> 18 | 240,
            codePoint >> 12 & 63 | 128,
            codePoint >> 6 & 63 | 128,
            codePoint & 63 | 128
          );
        } else {
          throw new Error("Invalid code point");
        }
      }
      return bytes;
    }
    function asciiToBytes(str) {
      const byteArray = [];
      for (let i = 0; i < str.length; ++i) {
        byteArray.push(str.charCodeAt(i) & 255);
      }
      return byteArray;
    }
    function utf16leToBytes(str, units) {
      let c, hi, lo;
      const byteArray = [];
      for (let i = 0; i < str.length; ++i) {
        if ((units -= 2) < 0) break;
        c = str.charCodeAt(i);
        hi = c >> 8;
        lo = c % 256;
        byteArray.push(lo);
        byteArray.push(hi);
      }
      return byteArray;
    }
    function base64ToBytes(str) {
      return base64.toByteArray(base64clean(str));
    }
    function blitBuffer(src, dst, offset, length) {
      let i;
      for (i = 0; i < length; ++i) {
        if (i + offset >= dst.length || i >= src.length) break;
        dst[i + offset] = src[i];
      }
      return i;
    }
    function isInstance(obj, type) {
      return obj instanceof type || obj != null && obj.constructor != null && obj.constructor.name != null && obj.constructor.name === type.name;
    }
    function numberIsNaN(obj) {
      return obj !== obj;
    }
    var hexSliceLookupTable = (function() {
      const alphabet = "0123456789abcdef";
      const table = new Array(256);
      for (let i = 0; i < 16; ++i) {
        const i16 = i * 16;
        for (let j = 0; j < 16; ++j) {
          table[i16 + j] = alphabet[i] + alphabet[j];
        }
      }
      return table;
    })();
    function defineBigIntMethod(fn) {
      return typeof BigInt === "undefined" ? BufferBigIntNotDefined : fn;
    }
    function BufferBigIntNotDefined() {
      throw new Error("BigInt not supported");
    }
  }
});

// node_modules/@noble/hashes/_u64.js
function setU64FromNum(view, byteOffset, n, isLE) {
  const h = fromNumH(n);
  const l = fromNumL(n);
  view.setUint32(byteOffset, isLE ? l : h, isLE);
  view.setUint32(byteOffset + 4, isLE ? h : l, isLE);
}
var fromNumH, fromNumL;
var init_u64 = __esm({
  "node_modules/@noble/hashes/_u64.js"() {
    fromNumH = (n) => n / 2 ** 32 | 0;
    fromNumL = (n) => n >>> 0;
  }
});

// node_modules/@noble/hashes/utils.js
function isBytes(a) {
  return a instanceof Uint8Array || ArrayBuffer.isView(a) && a.constructor.name === "Uint8Array" && "BYTES_PER_ELEMENT" in a && a.BYTES_PER_ELEMENT === 1;
}
function anumber(n, title = "") {
  if (typeof n !== "number")
    throw new TypeError(atitle(title) + "expected number, got " + typeof n);
  if (!Number.isSafeInteger(n) || n < 0)
    throw new RangeError(atitle(title) + "expected integer >= 0, got " + n);
  return n;
}
function abool(value, title = "") {
  if (typeof value !== "boolean")
    throw new TypeError(atitle(title) + "expected boolean, got type=" + typeof value);
  return value;
}
function abytes(value, length, title = "") {
  if (isBytes(value) && (length === void 0 || value.length === length))
    return value;
  if (length !== void 0)
    anumber(length, "length");
  const bytes = isBytes(value);
  const ofLen = length !== void 0 ? ` of length ${length}` : "";
  const got = bytes ? `length=${value.length}` : `type=${typeof value}`;
  const message = atitle(title) + "expected Uint8Array" + ofLen + ", got " + got;
  if (!bytes)
    throw new TypeError(message);
  throw new RangeError(message);
}
function aexists(instance, checkFinished = true) {
  if (checkFinished !== true && checkFinished !== false)
    throw new TypeError('"checkFinished" expected boolean, got type=' + typeof checkFinished);
  if (instance.destroyed)
    throw new Error("hash was destroyed");
  if (checkFinished && instance.finished)
    throw new Error("digest() was already called");
}
function aoutput(out, instance) {
  abytes(out, void 0, "output");
  const min = instance.outputLen;
  if (!(out.length >= min)) {
    throw new RangeError('"output" expected length >= ' + min);
  }
}
function createView(arr) {
  return new DataView(arr.buffer, arr.byteOffset, arr.byteLength);
}
function _wrapShortHash(stateful, maxLen, direct, onlyDefaultOpts = false) {
  const U8_PROTOTYPE = Uint8Array.prototype;
  const GET_PROTOTYPE = Object.getPrototypeOf;
  const IS_VIEW = ArrayBuffer.isView;
  const HAS_OWN = Object.prototype.hasOwnProperty;
  const GET_TAG = Object.getOwnPropertyDescriptor(GET_PROTOTYPE(U8_PROTOTYPE), Symbol.toStringTag).get;
  const oneShot = (msg, opts) => (
    // These intrinsic checks cannot invoke input-controlled code: Proxies fail isView before
    // getPrototypeOf, while subclasses, Buffer, cross-realm views, and forged metadata stay on the
    // stateful path. Passing all checks guarantees a plain Uint8Array, so abytes(msg) is skipped.
    onlyDefaultOpts && opts !== void 0 || !IS_VIEW(msg) || GET_PROTOTYPE(msg) !== U8_PROTOTYPE || GET_TAG.call(msg) !== "Uint8Array" || HAS_OWN.call(msg, "length") || HAS_OWN.call(msg, "buffer") || HAS_OWN.call(msg, "byteOffset") || HAS_OWN.call(msg, "byteLength") || msg.length > maxLen ? stateful(msg, opts) : direct(msg, msg.length)
  );
  return Object.freeze(Object.assign(oneShot, stateful));
}
function _initHasher(hashC, hashCons, info) {
  const tmp = hashCons(void 0);
  hashC.outputLen = tmp.outputLen;
  hashC.blockLen = tmp.blockLen;
  hashC.canXOF = tmp.canXOF;
  hashC.create = (opts) => hashCons(opts);
  if (info)
    Object.assign(hashC, info);
  return Object.freeze(hashC);
}
function _createHasher(hashCons, info) {
  const hashC = (msg, opts) => {
    const h = hashCons(opts);
    try {
      return h.update(msg).digest();
    } catch (error) {
      h.destroy();
      throw error;
    }
  };
  return _initHasher(hashC, hashCons, info);
}
var atitle;
var init_utils = __esm({
  "node_modules/@noble/hashes/utils.js"() {
    atitle = (title) => title ? `"${title}" ` : "";
  }
});

// node_modules/@noble/hashes/_md.js
var HashMD;
var init_md = __esm({
  "node_modules/@noble/hashes/_md.js"() {
    init_u64();
    init_utils();
    HashMD = class {
      blockLen;
      outputLen;
      canXOF = false;
      padOffset;
      isLE;
      // For partial updates less than block size
      buffer;
      view;
      finished = false;
      length = 0;
      pos = 0;
      destroyed = false;
      constructor(blockLen, outputLen, padOffset, isLE) {
        anumber(blockLen, "blockLen");
        anumber(outputLen, "outputLen");
        anumber(padOffset, "padOffset");
        abool(isLE, "isLE");
        this.blockLen = blockLen;
        this.outputLen = outputLen;
        this.padOffset = padOffset;
        this.isLE = isLE;
        this.buffer = new Uint8Array(blockLen);
        this.view = createView(this.buffer);
      }
      update(data) {
        aexists(this);
        abytes(data);
        const { view, buffer, blockLen } = this;
        const len = data.length;
        let processed = false;
        for (let pos = 0; pos < len; ) {
          const take = Math.min(blockLen - this.pos, len - pos);
          if (take === blockLen) {
            if (len - pos < 2 * blockLen && data.byteLength - pos >= blockLen) {
              buffer.set(len === blockLen ? data : data.subarray(pos, pos + blockLen));
              this.process(view, 0);
              buffer.fill(0);
              pos += blockLen;
              processed = true;
              continue;
            }
            const dataView = createView(data);
            for (; blockLen <= len - pos; pos += blockLen)
              this.process(dataView, pos);
            processed = true;
            continue;
          }
          buffer.set(pos === 0 && take === len ? data : data.subarray(pos, pos + take), this.pos);
          this.pos += take;
          pos += take;
          if (this.pos === blockLen) {
            this.process(view, 0);
            this.pos = 0;
            processed = true;
          }
        }
        this.length += data.length;
        if (processed)
          this.roundClean();
        return this;
      }
      digestInto(out) {
        aexists(this);
        aoutput(out, this);
        this.finished = true;
        const { buffer, view, blockLen, isLE } = this;
        let { pos } = this;
        buffer[pos++] = 128;
        buffer.fill(0, pos);
        if (this.padOffset > blockLen - pos) {
          this.process(view, 0);
          buffer.fill(0);
        }
        setU64FromNum(view, blockLen - 8, this.length * 8, isLE);
        this.process(view, 0);
        this.roundClean();
        const len = this.outputLen;
        const outLen = len / 4;
        const state = this.get();
        if (len % 4 || outLen > state.length)
          throw new Error("invalid outputLen");
        for (let i = 0, p = 0; i < outLen; i++, p += 4) {
          const w = state[i];
          if (isLE) {
            out[p] = w;
            out[p + 1] = w >>> 8;
            out[p + 2] = w >>> 16;
            out[p + 3] = w >>> 24;
          } else {
            out[p] = w >>> 24;
            out[p + 1] = w >>> 16;
            out[p + 2] = w >>> 8;
            out[p + 3] = w;
          }
        }
      }
      digest() {
        const { buffer, outputLen } = this;
        this.digestInto(buffer);
        const res = buffer.slice(0, outputLen);
        this.destroy();
        return res;
      }
      _cloneIntoMeta(to) {
        const { buffer, length, finished, destroyed, pos } = this;
        to.destroyed = destroyed;
        to.finished = finished;
        to.length = length;
        to.pos = pos;
        if (pos)
          to.buffer.set(buffer);
        return to;
      }
      clone() {
        return this._cloneInto();
      }
    };
  }
});

// node_modules/@noble/hashes/legacy.js
var legacy_exports = {};
__export(legacy_exports, {
  _MD5: () => _MD5,
  _RIPEMD160: () => _RIPEMD160,
  _SHA1: () => _SHA1,
  md5: () => md5,
  ripemd160: () => ripemd160,
  sha1: () => sha1
});
function setLittle32(out, pos, word) {
  out[pos] = word;
  out[pos + 1] = word >>> 8;
  out[pos + 2] = word >>> 16;
  out[pos + 3] = word >>> 24;
}
function ripemd160Compress(S, W) {
  let al = S[0], ar = al, bl = S[1], br = bl, cl = S[2], cr = cl, dl = S[3], dr = dl, el = S[4], er = el, x, t2;
  x = (al + W[0] | 0) + (bl ^ (cl ^ dl)) | 0;
  t2 = (x << 11 | x >>> 21) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1352829926 | 0) + W[5] | 0) + (br ^ (cr | ~dr)) | 0;
  t2 = (x << 8 | x >>> 24) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = (al + W[1] | 0) + (bl ^ (cl ^ dl)) | 0;
  t2 = (x << 14 | x >>> 18) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1352829926 | 0) + W[14] | 0) + (br ^ (cr | ~dr)) | 0;
  t2 = (x << 9 | x >>> 23) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = (al + W[2] | 0) + (bl ^ (cl ^ dl)) | 0;
  t2 = (x << 15 | x >>> 17) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1352829926 | 0) + W[7] | 0) + (br ^ (cr | ~dr)) | 0;
  t2 = (x << 9 | x >>> 23) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = (al + W[3] | 0) + (bl ^ (cl ^ dl)) | 0;
  t2 = (x << 12 | x >>> 20) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1352829926 | 0) + W[0] | 0) + (br ^ (cr | ~dr)) | 0;
  t2 = (x << 11 | x >>> 21) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = (al + W[4] | 0) + (bl ^ (cl ^ dl)) | 0;
  t2 = (x << 5 | x >>> 27) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1352829926 | 0) + W[9] | 0) + (br ^ (cr | ~dr)) | 0;
  t2 = (x << 13 | x >>> 19) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = (al + W[5] | 0) + (bl ^ (cl ^ dl)) | 0;
  t2 = (x << 8 | x >>> 24) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1352829926 | 0) + W[2] | 0) + (br ^ (cr | ~dr)) | 0;
  t2 = (x << 15 | x >>> 17) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = (al + W[6] | 0) + (bl ^ (cl ^ dl)) | 0;
  t2 = (x << 7 | x >>> 25) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1352829926 | 0) + W[11] | 0) + (br ^ (cr | ~dr)) | 0;
  t2 = (x << 15 | x >>> 17) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = (al + W[7] | 0) + (bl ^ (cl ^ dl)) | 0;
  t2 = (x << 9 | x >>> 23) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1352829926 | 0) + W[4] | 0) + (br ^ (cr | ~dr)) | 0;
  t2 = (x << 5 | x >>> 27) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = (al + W[8] | 0) + (bl ^ (cl ^ dl)) | 0;
  t2 = (x << 11 | x >>> 21) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1352829926 | 0) + W[13] | 0) + (br ^ (cr | ~dr)) | 0;
  t2 = (x << 7 | x >>> 25) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = (al + W[9] | 0) + (bl ^ (cl ^ dl)) | 0;
  t2 = (x << 13 | x >>> 19) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1352829926 | 0) + W[6] | 0) + (br ^ (cr | ~dr)) | 0;
  t2 = (x << 7 | x >>> 25) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = (al + W[10] | 0) + (bl ^ (cl ^ dl)) | 0;
  t2 = (x << 14 | x >>> 18) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1352829926 | 0) + W[15] | 0) + (br ^ (cr | ~dr)) | 0;
  t2 = (x << 8 | x >>> 24) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = (al + W[11] | 0) + (bl ^ (cl ^ dl)) | 0;
  t2 = (x << 15 | x >>> 17) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1352829926 | 0) + W[8] | 0) + (br ^ (cr | ~dr)) | 0;
  t2 = (x << 11 | x >>> 21) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = (al + W[12] | 0) + (bl ^ (cl ^ dl)) | 0;
  t2 = (x << 6 | x >>> 26) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1352829926 | 0) + W[1] | 0) + (br ^ (cr | ~dr)) | 0;
  t2 = (x << 14 | x >>> 18) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = (al + W[13] | 0) + (bl ^ (cl ^ dl)) | 0;
  t2 = (x << 7 | x >>> 25) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1352829926 | 0) + W[10] | 0) + (br ^ (cr | ~dr)) | 0;
  t2 = (x << 14 | x >>> 18) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = (al + W[14] | 0) + (bl ^ (cl ^ dl)) | 0;
  t2 = (x << 9 | x >>> 23) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1352829926 | 0) + W[3] | 0) + (br ^ (cr | ~dr)) | 0;
  t2 = (x << 12 | x >>> 20) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = (al + W[15] | 0) + (bl ^ (cl ^ dl)) | 0;
  t2 = (x << 8 | x >>> 24) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1352829926 | 0) + W[12] | 0) + (br ^ (cr | ~dr)) | 0;
  t2 = (x << 6 | x >>> 26) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + 1518500249 | 0) + W[7] | 0) + (dl ^ bl & (cl ^ dl)) | 0;
  t2 = (x << 7 | x >>> 25) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1548603684 | 0) + W[6] | 0) + (br & dr | cr & ~dr) | 0;
  t2 = (x << 9 | x >>> 23) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + 1518500249 | 0) + W[4] | 0) + (dl ^ bl & (cl ^ dl)) | 0;
  t2 = (x << 6 | x >>> 26) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1548603684 | 0) + W[11] | 0) + (br & dr | cr & ~dr) | 0;
  t2 = (x << 13 | x >>> 19) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + 1518500249 | 0) + W[13] | 0) + (dl ^ bl & (cl ^ dl)) | 0;
  t2 = (x << 8 | x >>> 24) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1548603684 | 0) + W[3] | 0) + (br & dr | cr & ~dr) | 0;
  t2 = (x << 15 | x >>> 17) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + 1518500249 | 0) + W[1] | 0) + (dl ^ bl & (cl ^ dl)) | 0;
  t2 = (x << 13 | x >>> 19) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1548603684 | 0) + W[7] | 0) + (br & dr | cr & ~dr) | 0;
  t2 = (x << 7 | x >>> 25) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + 1518500249 | 0) + W[10] | 0) + (dl ^ bl & (cl ^ dl)) | 0;
  t2 = (x << 11 | x >>> 21) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1548603684 | 0) + W[0] | 0) + (br & dr | cr & ~dr) | 0;
  t2 = (x << 12 | x >>> 20) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + 1518500249 | 0) + W[6] | 0) + (dl ^ bl & (cl ^ dl)) | 0;
  t2 = (x << 9 | x >>> 23) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1548603684 | 0) + W[13] | 0) + (br & dr | cr & ~dr) | 0;
  t2 = (x << 8 | x >>> 24) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + 1518500249 | 0) + W[15] | 0) + (dl ^ bl & (cl ^ dl)) | 0;
  t2 = (x << 7 | x >>> 25) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1548603684 | 0) + W[5] | 0) + (br & dr | cr & ~dr) | 0;
  t2 = (x << 9 | x >>> 23) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + 1518500249 | 0) + W[3] | 0) + (dl ^ bl & (cl ^ dl)) | 0;
  t2 = (x << 15 | x >>> 17) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1548603684 | 0) + W[10] | 0) + (br & dr | cr & ~dr) | 0;
  t2 = (x << 11 | x >>> 21) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + 1518500249 | 0) + W[12] | 0) + (dl ^ bl & (cl ^ dl)) | 0;
  t2 = (x << 7 | x >>> 25) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1548603684 | 0) + W[14] | 0) + (br & dr | cr & ~dr) | 0;
  t2 = (x << 7 | x >>> 25) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + 1518500249 | 0) + W[0] | 0) + (dl ^ bl & (cl ^ dl)) | 0;
  t2 = (x << 12 | x >>> 20) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1548603684 | 0) + W[15] | 0) + (br & dr | cr & ~dr) | 0;
  t2 = (x << 7 | x >>> 25) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + 1518500249 | 0) + W[9] | 0) + (dl ^ bl & (cl ^ dl)) | 0;
  t2 = (x << 15 | x >>> 17) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1548603684 | 0) + W[8] | 0) + (br & dr | cr & ~dr) | 0;
  t2 = (x << 12 | x >>> 20) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + 1518500249 | 0) + W[5] | 0) + (dl ^ bl & (cl ^ dl)) | 0;
  t2 = (x << 9 | x >>> 23) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1548603684 | 0) + W[12] | 0) + (br & dr | cr & ~dr) | 0;
  t2 = (x << 7 | x >>> 25) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + 1518500249 | 0) + W[2] | 0) + (dl ^ bl & (cl ^ dl)) | 0;
  t2 = (x << 11 | x >>> 21) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1548603684 | 0) + W[4] | 0) + (br & dr | cr & ~dr) | 0;
  t2 = (x << 6 | x >>> 26) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + 1518500249 | 0) + W[14] | 0) + (dl ^ bl & (cl ^ dl)) | 0;
  t2 = (x << 7 | x >>> 25) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1548603684 | 0) + W[9] | 0) + (br & dr | cr & ~dr) | 0;
  t2 = (x << 15 | x >>> 17) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + 1518500249 | 0) + W[11] | 0) + (dl ^ bl & (cl ^ dl)) | 0;
  t2 = (x << 13 | x >>> 19) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1548603684 | 0) + W[1] | 0) + (br & dr | cr & ~dr) | 0;
  t2 = (x << 13 | x >>> 19) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + 1518500249 | 0) + W[8] | 0) + (dl ^ bl & (cl ^ dl)) | 0;
  t2 = (x << 12 | x >>> 20) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1548603684 | 0) + W[2] | 0) + (br & dr | cr & ~dr) | 0;
  t2 = (x << 11 | x >>> 21) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + 1859775393 | 0) + W[3] | 0) + ((bl | ~cl) ^ dl) | 0;
  t2 = (x << 11 | x >>> 21) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1836072691 | 0) + W[15] | 0) + ((br | ~cr) ^ dr) | 0;
  t2 = (x << 9 | x >>> 23) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + 1859775393 | 0) + W[10] | 0) + ((bl | ~cl) ^ dl) | 0;
  t2 = (x << 13 | x >>> 19) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1836072691 | 0) + W[5] | 0) + ((br | ~cr) ^ dr) | 0;
  t2 = (x << 7 | x >>> 25) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + 1859775393 | 0) + W[14] | 0) + ((bl | ~cl) ^ dl) | 0;
  t2 = (x << 6 | x >>> 26) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1836072691 | 0) + W[1] | 0) + ((br | ~cr) ^ dr) | 0;
  t2 = (x << 15 | x >>> 17) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + 1859775393 | 0) + W[4] | 0) + ((bl | ~cl) ^ dl) | 0;
  t2 = (x << 7 | x >>> 25) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1836072691 | 0) + W[3] | 0) + ((br | ~cr) ^ dr) | 0;
  t2 = (x << 11 | x >>> 21) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + 1859775393 | 0) + W[9] | 0) + ((bl | ~cl) ^ dl) | 0;
  t2 = (x << 14 | x >>> 18) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1836072691 | 0) + W[7] | 0) + ((br | ~cr) ^ dr) | 0;
  t2 = (x << 8 | x >>> 24) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + 1859775393 | 0) + W[15] | 0) + ((bl | ~cl) ^ dl) | 0;
  t2 = (x << 9 | x >>> 23) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1836072691 | 0) + W[14] | 0) + ((br | ~cr) ^ dr) | 0;
  t2 = (x << 6 | x >>> 26) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + 1859775393 | 0) + W[8] | 0) + ((bl | ~cl) ^ dl) | 0;
  t2 = (x << 13 | x >>> 19) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1836072691 | 0) + W[6] | 0) + ((br | ~cr) ^ dr) | 0;
  t2 = (x << 6 | x >>> 26) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + 1859775393 | 0) + W[1] | 0) + ((bl | ~cl) ^ dl) | 0;
  t2 = (x << 15 | x >>> 17) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1836072691 | 0) + W[9] | 0) + ((br | ~cr) ^ dr) | 0;
  t2 = (x << 14 | x >>> 18) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + 1859775393 | 0) + W[2] | 0) + ((bl | ~cl) ^ dl) | 0;
  t2 = (x << 14 | x >>> 18) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1836072691 | 0) + W[11] | 0) + ((br | ~cr) ^ dr) | 0;
  t2 = (x << 12 | x >>> 20) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + 1859775393 | 0) + W[7] | 0) + ((bl | ~cl) ^ dl) | 0;
  t2 = (x << 8 | x >>> 24) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1836072691 | 0) + W[8] | 0) + ((br | ~cr) ^ dr) | 0;
  t2 = (x << 13 | x >>> 19) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + 1859775393 | 0) + W[0] | 0) + ((bl | ~cl) ^ dl) | 0;
  t2 = (x << 13 | x >>> 19) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1836072691 | 0) + W[12] | 0) + ((br | ~cr) ^ dr) | 0;
  t2 = (x << 5 | x >>> 27) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + 1859775393 | 0) + W[6] | 0) + ((bl | ~cl) ^ dl) | 0;
  t2 = (x << 6 | x >>> 26) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1836072691 | 0) + W[2] | 0) + ((br | ~cr) ^ dr) | 0;
  t2 = (x << 14 | x >>> 18) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + 1859775393 | 0) + W[13] | 0) + ((bl | ~cl) ^ dl) | 0;
  t2 = (x << 5 | x >>> 27) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1836072691 | 0) + W[10] | 0) + ((br | ~cr) ^ dr) | 0;
  t2 = (x << 13 | x >>> 19) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + 1859775393 | 0) + W[11] | 0) + ((bl | ~cl) ^ dl) | 0;
  t2 = (x << 12 | x >>> 20) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1836072691 | 0) + W[0] | 0) + ((br | ~cr) ^ dr) | 0;
  t2 = (x << 13 | x >>> 19) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + 1859775393 | 0) + W[5] | 0) + ((bl | ~cl) ^ dl) | 0;
  t2 = (x << 7 | x >>> 25) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1836072691 | 0) + W[4] | 0) + ((br | ~cr) ^ dr) | 0;
  t2 = (x << 7 | x >>> 25) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + 1859775393 | 0) + W[12] | 0) + ((bl | ~cl) ^ dl) | 0;
  t2 = (x << 5 | x >>> 27) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 1836072691 | 0) + W[13] | 0) + ((br | ~cr) ^ dr) | 0;
  t2 = (x << 5 | x >>> 27) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + (2400959708 | 0) | 0) + W[1] | 0) + (bl & dl | cl & ~dl) | 0;
  t2 = (x << 11 | x >>> 21) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 2053994217 | 0) + W[8] | 0) + (dr ^ br & (cr ^ dr)) | 0;
  t2 = (x << 15 | x >>> 17) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + (2400959708 | 0) | 0) + W[9] | 0) + (bl & dl | cl & ~dl) | 0;
  t2 = (x << 12 | x >>> 20) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 2053994217 | 0) + W[6] | 0) + (dr ^ br & (cr ^ dr)) | 0;
  t2 = (x << 5 | x >>> 27) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + (2400959708 | 0) | 0) + W[11] | 0) + (bl & dl | cl & ~dl) | 0;
  t2 = (x << 14 | x >>> 18) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 2053994217 | 0) + W[4] | 0) + (dr ^ br & (cr ^ dr)) | 0;
  t2 = (x << 8 | x >>> 24) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + (2400959708 | 0) | 0) + W[10] | 0) + (bl & dl | cl & ~dl) | 0;
  t2 = (x << 15 | x >>> 17) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 2053994217 | 0) + W[1] | 0) + (dr ^ br & (cr ^ dr)) | 0;
  t2 = (x << 11 | x >>> 21) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + (2400959708 | 0) | 0) + W[0] | 0) + (bl & dl | cl & ~dl) | 0;
  t2 = (x << 14 | x >>> 18) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 2053994217 | 0) + W[3] | 0) + (dr ^ br & (cr ^ dr)) | 0;
  t2 = (x << 14 | x >>> 18) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + (2400959708 | 0) | 0) + W[8] | 0) + (bl & dl | cl & ~dl) | 0;
  t2 = (x << 15 | x >>> 17) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 2053994217 | 0) + W[11] | 0) + (dr ^ br & (cr ^ dr)) | 0;
  t2 = (x << 14 | x >>> 18) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + (2400959708 | 0) | 0) + W[12] | 0) + (bl & dl | cl & ~dl) | 0;
  t2 = (x << 9 | x >>> 23) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 2053994217 | 0) + W[15] | 0) + (dr ^ br & (cr ^ dr)) | 0;
  t2 = (x << 6 | x >>> 26) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + (2400959708 | 0) | 0) + W[4] | 0) + (bl & dl | cl & ~dl) | 0;
  t2 = (x << 8 | x >>> 24) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 2053994217 | 0) + W[0] | 0) + (dr ^ br & (cr ^ dr)) | 0;
  t2 = (x << 14 | x >>> 18) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + (2400959708 | 0) | 0) + W[13] | 0) + (bl & dl | cl & ~dl) | 0;
  t2 = (x << 9 | x >>> 23) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 2053994217 | 0) + W[5] | 0) + (dr ^ br & (cr ^ dr)) | 0;
  t2 = (x << 6 | x >>> 26) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + (2400959708 | 0) | 0) + W[3] | 0) + (bl & dl | cl & ~dl) | 0;
  t2 = (x << 14 | x >>> 18) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 2053994217 | 0) + W[12] | 0) + (dr ^ br & (cr ^ dr)) | 0;
  t2 = (x << 9 | x >>> 23) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + (2400959708 | 0) | 0) + W[7] | 0) + (bl & dl | cl & ~dl) | 0;
  t2 = (x << 5 | x >>> 27) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 2053994217 | 0) + W[2] | 0) + (dr ^ br & (cr ^ dr)) | 0;
  t2 = (x << 12 | x >>> 20) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + (2400959708 | 0) | 0) + W[15] | 0) + (bl & dl | cl & ~dl) | 0;
  t2 = (x << 6 | x >>> 26) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 2053994217 | 0) + W[13] | 0) + (dr ^ br & (cr ^ dr)) | 0;
  t2 = (x << 9 | x >>> 23) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + (2400959708 | 0) | 0) + W[14] | 0) + (bl & dl | cl & ~dl) | 0;
  t2 = (x << 8 | x >>> 24) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 2053994217 | 0) + W[9] | 0) + (dr ^ br & (cr ^ dr)) | 0;
  t2 = (x << 12 | x >>> 20) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + (2400959708 | 0) | 0) + W[5] | 0) + (bl & dl | cl & ~dl) | 0;
  t2 = (x << 6 | x >>> 26) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 2053994217 | 0) + W[7] | 0) + (dr ^ br & (cr ^ dr)) | 0;
  t2 = (x << 5 | x >>> 27) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + (2400959708 | 0) | 0) + W[6] | 0) + (bl & dl | cl & ~dl) | 0;
  t2 = (x << 5 | x >>> 27) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 2053994217 | 0) + W[10] | 0) + (dr ^ br & (cr ^ dr)) | 0;
  t2 = (x << 15 | x >>> 17) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + (2400959708 | 0) | 0) + W[2] | 0) + (bl & dl | cl & ~dl) | 0;
  t2 = (x << 12 | x >>> 20) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = ((ar + 2053994217 | 0) + W[14] | 0) + (dr ^ br & (cr ^ dr)) | 0;
  t2 = (x << 8 | x >>> 24) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + (2840853838 | 0) | 0) + W[4] | 0) + (bl ^ (cl | ~dl)) | 0;
  t2 = (x << 9 | x >>> 23) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = (ar + W[12] | 0) + (br ^ (cr ^ dr)) | 0;
  t2 = (x << 8 | x >>> 24) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + (2840853838 | 0) | 0) + W[0] | 0) + (bl ^ (cl | ~dl)) | 0;
  t2 = (x << 15 | x >>> 17) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = (ar + W[15] | 0) + (br ^ (cr ^ dr)) | 0;
  t2 = (x << 5 | x >>> 27) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + (2840853838 | 0) | 0) + W[5] | 0) + (bl ^ (cl | ~dl)) | 0;
  t2 = (x << 5 | x >>> 27) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = (ar + W[10] | 0) + (br ^ (cr ^ dr)) | 0;
  t2 = (x << 12 | x >>> 20) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + (2840853838 | 0) | 0) + W[9] | 0) + (bl ^ (cl | ~dl)) | 0;
  t2 = (x << 11 | x >>> 21) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = (ar + W[4] | 0) + (br ^ (cr ^ dr)) | 0;
  t2 = (x << 9 | x >>> 23) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + (2840853838 | 0) | 0) + W[7] | 0) + (bl ^ (cl | ~dl)) | 0;
  t2 = (x << 6 | x >>> 26) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = (ar + W[1] | 0) + (br ^ (cr ^ dr)) | 0;
  t2 = (x << 12 | x >>> 20) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + (2840853838 | 0) | 0) + W[12] | 0) + (bl ^ (cl | ~dl)) | 0;
  t2 = (x << 8 | x >>> 24) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = (ar + W[5] | 0) + (br ^ (cr ^ dr)) | 0;
  t2 = (x << 5 | x >>> 27) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + (2840853838 | 0) | 0) + W[2] | 0) + (bl ^ (cl | ~dl)) | 0;
  t2 = (x << 13 | x >>> 19) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = (ar + W[8] | 0) + (br ^ (cr ^ dr)) | 0;
  t2 = (x << 14 | x >>> 18) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + (2840853838 | 0) | 0) + W[10] | 0) + (bl ^ (cl | ~dl)) | 0;
  t2 = (x << 12 | x >>> 20) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = (ar + W[7] | 0) + (br ^ (cr ^ dr)) | 0;
  t2 = (x << 6 | x >>> 26) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + (2840853838 | 0) | 0) + W[14] | 0) + (bl ^ (cl | ~dl)) | 0;
  t2 = (x << 5 | x >>> 27) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = (ar + W[6] | 0) + (br ^ (cr ^ dr)) | 0;
  t2 = (x << 8 | x >>> 24) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + (2840853838 | 0) | 0) + W[1] | 0) + (bl ^ (cl | ~dl)) | 0;
  t2 = (x << 12 | x >>> 20) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = (ar + W[2] | 0) + (br ^ (cr ^ dr)) | 0;
  t2 = (x << 13 | x >>> 19) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + (2840853838 | 0) | 0) + W[3] | 0) + (bl ^ (cl | ~dl)) | 0;
  t2 = (x << 13 | x >>> 19) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = (ar + W[13] | 0) + (br ^ (cr ^ dr)) | 0;
  t2 = (x << 6 | x >>> 26) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + (2840853838 | 0) | 0) + W[8] | 0) + (bl ^ (cl | ~dl)) | 0;
  t2 = (x << 14 | x >>> 18) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = (ar + W[14] | 0) + (br ^ (cr ^ dr)) | 0;
  t2 = (x << 5 | x >>> 27) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + (2840853838 | 0) | 0) + W[11] | 0) + (bl ^ (cl | ~dl)) | 0;
  t2 = (x << 11 | x >>> 21) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = (ar + W[0] | 0) + (br ^ (cr ^ dr)) | 0;
  t2 = (x << 15 | x >>> 17) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + (2840853838 | 0) | 0) + W[6] | 0) + (bl ^ (cl | ~dl)) | 0;
  t2 = (x << 8 | x >>> 24) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = (ar + W[3] | 0) + (br ^ (cr ^ dr)) | 0;
  t2 = (x << 13 | x >>> 19) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + (2840853838 | 0) | 0) + W[15] | 0) + (bl ^ (cl | ~dl)) | 0;
  t2 = (x << 5 | x >>> 27) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = (ar + W[9] | 0) + (br ^ (cr ^ dr)) | 0;
  t2 = (x << 11 | x >>> 21) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  x = ((al + (2840853838 | 0) | 0) + W[13] | 0) + (bl ^ (cl | ~dl)) | 0;
  t2 = (x << 6 | x >>> 26) + el | 0;
  al = el;
  el = dl;
  dl = cl << 10 | cl >>> 22;
  cl = bl;
  bl = t2;
  x = (ar + W[11] | 0) + (br ^ (cr ^ dr)) | 0;
  t2 = (x << 11 | x >>> 21) + er | 0;
  ar = er;
  er = dr;
  dr = cr << 10 | cr >>> 22;
  cr = br;
  br = t2;
  t2 = (S[1] + cl | 0) + dr | 0;
  S[1] = (S[2] + dl | 0) + er | 0;
  S[2] = (S[3] + el | 0) + ar | 0;
  S[3] = (S[4] + al | 0) + br | 0;
  S[4] = (S[0] + bl | 0) + cr | 0;
  S[0] = t2;
}
function ripemd160OneShotCore(input, len, W, S) {
  let pos = 0;
  for (; pos + 4 <= len; pos += 4)
    W[pos >>> 2] = input[pos] | input[pos + 1] << 8 | input[pos + 2] << 16 | input[pos + 3] << 24;
  let word = 0, shift = 0;
  for (; pos < len; pos++, shift += 8)
    word |= input[pos] << shift;
  W[pos >>> 2] = word | 128 << shift;
  const two = len > 55;
  W[two ? 30 : 14] = len * 8;
  S.set(RIPEMD160_IV);
  ripemd160Compress(S, W);
  if (two) {
    for (let i = 0; i < 16; i++)
      W[i] = W[i + 16];
    ripemd160Compress(S, W);
  }
  const out = new Uint8Array(20);
  for (let i = 0; i < 5; i++)
    setLittle32(out, 4 * i, S[i]);
  return out;
}
function ripemd160HashOneShot(input, len) {
  try {
    return ripemd160OneShotCore(input, len, RIPEMD160_W1, RIPEMD160_S1);
  } finally {
    const used = len > 55 ? 32 : 16;
    for (let i = 0; i < used; i++)
      RIPEMD160_W1[i] = 0;
    for (let i = 0; i < 5; i++)
      RIPEMD160_S1[i] = 0;
  }
}
function ripemd160Wrap(stateful) {
  return _wrapShortHash(stateful, 119, ripemd160HashOneShot);
}
var SHA1_IV, SHA1_W, _SHA1, sha1, K, md5F, md5G, md5H, md5I, MD5_IV, MD5_W, _MD5, md5, BUF_160, RIPEMD160_W1, RIPEMD160_S1, RIPEMD160_IV, _RIPEMD160, ripemd160Stateful, ripemd160;
var init_legacy = __esm({
  "node_modules/@noble/hashes/legacy.js"() {
    init_md();
    init_utils();
    SHA1_IV = /* @__PURE__ */ Uint32Array.from([
      1732584193,
      4023233417,
      2562383102,
      271733878,
      3285377520
    ]);
    SHA1_W = /* @__PURE__ */ new Int32Array(/* @__PURE__ */ new ArrayBuffer(64));
    _SHA1 = class extends HashMD {
      A = SHA1_IV[0] | 0;
      B = SHA1_IV[1] | 0;
      C = SHA1_IV[2] | 0;
      D = SHA1_IV[3] | 0;
      E = SHA1_IV[4] | 0;
      constructor() {
        super(64, 20, 8, false);
      }
      get() {
        const { A, B, C, D, E } = this;
        return [A, B, C, D, E];
      }
      set(A, B, C, D, E) {
        this.A = A | 0;
        this.B = B | 0;
        this.C = C | 0;
        this.D = D | 0;
        this.E = E | 0;
      }
      _cloneInto(to) {
        (to ||= new this.constructor()).set(...this.get());
        return this._cloneIntoMeta(to);
      }
      // BEGIN generated SHA-1 compression
      // Generated by test/misc/unrolled-legacy.js from RFC 3174. Do not edit by hand.
      // prettier-ignore
      process(view, offset) {
        for (let i = 0; i < 16; i++, offset += 4)
          SHA1_W[i] = view.getInt32(offset, false);
        let { A, B, C, D, E } = this;
        let x, W;
        for (let i = 0; i < 15; i += 5) {
          E = (((E + 1518500249 | 0) + SHA1_W[i] | 0) + (D ^ B & (C ^ D)) | 0) + (A << 5 | A >>> 27) | 0;
          B = B << 30 | B >>> 2;
          D = (((D + 1518500249 | 0) + SHA1_W[i + 1] | 0) + (C ^ A & (B ^ C)) | 0) + (E << 5 | E >>> 27) | 0;
          A = A << 30 | A >>> 2;
          C = (((C + 1518500249 | 0) + SHA1_W[i + 2] | 0) + (B ^ E & (A ^ B)) | 0) + (D << 5 | D >>> 27) | 0;
          E = E << 30 | E >>> 2;
          B = (((B + 1518500249 | 0) + SHA1_W[i + 3] | 0) + (A ^ D & (E ^ A)) | 0) + (C << 5 | C >>> 27) | 0;
          D = D << 30 | D >>> 2;
          A = (((A + 1518500249 | 0) + SHA1_W[i + 4] | 0) + (E ^ C & (D ^ E)) | 0) + (B << 5 | B >>> 27) | 0;
          C = C << 30 | C >>> 2;
        }
        E = (((E + 1518500249 | 0) + SHA1_W[15] | 0) + (D ^ B & (C ^ D)) | 0) + (A << 5 | A >>> 27) | 0;
        B = B << 30 | B >>> 2;
        x = SHA1_W[13] ^ SHA1_W[8] ^ SHA1_W[2] ^ SHA1_W[0];
        W = SHA1_W[0] = x << 1 | x >>> 31;
        D = (((D + 1518500249 | 0) + W | 0) + (C ^ A & (B ^ C)) | 0) + (E << 5 | E >>> 27) | 0;
        A = A << 30 | A >>> 2;
        x = SHA1_W[14] ^ SHA1_W[9] ^ SHA1_W[3] ^ SHA1_W[1];
        W = SHA1_W[1] = x << 1 | x >>> 31;
        C = (((C + 1518500249 | 0) + W | 0) + (B ^ E & (A ^ B)) | 0) + (D << 5 | D >>> 27) | 0;
        E = E << 30 | E >>> 2;
        x = SHA1_W[15] ^ SHA1_W[10] ^ SHA1_W[4] ^ SHA1_W[2];
        W = SHA1_W[2] = x << 1 | x >>> 31;
        B = (((B + 1518500249 | 0) + W | 0) + (A ^ D & (E ^ A)) | 0) + (C << 5 | C >>> 27) | 0;
        D = D << 30 | D >>> 2;
        x = SHA1_W[0] ^ SHA1_W[11] ^ SHA1_W[5] ^ SHA1_W[3];
        W = SHA1_W[3] = x << 1 | x >>> 31;
        A = (((A + 1518500249 | 0) + W | 0) + (E ^ C & (D ^ E)) | 0) + (B << 5 | B >>> 27) | 0;
        C = C << 30 | C >>> 2;
        for (let i = 20; i < 40; i += 5) {
          x = SHA1_W[i + 13 & 15] ^ SHA1_W[i + 8 & 15] ^ SHA1_W[i + 2 & 15] ^ SHA1_W[i & 15];
          W = SHA1_W[i & 15] = x << 1 | x >>> 31;
          E = (((E + 1859775393 | 0) + W | 0) + (B ^ (C ^ D)) | 0) + (A << 5 | A >>> 27) | 0;
          B = B << 30 | B >>> 2;
          x = SHA1_W[i + 14 & 15] ^ SHA1_W[i + 9 & 15] ^ SHA1_W[i + 3 & 15] ^ SHA1_W[i + 1 & 15];
          W = SHA1_W[i + 1 & 15] = x << 1 | x >>> 31;
          D = (((D + 1859775393 | 0) + W | 0) + (A ^ (B ^ C)) | 0) + (E << 5 | E >>> 27) | 0;
          A = A << 30 | A >>> 2;
          x = SHA1_W[i + 15 & 15] ^ SHA1_W[i + 10 & 15] ^ SHA1_W[i + 4 & 15] ^ SHA1_W[i + 2 & 15];
          W = SHA1_W[i + 2 & 15] = x << 1 | x >>> 31;
          C = (((C + 1859775393 | 0) + W | 0) + (E ^ (A ^ B)) | 0) + (D << 5 | D >>> 27) | 0;
          E = E << 30 | E >>> 2;
          x = SHA1_W[i & 15] ^ SHA1_W[i + 11 & 15] ^ SHA1_W[i + 5 & 15] ^ SHA1_W[i + 3 & 15];
          W = SHA1_W[i + 3 & 15] = x << 1 | x >>> 31;
          B = (((B + 1859775393 | 0) + W | 0) + (D ^ (E ^ A)) | 0) + (C << 5 | C >>> 27) | 0;
          D = D << 30 | D >>> 2;
          x = SHA1_W[i + 1 & 15] ^ SHA1_W[i + 12 & 15] ^ SHA1_W[i + 6 & 15] ^ SHA1_W[i + 4 & 15];
          W = SHA1_W[i + 4 & 15] = x << 1 | x >>> 31;
          A = (((A + 1859775393 | 0) + W | 0) + (C ^ (D ^ E)) | 0) + (B << 5 | B >>> 27) | 0;
          C = C << 30 | C >>> 2;
        }
        for (let i = 40; i < 60; i += 5) {
          x = SHA1_W[i + 13 & 15] ^ SHA1_W[i + 8 & 15] ^ SHA1_W[i + 2 & 15] ^ SHA1_W[i & 15];
          W = SHA1_W[i & 15] = x << 1 | x >>> 31;
          E = (((E + (2400959708 | 0) | 0) + W | 0) + (B & C | D & (B | C)) | 0) + (A << 5 | A >>> 27) | 0;
          B = B << 30 | B >>> 2;
          x = SHA1_W[i + 14 & 15] ^ SHA1_W[i + 9 & 15] ^ SHA1_W[i + 3 & 15] ^ SHA1_W[i + 1 & 15];
          W = SHA1_W[i + 1 & 15] = x << 1 | x >>> 31;
          D = (((D + (2400959708 | 0) | 0) + W | 0) + (A & B | C & (A | B)) | 0) + (E << 5 | E >>> 27) | 0;
          A = A << 30 | A >>> 2;
          x = SHA1_W[i + 15 & 15] ^ SHA1_W[i + 10 & 15] ^ SHA1_W[i + 4 & 15] ^ SHA1_W[i + 2 & 15];
          W = SHA1_W[i + 2 & 15] = x << 1 | x >>> 31;
          C = (((C + (2400959708 | 0) | 0) + W | 0) + (E & A | B & (E | A)) | 0) + (D << 5 | D >>> 27) | 0;
          E = E << 30 | E >>> 2;
          x = SHA1_W[i & 15] ^ SHA1_W[i + 11 & 15] ^ SHA1_W[i + 5 & 15] ^ SHA1_W[i + 3 & 15];
          W = SHA1_W[i + 3 & 15] = x << 1 | x >>> 31;
          B = (((B + (2400959708 | 0) | 0) + W | 0) + (D & E | A & (D | E)) | 0) + (C << 5 | C >>> 27) | 0;
          D = D << 30 | D >>> 2;
          x = SHA1_W[i + 1 & 15] ^ SHA1_W[i + 12 & 15] ^ SHA1_W[i + 6 & 15] ^ SHA1_W[i + 4 & 15];
          W = SHA1_W[i + 4 & 15] = x << 1 | x >>> 31;
          A = (((A + (2400959708 | 0) | 0) + W | 0) + (C & D | E & (C | D)) | 0) + (B << 5 | B >>> 27) | 0;
          C = C << 30 | C >>> 2;
        }
        for (let i = 60; i < 80; i += 5) {
          x = SHA1_W[i + 13 & 15] ^ SHA1_W[i + 8 & 15] ^ SHA1_W[i + 2 & 15] ^ SHA1_W[i & 15];
          W = SHA1_W[i & 15] = x << 1 | x >>> 31;
          E = (((E + (3395469782 | 0) | 0) + W | 0) + (B ^ (C ^ D)) | 0) + (A << 5 | A >>> 27) | 0;
          B = B << 30 | B >>> 2;
          x = SHA1_W[i + 14 & 15] ^ SHA1_W[i + 9 & 15] ^ SHA1_W[i + 3 & 15] ^ SHA1_W[i + 1 & 15];
          W = SHA1_W[i + 1 & 15] = x << 1 | x >>> 31;
          D = (((D + (3395469782 | 0) | 0) + W | 0) + (A ^ (B ^ C)) | 0) + (E << 5 | E >>> 27) | 0;
          A = A << 30 | A >>> 2;
          x = SHA1_W[i + 15 & 15] ^ SHA1_W[i + 10 & 15] ^ SHA1_W[i + 4 & 15] ^ SHA1_W[i + 2 & 15];
          W = SHA1_W[i + 2 & 15] = x << 1 | x >>> 31;
          C = (((C + (3395469782 | 0) | 0) + W | 0) + (E ^ (A ^ B)) | 0) + (D << 5 | D >>> 27) | 0;
          E = E << 30 | E >>> 2;
          x = SHA1_W[i & 15] ^ SHA1_W[i + 11 & 15] ^ SHA1_W[i + 5 & 15] ^ SHA1_W[i + 3 & 15];
          W = SHA1_W[i + 3 & 15] = x << 1 | x >>> 31;
          B = (((B + (3395469782 | 0) | 0) + W | 0) + (D ^ (E ^ A)) | 0) + (C << 5 | C >>> 27) | 0;
          D = D << 30 | D >>> 2;
          x = SHA1_W[i + 1 & 15] ^ SHA1_W[i + 12 & 15] ^ SHA1_W[i + 6 & 15] ^ SHA1_W[i + 4 & 15];
          W = SHA1_W[i + 4 & 15] = x << 1 | x >>> 31;
          A = (((A + (3395469782 | 0) | 0) + W | 0) + (C ^ (D ^ E)) | 0) + (B << 5 | B >>> 27) | 0;
          C = C << 30 | C >>> 2;
        }
        this.set(A + this.A | 0, B + this.B | 0, C + this.C | 0, D + this.D | 0, E + this.E | 0);
      }
      // END generated SHA-1 compression
      roundClean() {
        for (let i = 0; i < 16; i++)
          SHA1_W[i] = 0;
      }
      destroy() {
        this.destroyed = true;
        this.set(0, 0, 0, 0, 0);
        this.buffer.fill(0);
      }
    };
    sha1 = /* @__PURE__ */ _createHasher(() => new _SHA1());
    K = /* @__PURE__ */ new Int32Array([
      3614090360,
      3905402710,
      606105819,
      3250441966,
      4118548399,
      1200080426,
      2821735955,
      4249261313,
      1770035416,
      2336552879,
      4294925233,
      2304563134,
      1804603682,
      4254626195,
      2792965006,
      1236535329,
      4129170786,
      3225465664,
      643717713,
      3921069994,
      3593408605,
      38016083,
      3634488961,
      3889429448,
      568446438,
      3275163606,
      4107603335,
      1163531501,
      2850285829,
      4243563512,
      1735328473,
      2368359562,
      4294588738,
      2272392833,
      1839030562,
      4259657740,
      2763975236,
      1272893353,
      4139469664,
      3200236656,
      681279174,
      3936430074,
      3572445317,
      76029189,
      3654602809,
      3873151461,
      530742520,
      3299628645,
      4096336452,
      1126891415,
      2878612391,
      4237533241,
      1700485571,
      2399980690,
      4293915773,
      2240044497,
      1873313359,
      4264355552,
      2734768916,
      1309151649,
      4149444226,
      3174756917,
      718787259,
      3951481745
    ]);
    md5F = (a, b, c, d, x, s) => {
      const F = (a + x | 0) + (d ^ b & (c ^ d)) | 0;
      return b + (F << s | F >>> 32 - s) | 0;
    };
    md5G = (a, b, c, d, x, s) => {
      const F = (a + x | 0) + (b & d ^ c & ~d) | 0;
      return b + (F << s | F >>> 32 - s) | 0;
    };
    md5H = (a, b, c, d, x, s) => {
      const F = (a + x | 0) + (b ^ (c ^ d)) | 0;
      return b + (F << s | F >>> 32 - s) | 0;
    };
    md5I = (a, b, c, d, x, s) => {
      const F = (a + x | 0) + (c ^ (b | ~d)) | 0;
      return b + (F << s | F >>> 32 - s) | 0;
    };
    MD5_IV = /* @__PURE__ */ SHA1_IV.slice(0, 4);
    MD5_W = /* @__PURE__ */ new Int32Array(/* @__PURE__ */ new ArrayBuffer(64));
    _MD5 = class extends HashMD {
      A = MD5_IV[0] | 0;
      B = MD5_IV[1] | 0;
      C = MD5_IV[2] | 0;
      D = MD5_IV[3] | 0;
      constructor() {
        super(64, 16, 8, true);
      }
      get() {
        const { A, B, C, D } = this;
        return [A, B, C, D];
      }
      set(A, B, C, D) {
        this.A = A | 0;
        this.B = B | 0;
        this.C = C | 0;
        this.D = D | 0;
      }
      _cloneInto(to) {
        (to ||= new this.constructor()).set(...this.get());
        return this._cloneIntoMeta(to);
      }
      // BEGIN generated MD5 compression
      // Generated by test/misc/unrolled-legacy.js from RFC 1321. Do not edit by hand.
      // prettier-ignore
      process(view, offset) {
        for (let i = 0; i < 16; i++, offset += 4)
          MD5_W[i] = view.getInt32(offset, true);
        let { A, B, C, D } = this;
        for (let i = 0; i < 16; i += 4) {
          A = md5F(A, B, C, D, K[i] + MD5_W[i] | 0, 7);
          D = md5F(D, A, B, C, K[i + 1] + MD5_W[i + 1] | 0, 12);
          C = md5F(C, D, A, B, K[i + 2] + MD5_W[i + 2] | 0, 17);
          B = md5F(B, C, D, A, K[i + 3] + MD5_W[i + 3] | 0, 22);
        }
        for (let i = 16; i < 32; i += 4) {
          A = md5G(A, B, C, D, K[i] + MD5_W[5 * i + 1 & 15] | 0, 5);
          D = md5G(D, A, B, C, K[i + 1] + MD5_W[5 * (i + 1) + 1 & 15] | 0, 9);
          C = md5G(C, D, A, B, K[i + 2] + MD5_W[5 * (i + 2) + 1 & 15] | 0, 14);
          B = md5G(B, C, D, A, K[i + 3] + MD5_W[5 * (i + 3) + 1 & 15] | 0, 20);
        }
        for (let i = 32; i < 48; i += 4) {
          A = md5H(A, B, C, D, K[i] + MD5_W[3 * i + 5 & 15] | 0, 4);
          D = md5H(D, A, B, C, K[i + 1] + MD5_W[3 * (i + 1) + 5 & 15] | 0, 11);
          C = md5H(C, D, A, B, K[i + 2] + MD5_W[3 * (i + 2) + 5 & 15] | 0, 16);
          B = md5H(B, C, D, A, K[i + 3] + MD5_W[3 * (i + 3) + 5 & 15] | 0, 23);
        }
        for (let i = 48; i < 64; i += 4) {
          A = md5I(A, B, C, D, K[i] + MD5_W[7 * i & 15] | 0, 6);
          D = md5I(D, A, B, C, K[i + 1] + MD5_W[7 * (i + 1) & 15] | 0, 10);
          C = md5I(C, D, A, B, K[i + 2] + MD5_W[7 * (i + 2) & 15] | 0, 15);
          B = md5I(B, C, D, A, K[i + 3] + MD5_W[7 * (i + 3) & 15] | 0, 21);
        }
        this.set(A + this.A | 0, B + this.B | 0, C + this.C | 0, D + this.D | 0);
      }
      // END generated MD5 compression
      roundClean() {
        for (let i = 0; i < 16; i++)
          MD5_W[i] = 0;
      }
      destroy() {
        this.destroyed = true;
        this.set(0, 0, 0, 0);
        this.buffer.fill(0);
      }
    };
    md5 = /* @__PURE__ */ _createHasher(() => new _MD5());
    BUF_160 = /* @__PURE__ */ new Int32Array(/* @__PURE__ */ new ArrayBuffer(64));
    RIPEMD160_W1 = /* @__PURE__ */ new Int32Array(32);
    RIPEMD160_S1 = /* @__PURE__ */ new Int32Array(/* @__PURE__ */ new ArrayBuffer(20));
    RIPEMD160_IV = /* @__PURE__ */ Int32Array.from([
      1732584193,
      4023233417,
      2562383102,
      271733878,
      3285377520
    ]);
    _RIPEMD160 = class extends HashMD {
      S = RIPEMD160_IV.slice();
      constructor() {
        super(64, 20, 8, true);
      }
      get() {
        return this.S;
      }
      _cloneInto(to) {
        (to ||= new this.constructor()).S.set(this.S);
        return this._cloneIntoMeta(to);
      }
      process(view, offset) {
        for (let i = 0; i < 16; i++, offset += 4)
          BUF_160[i] = view.getInt32(offset, true);
        ripemd160Compress(this.S, BUF_160);
      }
      roundClean() {
        for (let i = 0; i < 16; i++)
          BUF_160[i] = 0;
      }
      destroy() {
        this.destroyed = true;
        this.buffer.fill(0);
        for (let i = 0; i < 5; i++)
          this.S[i] = 0;
      }
    };
    ripemd160Stateful = /* @__PURE__ */ _createHasher(() => new _RIPEMD160());
    ripemd160 = /* @__PURE__ */ ripemd160Wrap(ripemd160Stateful);
  }
});

// src/ui.js
var require_ui = __commonJS({
  "src/ui.js"(exports2, module2) {
    var { Modal, Notice: Notice2 } = require("obsidian");
    var lang = "en";
    function language2(l) {
      lang = l === "auto" ? globalThis.navigator?.language?.startsWith("fr") ? "fr" : "en" : l;
    }
    var t2 = (en, fr) => lang === "fr" ? fr : en;
    var date = (d, options = { dateStyle: "medium" }) => d.toLocaleDateString(t2("en-GB", "fr-FR"), options);
    function button(el, label, action, cta = false) {
      const b = el.createEl("button", { text: label, cls: cta ? "mod-cta" : "" });
      b.onclick = async () => {
        b.disabled = true;
        try {
          await action();
        } catch (e) {
          new Notice2("Ink Garden \xB7 " + e.message, 9e3);
        } finally {
          b.disabled = false;
        }
      };
      return b;
    }
    function picker(el, items, value, change) {
      const sel = el.createEl("select", { cls: "dropdown" });
      for (const [id, title] of items)
        sel.createEl("option", { text: title, value: String(id) });
      sel.value = String(value);
      sel.onchange = () => change(sel.value);
      return sel;
    }
    function field(el, label, value, type = "text") {
      const l = el.createEl("label", { cls: "ig-field", text: label });
      const input = l.createEl("input", { type });
      if (type === "checkbox") input.checked = !!value;
      else input.value = value;
      return input;
    }
    function dialog(p, title, render) {
      const m = new Modal(p.app);
      m.setTitle(title);
      m.contentEl.addClass("ig-modal");
      m.onOpen = () => Promise.resolve().then(() => render(m.contentEl, m)).catch((e) => m.contentEl.createEl("p", { text: e.message }));
      m.open();
      return m;
    }
    module2.exports = { language: language2, t: t2, date, button, picker, field, dialog };
  }
});

// src/api.js
var require_api = __commonJS({
  "src/api.js"(exports2, module2) {
    var { Platform: Platform2, requestUrl } = require("obsidian");
    var { Buffer: Buffer2 } = require_buffer();
    var { sha1: sha12 } = (init_legacy(), __toCommonJS(legacy_exports));
    var { t: t2 } = require_ui();
    var cli = "C:\\Program Files\\GitHub CLI\\gh.exe";
    function gh(args, body, progress) {
      if (!Platform2.isDesktopApp)
        throw Error(t2("Use a token on mobile.", "Utilisez un jeton sur mobile."));
      const { spawn } = require("child_process"), { existsSync } = require("fs");
      return new Promise((resolve, reject) => {
        const proc = spawn(existsSync(cli) ? cli : "gh", args, {
          windowsHide: true,
          cwd: require("os").homedir(),
          env: {
            ...process.env,
            GH_HOST: "github.com",
            GH_NO_UPDATE_NOTIFIER: "1",
            NO_COLOR: "1"
          }
        });
        let out = "", err = "";
        proc.stdout.setEncoding("utf8").on("data", (s) => out += s);
        proc.stderr.setEncoding("utf8").on("data", (s) => {
          err += s;
          progress?.(err);
        });
        proc.stdin.on("error", () => {
        });
        proc.on(
          "error",
          () => reject(Error("GitHub CLI could not start. Check its installation."))
        );
        const timer = setTimeout(() => proc.kill(), progress ? 3e5 : 9e4);
        proc.on("close", (code) => {
          clearTimeout(timer);
          if (code !== 0)
            return reject(
              Error(
                err.trim().slice(-400) || "GitHub request timed out. Refresh and retry."
              )
            );
          try {
            resolve(out.trim() ? JSON.parse(out) : null);
          } catch {
            reject(Error("Unexpected GitHub response."));
          }
        });
        proc.stdin.end(body ? JSON.stringify(body) : void 0);
      });
    }
    function client2(app, mode, token) {
      return async (path, body, method = "POST") => {
        if (mode === "cli" && Platform2.isDesktopApp)
          return gh(
            [
              "api",
              "--hostname",
              "github.com",
              path,
              ...body ? ["-X", method, "--input", "-"] : []
            ],
            body
          );
        const secret = token || app.secretStorage.getSecret("ink-garden-github");
        if (!secret)
          throw Error(
            t2("Connect with a token first.", "Connectez-vous avec un jeton.")
          );
        const res = await requestUrl({
          url: "https://api.github.com/" + path,
          method: body ? method : "GET",
          headers: {
            Authorization: "Bearer " + secret,
            Accept: "application/vnd.github+json"
          },
          contentType: "application/json",
          body: body ? JSON.stringify(body) : void 0,
          throw: false
        });
        if (res.status >= 400)
          throw Error("GitHub " + res.status + " \xB7 " + res.text.slice(0, 200));
        if (res.json?.errors) throw Error(res.json.errors[0].message);
        return res.json;
      };
    }
    var blob = (b) => Buffer2.from(
      sha12(Buffer2.concat([Buffer2.from("blob " + b.length + "\0"), b]))
    ).toString("hex");
    var validRepo = (s) => /^[\w.-]+\/[\w.-]+$/.test(s) && !s.split("/").some((x) => /^\.{1,2}$/.test(x));
    var safePath = (path, d = {}) => {
      if (!path.split("/").every(
        (x) => x && !x.startsWith(".") && !/[\\:*?"<>|\x00-\x1f]|[. ]$/.test(x) && !/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(x)
      ))
        return false;
      if (!(path.match(/\.md$/i) || d.attach && /\.(png|jpe?g|gif|webp|pdf|mp3|wav|mp4|ogg|m4a|webm|mov)$/i.test(path)))
        return false;
      return !(d.exclude || "").split(/[,\n]/).map(
        (x) => x.trim().replace(/^\/+|\/+$/g, "").toLowerCase()
      ).filter(Boolean).some((x) => (path.toLowerCase() + "/").startsWith(x + "/"));
    };
    var encode = (path) => path.split("/").map(encodeURIComponent).join("/");
    async function inspect(api, repo, user, chosen) {
      if (!validRepo(repo)) throw Error("Invalid repository.");
      if ((await api("user")).login !== user)
        throw Error("The active account changed. Reconnect GitHub.");
      const r = await api("repos/" + repo);
      if (r.full_name !== repo || r.archived || !r.permissions?.push)
        throw Error("Repository changed or unavailable. Reconnect GitHub.");
      const branch = chosen || r.default_branch;
      let head;
      try {
        head = (await api(
          "repos/" + repo + "/git/ref/heads/" + branch.split("/").map(encodeURIComponent).join("/")
        )).object.sha;
      } catch (e) {
        if (chosen || !/409|404/.test(e.message) || (await api("repos/" + repo + "/branches?per_page=1")).length)
          throw e;
      }
      const files = /* @__PURE__ */ new Map();
      if (head) {
        const tree = await api(
          "repos/" + repo + "/git/trees/" + head + "?recursive=1"
        );
        if (tree.truncated)
          throw Error(
            "Repository tree is too large to safely preview. Choose a smaller repository."
          );
        for (const entry of tree.tree) files.set(entry.path, entry);
      }
      return { api, repo, id: r.id, branch, head, files, visibility: r.visibility };
    }
    async function push(target, rows, message, user, guard = () => {
    }) {
      const { repo, branch, head } = target;
      const { api } = target;
      const latest = await inspect(api, repo, user, head ? branch : "");
      if (latest.id !== target.id || latest.head !== head || latest.branch !== branch || latest.visibility !== target.visibility)
        throw Error("Repository changed. Close and reopen the preview.");
      guard();
      const additions = rows.map((r) => ({
        path: r.path,
        contents: r.bytes.toString("base64")
      }));
      if (!head) {
        if (rows.length !== 1)
          throw Error(t2("Start with one file.", "Commencez par un fichier."));
        const a = additions[0];
        return (await api(
          "repos/" + repo + "/contents/" + a.path.split("/").map(encodeURIComponent).join("/"),
          { message, content: a.contents },
          "PUT"
        )).commit.html_url;
      }
      const query = "mutation($input:CreateCommitOnBranchInput!){createCommitOnBranch(input:$input){commit{url}}}";
      const input = {
        branch: { repositoryNameWithOwner: repo, branchName: branch },
        expectedHeadOid: head,
        message: { headline: message },
        fileChanges: { additions }
      };
      const result = await api("graphql", { query, variables: { input } });
      return result.data.createCommitOnBranch.commit.url;
    }
    module2.exports = {
      gh,
      client: client2,
      blob,
      validRepo,
      safePath,
      encode,
      inspect,
      push
    };
  }
});

// node_modules/diff/libcjs/diff/base.js
var require_base = __commonJS({
  "node_modules/diff/libcjs/diff/base.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    var Diff = class {
      diff(oldStr, newStr, options = {}) {
        let callback;
        if (typeof options === "function") {
          callback = options;
          options = {};
        } else if ("callback" in options) {
          callback = options.callback;
        }
        const oldString = this.castInput(oldStr, options);
        const newString = this.castInput(newStr, options);
        const oldTokens = this.removeEmpty(this.tokenize(oldString, options));
        const newTokens = this.removeEmpty(this.tokenize(newString, options));
        return this.diffWithOptionsObj(oldTokens, newTokens, options, callback);
      }
      diffWithOptionsObj(oldTokens, newTokens, options, callback) {
        var _a;
        const done = (value) => {
          value = this.postProcess(value, options);
          if (callback) {
            setTimeout(function() {
              callback(value);
            }, 0);
            return void 0;
          } else {
            return value;
          }
        };
        const newLen = newTokens.length, oldLen = oldTokens.length;
        let editLength = 1;
        let maxEditLength = newLen + oldLen;
        if (options.maxEditLength != null) {
          maxEditLength = Math.min(maxEditLength, options.maxEditLength);
        }
        const maxExecutionTime = (_a = options.timeout) !== null && _a !== void 0 ? _a : Infinity;
        const abortAfterTimestamp = Date.now() + maxExecutionTime;
        const bestPath = [{ oldPos: -1, lastComponent: void 0 }];
        let newPos = this.extractCommon(bestPath[0], newTokens, oldTokens, 0, options);
        if (bestPath[0].oldPos + 1 >= oldLen && newPos + 1 >= newLen) {
          return done(this.buildValues(bestPath[0].lastComponent, newTokens, oldTokens));
        }
        let minDiagonalToConsider = -Infinity, maxDiagonalToConsider = Infinity;
        const execEditLength = () => {
          for (let diagonalPath = Math.max(minDiagonalToConsider, -editLength); diagonalPath <= Math.min(maxDiagonalToConsider, editLength); diagonalPath += 2) {
            let basePath;
            const removePath = bestPath[diagonalPath - 1], addPath = bestPath[diagonalPath + 1];
            if (removePath) {
              bestPath[diagonalPath - 1] = void 0;
            }
            let canAdd = false;
            if (addPath) {
              const addPathNewPos = addPath.oldPos - diagonalPath;
              canAdd = addPath && 0 <= addPathNewPos && addPathNewPos < newLen;
            }
            const canRemove = removePath && removePath.oldPos + 1 < oldLen;
            if (!canAdd && !canRemove) {
              bestPath[diagonalPath] = void 0;
              continue;
            }
            if (!canRemove || canAdd && removePath.oldPos < addPath.oldPos) {
              basePath = this.addToPath(addPath, true, false, 0, options);
            } else {
              basePath = this.addToPath(removePath, false, true, 1, options);
            }
            newPos = this.extractCommon(basePath, newTokens, oldTokens, diagonalPath, options);
            if (basePath.oldPos + 1 >= oldLen && newPos + 1 >= newLen) {
              return done(this.buildValues(basePath.lastComponent, newTokens, oldTokens)) || true;
            } else {
              bestPath[diagonalPath] = basePath;
              if (basePath.oldPos + 1 >= oldLen) {
                maxDiagonalToConsider = Math.min(maxDiagonalToConsider, diagonalPath - 1);
              }
              if (newPos + 1 >= newLen) {
                minDiagonalToConsider = Math.max(minDiagonalToConsider, diagonalPath + 1);
              }
            }
          }
          editLength++;
        };
        if (callback) {
          (function exec() {
            setTimeout(function() {
              if (editLength > maxEditLength || Date.now() > abortAfterTimestamp) {
                return callback(void 0);
              }
              if (!execEditLength()) {
                exec();
              }
            }, 0);
          })();
        } else {
          while (editLength <= maxEditLength && Date.now() <= abortAfterTimestamp) {
            const ret = execEditLength();
            if (ret) {
              return ret;
            }
          }
        }
      }
      addToPath(path, added2, removed, oldPosInc, options) {
        const last = path.lastComponent;
        if (last && !options.oneChangePerToken && last.added === added2 && last.removed === removed) {
          return {
            oldPos: path.oldPos + oldPosInc,
            lastComponent: { count: last.count + 1, added: added2, removed, previousComponent: last.previousComponent }
          };
        } else {
          return {
            oldPos: path.oldPos + oldPosInc,
            lastComponent: { count: 1, added: added2, removed, previousComponent: last }
          };
        }
      }
      extractCommon(basePath, newTokens, oldTokens, diagonalPath, options) {
        const newLen = newTokens.length, oldLen = oldTokens.length;
        let oldPos = basePath.oldPos, newPos = oldPos - diagonalPath, commonCount = 0;
        while (newPos + 1 < newLen && oldPos + 1 < oldLen && this.equals(oldTokens[oldPos + 1], newTokens[newPos + 1], options)) {
          newPos++;
          oldPos++;
          commonCount++;
          if (options.oneChangePerToken) {
            basePath.lastComponent = { count: 1, previousComponent: basePath.lastComponent, added: false, removed: false };
          }
        }
        if (commonCount && !options.oneChangePerToken) {
          basePath.lastComponent = { count: commonCount, previousComponent: basePath.lastComponent, added: false, removed: false };
        }
        basePath.oldPos = oldPos;
        return newPos;
      }
      equals(left, right, options) {
        if (options.comparator) {
          return options.comparator(left, right);
        } else {
          return left === right || !!options.ignoreCase && left.toLowerCase() === right.toLowerCase();
        }
      }
      removeEmpty(array) {
        const ret = [];
        for (let i = 0; i < array.length; i++) {
          if (array[i]) {
            ret.push(array[i]);
          }
        }
        return ret;
      }
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      castInput(value, options) {
        return value;
      }
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      tokenize(value, options) {
        return Array.from(value);
      }
      join(chars) {
        return chars.join("");
      }
      postProcess(changeObjects, options) {
        return changeObjects;
      }
      get useLongestToken() {
        return false;
      }
      buildValues(lastComponent, newTokens, oldTokens) {
        const components = [];
        let nextComponent;
        while (lastComponent) {
          components.push(lastComponent);
          nextComponent = lastComponent.previousComponent;
          delete lastComponent.previousComponent;
          lastComponent = nextComponent;
        }
        components.reverse();
        const componentLen = components.length;
        let componentPos = 0, newPos = 0, oldPos = 0;
        for (; componentPos < componentLen; componentPos++) {
          const component = components[componentPos];
          if (!component.removed) {
            if (!component.added && this.useLongestToken) {
              let value = newTokens.slice(newPos, newPos + component.count);
              value = value.map(function(value2, i) {
                const oldValue = oldTokens[oldPos + i];
                return oldValue.length > value2.length ? oldValue : value2;
              });
              component.value = this.join(value);
            } else {
              component.value = this.join(newTokens.slice(newPos, newPos + component.count));
            }
            newPos += component.count;
            if (!component.added) {
              oldPos += component.count;
            }
          } else {
            component.value = this.join(oldTokens.slice(oldPos, oldPos + component.count));
            oldPos += component.count;
          }
        }
        return components;
      }
    };
    exports2.default = Diff;
  }
});

// node_modules/diff/libcjs/diff/character.js
var require_character = __commonJS({
  "node_modules/diff/libcjs/diff/character.js"(exports2) {
    "use strict";
    var __importDefault = exports2 && exports2.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.characterDiff = void 0;
    exports2.diffChars = diffChars;
    var base_js_1 = __importDefault(require_base());
    var CharacterDiff = class extends base_js_1.default {
    };
    exports2.characterDiff = new CharacterDiff();
    function diffChars(oldStr, newStr, options) {
      return exports2.characterDiff.diff(oldStr, newStr, options);
    }
  }
});

// node_modules/diff/libcjs/util/string.js
var require_string = __commonJS({
  "node_modules/diff/libcjs/util/string.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.longestCommonPrefix = longestCommonPrefix;
    exports2.longestCommonSuffix = longestCommonSuffix;
    exports2.replacePrefix = replacePrefix;
    exports2.replaceSuffix = replaceSuffix;
    exports2.removePrefix = removePrefix;
    exports2.removeSuffix = removeSuffix;
    exports2.maximumOverlap = maximumOverlap;
    exports2.hasOnlyWinLineEndings = hasOnlyWinLineEndings;
    exports2.hasOnlyUnixLineEndings = hasOnlyUnixLineEndings;
    exports2.segment = segment;
    exports2.trailingWs = trailingWs;
    exports2.leadingWs = leadingWs;
    exports2.leadingAndTrailingWs = leadingAndTrailingWs;
    function longestCommonPrefix(str1, str2) {
      let i;
      for (i = 0; i < str1.length && i < str2.length; i++) {
        if (str1[i] != str2[i]) {
          return str1.slice(0, i);
        }
      }
      return str1.slice(0, i);
    }
    function longestCommonSuffix(str1, str2) {
      let i;
      if (!str1 || !str2 || str1[str1.length - 1] != str2[str2.length - 1]) {
        return "";
      }
      for (i = 0; i < str1.length && i < str2.length; i++) {
        if (str1[str1.length - (i + 1)] != str2[str2.length - (i + 1)]) {
          return str1.slice(-i);
        }
      }
      return str1.slice(-i);
    }
    function replacePrefix(string, oldPrefix, newPrefix) {
      if (string.slice(0, oldPrefix.length) != oldPrefix) {
        throw Error(`string ${JSON.stringify(string)} doesn't start with prefix ${JSON.stringify(oldPrefix)}; this is a bug`);
      }
      return newPrefix + string.slice(oldPrefix.length);
    }
    function replaceSuffix(string, oldSuffix, newSuffix) {
      if (!oldSuffix) {
        return string + newSuffix;
      }
      if (string.slice(-oldSuffix.length) != oldSuffix) {
        throw Error(`string ${JSON.stringify(string)} doesn't end with suffix ${JSON.stringify(oldSuffix)}; this is a bug`);
      }
      return string.slice(0, -oldSuffix.length) + newSuffix;
    }
    function removePrefix(string, oldPrefix) {
      return replacePrefix(string, oldPrefix, "");
    }
    function removeSuffix(string, oldSuffix) {
      return replaceSuffix(string, oldSuffix, "");
    }
    function maximumOverlap(string1, string2) {
      return string2.slice(0, overlapCount(string1, string2));
    }
    function overlapCount(a, b) {
      let startA = 0;
      if (a.length > b.length) {
        startA = a.length - b.length;
      }
      let endB = b.length;
      if (a.length < b.length) {
        endB = a.length;
      }
      const map = Array(endB);
      let k = 0;
      map[0] = 0;
      for (let j = 1; j < endB; j++) {
        if (b[j] == b[k]) {
          map[j] = map[k];
        } else {
          map[j] = k;
        }
        while (k > 0 && b[j] != b[k]) {
          k = map[k];
        }
        if (b[j] == b[k]) {
          k++;
        }
      }
      k = 0;
      for (let i = startA; i < a.length; i++) {
        while (k > 0 && a[i] != b[k]) {
          k = map[k];
        }
        if (a[i] == b[k]) {
          k++;
        }
      }
      return k;
    }
    function hasOnlyWinLineEndings(string) {
      return string.includes("\r\n") && !string.startsWith("\n") && !string.match(/[^\r]\n/);
    }
    function hasOnlyUnixLineEndings(string) {
      return !string.includes("\r\n") && string.includes("\n");
    }
    function segment(string, segmenter) {
      const parts = [];
      for (const segmentObj of Array.from(segmenter.segment(string))) {
        const segment2 = segmentObj.segment;
        if (parts.length && /\s/.test(parts[parts.length - 1]) && /\s/.test(segment2)) {
          parts[parts.length - 1] += segment2;
        } else {
          parts.push(segment2);
        }
      }
      return parts;
    }
    function trailingWs(string, segmenter) {
      if (segmenter) {
        return leadingAndTrailingWs(string, segmenter)[1];
      }
      let i;
      for (i = string.length - 1; i >= 0; i--) {
        if (!string[i].match(/\s/)) {
          break;
        }
      }
      return string.substring(i + 1);
    }
    function leadingWs(string, segmenter) {
      if (segmenter) {
        return leadingAndTrailingWs(string, segmenter)[0];
      }
      const match = string.match(/^\s*/);
      return match ? match[0] : "";
    }
    function leadingAndTrailingWs(string, segmenter) {
      if (!segmenter) {
        return [leadingWs(string), trailingWs(string)];
      }
      if (segmenter.resolvedOptions().granularity != "word") {
        throw new Error('The segmenter passed must have a granularity of "word"');
      }
      const segments = segment(string, segmenter);
      const firstSeg = segments[0];
      const lastSeg = segments[segments.length - 1];
      const head = /\s/.test(firstSeg) ? firstSeg : "";
      const tail = /\s/.test(lastSeg) ? lastSeg : "";
      return [head, tail];
    }
  }
});

// node_modules/diff/libcjs/diff/word.js
var require_word = __commonJS({
  "node_modules/diff/libcjs/diff/word.js"(exports2) {
    "use strict";
    var __importDefault = exports2 && exports2.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.wordsWithSpaceDiff = exports2.wordDiff = void 0;
    exports2.diffWords = diffWords;
    exports2.diffWordsWithSpace = diffWordsWithSpace;
    var base_js_1 = __importDefault(require_base());
    var string_js_1 = require_string();
    var extendedWordChars = "a-zA-Z0-9_\\u{AD}\\u{C0}-\\u{D6}\\u{D8}-\\u{F6}\\u{F8}-\\u{2C6}\\u{2C8}-\\u{2D7}\\u{2DE}-\\u{2FF}\\u{1E00}-\\u{1EFF}";
    var tokenizeIncludingWhitespace = new RegExp(`[${extendedWordChars}]+|\\s+|[^${extendedWordChars}]`, "ug");
    var WordDiff = class extends base_js_1.default {
      equals(left, right, options) {
        if (options.ignoreCase) {
          left = left.toLowerCase();
          right = right.toLowerCase();
        }
        return left.trim() === right.trim();
      }
      tokenize(value, options = {}) {
        let parts;
        if (options.intlSegmenter) {
          const segmenter = options.intlSegmenter;
          if (segmenter.resolvedOptions().granularity != "word") {
            throw new Error('The segmenter passed must have a granularity of "word"');
          }
          parts = (0, string_js_1.segment)(value, segmenter);
        } else {
          parts = value.match(tokenizeIncludingWhitespace) || [];
        }
        const tokens = [];
        let prevPart = null;
        parts.forEach((part) => {
          if (/\s/.test(part)) {
            if (prevPart == null) {
              tokens.push(part);
            } else {
              tokens.push(tokens.pop() + part);
            }
          } else if (prevPart != null && /\s/.test(prevPart)) {
            if (tokens[tokens.length - 1] == prevPart) {
              tokens.push(tokens.pop() + part);
            } else {
              tokens.push(prevPart + part);
            }
          } else {
            tokens.push(part);
          }
          prevPart = part;
        });
        return tokens;
      }
      join(tokens) {
        return tokens.map((token, i) => {
          if (i == 0) {
            return token;
          } else {
            return token.replace(/^\s+/, "");
          }
        }).join("");
      }
      postProcess(changes, options) {
        if (!changes || options.oneChangePerToken) {
          return changes;
        }
        let lastKeep = null;
        let insertion = null;
        let deletion = null;
        changes.forEach((change) => {
          if (change.added) {
            insertion = change;
          } else if (change.removed) {
            deletion = change;
          } else {
            if (insertion || deletion) {
              dedupeWhitespaceInChangeObjects(lastKeep, deletion, insertion, change, options.intlSegmenter);
            }
            lastKeep = change;
            insertion = null;
            deletion = null;
          }
        });
        if (insertion || deletion) {
          dedupeWhitespaceInChangeObjects(lastKeep, deletion, insertion, null, options.intlSegmenter);
        }
        return changes;
      }
    };
    exports2.wordDiff = new WordDiff();
    function diffWords(oldStr, newStr, options) {
      if ((options === null || options === void 0 ? void 0 : options.ignoreWhitespace) != null && !options.ignoreWhitespace) {
        return diffWordsWithSpace(oldStr, newStr, options);
      }
      return exports2.wordDiff.diff(oldStr, newStr, options);
    }
    function dedupeWhitespaceInChangeObjects(startKeep, deletion, insertion, endKeep, segmenter) {
      if (deletion && insertion) {
        const [oldWsPrefix, oldWsSuffix] = (0, string_js_1.leadingAndTrailingWs)(deletion.value, segmenter);
        const [newWsPrefix, newWsSuffix] = (0, string_js_1.leadingAndTrailingWs)(insertion.value, segmenter);
        if (startKeep) {
          const commonWsPrefix = (0, string_js_1.longestCommonPrefix)(oldWsPrefix, newWsPrefix);
          startKeep.value = (0, string_js_1.replaceSuffix)(startKeep.value, newWsPrefix, commonWsPrefix);
          deletion.value = (0, string_js_1.removePrefix)(deletion.value, commonWsPrefix);
          insertion.value = (0, string_js_1.removePrefix)(insertion.value, commonWsPrefix);
        }
        if (endKeep) {
          const commonWsSuffix = (0, string_js_1.longestCommonSuffix)(oldWsSuffix, newWsSuffix);
          endKeep.value = (0, string_js_1.replacePrefix)(endKeep.value, newWsSuffix, commonWsSuffix);
          deletion.value = (0, string_js_1.removeSuffix)(deletion.value, commonWsSuffix);
          insertion.value = (0, string_js_1.removeSuffix)(insertion.value, commonWsSuffix);
        }
      } else if (insertion) {
        if (startKeep) {
          const ws = (0, string_js_1.leadingWs)(insertion.value, segmenter);
          insertion.value = insertion.value.substring(ws.length);
        }
        if (endKeep) {
          const ws = (0, string_js_1.leadingWs)(endKeep.value, segmenter);
          endKeep.value = endKeep.value.substring(ws.length);
        }
      } else if (startKeep && endKeep) {
        const newWsFull = (0, string_js_1.leadingWs)(endKeep.value, segmenter), [delWsStart, delWsEnd] = (0, string_js_1.leadingAndTrailingWs)(deletion.value, segmenter);
        const newWsStart = (0, string_js_1.longestCommonPrefix)(newWsFull, delWsStart);
        deletion.value = (0, string_js_1.removePrefix)(deletion.value, newWsStart);
        const newWsEnd = (0, string_js_1.longestCommonSuffix)((0, string_js_1.removePrefix)(newWsFull, newWsStart), delWsEnd);
        deletion.value = (0, string_js_1.removeSuffix)(deletion.value, newWsEnd);
        endKeep.value = (0, string_js_1.replacePrefix)(endKeep.value, newWsFull, newWsEnd);
        startKeep.value = (0, string_js_1.replaceSuffix)(startKeep.value, newWsFull, newWsFull.slice(0, newWsFull.length - newWsEnd.length));
      } else if (endKeep) {
        const endKeepWsPrefix = (0, string_js_1.leadingWs)(endKeep.value, segmenter);
        const deletionWsSuffix = (0, string_js_1.trailingWs)(deletion.value, segmenter);
        const overlap = (0, string_js_1.maximumOverlap)(deletionWsSuffix, endKeepWsPrefix);
        deletion.value = (0, string_js_1.removeSuffix)(deletion.value, overlap);
      } else if (startKeep) {
        const startKeepWsSuffix = (0, string_js_1.trailingWs)(startKeep.value, segmenter);
        const deletionWsPrefix = (0, string_js_1.leadingWs)(deletion.value, segmenter);
        const overlap = (0, string_js_1.maximumOverlap)(startKeepWsSuffix, deletionWsPrefix);
        deletion.value = (0, string_js_1.removePrefix)(deletion.value, overlap);
      }
    }
    var WordsWithSpaceDiff = class extends base_js_1.default {
      tokenize(value) {
        const regex = new RegExp(`(\\r?\\n)|[${extendedWordChars}]+|[^\\S\\n\\r]+|[^${extendedWordChars}]`, "ug");
        return value.match(regex) || [];
      }
    };
    exports2.wordsWithSpaceDiff = new WordsWithSpaceDiff();
    function diffWordsWithSpace(oldStr, newStr, options) {
      return exports2.wordsWithSpaceDiff.diff(oldStr, newStr, options);
    }
  }
});

// node_modules/diff/libcjs/util/params.js
var require_params = __commonJS({
  "node_modules/diff/libcjs/util/params.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.generateOptions = generateOptions;
    function generateOptions(options, defaults) {
      if (typeof options === "function") {
        defaults.callback = options;
      } else if (options) {
        for (const name in options) {
          if (Object.prototype.hasOwnProperty.call(options, name)) {
            defaults[name] = options[name];
          }
        }
      }
      return defaults;
    }
  }
});

// node_modules/diff/libcjs/diff/line.js
var require_line = __commonJS({
  "node_modules/diff/libcjs/diff/line.js"(exports2) {
    "use strict";
    var __importDefault = exports2 && exports2.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.lineDiff = void 0;
    exports2.diffLines = diffLines;
    exports2.diffTrimmedLines = diffTrimmedLines;
    exports2.tokenize = tokenize;
    var base_js_1 = __importDefault(require_base());
    var params_js_1 = require_params();
    var LineDiff = class extends base_js_1.default {
      constructor() {
        super(...arguments);
        this.tokenize = tokenize;
      }
      equals(left, right, options) {
        if (options.ignoreWhitespace) {
          if (!options.newlineIsToken || !left.includes("\n")) {
            left = left.trim();
          }
          if (!options.newlineIsToken || !right.includes("\n")) {
            right = right.trim();
          }
        } else if (options.ignoreNewlineAtEof && !options.newlineIsToken) {
          if (left.endsWith("\n")) {
            left = left.slice(0, -1);
          }
          if (right.endsWith("\n")) {
            right = right.slice(0, -1);
          }
        }
        return super.equals(left, right, options);
      }
    };
    exports2.lineDiff = new LineDiff();
    function diffLines(oldStr, newStr, options) {
      return exports2.lineDiff.diff(oldStr, newStr, options);
    }
    function diffTrimmedLines(oldStr, newStr, options) {
      options = (0, params_js_1.generateOptions)(options, { ignoreWhitespace: true });
      return exports2.lineDiff.diff(oldStr, newStr, options);
    }
    function tokenize(value, options) {
      if (options.stripTrailingCr) {
        value = value.replace(/\r\n/g, "\n");
      }
      const retLines = [], linesAndNewlines = value.split(/(\n|\r\n)/);
      if (!linesAndNewlines[linesAndNewlines.length - 1]) {
        linesAndNewlines.pop();
      }
      for (let i = 0; i < linesAndNewlines.length; i++) {
        const line = linesAndNewlines[i];
        if (i % 2 && !options.newlineIsToken) {
          retLines[retLines.length - 1] += line;
        } else {
          retLines.push(line);
        }
      }
      return retLines;
    }
  }
});

// node_modules/diff/libcjs/diff/sentence.js
var require_sentence = __commonJS({
  "node_modules/diff/libcjs/diff/sentence.js"(exports2) {
    "use strict";
    var __importDefault = exports2 && exports2.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.sentenceDiff = void 0;
    exports2.diffSentences = diffSentences;
    var base_js_1 = __importDefault(require_base());
    function isSentenceEndPunct(char) {
      return char == "." || char == "!" || char == "?";
    }
    var SentenceDiff = class extends base_js_1.default {
      tokenize(value) {
        var _a;
        const result = [];
        let tokenStartI = 0;
        for (let i = 0; i < value.length; i++) {
          if (i == value.length - 1) {
            result.push(value.slice(tokenStartI));
            break;
          }
          if (isSentenceEndPunct(value[i]) && value[i + 1].match(/\s/)) {
            result.push(value.slice(tokenStartI, i + 1));
            i = tokenStartI = i + 1;
            while ((_a = value[i + 1]) === null || _a === void 0 ? void 0 : _a.match(/\s/)) {
              i++;
            }
            result.push(value.slice(tokenStartI, i + 1));
            tokenStartI = i + 1;
          }
        }
        return result;
      }
    };
    exports2.sentenceDiff = new SentenceDiff();
    function diffSentences(oldStr, newStr, options) {
      return exports2.sentenceDiff.diff(oldStr, newStr, options);
    }
  }
});

// node_modules/diff/libcjs/diff/css.js
var require_css = __commonJS({
  "node_modules/diff/libcjs/diff/css.js"(exports2) {
    "use strict";
    var __importDefault = exports2 && exports2.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.cssDiff = void 0;
    exports2.diffCss = diffCss;
    var base_js_1 = __importDefault(require_base());
    var CssDiff = class extends base_js_1.default {
      tokenize(value) {
        return value.split(/([{}:;,]|\s+)/);
      }
    };
    exports2.cssDiff = new CssDiff();
    function diffCss(oldStr, newStr, options) {
      return exports2.cssDiff.diff(oldStr, newStr, options);
    }
  }
});

// node_modules/diff/libcjs/diff/json.js
var require_json = __commonJS({
  "node_modules/diff/libcjs/diff/json.js"(exports2) {
    "use strict";
    var __importDefault = exports2 && exports2.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.jsonDiff = void 0;
    exports2.diffJson = diffJson;
    exports2.canonicalize = canonicalize;
    var base_js_1 = __importDefault(require_base());
    var line_js_1 = require_line();
    var JsonDiff = class extends base_js_1.default {
      constructor() {
        super(...arguments);
        this.tokenize = line_js_1.tokenize;
      }
      get useLongestToken() {
        return true;
      }
      castInput(value, options) {
        const { undefinedReplacement, stringifyReplacer = (k, v) => typeof v === "undefined" ? undefinedReplacement : v } = options;
        return typeof value === "string" ? value : JSON.stringify(canonicalize(value, null, null, stringifyReplacer), null, "  ");
      }
      equals(left, right, options) {
        return super.equals(left.replace(/,([\r\n])/g, "$1"), right.replace(/,([\r\n])/g, "$1"), options);
      }
    };
    exports2.jsonDiff = new JsonDiff();
    function diffJson(oldStr, newStr, options) {
      return exports2.jsonDiff.diff(oldStr, newStr, options);
    }
    function canonicalize(obj, stack, replacementStack, replacer, key) {
      stack = stack || [];
      replacementStack = replacementStack || [];
      if (replacer) {
        obj = replacer(key === void 0 ? "" : key, obj);
      }
      let i;
      for (i = 0; i < stack.length; i += 1) {
        if (stack[i] === obj) {
          return replacementStack[i];
        }
      }
      let canonicalizedObj;
      if ("[object Array]" === Object.prototype.toString.call(obj)) {
        stack.push(obj);
        canonicalizedObj = new Array(obj.length);
        replacementStack.push(canonicalizedObj);
        for (i = 0; i < obj.length; i += 1) {
          canonicalizedObj[i] = canonicalize(obj[i], stack, replacementStack, replacer, String(i));
        }
        stack.pop();
        replacementStack.pop();
        return canonicalizedObj;
      }
      if (obj && obj.toJSON) {
        obj = obj.toJSON();
      }
      if (typeof obj === "object" && obj !== null) {
        stack.push(obj);
        canonicalizedObj = {};
        replacementStack.push(canonicalizedObj);
        const sortedKeys = [];
        let key2;
        for (key2 in obj) {
          if (Object.prototype.hasOwnProperty.call(obj, key2)) {
            sortedKeys.push(key2);
          }
        }
        sortedKeys.sort();
        for (i = 0; i < sortedKeys.length; i += 1) {
          key2 = sortedKeys[i];
          canonicalizedObj[key2] = canonicalize(obj[key2], stack, replacementStack, replacer, key2);
        }
        stack.pop();
        replacementStack.pop();
      } else {
        canonicalizedObj = obj;
      }
      return canonicalizedObj;
    }
  }
});

// node_modules/diff/libcjs/diff/array.js
var require_array = __commonJS({
  "node_modules/diff/libcjs/diff/array.js"(exports2) {
    "use strict";
    var __importDefault = exports2 && exports2.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.arrayDiff = void 0;
    exports2.diffArrays = diffArrays;
    var base_js_1 = __importDefault(require_base());
    var ArrayDiff = class extends base_js_1.default {
      tokenize(value) {
        return value.slice();
      }
      join(value) {
        return value;
      }
      removeEmpty(value) {
        return value;
      }
    };
    exports2.arrayDiff = new ArrayDiff();
    function diffArrays(oldArr, newArr, options) {
      return exports2.arrayDiff.diff(oldArr, newArr, options);
    }
  }
});

// node_modules/diff/libcjs/patch/line-endings.js
var require_line_endings = __commonJS({
  "node_modules/diff/libcjs/patch/line-endings.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.unixToWin = unixToWin;
    exports2.winToUnix = winToUnix;
    exports2.isUnix = isUnix;
    exports2.isWin = isWin;
    function unixToWin(patch) {
      if (Array.isArray(patch)) {
        return patch.map((p) => unixToWin(p));
      }
      return Object.assign(Object.assign({}, patch), { hunks: patch.hunks.map((hunk) => Object.assign(Object.assign({}, hunk), { lines: hunk.lines.map((line, i) => {
        var _a;
        return line.startsWith("\\") || line.endsWith("\r") || ((_a = hunk.lines[i + 1]) === null || _a === void 0 ? void 0 : _a.startsWith("\\")) ? line : line + "\r";
      }) })) });
    }
    function winToUnix(patch) {
      if (Array.isArray(patch)) {
        return patch.map((p) => winToUnix(p));
      }
      return Object.assign(Object.assign({}, patch), { hunks: patch.hunks.map((hunk) => Object.assign(Object.assign({}, hunk), { lines: hunk.lines.map((line) => line.endsWith("\r") ? line.substring(0, line.length - 1) : line) })) });
    }
    function isUnix(patch) {
      if (!Array.isArray(patch)) {
        patch = [patch];
      }
      return !patch.some((index) => index.hunks.some((hunk) => hunk.lines.some((line) => !line.startsWith("\\") && line.endsWith("\r"))));
    }
    function isWin(patch) {
      if (!Array.isArray(patch)) {
        patch = [patch];
      }
      return patch.some((index) => index.hunks.some((hunk) => hunk.lines.some((line) => line.endsWith("\r")))) && patch.every((index) => index.hunks.every((hunk) => hunk.lines.every((line, i) => {
        var _a;
        return line.startsWith("\\") || line.endsWith("\r") || ((_a = hunk.lines[i + 1]) === null || _a === void 0 ? void 0 : _a.startsWith("\\"));
      })));
    }
  }
});

// node_modules/diff/libcjs/patch/parse.js
var require_parse = __commonJS({
  "node_modules/diff/libcjs/patch/parse.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.parsePatch = parsePatch;
    function parsePatch(uniDiff) {
      const diffstr = uniDiff.split(/\n/), list = [];
      let i = 0;
      function isGitDiffHeader(line) {
        return /^diff --git /.test(line);
      }
      function isDiffHeader(line) {
        return isGitDiffHeader(line) || /^Index:\s/.test(line) || /^diff(?: -r \w+)+\s/.test(line);
      }
      function isFileHeader(line) {
        return /^(---|\+\+\+)\s/.test(line);
      }
      function isHunkHeader(line) {
        return /^@@\s/.test(line);
      }
      function parseIndex() {
        var _a;
        const index = {};
        index.hunks = [];
        list.push(index);
        let seenDiffHeader = false;
        while (i < diffstr.length) {
          const line = diffstr[i];
          if (isFileHeader(line) || isHunkHeader(line)) {
            break;
          }
          if (isGitDiffHeader(line)) {
            if (seenDiffHeader) {
              return;
            }
            seenDiffHeader = true;
            index.isGit = true;
            const paths = parseGitDiffHeader(line);
            if (paths) {
              index.oldFileName = paths.oldFileName;
              index.newFileName = paths.newFileName;
            }
            i++;
            while (i < diffstr.length) {
              const extLine = diffstr[i];
              if (isFileHeader(extLine) || isHunkHeader(extLine) || isDiffHeader(extLine)) {
                break;
              }
              const renameFromMatch = /^rename from (.*)/.exec(extLine);
              if (renameFromMatch) {
                index.oldFileName = "a/" + unquoteIfQuoted(renameFromMatch[1]);
                index.isRename = true;
              }
              const renameToMatch = /^rename to (.*)/.exec(extLine);
              if (renameToMatch) {
                index.newFileName = "b/" + unquoteIfQuoted(renameToMatch[1]);
                index.isRename = true;
              }
              const copyFromMatch = /^copy from (.*)/.exec(extLine);
              if (copyFromMatch) {
                index.oldFileName = "a/" + unquoteIfQuoted(copyFromMatch[1]);
                index.isCopy = true;
              }
              const copyToMatch = /^copy to (.*)/.exec(extLine);
              if (copyToMatch) {
                index.newFileName = "b/" + unquoteIfQuoted(copyToMatch[1]);
                index.isCopy = true;
              }
              const newFileModeMatch = /^new file mode (\d+)/.exec(extLine);
              if (newFileModeMatch) {
                index.isCreate = true;
                index.newMode = newFileModeMatch[1];
              }
              const deletedFileModeMatch = /^deleted file mode (\d+)/.exec(extLine);
              if (deletedFileModeMatch) {
                index.isDelete = true;
                index.oldMode = deletedFileModeMatch[1];
              }
              const oldModeMatch = /^old mode (\d+)/.exec(extLine);
              if (oldModeMatch) {
                index.oldMode = oldModeMatch[1];
              }
              const newModeMatch = /^new mode (\d+)/.exec(extLine);
              if (newModeMatch) {
                index.newMode = newModeMatch[1];
              }
              if (/^Binary files /.test(extLine)) {
                index.isBinary = true;
              }
              i++;
            }
            continue;
          } else if (isDiffHeader(line)) {
            if (seenDiffHeader) {
              return;
            }
            seenDiffHeader = true;
            const headerMatch = /^(?:Index:|diff(?: -r \w+)+)\s+/.exec(line);
            if (headerMatch) {
              index.index = line.substring(headerMatch[0].length).trim();
            }
          }
          i++;
        }
        parseFileHeader(index);
        parseFileHeader(index);
        if (index.oldFileName === void 0 !== (index.newFileName === void 0)) {
          throw new Error("Missing " + (index.oldFileName !== void 0 ? '"+++ ..."' : '"--- ..."') + " file header for " + ((_a = index.oldFileName) !== null && _a !== void 0 ? _a : index.newFileName));
        }
        while (i < diffstr.length) {
          const line = diffstr[i];
          if (isDiffHeader(line) || isFileHeader(line) || /^===================================================================/.test(line)) {
            break;
          } else if (isHunkHeader(line)) {
            index.hunks.push(parseHunk());
          } else {
            i++;
          }
        }
      }
      function parseGitDiffHeader(line) {
        const rest = line.substring("diff --git ".length);
        if (rest.startsWith('"')) {
          const oldPath = parseQuotedFileName(rest);
          if (oldPath === null) {
            return null;
          }
          const afterOld = rest.substring(oldPath.rawLength + 1);
          let newFileName;
          if (afterOld.startsWith('"')) {
            const newPath = parseQuotedFileName(afterOld);
            if (newPath === null) {
              return null;
            }
            newFileName = newPath.fileName;
          } else {
            newFileName = afterOld;
          }
          return {
            oldFileName: oldPath.fileName,
            newFileName
          };
        }
        const quoteIdx = rest.indexOf('"');
        if (quoteIdx > 0) {
          const oldFileName = rest.substring(0, quoteIdx - 1);
          const newPath = parseQuotedFileName(rest.substring(quoteIdx));
          if (newPath === null) {
            return null;
          }
          return {
            oldFileName,
            newFileName: newPath.fileName
          };
        }
        if (rest.startsWith("a/")) {
          const splits = [];
          let idx = 0;
          while (true) {
            idx = rest.indexOf(" b/", idx + 1);
            if (idx === -1) {
              break;
            }
            splits.push(idx);
          }
          if (splits.length > 0) {
            const mid = splits[Math.floor(splits.length / 2)];
            return {
              oldFileName: rest.substring(0, mid),
              newFileName: rest.substring(mid + 1)
            };
          }
        }
        return null;
      }
      function unquoteIfQuoted(s) {
        if (s.startsWith('"')) {
          const parsed = parseQuotedFileName(s);
          if (parsed) {
            return parsed.fileName;
          }
        }
        return s;
      }
      function parseQuotedFileName(s) {
        if (!s.startsWith('"')) {
          return null;
        }
        let result = "";
        let j = 1;
        while (j < s.length) {
          if (s[j] === '"') {
            return { fileName: result, rawLength: j + 1 };
          }
          if (s[j] === "\\" && j + 1 < s.length) {
            j++;
            switch (s[j]) {
              case "a":
                result += "\x07";
                break;
              case "b":
                result += "\b";
                break;
              case "f":
                result += "\f";
                break;
              case "n":
                result += "\n";
                break;
              case "r":
                result += "\r";
                break;
              case "t":
                result += "	";
                break;
              case "v":
                result += "\v";
                break;
              case "\\":
                result += "\\";
                break;
              case '"':
                result += '"';
                break;
              case "0":
              case "1":
              case "2":
              case "3":
              case "4":
              case "5":
              case "6":
              case "7": {
                if (j + 2 >= s.length || s[j + 1] < "0" || s[j + 1] > "7" || s[j + 2] < "0" || s[j + 2] > "7") {
                  return null;
                }
                const bytes = [parseInt(s.substring(j, j + 3), 8)];
                j += 3;
                while (s[j] === "\\" && s[j + 1] >= "0" && s[j + 1] <= "7") {
                  if (j + 3 >= s.length || s[j + 2] < "0" || s[j + 2] > "7" || s[j + 3] < "0" || s[j + 3] > "7") {
                    return null;
                  }
                  bytes.push(parseInt(s.substring(j + 1, j + 4), 8));
                  j += 4;
                }
                result += new TextDecoder("utf-8").decode(new Uint8Array(bytes));
                continue;
              }
              // Note that in C, there are also three kinds of hex escape sequences:
              // - \xhh
              // - \uhhhh
              // - \Uhhhhhhhh
              // We do not bother to parse them here because, so far as we know,
              // they are never emitted by any tools that generate unified diff
              // format diffs, and so for now jsdiff does not consider them legal.
              default:
                return null;
            }
          } else {
            result += s[j];
          }
          j++;
        }
        return null;
      }
      function parseFileHeader(index) {
        const fileHeaderMatch = /^(---|\+\+\+)\s+/.exec(diffstr[i]);
        if (fileHeaderMatch) {
          const prefix = fileHeaderMatch[1], data = diffstr[i].substring(3).trim().split("	", 2), header = (data[1] || "").trim();
          let fileName = data[0];
          if (fileName.startsWith('"')) {
            fileName = unquoteIfQuoted(fileName);
          } else {
            fileName = fileName.replace(/\\\\/g, "\\");
          }
          if (prefix === "---") {
            index.oldFileName = fileName;
            index.oldHeader = header;
          } else {
            index.newFileName = fileName;
            index.newHeader = header;
          }
          i++;
        }
      }
      function parseHunk() {
        var _a;
        const chunkHeaderIndex = i, chunkHeaderLine = diffstr[i++], chunkHeader = chunkHeaderLine.split(/@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/);
        const hunk = {
          oldStart: +chunkHeader[1],
          oldLines: typeof chunkHeader[2] === "undefined" ? 1 : +chunkHeader[2],
          newStart: +chunkHeader[3],
          newLines: typeof chunkHeader[4] === "undefined" ? 1 : +chunkHeader[4],
          lines: []
        };
        if (hunk.oldLines === 0) {
          hunk.oldStart += 1;
        }
        if (hunk.newLines === 0) {
          hunk.newStart += 1;
        }
        let addCount = 0, removeCount = 0;
        for (; i < diffstr.length && (removeCount < hunk.oldLines || addCount < hunk.newLines || ((_a = diffstr[i]) === null || _a === void 0 ? void 0 : _a.startsWith("\\"))); i++) {
          const operation = diffstr[i].length == 0 && i != diffstr.length - 1 ? " " : diffstr[i][0];
          if (operation === "+" || operation === "-" || operation === " " || operation === "\\") {
            hunk.lines.push(diffstr[i]);
            if (operation === "+") {
              addCount++;
            } else if (operation === "-") {
              removeCount++;
            } else if (operation === " ") {
              addCount++;
              removeCount++;
            }
          } else {
            throw new Error(`Hunk at line ${chunkHeaderIndex + 1} contained invalid line ${diffstr[i]}`);
          }
        }
        if (!addCount && hunk.newLines === 1) {
          hunk.newLines = 0;
        }
        if (!removeCount && hunk.oldLines === 1) {
          hunk.oldLines = 0;
        }
        if (addCount !== hunk.newLines) {
          throw new Error("Added line count did not match for hunk at line " + (chunkHeaderIndex + 1));
        }
        if (removeCount !== hunk.oldLines) {
          throw new Error("Removed line count did not match for hunk at line " + (chunkHeaderIndex + 1));
        }
        if (i < diffstr.length && diffstr[i] && /^[+ -]/.test(diffstr[i]) && !isFileHeader(diffstr[i])) {
          throw new Error("Hunk at line " + (chunkHeaderIndex + 1) + " has more lines than expected (expected " + hunk.oldLines + " old lines and " + hunk.newLines + " new lines)");
        }
        return hunk;
      }
      while (i < diffstr.length) {
        parseIndex();
      }
      return list;
    }
  }
});

// node_modules/diff/libcjs/util/distance-iterator.js
var require_distance_iterator = __commonJS({
  "node_modules/diff/libcjs/util/distance-iterator.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.default = default_1;
    function default_1(start, minLine, maxLine) {
      let wantForward = true, backwardExhausted = false, forwardExhausted = false, localOffset = 1;
      return function iterator() {
        if (wantForward && !forwardExhausted) {
          if (backwardExhausted) {
            localOffset++;
          } else {
            wantForward = false;
          }
          if (start + localOffset <= maxLine) {
            return start + localOffset;
          }
          forwardExhausted = true;
        }
        if (!backwardExhausted) {
          if (!forwardExhausted) {
            wantForward = true;
          }
          if (minLine <= start - localOffset) {
            return start - localOffset++;
          }
          backwardExhausted = true;
          return iterator();
        }
        return void 0;
      };
    }
  }
});

// node_modules/diff/libcjs/patch/apply.js
var require_apply = __commonJS({
  "node_modules/diff/libcjs/patch/apply.js"(exports2) {
    "use strict";
    var __importDefault = exports2 && exports2.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.applyPatch = applyPatch;
    exports2.applyPatches = applyPatches;
    var string_js_1 = require_string();
    var line_endings_js_1 = require_line_endings();
    var parse_js_1 = require_parse();
    var distance_iterator_js_1 = __importDefault(require_distance_iterator());
    function applyPatch(source, patch, options = {}) {
      let patches;
      if (typeof patch === "string") {
        patches = (0, parse_js_1.parsePatch)(patch);
      } else if (Array.isArray(patch)) {
        patches = patch;
      } else {
        patches = [patch];
      }
      if (patches.length > 1) {
        throw new Error("applyPatch only works with a single input.");
      }
      return applyStructuredPatch(source, patches[0], options);
    }
    function applyStructuredPatch(source, patch, options = {}) {
      if (options.autoConvertLineEndings || options.autoConvertLineEndings == null) {
        if ((0, string_js_1.hasOnlyWinLineEndings)(source) && (0, line_endings_js_1.isUnix)(patch)) {
          patch = (0, line_endings_js_1.unixToWin)(patch);
        } else if ((0, string_js_1.hasOnlyUnixLineEndings)(source) && (0, line_endings_js_1.isWin)(patch)) {
          patch = (0, line_endings_js_1.winToUnix)(patch);
        }
      }
      const lines = source.split("\n"), hunks = patch.hunks, compareLine = options.compareLine || ((lineNumber, line, operation, patchContent) => line === patchContent), fuzzFactor = options.fuzzFactor || 0;
      let minLine = 0;
      if (fuzzFactor < 0 || !Number.isInteger(fuzzFactor)) {
        throw new Error("fuzzFactor must be a non-negative integer");
      }
      if (!hunks.length) {
        return source;
      }
      let prevLine = "", removeEOFNL = false, addEOFNL = false;
      for (let i = 0; i < hunks[hunks.length - 1].lines.length; i++) {
        const line = hunks[hunks.length - 1].lines[i];
        if (line[0] == "\\") {
          if (prevLine[0] == "+") {
            removeEOFNL = true;
          } else if (prevLine[0] == "-") {
            addEOFNL = true;
          }
        }
        prevLine = line;
      }
      if (removeEOFNL) {
        if (addEOFNL) {
          if (!fuzzFactor && lines[lines.length - 1] == "") {
            return false;
          }
        } else if (lines[lines.length - 1] == "") {
          lines.pop();
        } else if (!fuzzFactor) {
          return false;
        }
      } else if (addEOFNL) {
        if (lines[lines.length - 1] != "") {
          lines.push("");
        } else if (!fuzzFactor) {
          return false;
        }
      }
      function applyHunk(hunkLines, toPos, maxErrors, hunkLinesI = 0, lastContextLineMatched = true, patchedLines = [], patchedLinesLength = 0) {
        let nConsecutiveOldContextLines = 0;
        let nextContextLineMustMatch = false;
        for (; hunkLinesI < hunkLines.length; hunkLinesI++) {
          const hunkLine = hunkLines[hunkLinesI], operation = hunkLine.length > 0 ? hunkLine[0] : " ", content = hunkLine.length > 0 ? hunkLine.substr(1) : hunkLine;
          if (operation === "-") {
            if (compareLine(toPos + 1, lines[toPos], operation, content)) {
              toPos++;
              nConsecutiveOldContextLines = 0;
            } else {
              if (!maxErrors || lines[toPos] == null) {
                return null;
              }
              patchedLines[patchedLinesLength] = lines[toPos];
              return applyHunk(hunkLines, toPos + 1, maxErrors - 1, hunkLinesI, false, patchedLines, patchedLinesLength + 1);
            }
          }
          if (operation === "+") {
            if (!lastContextLineMatched) {
              return null;
            }
            patchedLines[patchedLinesLength] = content;
            patchedLinesLength++;
            nConsecutiveOldContextLines = 0;
            nextContextLineMustMatch = true;
          }
          if (operation === " ") {
            nConsecutiveOldContextLines++;
            patchedLines[patchedLinesLength] = lines[toPos];
            if (compareLine(toPos + 1, lines[toPos], operation, content)) {
              patchedLinesLength++;
              lastContextLineMatched = true;
              nextContextLineMustMatch = false;
              toPos++;
            } else {
              if (nextContextLineMustMatch || !maxErrors) {
                return null;
              }
              return lines[toPos] && (applyHunk(hunkLines, toPos + 1, maxErrors - 1, hunkLinesI + 1, false, patchedLines, patchedLinesLength + 1) || applyHunk(hunkLines, toPos + 1, maxErrors - 1, hunkLinesI, false, patchedLines, patchedLinesLength + 1)) || applyHunk(hunkLines, toPos, maxErrors - 1, hunkLinesI + 1, false, patchedLines, patchedLinesLength);
            }
          }
        }
        patchedLinesLength -= nConsecutiveOldContextLines;
        toPos -= nConsecutiveOldContextLines;
        patchedLines.length = patchedLinesLength;
        return {
          patchedLines,
          oldLineLastI: toPos - 1
        };
      }
      const resultLines = [];
      let prevHunkOffset = 0;
      for (let i = 0; i < hunks.length; i++) {
        const hunk = hunks[i];
        let hunkResult;
        const maxLine = lines.length - hunk.oldLines + fuzzFactor;
        let toPos;
        for (let maxErrors = 0; maxErrors <= fuzzFactor; maxErrors++) {
          toPos = hunk.oldStart + prevHunkOffset - 1;
          const iterator = (0, distance_iterator_js_1.default)(toPos, minLine, maxLine);
          for (; toPos !== void 0; toPos = iterator()) {
            hunkResult = applyHunk(hunk.lines, toPos, maxErrors);
            if (hunkResult) {
              break;
            }
          }
          if (hunkResult) {
            break;
          }
        }
        if (!hunkResult) {
          return false;
        }
        for (let i2 = minLine; i2 < toPos; i2++) {
          resultLines.push(lines[i2]);
        }
        for (let i2 = 0; i2 < hunkResult.patchedLines.length; i2++) {
          const line = hunkResult.patchedLines[i2];
          resultLines.push(line);
        }
        minLine = hunkResult.oldLineLastI + 1;
        prevHunkOffset = toPos + 1 - hunk.oldStart;
      }
      for (let i = minLine; i < lines.length; i++) {
        resultLines.push(lines[i]);
      }
      return resultLines.join("\n");
    }
    function applyPatches(uniDiff, options) {
      const spDiff = typeof uniDiff === "string" ? (0, parse_js_1.parsePatch)(uniDiff) : uniDiff;
      let currentIndex = 0;
      function processIndex() {
        const index = spDiff[currentIndex++];
        if (!index) {
          return options.complete();
        }
        options.loadFile(index, function(err, data) {
          if (err) {
            return options.complete(err);
          }
          const updatedContent = applyPatch(data, index, options);
          options.patched(index, updatedContent, function(err2) {
            if (err2) {
              return options.complete(err2);
            }
            processIndex();
          });
        });
      }
      processIndex();
    }
  }
});

// node_modules/diff/libcjs/patch/reverse.js
var require_reverse = __commonJS({
  "node_modules/diff/libcjs/patch/reverse.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.reversePatch = reversePatch;
    function swapPrefix(fileName) {
      if (fileName === void 0 || fileName === "/dev/null") {
        return fileName;
      }
      if (fileName.startsWith("a/")) {
        return "b/" + fileName.slice(2);
      }
      if (fileName.startsWith("b/")) {
        return "a/" + fileName.slice(2);
      }
      return fileName;
    }
    function reversePatch(structuredPatch) {
      if (Array.isArray(structuredPatch)) {
        return structuredPatch.map((patch) => reversePatch(patch)).reverse();
      }
      const reversed = Object.assign(Object.assign({}, structuredPatch), { oldFileName: structuredPatch.isGit ? swapPrefix(structuredPatch.newFileName) : structuredPatch.newFileName, oldHeader: structuredPatch.newHeader, newFileName: structuredPatch.isGit ? swapPrefix(structuredPatch.oldFileName) : structuredPatch.oldFileName, newHeader: structuredPatch.oldHeader, oldMode: structuredPatch.newMode, newMode: structuredPatch.oldMode, isCreate: structuredPatch.isDelete, isDelete: structuredPatch.isCreate, hunks: structuredPatch.hunks.map((hunk) => {
        return {
          oldLines: hunk.newLines,
          oldStart: hunk.newStart,
          newLines: hunk.oldLines,
          newStart: hunk.oldStart,
          lines: hunk.lines.map((l) => {
            if (l.startsWith("-")) {
              return `+${l.slice(1)}`;
            }
            if (l.startsWith("+")) {
              return `-${l.slice(1)}`;
            }
            return l;
          })
        };
      }) });
      if (structuredPatch.isCopy) {
        reversed.newFileName = "/dev/null";
        reversed.newHeader = void 0;
        reversed.isDelete = true;
        delete reversed.isCreate;
        delete reversed.isCopy;
        delete reversed.isRename;
        reversed.hunks = [];
      }
      return reversed;
    }
  }
});

// node_modules/diff/libcjs/patch/create.js
var require_create = __commonJS({
  "node_modules/diff/libcjs/patch/create.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.OMIT_HEADERS = exports2.FILE_HEADERS_ONLY = exports2.INCLUDE_HEADERS = void 0;
    exports2.structuredPatch = structuredPatch;
    exports2.formatPatch = formatPatch;
    exports2.createTwoFilesPatch = createTwoFilesPatch;
    exports2.createPatch = createPatch;
    var line_js_1 = require_line();
    function needsQuoting(s) {
      for (let i = 0; i < s.length; i++) {
        if (s[i] < " " || s[i] > "~" || s[i] === '"' || s[i] === "\\") {
          return true;
        }
      }
      return false;
    }
    function quoteFileNameIfNeeded(s) {
      if (!needsQuoting(s)) {
        return s;
      }
      let result = '"';
      const bytes = new TextEncoder().encode(s);
      let i = 0;
      while (i < bytes.length) {
        const b = bytes[i];
        if (b === 7) {
          result += "\\a";
        } else if (b === 8) {
          result += "\\b";
        } else if (b === 9) {
          result += "\\t";
        } else if (b === 10) {
          result += "\\n";
        } else if (b === 11) {
          result += "\\v";
        } else if (b === 12) {
          result += "\\f";
        } else if (b === 13) {
          result += "\\r";
        } else if (b === 34) {
          result += '\\"';
        } else if (b === 92) {
          result += "\\\\";
        } else if (b >= 32 && b <= 126) {
          result += String.fromCharCode(b);
        } else {
          result += "\\" + b.toString(8).padStart(3, "0");
        }
        i++;
      }
      result += '"';
      return result;
    }
    exports2.INCLUDE_HEADERS = {
      includeIndex: true,
      includeUnderline: true,
      includeFileHeaders: true
    };
    exports2.FILE_HEADERS_ONLY = {
      includeIndex: false,
      includeUnderline: false,
      includeFileHeaders: true
    };
    exports2.OMIT_HEADERS = {
      includeIndex: false,
      includeUnderline: false,
      includeFileHeaders: false
    };
    function structuredPatch(oldFileName, newFileName, oldStr, newStr, oldHeader, newHeader, options) {
      let optionsObj;
      if (!options) {
        optionsObj = {};
      } else if (typeof options === "function") {
        optionsObj = { callback: options };
      } else {
        optionsObj = options;
      }
      if (typeof optionsObj.context === "undefined") {
        optionsObj.context = 4;
      }
      const context = optionsObj.context;
      if (optionsObj.newlineIsToken) {
        throw new Error("newlineIsToken may not be used with patch-generation functions, only with diffing functions");
      }
      if (!optionsObj.callback) {
        return diffLinesResultToPatch((0, line_js_1.diffLines)(oldStr, newStr, optionsObj));
      } else {
        const { callback } = optionsObj;
        (0, line_js_1.diffLines)(oldStr, newStr, Object.assign(Object.assign({}, optionsObj), { callback: (diff) => {
          const patch = diffLinesResultToPatch(diff);
          callback(patch);
        } }));
      }
      function diffLinesResultToPatch(diff) {
        if (!diff) {
          return;
        }
        diff.push({ value: "", lines: [] });
        function contextLines(lines) {
          return lines.map(function(entry) {
            return " " + entry;
          });
        }
        const hunks = [];
        let oldRangeStart = 0, newRangeStart = 0, curRange = [], oldLine = 1, newLine = 1;
        for (let i = 0; i < diff.length; i++) {
          const current = diff[i], lines = current.lines || splitLines(current.value);
          current.lines = lines;
          if (current.added || current.removed) {
            if (!oldRangeStart) {
              const prev = diff[i - 1];
              oldRangeStart = oldLine;
              newRangeStart = newLine;
              if (prev) {
                curRange = context > 0 ? contextLines(prev.lines.slice(-context)) : [];
                oldRangeStart -= curRange.length;
                newRangeStart -= curRange.length;
              }
            }
            for (const line of lines) {
              curRange.push((current.added ? "+" : "-") + line);
            }
            if (current.added) {
              newLine += lines.length;
            } else {
              oldLine += lines.length;
            }
          } else {
            if (oldRangeStart) {
              if (lines.length <= context * 2 && i < diff.length - 2) {
                for (const line of contextLines(lines)) {
                  curRange.push(line);
                }
              } else {
                const contextSize = Math.min(lines.length, context);
                for (const line of contextLines(lines.slice(0, contextSize))) {
                  curRange.push(line);
                }
                const hunk = {
                  oldStart: oldRangeStart,
                  oldLines: oldLine - oldRangeStart + contextSize,
                  newStart: newRangeStart,
                  newLines: newLine - newRangeStart + contextSize,
                  lines: curRange
                };
                hunks.push(hunk);
                oldRangeStart = 0;
                newRangeStart = 0;
                curRange = [];
              }
            }
            oldLine += lines.length;
            newLine += lines.length;
          }
        }
        for (const hunk of hunks) {
          for (let i = 0; i < hunk.lines.length; i++) {
            if (hunk.lines[i].endsWith("\n")) {
              hunk.lines[i] = hunk.lines[i].slice(0, -1);
            } else {
              hunk.lines.splice(i + 1, 0, "\\ No newline at end of file");
              i++;
            }
          }
        }
        return {
          oldFileName,
          newFileName,
          oldHeader,
          newHeader,
          hunks
        };
      }
    }
    function formatPatch(patch, headerOptions) {
      var _a, _b, _c, _d, _e, _f;
      if (!headerOptions) {
        headerOptions = exports2.INCLUDE_HEADERS;
      }
      if (Array.isArray(patch)) {
        if (patch.length > 1 && !headerOptions.includeFileHeaders && !patch.every((p) => p.isGit)) {
          throw new Error("Cannot omit file headers on a multi-file patch. (The result would be unparseable; how would a tool trying to apply the patch know which changes are to which file?)");
        }
        return patch.map((p) => formatPatch(p, headerOptions)).join("\n");
      }
      const ret = [];
      if (patch.isGit) {
        headerOptions = exports2.INCLUDE_HEADERS;
        if (!patch.oldFileName) {
          throw new Error("oldFileName must be specified for Git patches");
        }
        if (!patch.newFileName) {
          throw new Error("newFileName must be specified for Git patches");
        }
        let gitOldName = patch.oldFileName;
        let gitNewName = patch.newFileName;
        if (patch.isCreate && gitOldName === "/dev/null") {
          gitOldName = gitNewName.replace(/^b\//, "a/");
        } else if (patch.isDelete && gitNewName === "/dev/null") {
          gitNewName = gitOldName.replace(/^a\//, "b/");
        }
        ret.push("diff --git " + quoteFileNameIfNeeded(gitOldName) + " " + quoteFileNameIfNeeded(gitNewName));
        if (patch.isDelete) {
          ret.push("deleted file mode " + ((_a = patch.oldMode) !== null && _a !== void 0 ? _a : "100644"));
        }
        if (patch.isCreate) {
          ret.push("new file mode " + ((_b = patch.newMode) !== null && _b !== void 0 ? _b : "100644"));
        }
        if (patch.oldMode && patch.newMode && !patch.isDelete && !patch.isCreate) {
          ret.push("old mode " + patch.oldMode);
          ret.push("new mode " + patch.newMode);
        }
        if (patch.isRename) {
          ret.push("rename from " + quoteFileNameIfNeeded(((_c = patch.oldFileName) !== null && _c !== void 0 ? _c : "").replace(/^a\//, "")));
          ret.push("rename to " + quoteFileNameIfNeeded(((_d = patch.newFileName) !== null && _d !== void 0 ? _d : "").replace(/^b\//, "")));
        }
        if (patch.isCopy) {
          ret.push("copy from " + quoteFileNameIfNeeded(((_e = patch.oldFileName) !== null && _e !== void 0 ? _e : "").replace(/^a\//, "")));
          ret.push("copy to " + quoteFileNameIfNeeded(((_f = patch.newFileName) !== null && _f !== void 0 ? _f : "").replace(/^b\//, "")));
        }
      } else {
        if (headerOptions.includeIndex && patch.oldFileName == patch.newFileName && patch.oldFileName !== void 0) {
          ret.push("Index: " + patch.oldFileName);
        }
        if (headerOptions.includeUnderline) {
          ret.push("===================================================================");
        }
      }
      const hasHunks = patch.hunks.length > 0;
      if (headerOptions.includeFileHeaders && patch.oldFileName !== void 0 && patch.newFileName !== void 0 && (!patch.isGit || hasHunks)) {
        ret.push("--- " + quoteFileNameIfNeeded(patch.oldFileName) + (patch.oldHeader ? "	" + patch.oldHeader : ""));
        ret.push("+++ " + quoteFileNameIfNeeded(patch.newFileName) + (patch.newHeader ? "	" + patch.newHeader : ""));
      }
      for (let i = 0; i < patch.hunks.length; i++) {
        const hunk = patch.hunks[i];
        const oldStart = hunk.oldLines === 0 ? hunk.oldStart - 1 : hunk.oldStart;
        const newStart = hunk.newLines === 0 ? hunk.newStart - 1 : hunk.newStart;
        ret.push("@@ -" + oldStart + "," + hunk.oldLines + " +" + newStart + "," + hunk.newLines + " @@");
        for (const line of hunk.lines) {
          ret.push(line);
        }
      }
      return ret.join("\n") + "\n";
    }
    function createTwoFilesPatch(oldFileName, newFileName, oldStr, newStr, oldHeader, newHeader, options) {
      if (typeof options === "function") {
        options = { callback: options };
      }
      if (!(options === null || options === void 0 ? void 0 : options.callback)) {
        const patchObj = structuredPatch(oldFileName, newFileName, oldStr, newStr, oldHeader, newHeader, options);
        if (!patchObj) {
          return;
        }
        return formatPatch(patchObj, options === null || options === void 0 ? void 0 : options.headerOptions);
      } else {
        const { callback } = options;
        structuredPatch(oldFileName, newFileName, oldStr, newStr, oldHeader, newHeader, Object.assign(Object.assign({}, options), { callback: (patchObj) => {
          if (!patchObj) {
            callback(void 0);
          } else {
            callback(formatPatch(patchObj, options.headerOptions));
          }
        } }));
      }
    }
    function createPatch(fileName, oldStr, newStr, oldHeader, newHeader, options) {
      return createTwoFilesPatch(fileName, fileName, oldStr, newStr, oldHeader, newHeader, options);
    }
    function splitLines(text) {
      const hasTrailingNl = text.endsWith("\n");
      const result = text.split("\n").map((line) => line + "\n");
      if (hasTrailingNl) {
        result.pop();
      } else {
        result.push(result.pop().slice(0, -1));
      }
      return result;
    }
  }
});

// node_modules/diff/libcjs/convert/dmp.js
var require_dmp = __commonJS({
  "node_modules/diff/libcjs/convert/dmp.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.convertChangesToDMP = convertChangesToDMP;
    function convertChangesToDMP(changes) {
      const ret = [];
      let change, operation;
      for (let i = 0; i < changes.length; i++) {
        change = changes[i];
        if (change.added) {
          operation = 1;
        } else if (change.removed) {
          operation = -1;
        } else {
          operation = 0;
        }
        ret.push([operation, change.value]);
      }
      return ret;
    }
  }
});

// node_modules/diff/libcjs/convert/xml.js
var require_xml = __commonJS({
  "node_modules/diff/libcjs/convert/xml.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.convertChangesToXML = convertChangesToXML;
    function convertChangesToXML(changes) {
      const ret = [];
      for (let i = 0; i < changes.length; i++) {
        const change = changes[i];
        if (change.added) {
          ret.push("<ins>");
        } else if (change.removed) {
          ret.push("<del>");
        }
        ret.push(escapeHTML(change.value));
        if (change.added) {
          ret.push("</ins>");
        } else if (change.removed) {
          ret.push("</del>");
        }
      }
      return ret.join("");
    }
    function escapeHTML(s) {
      let n = s;
      n = n.replace(/&/g, "&amp;");
      n = n.replace(/</g, "&lt;");
      n = n.replace(/>/g, "&gt;");
      n = n.replace(/"/g, "&quot;");
      return n;
    }
  }
});

// node_modules/diff/libcjs/index.js
var require_libcjs = __commonJS({
  "node_modules/diff/libcjs/index.js"(exports2) {
    "use strict";
    var __importDefault = exports2 && exports2.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.canonicalize = exports2.convertChangesToXML = exports2.convertChangesToDMP = exports2.reversePatch = exports2.parsePatch = exports2.applyPatches = exports2.applyPatch = exports2.OMIT_HEADERS = exports2.FILE_HEADERS_ONLY = exports2.INCLUDE_HEADERS = exports2.formatPatch = exports2.createPatch = exports2.createTwoFilesPatch = exports2.structuredPatch = exports2.arrayDiff = exports2.diffArrays = exports2.jsonDiff = exports2.diffJson = exports2.cssDiff = exports2.diffCss = exports2.sentenceDiff = exports2.diffSentences = exports2.diffTrimmedLines = exports2.lineDiff = exports2.diffLines = exports2.wordsWithSpaceDiff = exports2.diffWordsWithSpace = exports2.wordDiff = exports2.diffWords = exports2.characterDiff = exports2.diffChars = exports2.Diff = void 0;
    var base_js_1 = __importDefault(require_base());
    exports2.Diff = base_js_1.default;
    var character_js_1 = require_character();
    Object.defineProperty(exports2, "diffChars", { enumerable: true, get: function() {
      return character_js_1.diffChars;
    } });
    Object.defineProperty(exports2, "characterDiff", { enumerable: true, get: function() {
      return character_js_1.characterDiff;
    } });
    var word_js_1 = require_word();
    Object.defineProperty(exports2, "diffWords", { enumerable: true, get: function() {
      return word_js_1.diffWords;
    } });
    Object.defineProperty(exports2, "diffWordsWithSpace", { enumerable: true, get: function() {
      return word_js_1.diffWordsWithSpace;
    } });
    Object.defineProperty(exports2, "wordDiff", { enumerable: true, get: function() {
      return word_js_1.wordDiff;
    } });
    Object.defineProperty(exports2, "wordsWithSpaceDiff", { enumerable: true, get: function() {
      return word_js_1.wordsWithSpaceDiff;
    } });
    var line_js_1 = require_line();
    Object.defineProperty(exports2, "diffLines", { enumerable: true, get: function() {
      return line_js_1.diffLines;
    } });
    Object.defineProperty(exports2, "diffTrimmedLines", { enumerable: true, get: function() {
      return line_js_1.diffTrimmedLines;
    } });
    Object.defineProperty(exports2, "lineDiff", { enumerable: true, get: function() {
      return line_js_1.lineDiff;
    } });
    var sentence_js_1 = require_sentence();
    Object.defineProperty(exports2, "diffSentences", { enumerable: true, get: function() {
      return sentence_js_1.diffSentences;
    } });
    Object.defineProperty(exports2, "sentenceDiff", { enumerable: true, get: function() {
      return sentence_js_1.sentenceDiff;
    } });
    var css_js_1 = require_css();
    Object.defineProperty(exports2, "diffCss", { enumerable: true, get: function() {
      return css_js_1.diffCss;
    } });
    Object.defineProperty(exports2, "cssDiff", { enumerable: true, get: function() {
      return css_js_1.cssDiff;
    } });
    var json_js_1 = require_json();
    Object.defineProperty(exports2, "diffJson", { enumerable: true, get: function() {
      return json_js_1.diffJson;
    } });
    Object.defineProperty(exports2, "canonicalize", { enumerable: true, get: function() {
      return json_js_1.canonicalize;
    } });
    Object.defineProperty(exports2, "jsonDiff", { enumerable: true, get: function() {
      return json_js_1.jsonDiff;
    } });
    var array_js_1 = require_array();
    Object.defineProperty(exports2, "diffArrays", { enumerable: true, get: function() {
      return array_js_1.diffArrays;
    } });
    Object.defineProperty(exports2, "arrayDiff", { enumerable: true, get: function() {
      return array_js_1.arrayDiff;
    } });
    var apply_js_1 = require_apply();
    Object.defineProperty(exports2, "applyPatch", { enumerable: true, get: function() {
      return apply_js_1.applyPatch;
    } });
    Object.defineProperty(exports2, "applyPatches", { enumerable: true, get: function() {
      return apply_js_1.applyPatches;
    } });
    var parse_js_1 = require_parse();
    Object.defineProperty(exports2, "parsePatch", { enumerable: true, get: function() {
      return parse_js_1.parsePatch;
    } });
    var reverse_js_1 = require_reverse();
    Object.defineProperty(exports2, "reversePatch", { enumerable: true, get: function() {
      return reverse_js_1.reversePatch;
    } });
    var create_js_1 = require_create();
    Object.defineProperty(exports2, "structuredPatch", { enumerable: true, get: function() {
      return create_js_1.structuredPatch;
    } });
    Object.defineProperty(exports2, "createTwoFilesPatch", { enumerable: true, get: function() {
      return create_js_1.createTwoFilesPatch;
    } });
    Object.defineProperty(exports2, "createPatch", { enumerable: true, get: function() {
      return create_js_1.createPatch;
    } });
    Object.defineProperty(exports2, "formatPatch", { enumerable: true, get: function() {
      return create_js_1.formatPatch;
    } });
    Object.defineProperty(exports2, "INCLUDE_HEADERS", { enumerable: true, get: function() {
      return create_js_1.INCLUDE_HEADERS;
    } });
    Object.defineProperty(exports2, "FILE_HEADERS_ONLY", { enumerable: true, get: function() {
      return create_js_1.FILE_HEADERS_ONLY;
    } });
    Object.defineProperty(exports2, "OMIT_HEADERS", { enumerable: true, get: function() {
      return create_js_1.OMIT_HEADERS;
    } });
    var dmp_js_1 = require_dmp();
    Object.defineProperty(exports2, "convertChangesToDMP", { enumerable: true, get: function() {
      return dmp_js_1.convertChangesToDMP;
    } });
    var xml_js_1 = require_xml();
    Object.defineProperty(exports2, "convertChangesToXML", { enumerable: true, get: function() {
      return xml_js_1.convertChangesToXML;
    } });
  }
});

// src/report.js
var require_report = __commonJS({
  "src/report.js"(exports2, module2) {
    var { records, day: day2 } = require_core();
    var { dialog, button, t: t2 } = require_ui();
    var { Buffer: Buffer2 } = require_buffer();
    var { blob } = require_api();
    function reportBatch(d, s) {
      if (!d.statsExport || d.statsScope !== s.config || s.target.visibility !== "private" || !s.target.head)
        return [];
      const { md, badge } = report(d.days);
      const out = [];
      const root = ".ink-garden-stats";
      if (s.target.files.has(root) && s.target.files.get(root).type !== "tree")
        return [];
      for (const [name, text] of [
        ["README.md", md],
        ["ink-garden.svg", badge]
      ]) {
        const path = root + "/" + name, bytes = Buffer2.from(text), remote = s.target.files.get(path);
        if (remote && remote.mode !== "100644") return [];
        if (remote?.sha === blob(bytes)) continue;
        if (remote?.sha !== s.bases[path]) return [];
        out.push({ path, bytes });
      }
      return out;
    }
    function report(days, now = /* @__PURE__ */ new Date()) {
      const r = records(days, now);
      const count = Object.entries(days).filter(
        ([date, n]) => n > 0 && date <= day2(now)
      ).length;
      const number = Number(r.sum) || 0;
      const badge = '<svg xmlns="http://www.w3.org/2000/svg" width="232" height="28" role="img" aria-label="Ink Garden: ' + number + ' words"><rect width="232" height="28" rx="6" fill="#162a26"/><rect x="106" width="126" height="28" rx="6" fill="#13734b"/><g fill="white" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12"><text x="53" y="18">Ink Garden</text><text x="169" y="18">' + number + " words</text></g></svg>";
      const md = [
        "# Ink Garden",
        "",
        "![Ink Garden](./ink-garden.svg)",
        "",
        "| " + t2("Writing", "\xC9criture") + " | " + day2(now) + " |",
        "| --- | ---: |",
        "| " + t2("Words", "Mots") + " | " + number + " |",
        "| " + t2("Active days", "Jours actifs") + " | " + count + " |",
        "| " + t2("Current streak", "S\xE9rie actuelle") + " | " + r.streak + " |",
        "| " + t2("Longest streak", "Meilleure s\xE9rie") + " | " + r.longest + " |",
        ""
      ].join("\n");
      return { md, badge };
    }
    function preview(p) {
      dialog(p, "README \xB7 Ink Garden", (el) => {
        const { md, badge } = report(p.data.days);
        el.createEl("p", {
          text: t2(
            "Local preview. These totals contain no note names. Copy both files into the same directory to use the badge.",
            "Aper\xE7u local sans nom de note. Place les deux fichiers dans le m\xEAme dossier pour utiliser le badge."
          )
        });
        for (const [name, content] of [
          ["README.md", md],
          ["ink-garden.svg", badge]
        ]) {
          const row = el.createDiv("ig-row");
          row.createEl("strong", { text: name });
          button(
            row,
            t2("Copy", "Copier"),
            () => navigator.clipboard.writeText(content)
          );
          const preview2 = el.createEl("textarea", { cls: "ig-source" });
          preview2.readOnly = true;
          preview2.value = content;
          preview2.rows = name === "README.md" ? 11 : 3;
        }
      });
    }
    module2.exports = { preview, report, reportBatch };
  }
});

// src/timeline.js
var require_timeline = __commonJS({
  "src/timeline.js"(exports2, module2) {
    var { t: t2, button, field, dialog } = require_ui();
    var { inspect } = require_api();
    var { identity, fetchBlob, eligible } = require_sync();
    var { day: day2, parse } = require_core();
    function entries(p, tree) {
      if (tree.truncated)
        throw Error(t2("Incomplete tree", "Arborescence incompl\xE8te"));
      const paths = /* @__PURE__ */ new Set(), out = [];
      for (const file of tree.tree) {
        if (!["100644", "100755"].includes(file.mode) || !eligible(p, file.path))
          continue;
        const name = file.path.normalize("NFC").toLowerCase();
        if (paths.has(name)) throw Error(t2("Duplicate paths", "Chemins en double"));
        paths.add(name);
        out.push(file);
      }
      return out;
    }
    async function createCopy(p, folder, path, bytes) {
      const v = p.app.vault;
      if (!eligible(p, path) || !/^Ink Garden (Restore|Safety) [0-9]+$/.test(folder))
        throw Error("Invalid path");
      const dest = folder + "/" + path, parts = dest.split("/");
      parts.pop();
      let dir = "";
      for (const part of parts) {
        dir = dir ? dir + "/" + part : part;
        if (!v.getAbstractFileByPath(dir)) await v.createFolder(dir);
      }
      if (p.stopped || v.getAbstractFileByPath(dest) || await v.adapter.exists(dest))
        throw Error(t2("Copy cancelled", "Copie annul\xE9e"));
      await v.createBinary(dest, Uint8Array.from(bytes).buffer);
    }
    function timeline(p) {
      dialog(
        p,
        t2("Backup timeline", "Chronologie des sauvegardes"),
        async (el, modal) => {
          const d = p.data, config = identity(d), api = p.api(), v = p.app.vault;
          const target = await inspect(api, d.repo, d.user, d.branch);
          if (!target.head) throw Error(t2("Empty repository", "D\xE9p\xF4t vide"));
          const root = "repos/" + target.repo;
          const until = field(
            el,
            t2("At end of day", "En fin de journ\xE9e"),
            day2(/* @__PURE__ */ new Date()),
            "date"
          );
          const list = el.createDiv("ig-timeline"), preview = el.createDiv();
          let generation = 0, closed = false;
          modal.onClose = () => {
            closed = true;
          };
          async function load() {
            const id = ++generation;
            list.empty();
            preview.empty();
            const date = parse(until.value);
            date.setHours(23, 59, 59, 999);
            const commits = await api(
              root + "/commits?sha=" + target.head + "&per_page=50&until=" + encodeURIComponent(date.toISOString())
            );
            if (id !== generation) return;
            if (!commits.length)
              list.setText(t2("No earlier commits", "Aucune version ant\xE9rieure"));
            for (const commit of commits)
              button(
                list,
                new Date(commit.commit.committer.date).toLocaleString() + " \xB7 " + commit.commit.message.split("\n")[0],
                async () => {
                  const selected = ++generation;
                  preview.empty();
                  const tree = await api(
                    root + "/git/trees/" + commit.sha + "?recursive=1"
                  );
                  if (selected !== generation) return;
                  const files = entries(p, tree);
                  const folder = "Ink Garden Restore " + Date.now();
                  const status = preview.createEl("p", {
                    text: commit.sha.slice(0, 8) + " \xB7 " + files.length + t2(" eligible files in ", " fichiers admissibles dans ") + folder
                  });
                  if (!files.length) return;
                  const confirm = field(
                    preview,
                    t2(
                      "Create separate copies only",
                      "Cr\xE9er uniquement des copies s\xE9par\xE9es"
                    ),
                    false,
                    "checkbox"
                  );
                  const run = button(
                    preview,
                    t2("Restore copies", "Restaurer les copies"),
                    () => p.lock(async () => {
                      if (!confirm.checked || selected !== generation || config !== identity(d) || await v.adapter.exists(folder))
                        throw Error(t2("Review again", "V\xE9rifie la s\xE9lection"));
                      let n = 0;
                      for (const file of files) {
                        if (closed || p.stopped || selected !== generation || config !== identity(d))
                          break;
                        const bytes = await fetchBlob(target, file);
                        if (closed || p.stopped || selected !== generation || config !== identity(d))
                          break;
                        await createCopy(p, folder, file.path, bytes);
                        status.setText(
                          folder + " \xB7 " + ++n + " / " + files.length
                        );
                      }
                      if (n === files.length) run.remove();
                    }),
                    true
                  );
                }
              );
          }
          until.onchange = () => load().catch((e) => list.setText(e.message));
          await load();
        }
      );
    }
    module2.exports = { entries, createCopy, timeline };
  }
});

// src/sync.js
var require_sync = __commonJS({
  "src/sync.js"(exports2, module2) {
    var { Buffer: Buffer2 } = require_buffer();
    var { Notice: Notice2, MarkdownView } = require("obsidian");
    var { diffLines } = require_libcjs();
    var { blob, safePath, inspect, push, encode } = require_api();
    var { button, dialog, field, t: t2 } = require_ui();
    var limit = 20 * 1024 * 1024;
    var changed = () => Error(
      t2(
        "Files or settings changed. Review again.",
        "Fichiers ou param\xE8tres modifi\xE9s. Relancez la comparaison."
      )
    );
    function identity(d) {
      return JSON.stringify([
        d.user,
        d.repo,
        d.branch,
        d.auth,
        d.exclude,
        d.attach,
        !!d.autoNew
      ]);
    }
    function key(target) {
      return JSON.stringify([target.id, target.branch]);
    }
    function eligible(p, path) {
      return !/^Ink Garden (Restore|Safety) \d+\//i.test(path) && safePath(path, p.data) && !path.toLowerCase().startsWith(p.app.vault.configDir.toLowerCase() + "/");
    }
    function classify(base, local, remote) {
      if (local === remote) return "same";
      if (!local) return "remote";
      if (!remote) return base ? "deleted" : "new";
      if (remote === base) return "local";
      if (local === base) return "remote";
      return "conflict";
    }
    var label = (k) => ({
      new: t2("New", "Nouveau"),
      local: t2("Edited", "Modifi\xE9"),
      remote: t2("Remote", "Distant"),
      conflict: t2("Conflict", "Conflit"),
      deleted: t2("Missing on GitHub", "Absent de GitHub")
    })[k];
    async function scan(p) {
      const d = p.data, config = identity(d), v = p.app.vault;
      const target = await inspect(p.api(), d.repo, d.user, d.branch);
      const bases = d.bases[key(target)] ??= {};
      const rows = [], local = /* @__PURE__ */ new Map();
      for (const f of v.getFiles()) {
        if (!eligible(p, f.path)) continue;
        if (p.stopped || identity(d) !== config) throw changed();
        const path = f.path, remote = target.files.get(path);
        local.set(path.toLowerCase(), path);
        if (remote && !["100644", "100755"].includes(remote.mode)) continue;
        const sha = f.stat.size > limit ? "oversize" : blob(Buffer2.from(await v.readBinary(f)));
        const kind = classify(bases[path], sha, remote?.sha);
        if (kind === "same") {
          bases[path] = sha;
          continue;
        }
        rows.push({ path, sha, remote, kind, size: f.stat.size });
      }
      for (const [path, remote] of target.files) {
        if (eligible(p, path) && !local.has(path.toLowerCase()) && ["100644", "100755"].includes(remote.mode))
          rows.push({ path, remote, kind: "remote" });
      }
      if (identity(d) !== config) throw changed();
      const state = { target, config, rows, bases };
      p.changes = rows.filter((r) => r.sha && r.kind !== "remote").length;
      p.dirty.clear();
      p.refresh();
      await p.save();
      return state;
    }
    function validate(p, state) {
      if (p.stopped || identity(p.data) !== state.config) throw changed();
    }
    async function read(p, path) {
      const v = p.app.vault, f = v.getFileByPath(path);
      if (!f) return null;
      if (f.stat.size > limit) throw Error("20 MB " + path);
      const bytes = Buffer2.from(await v.readBinary(f));
      for (const l of p.app.workspace.getLeavesOfType("markdown")) {
        const view = l.view;
        if (view instanceof MarkdownView && view.file?.path === path && view.editor.getValue().replace(/\r\n/g, "\n") !== bytes.toString().replace(/\r\n/g, "\n"))
          throw changed();
      }
      return bytes;
    }
    async function upload(p, state, rows, message, automatic = false) {
      validate(p, state);
      const extras = automatic && allowed(p.data, state) ? require_report().reportBatch(p.data, state) : [];
      if (automatic && !rows.length && !extras.length) return;
      if (!rows.length && !extras.length || rows.length > 500 || rows.reduce((n, r) => n + r.size, 0) > limit)
        throw Error(
          t2(
            "Choose 1\u2013500 files, up to 20 MB.",
            "S\xE9lectionnez 1 \xE0 500 fichiers, 20 Mo maximum."
          )
        );
      const batch = [];
      for (const r of rows) {
        if (!eligible(p, r.path)) throw changed();
        const bytes = await read(p, r.path);
        if (!bytes || blob(bytes) !== r.sha) throw changed();
        batch.push({ path: r.path, bytes });
      }
      validate(p, state);
      if (automatic && !allowed(p.data, state)) throw changed();
      if (batch.length + extras.length <= 500 && [...batch, ...extras].reduce((n, r) => n + r.bytes.length, 0) <= limit)
        batch.push(...extras);
      const url = await push(state.target, batch, message, p.data.user, () => {
        validate(p, state);
        if (extras.length && (!p.data.statsExport || p.data.statsScope !== state.config))
          throw changed();
        if (automatic && !allowed(p.data, state)) throw changed();
      });
      for (const r of batch) state.bases[r.path] = blob(r.bytes);
      p.data.last = {
        url,
        repo: p.data.repo,
        branch: state.target.branch,
        time: Date.now()
      };
      p.changes = null;
      await p.save();
      p.refresh();
      new Notice2(t2("Backed up files: ", "Fichiers sauvegard\xE9s : ") + batch.length);
    }
    function allowed(d, s) {
      return !!(d.interval && d.pin === key(s.target) && d.scope === identity(d) && s.target.visibility === "private" && s.target.head);
    }
    async function auto2(p) {
      const s = await scan(p);
      if (!allowed(p.data, s))
        throw Error(
          t2(
            "Check your private backup destination.",
            "V\xE9rifiez la destination priv\xE9e."
          )
        );
      const rows = s.rows.filter(
        (r) => r.kind === "local" || r.kind === "new" && p.data.autoNew
      );
      if (p.data.receive && p.data.receiveScope === identity(p.data)) {
        const folder = "Ink Garden Safety " + Date.now();
        for (const r of s.rows.filter(
          (r2) => r2.kind === "remote" && r2.sha && r2.sha === s.bases[r2.path] && /\.md$/i.test(r2.path)
        )) {
          validate(p, s);
          if (!allowed(p.data, s) || !p.data.receive || p.app.workspace.getLeavesOfType("markdown").some((l) => l.view.file?.path === r.path))
            continue;
          const bytes = await fetchBlob(s.target, r.remote);
          const before = await read(p, r.path);
          if (!before || blob(before) !== r.sha) throw changed();
          await require_timeline().createCopy(p, folder, r.path, before);
          if (!allowed(p.data, s) || !p.data.receive || p.app.workspace.getLeavesOfType("markdown").some((l) => l.view.file?.path === r.path))
            throw changed();
          await applyRemote(p, s, r, bytes, false, false, true);
        }
      }
      if (rows.length || p.data.statsExport)
        await upload(p, s, rows, "Ink Garden \xB7 " + (/* @__PURE__ */ new Date()).toISOString(), true);
      if (s.rows.some((r) => ["conflict", "deleted"].includes(r.kind)))
        new Notice2(
          t2(
            "Some files need manual review.",
            "Certains fichiers n\xE9cessitent une v\xE9rification."
          )
        );
    }
    async function fetchBlob(target, entry) {
      if (entry.size > limit) throw Error("20 MB");
      const obj = await target.api(
        "repos/" + target.repo + "/git/blobs/" + entry.sha
      );
      const bytes = Buffer2.from(obj.content, "base64");
      if (bytes.length > limit || blob(bytes) !== entry.sha) throw changed();
      return bytes;
    }
    async function applyRemote(p, state, row, bytes, copy = false, historical = false, automatic = false) {
      validate(p, state);
      const v = p.app.vault, path = row.path;
      if (!eligible(p, path) || blob(bytes) !== row.remote.sha) throw changed();
      const before = await read(p, path);
      if ((before ? blob(before) : void 0) !== row.sha) throw changed();
      let dest = path;
      if (copy) dest = path.replace(/(\.[^.]+)$/, " (GitHub " + Date.now() + ")$1");
      if (before && !copy) {
        if (!/\.md$/i.test(path)) throw changed();
        const content = new TextDecoder("utf-8", {
          fatal: true,
          ignoreBOM: true
        }).decode(bytes);
        await v.process(v.getFileByPath(path), (current) => {
          validate(p, state);
          if (automatic && (!allowed(p.data, state) || !p.data.receive || p.data.receiveScope !== state.config || p.app.workspace.getLeavesOfType("markdown").some((l) => l.view.file?.path === path)))
            throw changed();
          if (blob(Buffer2.from(current)) !== row.sha) throw changed();
          return content;
        });
      } else {
        const parts = dest.split("/");
        parts.pop();
        let folder = "";
        for (const part of parts) {
          folder = folder ? folder + "/" + part : part;
          if (!v.getAbstractFileByPath(folder)) await v.createFolder(folder);
        }
        if (v.getAbstractFileByPath(dest) || await v.adapter.exists(dest))
          throw changed();
        validate(p, state);
        await v.createBinary(dest, Uint8Array.from(bytes).buffer);
      }
      if (!copy && !historical) state.bases[path] = row.remote.sha;
      p.changes = null;
      await p.save();
      p.refresh();
      new Notice2(t2("Saved ", "Enregistr\xE9 \xB7 ") + dest);
    }
    function compare(p, s, r, historical = false, done = () => {
    }) {
      dialog(p, r.path, async (el, m) => {
        const local = await read(p, r.path), remote = r.remote ? await fetchBlob(s.target, r.remote) : null;
        if ((local ? blob(local) : void 0) !== r.sha) throw changed();
        el.createEl("p", {
          text: t2("\u2212 Local   /   + GitHub", "\u2212 Local   /   + GitHub") + " \xB7 " + s.target.repo + " / " + s.target.branch
        });
        const md = /\.md$/i.test(r.path);
        if (md) {
          const a = local?.toString() || "", b = remote?.toString() || "";
          const parts = a.length + b.length < 3e5 && diffLines(a, b, { timeout: 300, maxEditLength: 5e3 });
          if (parts) {
            const pre = el.createEl("pre", { cls: "ig-diff" });
            for (const part of parts)
              pre.createSpan({
                cls: part.added ? "ig-plus" : part.removed ? "ig-minus" : "",
                text: part.value.replace(
                  /^./gm,
                  (c) => (part.added ? "+ " : part.removed ? "\u2212 " : "  ") + c
                )
              });
          } else
            el.createEl("p", {
              text: t2(
                "Large diff. Save a copy for review.",
                "Diff\xE9rence volumineuse. Enregistrez une copie."
              )
            });
        } else
          el.createEl("p", {
            text: (local?.length || 0) + " \u2192 " + (remote?.length || 0) + " bytes"
          });
        if (!remote) return;
        const save = async (copy) => p.lock(async () => {
          await applyRemote(p, s, r, remote, copy, historical);
          m.close();
          done();
        });
        if (local) button(el, t2("Keep both", "Garder les deux"), () => save(true));
        if (!local || md) {
          const check = local && field(
            el,
            t2(
              "Replace the local note with this version",
              "Remplacer la note locale par cette version"
            ),
            false,
            "checkbox"
          );
          button(
            el,
            historical ? t2("Restore", "Restaurer") : t2("Pull from GitHub", "R\xE9cup\xE9rer depuis GitHub"),
            () => {
              if (check && !check.checked)
                throw Error(
                  t2("Confirm replacement.", "Confirmez le remplacement.")
                );
              return save(false);
            },
            true
          );
        }
      });
    }
    function history2(p, file) {
      dialog(p, file.path, async (el) => {
        const config = identity(p.data), target = await inspect(p.api(), p.data.repo, p.data.user, p.data.branch);
        if (!target.head || !eligible(p, file.path))
          throw Error(t2("No history available", "Aucun historique"));
        const path = file.path, root = "repos/" + target.repo;
        const commits = await target.api(
          root + "/commits?sha=" + target.head + "&per_page=100&path=" + encodeURIComponent(path)
        );
        if (!commits.length) el.setText(t2("No commits", "Aucune version"));
        for (const c of commits)
          button(
            el,
            new Date(c.commit.author.date).toLocaleString() + " \xB7 " + c.commit.message.split("\n")[0],
            async () => {
              const remote = await target.api(
                root + "/contents/" + encode(path) + "?ref=" + c.sha
              );
              if (remote.type !== "file") throw changed();
              const bytes = await read(p, path);
              compare(
                p,
                { target, config },
                { path, remote, sha: bytes ? blob(bytes) : void 0 },
                true
              );
            }
          );
      });
    }
    function review2(p, file, pull = false) {
      dialog(
        p,
        pull ? t2("Pull files", "R\xE9cup\xE9rer des fichiers") : t2("Review changes", "V\xE9rifier les modifications"),
        async (el, m) => {
          el.setText(t2("Comparing files\u2026", "Comparaison en cours\u2026"));
          const s = await p.lock(() => scan(p));
          const rows = s.rows.filter(
            (r) => (!file || r.path === file.path) && (pull ? r.remote : r.sha)
          );
          el.empty();
          el.createEl("strong", {
            text: s.target.repo + " / " + s.target.branch + " \xB7 " + s.target.visibility.toUpperCase()
          });
          if (!rows.length) {
            el.createEl("p", { text: t2("No changes here.", "Aucun changement.") });
            return;
          }
          el.createEl("p", {
            text: pull ? t2(
              "Open a file to compare and import it.",
              "Ouvrez un fichier pour le comparer et l\u2019importer."
            ) : t2(
              "Checked files replace GitHub versions. Review conflicts individually.",
              "Les fichiers coch\xE9s remplacent les versions GitHub. V\xE9rifiez chaque conflit."
            )
          });
          const filter = field(el, t2("Filter", "Filtrer"), "", "search"), actions = el.createDiv("ig-row"), list = el.createDiv("ig-list");
          const chosen = /* @__PURE__ */ new Set();
          const visible = () => rows.filter(
            (r) => r.path.toLowerCase().includes(filter.value.toLowerCase())
          );
          let confirm, send;
          function update() {
            if (!send) return;
            confirm.checked = false;
            send.setText(t2("Push ", "Envoyer \xB7 ") + chosen.size);
          }
          function draw() {
            list.empty();
            for (const r of visible()) {
              const line = list.createDiv("ig-row");
              if (!pull) {
                const c = line.createEl("input", { type: "checkbox" });
                c.checked = chosen.has(r);
                c.ariaLabel = r.path;
                c.onchange = () => {
                  if (c.checked) chosen.add(r);
                  else chosen.delete(r);
                  update();
                };
              }
              line.createSpan({ text: r.path, cls: "ig-desc" });
              button(
                line,
                label(r.kind) + " \u2197",
                () => compare(p, s, r, false, () => m.close())
              );
            }
            update();
          }
          if (!pull) {
            if (file) chosen.add(rows[0]);
            button(
              actions,
              t2("Select new & edited", "Nouveaux et modifi\xE9s"),
              () => {
                visible().filter((r) => ["local", "new"].includes(r.kind)).forEach((r) => chosen.add(r));
                draw();
              }
            );
            button(actions, t2("Clear", "Effacer"), () => {
              chosen.clear();
              draw();
            });
            if (!s.target.head)
              el.createEl("p", {
                text: t2("Choose one first file.", "Choisissez un premier fichier.")
              });
            const message = field(
              el,
              t2("Commit message", "Message du commit"),
              "Update Obsidian notes"
            );
            confirm = field(
              el,
              t2(
                "Confirm upload and replacements",
                "Confirmer l\u2019envoi et les remplacements"
              ),
              false,
              "checkbox"
            );
            send = button(
              el,
              "",
              async () => {
                if (!confirm.checked || !message.value.trim())
                  throw Error(
                    t2(
                      "Confirm and enter a message.",
                      "Confirmez et saisissez un message."
                    )
                  );
                await p.lock(() => upload(p, s, [...chosen], message.value.trim()));
                m.close();
              },
              true
            );
          }
          filter.oninput = draw;
          draw();
        }
      );
    }
    module2.exports = {
      eligible,
      fetchBlob,
      identity,
      key,
      scan,
      auto: auto2,
      review: review2,
      history: history2,
      allowed,
      applyRemote,
      classify,
      upload
    };
  }
});

// src/import.js
var require_import = __commonJS({
  "src/import.js"(exports2, module2) {
    var { Notice: Notice2 } = require("obsidian");
    var { button, dialog, field, t: t2 } = require_ui();
    var { day: day2, parse, fmt: fmt2 } = require_core();
    var sources = [
      ["keep-the-rhythm", "Keep the Rhythm"],
      ["calendar", "Calendar"]
    ];
    var positive = (n) => Number.isSafeInteger(n) && n > 0 && n <= 1e8;
    var weekdays = { sunday: 0, monday: 1, saturday: 6 };
    var weekLabel = (n) => ({
      0: t2("Sunday", "Dimanche"),
      1: t2("Monday", "Lundi"),
      6: t2("Saturday", "Samedi")
    })[n];
    async function available(v) {
      const result = [];
      for (const [id, name] of sources) {
        const dir = v.configDir + "/plugins/" + id, path = dir + "/data.json";
        try {
          const stat = await v.adapter.stat(path);
          if (stat?.type === "file" && stat.size > 2 && await v.adapter.exists(dir + "/manifest.json"))
            result.push({ id, name, path });
        } catch {
        }
      }
      return result;
    }
    function extract(id, json, today = day2(/* @__PURE__ */ new Date())) {
      const days = /* @__PURE__ */ new Map(), settings = {};
      const rhythm = id === "keep-the-rhythm";
      if (!rhythm && id !== "calendar") return { days, settings };
      const cfg = rhythm ? json?.settings : json;
      const week = String(
        rhythm ? cfg?.startOfTheWeek : cfg?.weekStart
      ).toLowerCase();
      if (Object.hasOwn(weekdays, week)) settings.weekStart = weekdays[week];
      if (!rhythm) {
        const n = cfg?.wordsPerDot;
        if (positive(n)) settings.stops = [n, n * 2, n * 3];
        return { days, settings };
      }
      if (cfg?.preferredUnit === "WORD") {
        if (positive(cfg.dailyWritingGoal)) settings.goal = cfg.dailyWritingGoal;
        const stops = cfg.heatmapConfig?.intensityStops;
        const a = [stops?.low, stops?.medium, stops?.high];
        if (a.every(positive) && a[0] < a[1] && a[1] < a[2]) settings.stops = a;
      }
      const colors = cfg?.heatmapConfig?.colors;
      for (const mode of ["light", "dark"]) {
        const color = colors?.[mode]?.[4];
        if (typeof color === "string" && /^#[a-f0-9]{6}$/i.test(color))
          settings[mode] = color;
      }
      const records = json?.stats?.dailyActivity;
      if (!Array.isArray(records)) return { days, settings };
      const seen = /* @__PURE__ */ new Set();
      for (const row of records) {
        const k = row?.date;
        if (typeof k !== "string" || !/^\d{4}-\d\d-\d\d$/.test(k) || day2(parse(k)) !== k || k > today || !Array.isArray(row.changes))
          continue;
        const uid = JSON.stringify([k, row.filePath, row.id ?? row.changes]);
        if (seen.has(uid)) continue;
        seen.add(uid);
        let count = 0;
        for (const c of row.changes) if (positive(c?.w)) count += c.w;
        if (!positive(count)) continue;
        const r = days.get(k) || { total: 0, files: {} };
        r.total += count;
        const path = row.filePath;
        if (typeof path === "string" && /\.md$/i.test(path) && !path.includes("\\") && path.split("/").every((x) => x && !x.startsWith(".")))
          r.files[path] = (r.files[path] || 0) + count;
        days.set(k, r);
      }
      return { days, settings };
    }
    function plan(data, days) {
      const add = [], enrich = [];
      for (const [k, r] of days) {
        if (data.activity[k]) continue;
        if (!Object.hasOwn(data.days, k)) add.push(k);
        else if (data.days[k] === r.total && Object.keys(r.files).length)
          enrich.push(k);
      }
      return { add, enrich };
    }
    function apply(data, source, choices) {
      const { days, settings: s } = source;
      const { add, enrich } = plan(data, days);
      if (choices.history) {
        for (const k of add) data.days[k] = days.get(k).total;
        for (const k of [...add, ...enrich]) {
          const files = days.get(k).files;
          if (Object.keys(files).length)
            data.activity[k] = { files: { ...files }, sessions: [] };
        }
      }
      if (choices.goal && s.goal) data.goal = s.goal;
      if (choices.weekStart && s.weekStart !== void 0)
        data.weekStart = s.weekStart;
      if (choices.stops && s.stops)
        data.levels = s.stops.map((x) => 100 * x / data.goal);
      if (["light", "dark"].includes(choices.color) && s[choices.color])
        data.color = s[choices.color];
      return choices.history ? add.length : 0;
    }
    function preview(p, source, refresh) {
      dialog(p, source.name, async (el, m) => {
        let parsed;
        try {
          const text = await p.app.vault.adapter.read(source.path);
          parsed = extract(source.id, JSON.parse(text));
        } catch {
          el.setText(
            t2(
              "Source unavailable or unreadable.",
              "Source indisponible ou illisible."
            )
          );
          return;
        }
        const { days, settings: s } = parsed, d = p.data;
        const { add, enrich } = plan(d, days);
        const boxes = {};
        const option = (id, label) => boxes[id] = field(el, label, false, "checkbox");
        if (days.size) {
          const words = add.reduce((sum, k) => sum + days.get(k).total, 0);
          el.createEl("p", {
            text: t2(
              "Existing daily totals stay unchanged. Counts use positive word changes only.",
              "Les totaux existants restent inchang\xE9s. Seuls les ajouts de mots sont compt\xE9s."
            )
          });
          el.createEl("p", {
            text: t2("New days", "Jours \xE0 ajouter") + " \xB7 " + add.length + " (+" + fmt2(words) + t2(" words", " mots") + ")"
          });
          if (enrich.length)
            el.createEl("p", {
              text: t2(
                "Matching days with note details to add",
                "Jours identiques \xE0 compl\xE9ter avec les noms des notes"
              ) + " \xB7 " + enrich.length
            });
          if (add.length || enrich.length)
            option(
              "history",
              t2(
                "Writing history and note paths",
                "Historique et chemins des notes"
              )
            );
        }
        if (s.goal)
          option(
            "goal",
            t2("Daily goal", "Objectif quotidien") + " \xB7 " + d.goal + " \u2192 " + s.goal
          );
        if (s.weekStart !== void 0)
          option(
            "weekStart",
            t2("First day", "D\xE9but de semaine") + " \xB7 " + weekLabel(d.weekStart) + " \u2192 " + weekLabel(s.weekStart)
          );
        if (s.stops)
          option(
            "stops",
            t2("Heatmap thresholds", "Seuils de la grille") + " \xB7 " + s.stops.join(" / ") + t2(" words", " mots")
          );
        for (const mode of ["light", "dark"])
          if (s[mode]) {
            const check = option(
              mode,
              t2("Accent", "Couleur") + " \xB7 " + (mode === "light" ? t2("light", "clair") : t2("dark", "sombre")) + " " + s[mode]
            );
            check.onchange = () => {
              if (check.checked && boxes[mode === "dark" ? "light" : "dark"])
                boxes[mode === "dark" ? "light" : "dark"].checked = false;
            };
          }
        if (!Object.keys(boxes).length) {
          el.createEl("p", {
            text: t2("Nothing to import.", "Aucune donn\xE9e \xE0 importer.")
          });
          return;
        }
        const row = el.createDiv("ig-row");
        button(row, t2("Cancel", "Annuler"), () => m.close());
        const confirm = button(
          row,
          t2("Import selection", "Importer la s\xE9lection"),
          async () => {
            const selected = Object.fromEntries(
              Object.entries(boxes).map(([k, b]) => [k, b.checked])
            );
            if (!Object.values(selected).some(Boolean)) return;
            selected.color = selected.dark ? "dark" : selected.light ? "light" : null;
            const count = apply(d, parsed, selected);
            const saved = await p.save();
            p.refresh();
            m.close();
            refresh();
            if (saved)
              new Notice2(
                t2(
                  "Import complete. Days added: ",
                  "Import termin\xE9. Jours ajout\xE9s : "
                ) + count
              );
          },
          true
        );
        confirm.disabled = true;
        el.addEventListener(
          "change",
          () => confirm.disabled = !Object.values(boxes).some((b) => b.checked)
        );
      });
    }
    async function mountImport(p, slot, refresh) {
      const list = await available(p.app.vault);
      if (!list.length) return;
      slot.createEl("h3", {
        text: t2("Import from other plugins", "Importer depuis d\u2019autres extensions")
      });
      slot.createEl("p", {
        text: t2(
          "Preview the available data, then choose what to copy.",
          "Consulte l\u2019aper\xE7u puis coche les donn\xE9es \xE0 copier."
        )
      });
      for (const source of list)
        button(
          slot,
          t2("Import from ", "Importer depuis ") + source.name,
          () => preview(p, source, refresh)
        );
    }
    module2.exports = { mountImport, available, extract, plan, apply };
  }
});

// src/settings.js
var require_settings = __commonJS({
  "src/settings.js"(exports2, module2) {
    var { PluginSettingTab, Platform: Platform2, Notice: Notice2 } = require("obsidian");
    var { button, dialog, t: t2, field, picker, language: language2 } = require_ui();
    var { inspect, gh, validRepo, client: client2 } = require_api();
    var { key, identity } = require_sync();
    var { mountImport } = require_import();
    function account2(p) {
      dialog(p, "GitHub", async (el, m) => {
        const d = p.data;
        const info = el.createEl("p", {
          text: d.repo ? d.user + " \xB7 " + d.repo + " / " + (d.branch || "default") : t2("Select a GitHub account.", "Choisissez un compte GitHub.")
        });
        const controls = el.createDiv("ig-row"), panel = el.createDiv();
        async function connect(mode, secret) {
          const api = client2(p.app, mode, secret);
          const { login } = await api("user");
          panel.empty();
          info.setText("@" + login);
          const repo = field(
            panel,
            t2("Owner/repository", "Propri\xE9taire/d\xE9p\xF4t"),
            login === d.user ? d.repo : ""
          );
          const repos = await api("user/repos?per_page=100&sort=pushed");
          picker(
            panel,
            [
              ["", t2("Choose repository", "Choisir un d\xE9p\xF4t")],
              ...repos.filter((r) => r.permissions?.push && !r.archived).map((r) => [r.full_name, r.full_name])
            ],
            "",
            (v) => repo.value = v
          );
          const branches = panel.createDiv();
          async function load() {
            const name2 = repo.value.trim();
            if (!validRepo(name2)) throw Error("owner/repo");
            const r = await api("repos/" + name2);
            if (!r.permissions?.push || r.archived)
              throw Error(t2("Write access required", "Acc\xE8s en \xE9criture requis"));
            branches.empty();
            const list = await api("repos/" + name2 + "/branches?per_page=100");
            const branch = field(
              branches,
              t2("Branch", "Branche"),
              d.repo === name2 && d.branch ? d.branch : r.default_branch
            );
            picker(
              branches,
              list.map((b) => [b.name, b.name]),
              branch.value,
              (v) => branch.value = v
            );
            const use = async () => {
              const chosen = list.length ? branch.value.trim() : "";
              await inspect(api, r.full_name, login, chosen);
              if (secret)
                p.app.secretStorage.setSecret("ink-garden-github", secret);
              d.destinations ??= [];
              for (const [repo2, branch2, user] of [
                [d.repo, d.branch, d.user],
                [r.full_name, chosen, login]
              ]) {
                if (repo2 && user === login && !d.destinations.some(
                  (x) => x.repo === repo2 && x.branch === branch2 && x.user === user
                ))
                  d.destinations.push({ repo: repo2, branch: branch2, user });
              }
              Object.assign(d, {
                repo: r.full_name,
                user: login,
                auth: mode,
                branch: chosen,
                receive: false,
                statsExport: false,
                interval: 0
              });
              p.changes = null;
              p.dirty.clear();
              await p.save();
              p.refresh();
              m.close();
            };
            button(branches, t2("Use branch", "Utiliser cette branche"), use, true);
            if (list.length)
              button(
                branches,
                t2(
                  "Create branch from default",
                  "Cr\xE9er une branche depuis la branche par d\xE9faut"
                ),
                async () => {
                  const base = await inspect(
                    api,
                    r.full_name,
                    login,
                    r.default_branch
                  );
                  const next = branch.value.trim();
                  if (!/^[a-zA-Z0-9][a-zA-Z0-9_.\/-]*$/.test(next))
                    throw Error("Invalid branch");
                  await api("repos/" + name2 + "/git/refs", {
                    ref: "refs/heads/" + next,
                    sha: base.head
                  });
                  await load();
                  branches.querySelector("input").value = next;
                }
              );
          }
          button(panel, t2("Load branches", "Charger les branches"), load);
          const name = field(
            panel,
            t2("New private repository", "Nouveau d\xE9p\xF4t priv\xE9"),
            ""
          );
          button(
            panel,
            t2("Create private repository", "Cr\xE9er un d\xE9p\xF4t priv\xE9"),
            async () => {
              if (!validRepo(login + "/" + name.value)) throw Error("Invalid name");
              const r = await api("user/repos", {
                name: name.value,
                private: true,
                auto_init: true
              });
              repo.value = r.full_name;
              await load();
            }
          );
          if (repo.value) await load();
        }
        if (Platform2.isDesktopApp) {
          button(
            controls,
            t2("Use GitHub CLI", "Utiliser GitHub CLI"),
            () => connect("cli")
          );
          button(
            controls,
            t2("Sign in via browser", "Connexion par navigateur"),
            async () => {
              await gh(
                [
                  "auth",
                  "login",
                  "--hostname",
                  "github.com",
                  "--web",
                  "--git-protocol",
                  "https",
                  "--skip-ssh-key"
                ],
                null,
                (s) => {
                  const code = s.match(/\b[A-Z0-9]{4}-[A-Z0-9]{4}\b/);
                  if (code) info.setText("github.com/login/device \xB7 " + code[0]);
                }
              );
              await connect("cli");
            }
          );
        }
        const token = field(
          el,
          t2(
            "GitHub token \xB7 Obsidian Secret Storage",
            "Jeton GitHub \xB7 stockage secret Obsidian"
          ),
          "",
          "password"
        );
        button(
          el,
          t2("Use token", "Utiliser le jeton"),
          () => connect("token", token.value.trim() || void 0)
        );
        if (d.repo)
          button(el, t2("Disconnect", "D\xE9connecter"), async () => {
            Object.assign(d, {
              user: "",
              repo: "",
              interval: 0,
              branch: "",
              receive: false,
              statsExport: false
            });
            delete d.last;
            if (p.app.secretStorage.getSecret("ink-garden-github"))
              p.app.secretStorage.setSecret("ink-garden-github", "");
            p.changes = null;
            await p.save();
            p.refresh();
            m.close();
          });
      });
    }
    var titles2 = () => ({
      calendar: t2("Calendar", "Calendrier"),
      goals: t2("Goals", "Objectifs"),
      chart: t2("Writing trend", "\xC9volution"),
      hours: t2("Writing hours", "Heures d\u2019\xE9criture"),
      vault: t2("Markdown vault", "Coffre Markdown"),
      folders: t2("Folders", "Dossiers"),
      records: t2("Records", "Records"),
      garden: t2("Garden", "Jardin"),
      timer: t2("Pomodoro", "Pomodoro"),
      github: "GitHub"
    });
    function settings(p, el) {
      const d = p.data;
      el.empty();
      el.addClass("ig-modal");
      mountImport(p, el.createDiv(), () => settings(p, el));
      const firstDay = el.createEl("label", {
        cls: "ig-field",
        text: t2("Week starts on", "D\xE9but de semaine")
      });
      picker(
        firstDay,
        [
          [1, t2("Monday", "Lundi")],
          [0, t2("Sunday", "Dimanche")],
          [6, t2("Saturday", "Samedi")]
        ],
        d.weekStart,
        (v) => {
          d.weekStart = Number(v);
          p.save();
          p.refresh();
        }
      );
      picker(
        el,
        [
          ["auto", "Auto"],
          ["en", "English"],
          ["fr", "Fran\xE7ais"]
        ],
        d.lang,
        (v) => {
          d.lang = v;
          language2(v);
          p.save();
          p.refresh();
          settings(p, el);
        }
      );
      const change = (e, k, fn) => e.onchange = () => {
        d[k] = fn(e);
        p.save();
        p.refresh();
      };
      for (const [k, l] of [
        ["goal", t2("Daily", "Jour")],
        ["weekGoal", t2("Weekly", "Semaine")],
        ["monthGoal", t2("Monthly", "Mois")]
      ]) {
        const n = field(el, l, d[k], "number");
        n.min = 1;
        change(n, k, (e) => {
          const value = Math.max(1, Math.floor(+e.value) || 1);
          e.value = String(value);
          return value;
        });
      }
      change(
        field(el, t2("Color", "Couleur"), d.color, "color"),
        "color",
        (e) => e.value
      );
      const th = field(
        el,
        t2("Green levels \xB7 % of goal", "Intensit\xE9 \xB7 % de l\u2019objectif"),
        d.levels.join(",")
      );
      change(th, "levels", (e) => {
        const a = e.value.split(",").map(Number);
        if (a.length === 3 && a.every((n, i) => Number.isFinite(n) && n > (a[i - 1] || 0)))
          return a;
        e.value = d.levels.join(",");
        return d.levels;
      });
      el.createEl("h3", { text: t2("Layout", "Disposition") });
      change(
        field(el, t2("Open on startup", "Ouvrir au d\xE9marrage"), d.home, "checkbox"),
        "home",
        (e) => e.checked
      );
      picker(
        el,
        [
          ["native", "Obsidian"],
          ["github", "GitHub"],
          ["nord", "Nord"],
          ["cat", "Catppuccin"],
          ["amoled", "AMOLED"]
        ],
        d.theme || "native",
        (v) => {
          d.theme = v;
          p.save();
          p.refresh();
        }
      );
      for (const [i, k] of d.order.entries()) {
        const line = el.createDiv("ig-row");
        const check = field(line, titles2()[k], !d.hidden.includes(k), "checkbox");
        check.onchange = () => {
          d.hidden = check.checked ? d.hidden.filter((x) => x !== k) : [...d.hidden, k];
          p.save();
          p.refresh();
        };
        for (const delta of [-1, 1])
          if (d.order[i + delta])
            button(line, delta === 1 ? "\u2193" : "\u2191", () => {
              d.order.splice(i, 1);
              d.order.splice(i + delta, 0, k);
              p.save();
              p.refresh();
              settings(p, el);
            });
      }
      el.createEl("h3", { text: "GitHub" });
      button(el, d.repo || t2("Connect", "Connecter"), () => account2(p));
      for (const entry of d.destinations || []) {
        if (entry.user !== d.user) continue;
        const row = el.createDiv("ig-row");
        button(row, entry.repo + " / " + (entry.branch || "default"), async () => {
          if (p.busy) throw Error(t2("Busy", "Op\xE9ration en cours"));
          await inspect(p.api(), entry.repo, d.user, entry.branch);
          Object.assign(d, {
            repo: entry.repo,
            branch: entry.branch,
            interval: 0,
            receive: false,
            statsExport: false
          });
          p.changes = null;
          p.dirty.clear();
          await p.save();
          p.refresh();
          settings(p, el);
        });
        button(row, t2("Forget", "Oublier"), () => {
          d.destinations = d.destinations.filter((x) => x !== entry);
          p.save();
          settings(p, el);
        });
      }
      const exclude = field(
        el,
        t2(
          "Excluded folders or paths, comma separated",
          "Dossiers ou chemins exclus, s\xE9par\xE9s par des virgules"
        ),
        d.exclude
      );
      const attach = field(
        el,
        t2("Include media and PDFs", "Inclure m\xE9dias et PDF"),
        d.attach,
        "checkbox"
      );
      const autoNew = field(
        el,
        t2(
          "Include new eligible files automatically",
          "Inclure automatiquement les nouveaux fichiers"
        ),
        d.autoNew,
        "checkbox"
      );
      el.createEl("p", {
        text: t2(
          "Backups run while Obsidian is active. Only matching private repositories are allowed. Conflicts are skipped.",
          "Sauvegardes pendant l\u2019utilisation d\u2019Obsidian, uniquement vers le d\xE9p\xF4t priv\xE9 choisi. Conflits ignor\xE9s."
        )
      });
      const schedule = picker(
        el,
        [
          [0, t2("Manual", "Manuel")],
          [15, "15 min"],
          [60, "1 h"],
          [1440, "24 h"]
        ],
        d.interval,
        () => {
        }
      );
      const statsExport = field(
        el,
        t2(
          "Refresh aggregate README and badge in .ink-garden-stats/ on the private backup schedule",
          "Actualiser le README et le badge de statistiques dans .ink-garden-stats/ lors des sauvegardes priv\xE9es"
        ),
        d.statsExport,
        "checkbox"
      );
      const receive = field(
        el,
        t2(
          "Also pull unchanged, closed Markdown notes after a local safety copy",
          "R\xE9cup\xE9rer aussi les notes Markdown ferm\xE9es et inchang\xE9es apr\xE8s copie de s\xE9curit\xE9"
        ),
        d.receive,
        "checkbox"
      );
      button(
        el,
        t2("Apply backup settings", "Appliquer la sauvegarde"),
        async () => {
          const interval = Number(schedule.value), config = identity(d);
          const target = interval ? await inspect(p.api(), d.repo, d.user, d.branch) : null;
          if (interval && (identity(d) !== config || target.visibility !== "private" || !target.head))
            throw Error(
              t2(
                "Choose an initialized private repository.",
                "Choisissez un d\xE9p\xF4t priv\xE9 initialis\xE9."
              )
            );
          Object.assign(d, {
            interval,
            exclude: exclude.value.trim(),
            attach: attach.checked,
            autoNew: autoNew.checked,
            pin: target ? key(target) : "",
            next: Date.now() + interval * 6e4
          });
          d.scope = identity(d);
          d.receive = !!interval && receive.checked;
          d.receiveScope = d.receive ? d.scope : null;
          d.statsExport = !!interval && statsExport.checked;
          d.statsScope = d.statsExport ? d.scope : null;
          await p.save();
          p.refresh();
          new Notice2(t2("Saved", "Enregistr\xE9"));
        },
        true
      );
    }
    var Settings2 = class extends PluginSettingTab {
      constructor(app, p) {
        super(app, p);
        this.p = p;
      }
      display() {
        settings(this.p, this.containerEl);
      }
    };
    module2.exports = { Settings: Settings2, settings, account: account2, titles: titles2 };
  }
});

// src/insights.js
var require_insights = __commonJS({
  "src/insights.js"(exports2, module2) {
    var { day: day2, parse, shift, fmt: fmt2, summarize, records } = require_core();
    var { t: t2, date, button, dialog } = require_ui();
    function aggregate(data, series) {
      const files = /* @__PURE__ */ new Map(), hours = Array(24).fill(0);
      for (const [key] of series) {
        const entry = data.activity[key];
        for (const [path, n] of Object.entries(entry?.files || {}))
          files.set(path, (files.get(path) || 0) + n);
        for (const [h, n] of Object.entries(entry?.hours || {}))
          if (Number.isInteger(+h) && +h >= 0 && +h < 24) hours[h] += n;
      }
      return {
        hours,
        rank: [...files].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      };
    }
    function previousMonth(start, end) {
      const last = new Date(start.getFullYear(), start.getMonth(), 0, 12);
      const first = new Date(last.getFullYear(), last.getMonth(), 1, 12);
      return [
        first,
        shift(end, 1).getDate() === 1 ? last : shift(first, Math.min(end.getDate(), last.getDate()) - 1)
      ];
    }
    function renderStats(p, el, s) {
      const { hours, rank } = aggregate(p.data, s.series);
      const max = Math.max(...hours);
      if (max) {
        const grid = el.createDiv("ig-hour-grid"), info = el.createDiv();
        hours.forEach((n, h) => {
          const text = h + " h \xB7 " + fmt2(n) + t2(" words", " mots");
          const cell = grid.createDiv(
            "ig-cell ig-" + (n ? Math.ceil(4 * n / max) : 0)
          );
          cell.title = text;
          cell.tabIndex = 0;
          cell.ariaLabel = text;
          cell.setText(String(h));
          cell.onfocus = cell.onmouseenter = cell.onclick = () => info.setText(text);
          if (n === max && !info.textContent) info.setText(text);
        });
      } else
        el.createEl("small", {
          text: t2(
            "Hourly totals begin with your next edits.",
            "Les heures seront comptabilis\xE9es d\xE8s les prochaines modifications."
          )
        });
      el.createEl("h4", {
        text: t2(
          "Most edited notes by words added",
          "Notes par nombre de mots ajout\xE9s"
        )
      });
      for (const [path, n] of rank.slice(0, 8)) {
        const row = el.createDiv("ig-row");
        const b = button(row, path, () => {
          const f = p.app.vault.getFileByPath(path);
          if (f) return p.app.workspace.getLeaf("tab").openFile(f);
        });
        b.disabled = !p.app.vault.getFileByPath(path);
        row.createSpan({ text: fmt2(n) });
      }
      if (!rank.length) el.createSpan({ text: "\u2014" });
    }
    function annual(p, year) {
      dialog(p, "Ink Garden \xB7 " + year, (el) => {
        const start = new Date(year, 0, 1, 12), end = new Date(year, 11, 31, 12);
        const s = summarize(p.data, start, end), r = records(Object.fromEntries(s.series), end);
        const { rank } = aggregate(p.data, s.series);
        el.createEl("h2", { text: fmt2(s.total) + t2(" words", " mots") });
        for (const [name, value] of [
          [t2("Active days", "Jours actifs"), s.active],
          [t2("Longest streak", "Meilleure s\xE9rie"), r.longest],
          [t2("Best month", "Meilleur mois"), r.month.join(" \xB7 ")],
          [t2("Best day", "Meilleur jour"), r.best.join(" \xB7 ")],
          [t2("Top note", "Note la plus travaill\xE9e"), rank[0]?.join(" \xB7 ") || "\u2014"]
        ])
          el.createEl("p", { text: name + " \xB7 " + value });
        renderStats(p, el, s);
      });
    }
    function snapshots(p) {
      const files = p.app.vault.getMarkdownFiles();
      const bytes = files.reduce((sum, f) => sum + f.stat.size, 0);
      const key = day2(/* @__PURE__ */ new Date());
      p.data.sizes ??= {};
      p.data.sizes[key] = { count: files.length, bytes };
      return files;
    }
    function vaultPanel(p, el) {
      const points = Object.entries(p.data.sizes || {}).sort(
        ([a], [b]) => a.localeCompare(b)
      );
      const latest = points.at(-1)?.[1];
      if (latest) {
        el.createEl("strong", {
          text: fmt2(latest.count) + t2(" notes", " notes") + " \xB7 " + (latest.bytes / 1048576).toFixed(2) + " MiB"
        });
        const bars = el.createDiv("ig-bars");
        const recent = points.slice(-60), peak = Math.max(1, ...recent.map((x) => x[1].bytes));
        for (const [key, v] of recent) {
          const bar = bars.createDiv();
          bar.style.height = Math.max(2, v.bytes * 100 / peak) + "%";
          bar.title = date(parse(key)) + " \xB7 " + v.count + " notes \xB7 " + (v.bytes / 1048576).toFixed(2) + " MiB";
        }
      }
      button(
        el,
        t2("Estimate reading time", "Estimer le temps de lecture"),
        async () => {
          const files = snapshots(p);
          let count = 0, skipped = 0;
          for (const f of files) {
            if (p.stopped || !el.isConnected) return;
            try {
              count += ((await p.app.vault.cachedRead(f)).match(/[\p{L}\p{N}]+/gu) || []).length;
            } catch {
              skipped++;
            }
          }
          p.data.reading = { count, skipped, date: day2(/* @__PURE__ */ new Date()) };
          await p.save();
          p.refresh();
        }
      );
      const r = p.data.reading;
      if (r)
        el.createEl("p", {
          text: r.date + " \xB7 " + fmt2(r.count) + t2(" words", " mots") + " \u2248 " + fmt2(Math.ceil(r.count / 220)) + " min \xB7 " + r.skipped + t2(" skipped", " ignor\xE9es")
        });
    }
    module2.exports = {
      aggregate,
      previousMonth,
      renderStats,
      annual,
      snapshots,
      vaultPanel
    };
  }
});

// src/explore.js
var require_explore = __commonJS({
  "src/explore.js"(exports2, module2) {
    var { button, dialog, t: t2, picker } = require_ui();
    var { day: day2 } = require_core();
    var { Platform: Platform2, requestUrl } = require("obsidian");
    var { blob } = require_api();
    var { Buffer: Buffer2 } = require_buffer();
    var stop = new Set(
      "pour dans avec cette sans sont elle nous vous cela tout mais plus comme avant apr\xE8s entre depuis alors aussi quel quels quelle quand peut leur m\xEAme sous dont autre tous \xE9taient avoir \xEAtre ainsi tr\xE8s fait encore donc your from into when with that than this then these some they there been have were what will which where about after before only through".split(
        " "
      )
    );
    function terms(text) {
      const count = /* @__PURE__ */ new Map();
      const tokens = text.toLowerCase().replace(/^---\r?\n[\s\S]*?\n---\s*/, "").replace(/\x60{3}[\s\S]*?\x60{3}|https?:\/\/\S+/g, " ").match(/\p{L}[\p{L}\p{N}]{3,}/gu) || [];
      for (const w of tokens)
        if (!stop.has(w)) count.set(w, (count.get(w) || 0) + 1);
      return [...count].sort((a, b) => b[1] - a[1]).slice(0, 40).map((x) => x[0]);
    }
    function similarity(a, b) {
      if (!a.length || !b.length) return 0;
      const set = new Set(a);
      return b.filter((w) => set.has(w)).length / Math.sqrt(a.length * b.length);
    }
    function orphans(files, links) {
      const linked = /* @__PURE__ */ new Set();
      for (const [a, edges] of Object.entries(links || {}))
        for (const b of Object.keys(edges))
          if (a !== b && a.endsWith(".md") && b.endsWith(".md")) {
            linked.add(a);
            linked.add(b);
          }
      return files.filter((f) => !linked.has(f.path));
    }
    function daily(files, now = /* @__PURE__ */ new Date()) {
      const old = files.filter((f) => f.stat.mtime < +now - 30 * 864e5).sort((a, b) => a.path.localeCompare(b.path));
      return old[Number(day2(now).replaceAll("-", "")) % old.length];
    }
    function link(p, el, file, label = file.path) {
      const b = button(
        el,
        label,
        () => p.app.workspace.getLeaf("tab").openFile(file)
      );
      b.addClass("ig-note-link");
    }
    function explore(p, file) {
      dialog(p, t2("Explore notes", "Explorer les notes"), (el) => {
        const v = p.app.vault, files = v.getMarkdownFiles(), links = p.app.metadataCache.resolvedLinks;
        const today = daily(files);
        if (today) {
          el.createEl("h4", {
            text: t2("Rediscover today", "\xC0 relire aujourd\u2019hui")
          });
          link(p, el, today);
        }
        if (!files.length) return;
        const choices = files.slice().sort((a, b) => a.path.localeCompare(b.path));
        const select = picker(
          el,
          choices.map((f) => [f.path, f.path]),
          file?.path || choices[0].path,
          () => out.empty()
        );
        const controls = el.createDiv("ig-row"), out = el.createDiv();
        const active = () => v.getFileByPath(select.value);
        button(controls, t2("Orphans", "Orphelines"), () => {
          out.empty();
          const isolated = orphans(files, links);
          out.createEl("p", {
            text: String(isolated.length) + t2(
              " without incoming or outgoing note links",
              " sans lien entrant ou sortant vers une note"
            )
          });
          for (const f of isolated) link(p, out, f);
        });
        button(
          controls,
          t2("Find links and duplicates", "Liens et doublons"),
          async () => {
            const focus = active();
            if (!focus) return;
            controls.inert = true;
            try {
              out.empty();
              const status = out.createEl("p", {
                text: t2("Analyzing locally\u2026", "Analyse locale\u2026")
              });
              const vocab = terms(await v.cachedRead(focus)), matches = [], groups = /* @__PURE__ */ new Map();
              let missing = 0;
              for (const [i, f] of files.entries()) {
                if (!out.isConnected || p.stopped) return;
                if (i % 30 === 0) {
                  status.setText(i + " / " + files.length);
                  await new Promise((r) => setTimeout(r, 0));
                }
                try {
                  const text = (await v.cachedRead(f)).trim().replace(/\r\n/g, "\n");
                  if (!text) continue;
                  const hash = blob(Buffer2.from(text));
                  if (!groups.has(hash)) groups.set(hash, []);
                  groups.get(hash).push(f);
                  if (f.path !== focus.path) {
                    const score = similarity(vocab, terms(text));
                    if (score >= 0.15) matches.push({ f, score });
                  }
                } catch {
                  missing++;
                }
              }
              if (active()?.path !== focus.path) return;
              status.setText(
                t2("Suggested tags", "\xC9tiquettes propos\xE9es") + " \xB7 " + vocab.slice(0, 6).map((w) => "#" + w).join(" ")
              );
              if (missing)
                out.createDiv({ text: missing + t2(" skipped", " ignor\xE9es") });
              out.createEl("h4", {
                text: t2(
                  "Related notes \xB7 + suggests a new link",
                  "Notes proches \xB7 + indique un lien possible"
                )
              });
              const sorted = matches.sort((a, b) => b.score - a.score).slice(0, 15);
              if (!sorted.length) out.createSpan({ text: "\u2014" });
              for (const { f, score } of sorted)
                link(
                  p,
                  out,
                  f,
                  (links?.[focus.path]?.[f.path] ? "" : " + ") + Math.round(score * 100) + "% \xB7 " + f.path
                );
              const dup = [...groups.values()].filter((g) => g.length > 1);
              out.createEl("h4", {
                text: t2("Duplicate groups", "Groupes de doublons") + " \xB7 " + dup.length
              });
              for (const group of dup) {
                const line = out.createDiv("ig-row");
                for (const f of group) link(p, line, f);
              }
            } finally {
              controls.inert = false;
            }
          }
        );
        if (Platform2.isDesktopApp)
          button(controls, "Ollama", async () => {
            const base = "http://127.0.0.1:11434/api/";
            const models = (await requestUrl(base + "tags")).json.models.filter(
              (x) => !x.remote_host && !x.remote_model && !/cloud/i.test(x.name)
            );
            out.empty();
            if (!models.length) {
              out.setText(t2("No local model", "Aucun mod\xE8le local"));
              return;
            }
            const model = picker(
              out,
              models.map((x) => [x.name, x.name]),
              models[0].name,
              () => {
              }
            );
            const words = terms(await v.cachedRead(active())).slice(0, 18).join(", ");
            out.createEl("p", {
              text: t2(
                "Only these keywords will go to local Ollama.",
                "Seuls ces mots-cl\xE9s seront transmis \xE0 Ollama local."
              )
            });
            out.createDiv({ text: words });
            const result = out.createEl("p");
            button(
              out,
              t2("Suggest tags locally", "Sugg\xE9rer des tags en local"),
              async () => {
                if (!words) return;
                const body = JSON.stringify({
                  model: model.value,
                  stream: false,
                  prompt: t2(
                    "Suggest five concise tags for these terms: ",
                    "Propose cinq tags concis pour ces termes : "
                  ) + words,
                  options: { num_predict: 120 }
                });
                result.setText(
                  (await requestUrl({
                    url: base + "generate",
                    method: "POST",
                    contentType: "application/json",
                    body
                  })).json.response
                );
              }
            );
          });
      });
    }
    module2.exports = { explore, terms, similarity, orphans, daily };
  }
});

// src/garden.js
var require_garden = __commonJS({
  "src/garden.js"(exports2, module2) {
    var { day: day2, fmt: fmt2, periodBounds, summarize, records, parse } = require_core();
    var { button, picker, field, t: t2 } = require_ui();
    var { Notice: Notice2 } = require("obsidian");
    function progress(d, now = /* @__PURE__ */ new Date()) {
      const today = d.days[day2(now)] || 0;
      const week = summarize(
        d,
        periodBounds(now, "week", null, d.weekStart)[0],
        now
      ).total;
      const r = records(d.days, now);
      const weeks = /* @__PURE__ */ new Map();
      let xp = r.sum;
      for (const [k, n] of Object.entries(d.days)) {
        if (k > day2(now)) continue;
        if (n >= d.goal) xp += 100;
        const start = day2(periodBounds(parse(k), "week", null, d.weekStart)[0]);
        weeks.set(start, (weeks.get(start) || 0) + n);
      }
      for (const total of weeks.values()) if (total >= d.weekGoal) xp += 500;
      return {
        today,
        week,
        xp,
        level: 1 + Math.floor(xp / 1e3),
        rare: r.longest >= 7 || r.sum >= 5e3
      };
    }
    function plants(d, files) {
      const counts = /* @__PURE__ */ new Map();
      for (const detail of Object.values(d.activity))
        for (const [path, n] of Object.entries(detail.files))
          counts.set(path, (counts.get(path) || 0) + n);
      return files.map((f) => ({
        file: f,
        folder: f.parent?.path || "/",
        count: counts.get(f.path) || 0
      })).sort(
        (a, b) => b.count - a.count || a.file.path.localeCompare(b.file.path)
      );
    }
    function garden(p, el, view) {
      const d = p.data, now = /* @__PURE__ */ new Date(), r = progress(d, now);
      const panel = el.createDiv("ig-forest");
      panel.createEl("strong", {
        text: t2("Level ", "Niveau ") + r.level + " \xB7 " + fmt2(r.xp) + " XP"
      });
      for (const [name, n, max] of [
        [t2("Day", "Jour"), r.today, d.goal],
        [t2("Week", "Semaine"), r.week, d.weekGoal]
      ])
        panel.createDiv({
          text: (n >= max ? "\u2713 " : "\u25CB ") + name + " \xB7 " + fmt2(n) + " / " + fmt2(max)
        });
      const season = Math.floor((now.getMonth() + 1) % 12 / 3);
      const all = plants(d, p.app.vault.getMarkdownFiles()), folders = [...new Set(all.map((x) => x.folder))].sort();
      if (!all.length) return;
      const controls = panel.createDiv("ig-row");
      if (!folders.includes(view.plot)) view.plot = "";
      picker(
        controls,
        [
          ["", t2("All plots", "Toutes les parcelles")],
          ...folders.map((x) => [x, x])
        ],
        view.plot || "",
        (v) => {
          view.plot = v;
          view.page = 0;
          view.draw();
        }
      );
      const rows = all.filter((x) => !view.plot || x.folder === view.plot);
      const last = Math.max(0, Math.ceil(rows.length / 16) - 1), page = Math.min(view.page || 0, last);
      button(controls, "\u2039", () => {
        view.page = page - 1;
        view.draw();
      }).disabled = !page;
      controls.createSpan({ text: page + 1 + " / " + (last + 1) });
      button(controls, "\u203A", () => {
        view.page = page + 1;
        view.draw();
      }).disabled = page === last;
      const scene = panel.createDiv("ig-scene ig-season-" + season);
      const info = panel.createDiv({
        text: t2(
          "Select a plant to open its note.",
          "Choisis une plante pour ouvrir sa note."
        )
      });
      if (r.today > 0) scene.addClass("ig-rain");
      rows.slice(page * 16, page * 16 + 16).forEach(({ file, count }, i) => {
        const x = i % 4, y = Math.floor(i / 4);
        const tile = button(
          scene,
          count >= 2e3 && r.rare ? "\u{1F338}" : count >= 500 ? ["\u{1F332}", "\u{1F333}", "\u{1F334}", "\u{1F341}"][season] : count >= 100 ? "\u{1F33F}" : "\u{1F331}",
          () => p.app.workspace.getLeaf("tab").openFile(file)
        );
        tile.style.left = 50 + (x - y) * 11 + "%";
        tile.style.top = 17 + (x + y) * 10 + "%";
        tile.style.zIndex = String(1 + x + y);
        tile.style.fontSize = 17 + Math.min(16, Math.sqrt(count) / 2) + "px";
        tile.title = file.path + " \xB7 " + fmt2(count) + t2(" words", " mots");
        tile.ariaLabel = tile.title;
        tile.onfocus = tile.onmouseenter = () => info.setText(tile.title);
      });
      const rewards = [
        ["\u{1FAA8}", 1],
        ["\u{1F344}", 2],
        ["\u26F2", 4],
        ["\u{1FAB4}", 6],
        ["\u{1F3E1}", 10],
        ["\u{1F98B}", 15]
      ].filter(([icon, level]) => r.level >= level || icon === "\u{1F98B}" && r.rare).map(([icon]) => icon);
      const decoration = rewards.includes(d.decoration) ? d.decoration : rewards.at(-1);
      scene.createSpan({ text: decoration, cls: "ig-butterfly" });
      const collection = panel.createDiv("ig-row");
      collection.createSpan({
        text: t2("Decorations", "D\xE9corations") + " \xB7 " + rewards.length + "/6"
      });
      for (const item of rewards)
        button(
          collection,
          item,
          () => {
            d.decoration = item;
            p.save();
            view.draw();
          },
          decoration === item
        );
      if (r.today >= d.goal && r.week >= d.weekGoal)
        panel.createEl("small", {
          text: t2("\u{1F3C6} Double harvest", "\u{1F3C6} Double r\xE9colte")
        });
    }
    function timer(p, el) {
      const row = el.createDiv("ig-row"), clock = row.createEl("strong");
      const update = () => {
        const seconds = Math.ceil(
          Math.max(
            0,
            p.timerEnds ? p.timerEnds - Date.now() : p.remaining ?? 15e5
          ) / 1e3
        );
        clock.setText(
          (p.breakTime ? t2("Break", "Pause") : t2("Focus", "Concentration")) + " \xB7 " + Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0")
        );
      };
      update();
      const control = button(
        row,
        p.timerEnds ? t2("Pause", "Suspendre") : t2("Start", "D\xE9marrer"),
        () => {
          if (p.timerEnds) {
            p.remaining = Math.max(0, p.timerEnds - Date.now());
            p.timerEnds = null;
          } else p.timerEnds = Date.now() + (p.remaining ?? 15e5);
          p.refresh();
        }
      );
      button(row, t2("Reset", "R\xE9initialiser"), () => {
        p.timerEnds = null;
        p.breakTime = false;
        p.remaining = 15e5;
        p.refresh();
      });
      return update;
    }
    function tick(p) {
      if (!p.timerEnds) return;
      if (p.timerEnds <= Date.now()) {
        p.timerEnds = null;
        p.breakTime = !p.breakTime;
        p.remaining = p.breakTime ? 3e5 : 15e5;
        new Notice2(
          p.breakTime ? t2(
            "Focus complete. Take five minutes.",
            "S\xE9ance termin\xE9e. Pause de cinq minutes."
          ) : t2("Break complete.", "Pause termin\xE9e.")
        );
        p.refresh();
      } else
        for (const leaf of p.app.workspace.getLeavesOfType("ink-garden-calendar"))
          leaf.view.updateClock?.();
    }
    function embed(p, source, el) {
      const key = source.trim(), period = ["today", "month", "week"].includes(key) ? key : "week";
      const now = /* @__PURE__ */ new Date(), s = summarize(
        p.data,
        periodBounds(now, period, null, p.data.weekStart)[0],
        now
      );
      el.createEl("strong", {
        text: "\u{1F331} Ink Garden \xB7 " + fmt2(s.total) + t2(" words", " mots")
      });
      const line = el.createDiv("ig-row");
      for (const [date, n] of s.series) {
        const dot = line.createDiv("ig-cell");
        dot.style.width = "14px";
        dot.style.backgroundColor = p.data.color;
        dot.style.opacity = String(Math.max(0.12, Math.min(1, n / p.data.goal)));
        dot.title = date + " \xB7 " + n;
      }
      button(el, t2("Open", "Ouvrir"), () => p.show());
    }
    module2.exports = { garden, timer, tick, embed, plants, progress };
  }
});

// src/dashboard.js
var require_dashboard = __commonJS({
  "src/dashboard.js"(exports2, module2) {
    var { ItemView, setIcon, Notice: Notice2 } = require("obsidian");
    var {
      day: day2,
      parse,
      periodBounds,
      fmt: fmt2,
      summarize,
      records,
      shift
    } = require_core();
    var { button, dialog, t: t2, date, picker, field } = require_ui();
    var { account: account2, settings, titles: titles2 } = require_settings();
    var { scan } = require_sync();
    var {
      renderStats,
      annual,
      vaultPanel,
      previousMonth
    } = require_insights();
    function detail(p, k) {
      dialog(p, date(parse(k)), (el) => {
        const r = p.data.activity[k], n = p.data.days[k] || 0;
        el.createEl("strong", { text: fmt2(n) + t2(" words", " mots") });
        const files = Object.entries(r?.files || {}).sort((a, b) => b[1] - a[1]);
        if (n > files.reduce((s, x) => s + x[1], 0))
          el.createEl("p", {
            text: t2(
              "Some earlier words have no note details.",
              "Certaines anciennes donn\xE9es n\u2019ont pas de d\xE9tail par note."
            )
          });
        for (const [path, count] of files) {
          const line = el.createDiv("ig-row");
          button(line, path, async () => {
            const f = p.app.vault.getFileByPath(path);
            if (!f)
              throw Error(t2("Note moved or deleted", "Note d\xE9plac\xE9e ou supprim\xE9e"));
            await p.app.workspace.getLeaf("tab").openFile(f);
          });
          line.createSpan({ text: fmt2(count) });
          if (p.data.repo)
            button(line, t2("History", "Historique"), () => p.history(path));
        }
        for (const s of r?.sessions || []) {
          const time = (x) => new Date(x).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit"
          });
          el.createEl("p", {
            text: time(s.start) + " \u2013 " + time(s.end) + " \xB7 " + fmt2(s.words) + t2(" words", " mots")
          });
        }
      });
    }
    function meter(el, label, n, max) {
      const row = el.createDiv("ig-row");
      row.createSpan({ text: label, cls: "ig-desc" });
      row.createSpan({ text: fmt2(n) + " / " + fmt2(max) });
      const bar = el.createDiv("ig-meter");
      bar.createDiv().style.width = Math.min(100, n / max * 100) + "%";
    }
    var Dashboard2 = class extends ItemView {
      constructor(leaf, p, mini = false) {
        super(leaf);
        this.p = p;
        this.mini = mini;
        this.period = mini ? "week" : "month";
      }
      getViewType() {
        return this.mini ? "ink-garden-sidebar" : "ink-garden-calendar";
      }
      getDisplayText() {
        return "Ink Garden";
      }
      getIcon() {
        return "sprout";
      }
      async onOpen() {
        this.draw();
      }
      draw() {
        const p = this.p, d = p.data, today = shift(/* @__PURE__ */ new Date(), 0), now = day2(today), root = this.contentEl;
        const old = root.scrollTop;
        root.empty();
        root.addClass("ig-root");
        const box = root.createDiv(this.mini ? "ig-box ig-mini" : "ig-box");
        box.style.setProperty("--ink", d.color);
        box.addClass("ig-theme-" + (d.theme || "native"));
        const head = box.createDiv("ig-row");
        setIcon(head.createSpan("ig-icon"), "sprout");
        head.createEl("h2", { text: "Ink Garden" });
        if (this.mini) {
          button(head, "\u2197", () => p.show());
          meter(box, t2("Today", "Aujourd\u2019hui"), d.days[now] || 0, d.goal);
        } else {
          const options = [
            ["today", t2("Today", "Aujourd\u2019hui")],
            ["week", t2("This week", "Cette semaine")],
            ["month", t2("This month", "Ce mois-ci")],
            ["3", t2("3 months", "3 mois")],
            ["6", t2("6 months", "6 mois")],
            ["rolling", t2("12 months", "12 mois")],
            ["custom", t2("Custom dates", "Dates libres")]
          ];
          for (const y of [
            .../* @__PURE__ */ new Set([
              now.slice(0, 4),
              ...Object.keys(d.days).map((k) => k.slice(0, 4))
            ])
          ].sort().reverse())
            options.push([y, y]);
          if (this.anchor) options.push(["past", t2("Earlier", "Historique")]);
          picker(head, options, this.anchor ? "past" : this.period, (v) => {
            this.anchor = null;
            this.period = v;
            this.draw();
          });
          button(
            head,
            "\u2699",
            () => dialog(p, t2("Preferences", "Pr\xE9f\xE9rences"), (el) => settings(p, el))
          ).ariaLabel = t2("Preferences", "Pr\xE9f\xE9rences");
        }
        if (!d.welcome && !this.mini) {
          const intro = box.createDiv("ig-panel");
          intro.createEl("p", {
            text: t2(
              "Write in a Markdown note, then select a day to see your notes and sessions. Set goals with \u2699. GitHub backups start in manual mode.",
              "\xC9crivez dans une note Markdown puis choisissez un jour pour consulter vos notes et s\xE9ances. R\xE9glez vos objectifs avec \u2699. Sauvegardes manuelles par d\xE9faut."
            )
          });
          button(intro, t2("Got it", "Compris"), () => {
            d.welcome = true;
            p.save();
            this.draw();
          });
        }
        const short = ["month", "week", "today"].includes(this.period);
        let [start, end] = this.period === "custom" ? [parse(this.from || day2(shift(today, -29))), parse(this.to || now)] : periodBounds(today, this.period, this.anchor, d.weekStart);
        if (this.period === "custom") {
          const bar = box.createDiv("ig-row");
          const a = field(bar, t2("From", "Du"), day2(start), "date"), b = field(bar, t2("To", "Au"), day2(end), "date");
          a.max = b.max = now;
          button(bar, t2("Apply", "Appliquer"), () => {
            if (!a.value || !b.value || a.value > b.value || b.value > now || parse(b.value) > shift(parse(a.value), 3660))
              throw Error(
                t2("Choose up to ten years.", "Choisissez dix ans maximum.")
              );
            this.from = a.value;
            this.to = b.value;
            this.draw();
          });
        }
        const s = summarize(d, start, end > today ? today : end), rec = records(d.days, today);
        if (short && !this.mini) {
          const bar = box.createDiv("ig-row ig-nav");
          const move = (delta) => {
            const x = shift(delta < 0 ? start : end, delta);
            this.anchor = x >= periodBounds(today, this.period, null, d.weekStart)[0] ? null : x;
            this.draw();
          };
          button(bar, "\u2039", () => move(-1));
          bar.createEl("strong", {
            text: this.period === "month" ? date(start, { month: "long", year: "numeric" }) : this.period === "today" ? date(start) : date(start) + " \u2013 " + date(end)
          });
          button(bar, "\u203A", () => move(1)).disabled = end >= today;
        }
        if (!this.mini) {
          const stats = box.createDiv("ig-stats");
          for (const [title, value] of [
            [t2("Words", "Mots"), s.total],
            [t2("Writing days", "Jours actifs"), s.active],
            [t2("Sessions", "S\xE9ances"), s.sessions],
            [t2("Active minutes", "Minutes actives"), Math.round(s.ms / 6e4)]
          ]) {
            const c = stats.createDiv();
            c.createEl("strong", { text: fmt2(value) });
            c.createSpan({ text: title });
          }
        }
        const panels = box.createDiv("ig-panels");
        for (const id of this.mini ? ["calendar", "github"] : d.order.filter((x) => !d.hidden.includes(x))) {
          const el = panels.createDiv("ig-panel ig-" + id);
          if (!this.mini) {
            const grip = el.createSpan({ text: "\u283F", cls: "ig-grip" });
            grip.title = t2("Drag panel", "D\xE9placer le panneau");
            grip.draggable = true;
            grip.ondragstart = (e) => e.dataTransfer.setData("application/x-ink-panel", id);
            el.ondragover = (e) => {
              if (Array.from(e.dataTransfer.types).includes("application/x-ink-panel"))
                e.preventDefault();
            };
            el.ondrop = (e) => {
              const from = e.dataTransfer.getData("application/x-ink-panel");
              if (!d.order.includes(from) || from === id) return;
              e.preventDefault();
              const i = d.order.indexOf(id);
              d.order.splice(d.order.indexOf(from), 1);
              d.order.splice(i, 0, from);
              p.save();
              this.draw();
            };
          }
          if (id !== "calendar") el.createEl("h3", { text: titles2()[id] });
          if (id === "calendar") {
            const wrap = el.createDiv("ig-scroll"), grid = wrap.createDiv(short ? "ig-month" : "ig-grid");
            if (this.period === "today") grid.addClass("ig-single");
            else if (short)
              for (let i = 0; i < 7; i++)
                grid.createSpan({
                  text: date(
                    shift(start, -((start.getDay() + 7 - d.weekStart) % 7) + i),
                    {
                      weekday: "short"
                    }
                  )
                });
            const footer = el.createDiv("ig-row"), caption = footer.createSpan({
              text: t2("Select a day", "Choisir un jour")
            }), legend = footer.createDiv("ig-legend");
            for (let i = 0; i < 5; i++) legend.createDiv("ig-cell ig-" + i);
            let last = -3;
            for (let x = start, i = (start.getDay() + 7 - d.weekStart) % 7; x <= end; x = shift(x, 1), i++) {
              const k = day2(x), n = d.days[k] || 0, col = Math.floor(i / 7) + 1;
              if (!short && (x.getDate() === 1 || +x === +start) && col - last >= 4) {
                const month = grid.createSpan({
                  text: date(x, { month: "short" })
                });
                month.style.gridColumn = String(col);
                month.style.gridRow = "1";
                last = col;
              }
              const level = n ? 1 + d.levels.filter((v) => n * 100 >= d.goal * v).length : 0;
              const cell = grid.createDiv("ig-cell ig-" + level);
              cell.style.gridColumn = String(
                short ? this.period === "today" ? 1 : i % 7 + 1 : col
              );
              if (!short) cell.style.gridRow = String(i % 7 + 2);
              else cell.setText(String(x.getDate()));
              if (x > today) {
                cell.addClass("ig-future");
                continue;
              }
              if (k === now) cell.addClass("ig-today");
              if (short && level >= 3) {
                const rgb = d.color.slice(1).match(/../g).map((x2) => parseInt(x2, 16));
                cell.style.color = rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114 > 145 ? "#101710" : "#fff";
              }
              cell.title = date(x) + " \xB7 " + fmt2(n) + t2(" words", " mots");
              cell.setAttribute("role", "button");
              cell.ariaLabel = cell.title;
              cell.tabIndex = 0;
              cell.onfocus = cell.onmouseenter = () => caption.setText(cell.title);
              cell.onclick = () => detail(p, k);
              cell.onkeydown = (e) => {
                if (["Enter", " "].includes(e.key)) {
                  e.preventDefault();
                  cell.click();
                }
              };
            }
            wrap.scrollLeft = wrap.scrollWidth;
          }
          if (id === "goals") {
            for (const [period, name, max] of [
              ["today", t2("Today", "Aujourd\u2019hui"), d.goal],
              ["week", t2("This week", "Cette semaine"), d.weekGoal],
              ["month", t2("This month", "Ce mois-ci"), d.monthGoal]
            ])
              meter(
                el,
                name,
                summarize(
                  d,
                  periodBounds(today, period, null, d.weekStart)[0],
                  today
                ).total,
                max
              );
          }
          if (id === "chart") {
            const chunk = Math.ceil(s.series.length / 48) || 1, buckets = [];
            for (let i = 0; i < s.series.length; i += chunk) {
              const rows = s.series.slice(i, i + chunk);
              buckets.push([
                rows[0][0],
                rows.at(-1)[0],
                rows.reduce((z, r) => z + r[1], 0)
              ]);
            }
            const max = Math.max(1, ...buckets.map((x) => x[2]));
            const chart = el.createDiv("ig-bars"), caption = el.createDiv({ text: date(start) + " \u2013 " + date(end) });
            for (const [a, b, n] of buckets) {
              const bar = chart.createDiv();
              bar.style.height = Math.max(3, 100 * n / max) + "%";
              bar.title = a + (a === b ? "" : " \u2192 " + b) + " \xB7 " + fmt2(n);
              bar.onmouseenter = () => caption.setText(bar.title);
              bar.onclick = () => {
                if (a === b) return detail(p, a);
                this.period = "custom";
                this.from = a;
                this.to = b;
                this.anchor = null;
                this.draw();
              };
            }
            const range = this.period === "month" ? previousMonth(start, end > today ? today : end) : [shift(start, -s.series.length), shift(start, -1)];
            const prev = summarize(d, ...range).total;
            el.createEl("small", {
              text: date(range[0]) + " \u2013 " + date(range[1]) + " \xB7 " + fmt2(prev) + " (" + (s.total >= prev ? "+" : "") + fmt2(s.total - prev) + ")"
            });
          }
          if (id === "hours") renderStats(p, el, s);
          if (id === "vault") vaultPanel(p, el);
          if (id === "vault")
            button(
              el,
              t2("Explore notes", "Explorer les notes"),
              () => require_explore().explore(p)
            );
          if (id === "folders") {
            for (const [name, n] of s.folders) meter(el, name, n, s.total);
            if (s.unknown)
              meter(el, t2("Unattributed", "Non attribu\xE9s"), s.unknown, s.total);
            if (!s.total) el.createSpan({ text: "\u2014" });
          }
          if (id === "records") {
            button(
              el,
              t2("Year in review", "Bilan annuel") + " \xB7 " + start.getFullYear(),
              () => annual(p, start.getFullYear())
            );
            for (const [l, v] of [
              [t2("Current streak", "S\xE9rie actuelle"), rec.streak],
              [t2("Longest streak", "Meilleure s\xE9rie"), rec.longest],
              [rec.best[0] || t2("Best day", "Meilleur jour"), fmt2(rec.best[1])],
              [rec.month[0] || t2("Best month", "Meilleur mois"), fmt2(rec.month[1])]
            ]) {
              const row = el.createDiv("ig-row");
              row.createSpan({ text: l, cls: "ig-desc" });
              row.createEl("strong", { text: String(v) });
            }
          }
          if (id === "garden") {
            require_garden().garden(p, el, this);
            const plants = el.createDiv("ig-plants");
            const milestones = [
              [1, "\u{1F331}"],
              [100, "\u{1F33F}"],
              [500, "\u{1F337}"],
              [1e3, "\u{1F33B}"],
              [5e3, "\u{1F333}"],
              [1e4, "\u{1F332}"],
              [25e3, "\u{1F338}"],
              [5e4, "\u{1F34E}"],
              [1e5, "\u{1F334}"]
            ];
            for (const [threshold, icon] of milestones) {
              const plant = plants.createSpan({ text: icon });
              plant.title = fmt2(threshold) + t2(" words", " mots");
              if (rec.sum < threshold) plant.addClass("ig-locked");
            }
            meter(
              el,
              t2("Lifetime words", "Mots cumul\xE9s"),
              rec.sum,
              milestones.find((x) => x[0] > rec.sum)?.[0] || rec.sum
            );
            if (rec.longest >= 7)
              el.createSpan({
                text: t2("\u{1F3C5} Seven-day streak", "\u{1F3C5} S\xE9rie de sept jours")
              });
          }
          if (id === "timer") this.updateClock = require_garden().timer(p, el);
          if (id === "github") {
            button(
              el,
              t2("Generate README & badge", "G\xE9n\xE9rer le README et le badge"),
              () => require_report().preview(p)
            );
            const line = el.createDiv("ig-row");
            if (d.repo) {
              line.createSpan({
                text: d.repo + " / " + (d.branch || "default") + " \xB7 " + p.statusText(),
                cls: "ig-desc"
              });
              button(line, t2("Check", "V\xE9rifier"), () => p.lock(() => scan(p)));
              button(line, t2("Pull", "R\xE9cup\xE9rer"), () => p.review(null, true));
              button(
                line,
                t2("Timeline", "Chronologie"),
                () => require_timeline().timeline(p)
              );
              button(
                line,
                t2("Review & push", "V\xE9rifier et envoyer"),
                () => p.review(),
                true
              );
            }
            button(
              line,
              d.repo ? t2("Manage", "G\xE9rer") : t2("Connect", "Connecter"),
              () => account2(p)
            );
            if (d.last?.repo === d.repo && d.last)
              el.createEl("a", {
                text: t2("Last push", "Dernier envoi") + " \xB7 " + new Date(d.last.time).toLocaleString(),
                href: d.last.url,
                cls: "external-link"
              });
          }
        }
        root.scrollTop = old;
      }
    };
    module2.exports = Dashboard2;
  }
});

// src/index.js
var { Plugin, Notice, Platform, editorInfoField } = require("obsidian");
var { EditorView } = require("@codemirror/view");
var { day, fmt, added, logEdit } = require_core();
var { client } = require_api();
var Dashboard = require_dashboard();
var { account, Settings, titles } = require_settings();
var { auto, review, history } = require_sync();
var { language, t } = require_ui();
var TYPE = "ink-garden-calendar";
var SIDE = "ink-garden-sidebar";
module.exports = class Garden extends Plugin {
  async onload() {
    this.data = Object.assign(
      {
        days: {},
        user: "",
        repo: "",
        goal: 500,
        weekStart: 1,
        weekGoal: 2500,
        monthGoal: 1e4,
        activity: {},
        lang: "auto",
        color: "#25b76e",
        levels: [25, 50, 100],
        order: Object.keys(titles()),
        hidden: [],
        bases: {},
        interval: 0,
        branch: "",
        auth: Platform.isDesktopApp ? "cli" : "token",
        exclude: "",
        attach: false
      },
      await this.loadData()
    );
    language(this.data.lang);
    for (const id of Object.keys(titles()))
      if (!this.data.order.includes(id)) this.data.order.push(id);
    this.pending = Promise.resolve();
    this.dirty = /* @__PURE__ */ new Set();
    this.changes = null;
    this.stopped = false;
    this.registerView(TYPE, (leaf) => new Dashboard(leaf, this));
    this.registerView(SIDE, (leaf) => new Dashboard(leaf, this, true));
    this.addRibbonIcon("sprout", "Ink Garden", () => this.show());
    for (const [id, name, callback] of [
      ["open", t("Writing calendar", "Calendrier"), () => this.show()],
      [
        "explore",
        t("Explore notes", "Explorer les notes"),
        () => require_explore().explore(
          this,
          this.app.workspace.getActiveFile()
        )
      ],
      ["sidebar", t("Sidebar widget", "Widget lat\xE9ral"), () => this.show(true)],
      ["github", t("Manage GitHub", "G\xE9rer GitHub"), () => account(this)],
      [
        "push",
        t("Review and push", "V\xE9rifier et envoyer"),
        () => this.review()
      ],
      [
        "pull",
        t("Pull from GitHub", "R\xE9cup\xE9rer depuis GitHub"),
        () => this.review(null, true)
      ]
    ])
      this.addCommand({ id, name, callback });
    this.addCommand({
      id: "push-note",
      name: t("Push current note", "Envoyer la note"),
      editorCallback: (_, view) => this.review(view.file)
    });
    this.addCommand({
      id: "history",
      name: t("Note history", "Historique de la note"),
      editorCallback: (_, view) => this.history(view.file.path)
    });
    this.addSettingTab(new Settings(this.app, this));
    const { tick, embed } = require_garden();
    this.registerMarkdownCodeBlockProcessor(
      "ink-garden",
      (s, el) => embed(this, s, el)
    );
    this.registerInterval(window.setInterval(() => tick(this), 1e3));
    if (Platform.isDesktopApp) {
      this.status = this.addStatusBarItem();
      this.status.addClass("mod-clickable");
      this.status.onclick = () => this.show();
    }
    this.refresh();
    this.registerInterval(
      window.setInterval(() => {
        if (this.today !== day(/* @__PURE__ */ new Date())) this.refresh();
        const d = this.data;
        if (!this.busy && d.interval && d.repo && Date.now() >= (d.next || 0)) {
          d.next = Date.now() + d.interval * 6e4;
          this.save();
          this.lock(() => auto(this)).catch(
            (e) => new Notice("Ink Garden \xB7 " + e.message)
          );
        }
      }, 3e4)
    );
    this.registerEditorExtension(
      EditorView.updateListener.of((u) => {
        const file = u.state.field(editorInfoField, false)?.file;
        if (!u.docChanged || file?.extension !== "md") return;
        const n = u.transactions.reduce((a, tr) => a + added(tr), 0);
        if (n) logEdit(this.data, file.path, n);
        this.dirty.add(file.path);
        this.updateStatus();
        if (!this.timer)
          this.timer = setTimeout(() => {
            this.timer = null;
            this.save();
            this.refresh();
          }, 1200);
      })
    );
    this.app.workspace.onLayoutReady(() => {
      if (this.stopped) return;
      if (this.data.home) this.show();
      const measure = () => {
        if (!this.stopped) {
          require_insights().snapshots(this);
          this.save();
          this.refresh();
        }
      };
      measure();
      this.registerInterval(
        window.setInterval(() => {
          if (!this.data.sizes?.[day(/* @__PURE__ */ new Date())]) measure();
        }, 6e4)
      );
      for (const event of ["create", "modify", "rename", "delete"])
        this.registerEvent(
          this.app.vault.on(event, (f) => {
            if (f.extension) {
              this.dirty.add(f.path);
              this.updateStatus();
            }
          })
        );
    });
  }
  onunload() {
    this.stopped = true;
    if (this.timer) {
      clearTimeout(this.timer);
      this.save();
    }
  }
  api() {
    return client(this.app, this.data.auth);
  }
  async lock(fn) {
    if (this.busy)
      throw Error(t("Operation in progress", "Op\xE9ration en cours"));
    this.busy = true;
    try {
      return await fn();
    } finally {
      this.busy = false;
    }
  }
  statusText() {
    const pending = this.dirty.size ? this.dirty.size + t(" changed", " modifi\xE9s") : this.changes === null ? t("Check status", "V\xE9rifier") : this.changes + t(" unpushed", " \xE0 envoyer");
    return pending + " \xB7 " + (this.data.interval ? this.data.interval + " min" : t("Manual", "Manuel"));
  }
  updateStatus() {
    this.status?.setText(
      "\u{1F331} " + fmt(this.data.days[day(/* @__PURE__ */ new Date())] || 0) + (this.data.repo ? " \xB7 " + this.statusText() : "")
    );
  }
  refresh() {
    this.today = day(/* @__PURE__ */ new Date());
    this.updateStatus();
    for (const type of [TYPE, SIDE])
      this.app.workspace.getLeavesOfType(type).forEach((l) => l.view.draw?.());
  }
  async show(side = false) {
    const w = this.app.workspace, type = side ? SIDE : TYPE;
    let leaf = w.getLeavesOfType(type)[0];
    if (!leaf) {
      leaf = side && w.getRightLeaf(false) || w.getLeaf("tab");
      await leaf.setViewState({ type, active: true });
    }
    await w.revealLeaf(leaf);
  }
  review(file, pull) {
    return this.data.repo ? review(this, file, pull) : account(this);
  }
  history(path) {
    return this.data.repo ? history(this, { path }) : account(this);
  }
  save() {
    const write = this.pending.then(() => this.saveData(this.data));
    this.pending = write.then(() => true).catch(
      () => new Notice(
        "Ink Garden could not save writing data. Check vault permissions."
      )
    );
    return this.pending.then((result) => result === true);
  }
};
/*! Bundled license information:

ieee754/index.js:
  (*! ieee754. BSD-3-Clause License. Feross Aboukhadijeh <https://feross.org/opensource> *)

buffer/index.js:
  (*!
   * The buffer module from node.js, for the browser.
   *
   * @author   Feross Aboukhadijeh <https://feross.org>
   * @license  MIT
   *)
*/
