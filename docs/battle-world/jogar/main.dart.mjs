// Compiles a dart2wasm-generated main module from `source` which can then
// be instantiated via the `instantiate` method.
//
// `source` needs to be a `Response` object (or promise thereof) e.g. created
// via the `fetch()` JS API.
export async function compileStreaming(source) {
  const builtins = {builtins: ['js-string'], importedStringConstants: ''};
  return new CompiledApp(
      await _compileStreaming(source, builtins), builtins);
}

// Compiles a dart2wasm-generated wasm module from `bytes` which is then
// instantiable via the `instantiate` method.
export async function compile(bytes) {
  const builtins = {builtins: ['js-string'], importedStringConstants: ''};
  return new CompiledApp(await WebAssembly.compile(bytes, builtins), builtins);
}

let _isCompileStreamingSupported;
async function _compileStreaming(source, builtins) {
  _isCompileStreamingSupported ??= WebAssembly.compileStreaming(
    new Response(
      new Uint8Array([0,97,115,109,1,0,0,0,1,4,1,96,0,0,2,23,1,14,119,97,115,109,58,106,115,45,115,116,114,105,110,103,4,99,97,115,116,0,0]),
      {headers: {'Content-Type': 'application/wasm'}},
    ),
    builtins,
  ).then(() => false, (e) => e instanceof WebAssembly.CompileError);
  if (await _isCompileStreamingSupported) {
    return WebAssembly.compileStreaming(source, builtins);
  }
  return WebAssembly.compile(await (await source).arrayBuffer(), builtins);
}

class CompiledApp {
  constructor(module, builtins) {
    this.module = module;
    this.builtins = builtins;
  }

  // The second argument is an options object containing:
  // `loadDeferredModules` is a JS function that takes an array of module names
  //   matching wasm files produced by the dart2wasm compiler. It also takes a
  //   callback that should be invoked for each loaded module with 2 arguments:
  //   (1) the module name, (2) the loaded module in a format supported by
  //   `WebAssembly.compile` or `WebAssembly.compileStreaming`. The callback
  //   returns a Promise that resolves when the module is instantiated.
  //   loadDeferredModules should return a Promise that resolves when all the
  //   modules have been loaded and the callback promises have resolved.
  // `loadDeferredId` is a JS function that takes load ID produced by the
  //   compiler when the `use-load-ids` option is passed. Each load ID maps to
  //   one or more wasm files as specified in the emitted JSON file. It also
  //   takes a callback that should be invoked for each loaded module with 2
  //   arguments: (1) the module name, (2) the loaded module in a format
  //   supported by `WebAssembly.compile` or `WebAssembly.compileStreaming`.
  //   The callback returns a Promise that resolves when the module is
  //   instantiated.
  //   loadDeferredId should return a Promise that resolves when all the
  //   modules have been loaded and the callback promises have resolved.
  async instantiate(additionalImports, {loadDeferredModules, loadDeferredId} = {}) {
    let dartInstance;

    // Prints to the console
    function printToConsole(value) {
      if (typeof dartPrint == "function") {
        dartPrint(value);
        return;
      }
      if (typeof console == "object" && typeof console.log != "undefined") {
        console.log(value);
        return;
      }
      if (typeof print == "function") {
        print(value);
        return;
      }

      throw "Unable to print message: " + value;
    }

    // A special symbol attached to functions that wrap Dart functions.
    const jsWrappedDartFunctionSymbol = Symbol("JSWrappedDartFunction");

    function finalizeWrapper(dartFunction, wrapped) {
      wrapped.dartFunction = dartFunction;
      wrapped[jsWrappedDartFunctionSymbol] = true;
      return wrapped;
    }

    // Imports
    const dart2wasm = {
            AB: x0 => new Int16Array(x0),
      AC: (o, start, length) => new Uint8ClampedArray(o.buffer, o.byteOffset + start, length),
      AD: x0 => x0.screen,
      AE: (o, p) => p in o,
      AF: x0 => x0.key,
      AG: (x0,x1) => x0.forEach(x1),
      AH: (x0,x1) => { x0.name = x1 },
      AI: (x0,x1) => x0.segment(x1),
      AJ: x0 => x0.ready,
      AK: (x0,x1) => { x0.disabled = x1 },
      AL: x0 => x0.trustedTypes,
      AM: () => globalThis.firebase_auth.browserSessionPersistence,
      AN: x0 => x0.trustedTypes,
      B: s => printToConsole(s),
      BB: x0 => new Uint16Array(x0),
      BC: (o, start, length) => new Uint8Array(o.buffer, o.byteOffset + start, length),
      BD: o => {
        if (o === null || o === undefined) return 0;
        if (typeof(o) === 'string') return 1;
        return 2;
      },
      BE: (x0,x1) => { x0.textContent = x1 },
      BF: x0 => x0.identifier,
      BG: x0 => x0.name,
      BH: (x0,x1) => { x0.placeholder = x1 },
      BI: x0 => x0.index,
      BJ: x0 => x0.tracks,
      BK: (x0,x1) => x0.createElement(x1),
      BL: (wasmFunction,f) => finalizeWrapper(f, function() { return wasmFunction(f,arguments.length) }),
      BM: () => globalThis.firebase_auth.browserLocalPersistence,
      BN: (x0,x1) => { x0.type = x1 },
      C: Function.prototype.call.bind(Number.prototype.toString),
      CB: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const getValue = dartInstance.exports.$wasmI16ArrayGet;
        for (let i = 0; i < length; i++) {
          jsArray[jsArrayOffset + i] = getValue(wasmArray, wasmArrayOffset + i);
        }
      },
      CC: (o, start, length) => new Int8Array(o.buffer, o.byteOffset + start, length),
      CD: x0 => x0.tabIndex,
      CE: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      CF: x0 => x0.touches,
      CG: x0 => x0.statusText,
      CH: (x0,x1) => { x0.scrollTop = x1 },
      CI: x0 => x0.next(),
      CJ: () => globalThis.window.ImageDecoder,
      CK: (x0,x1,x2) => x0.setAttribute(x1,x2),
      CL: x0 => { globalThis.onGoogleLibraryLoad = x0 },
      CM: () => globalThis.firebase_auth.indexedDBLocalPersistence,
      CN: (o) => Array.isArray(o) || o instanceof Array,
      D: Function.prototype.call.bind(BigInt.prototype.toString),
      DB: x0 => new Int32Array(x0),
      DC: (x0,x1) => x0.querySelector(x1),
      DD: (x0,x1) => x0.contains(x1),
      DE: x0 => x0.matches,
      DF: x0 => x0.pressure,
      DG: x0 => x0.url,
      DH: (x0,x1,x2) => x0.setSelectionRange(x1,x2),
      DI: x0 => x0.value,
      DJ: (o, p) => p in o,
      DK: (x0,x1) => x0.append(x1),
      DL: (x0,x1) => { x0.id = x1 },
      DM: x0 => globalThis.firebase_core.getApp(x0),
      DN: x0 => x0.close(),
      E: (exn) => {
        let stackString = exn.toString();
        let frames = stackString.split('\n');
        let drop = 4;
        if (frames[0].startsWith('Error')) {
            drop += 1;
        }
        return frames.slice(drop).join('\n');
      },
      EB: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const getValue = dartInstance.exports.$wasmI32ArrayGet;
        for (let i = 0; i < length; i++) {
          jsArray[jsArrayOffset + i] = getValue(wasmArray, wasmArrayOffset + i);
        }
      },
      EC: (x0,x1) => x0.item(x1),
      ED: x0 => x0.activeElement,
      EE: (x0,x1) => x0.matchMedia(x1),
      EF: x0 => x0.tiltY,
      EG: x0 => x0.status,
      EH: (x0,x1,x2) => x0.setSelectionRange(x1,x2),
      EI: x0 => x0.done,
      EJ: x0 => x0.groups,
      EK: () => new Array(),
      EL: x0 => globalThis.firebase_auth.OAuthProvider.credentialFromError(x0),
      EM: () => globalThis.firebase_core.getApp(),
      EN: x0 => x0.disconnect(),
      F: () => new Error().stack,
      FB: x0 => new Uint32Array(x0),
      FC: x0 => x0.length,
      FD: x0 => x0.parentNode,
      FE: x0 => x0.matches,
      FF: x0 => x0.tiltX,
      FG: x0 => x0.getReader(),
      FH: s => {
        if (/[[\]{}()*+?.\\^$|]/.test(s)) {
            s = s.replace(/[[\]{}()*+?.\\^$|]/g, '\\$&');
        }
        return s;
      },
      FI: (o, m, a) => o[m].apply(o, a),
      FJ: (x0,x1) => { x0.href = x1 },
      FK: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      FL: x0 => x0.session,
      FM: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      FN: x0 => x0.remove(),
      G: s => JSON.stringify(s),
      GB: x0 => new Float32Array(x0),
      GC: (x0,x1) => x0.querySelectorAll(x1),
      GD: x0 => x0.tagName,
      GE: o => typeof o === 'function' && o[jsWrappedDartFunctionSymbol] === true,
      GF: x0 => x0.pointerType,
      GG: x0 => x0.read(),
      GH: x0 => x0.keyCode,
      GI: x0 => x0.iterator,
      GJ: x0 => x0.location,
      GK: x0 => x0.head,
      GL: x0 => x0.phoneNumber,
      GM: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      GN: (x0,x1,x2,x3) => x0.removeEventListener(x1,x2,x3),
      H: Function.prototype.call.bind(Number.prototype.toString),
      HB: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const getValue = dartInstance.exports.$wasmF32ArrayGet;
        for (let i = 0; i < length; i++) {
          jsArray[jsArrayOffset + i] = getValue(wasmArray, wasmArrayOffset + i);
        }
      },
      HC: (x0,x1) => x0.getAttribute(x1),
      HD: x0 => x0.target,
      HE: f => f.dartFunction,
      HF: x0 => x0.pointerId,
      HG: x0 => x0.value,
      HH: (x0,x1) => x0.scrollIntoView(x1),
      HI: () => globalThis.Symbol,
      HJ: () => globalThis.window,
      HK: (x0,x1) => { x0.crossOrigin = x1 },
      HL: x0 => x0.uid,
      HM: (x0,x1,x2) => x0.onIdTokenChanged(x1,x2),
      HN: (x0,x1) => { x0.src = x1 },
      I: Function.prototype.call.bind(String.prototype.indexOf),
      IB: x0 => new Float64Array(x0),
      IC: x0 => x0.remove(),
      ID: x0 => x0.clientY,
      IE: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      IF: x0 => x0.getCoalescedEvents(),
      IG: x0 => x0.done,
      IH: x0 => x0.multiViewEnabled,
      II: (x0,x1) => new Intl.Segmenter(x0,x1),
      IJ: (x0,x1) => x0.send(x1),
      IK: (x0,x1) => { x0.src = x1 },
      IL: () => {
        return typeof process != "undefined" &&
               Object.prototype.toString.call(process) == "[object process]" &&
               process.platform == "win32"
      },
      IM: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      IN: x0 => x0.pause(),
      J: (s, p, i) => s.lastIndexOf(p, i),
      JB: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const getValue = dartInstance.exports.$wasmF64ArrayGet;
        for (let i = 0; i < length; i++) {
          jsArray[jsArrayOffset + i] = getValue(wasmArray, wasmArrayOffset + i);
        }
      },
      JC: (x0,x1) => x0.appendChild(x1),
      JD: x0 => x0.clientX,
      JE: (wasmFunction,f) => finalizeWrapper(f, function(x0,x1) { return wasmFunction(f,arguments.length,x0,x1) }),
      JF: s => s.trimLeft(),
      JG: x0 => x0.cancel(),
      JH: (x0,x1) => x0.replaceWith(x1),
      JI: x0 => x0.Segmenter,
      JJ: x0 => x0.readyState,
      JK: (x0,x1) => { x0.async = x1 },
      JL: () => {
        // On browsers return `globalThis.location.href`
        if (globalThis.location != null) {
          return globalThis.location.href;
        }
        return null;
      },
      JM: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      JN: x0 => x0.currentTime,
      K: (exn) => {
        if (exn instanceof Error) {
          return exn.stack;
        } else {
          return null;
        }
      },
      KB: x0 => new ArrayBuffer(x0),
      KC: (x0,x1) => x0.append(x1),
      KD: (x0,x1,x2) => x0.addEventListener(x1,x2),
      KE: (p, s, f) => p.then(s, (e) => f(e, e === undefined)),
      KF: s => s.toUpperCase(),
      KG: x0 => x0.body,
      KH: (x0,x1) => { x0.className = x1 },
      KI: x0 => x0.buffer,
      KJ: (x0,x1,x2) => x0.open(x1,x2),
      KK: (x0,x1,x2,x3,x4,x5,x6,x7,x8,x9) => x0.drawImage(x1,x2,x3,x4,x5,x6,x7,x8,x9),
      KL: x0 => x0.enrollmentTime,
      KM: (x0,x1,x2) => x0.onAuthStateChanged(x1,x2),
      KN: (x0,x1) => { x0.loop = x1 },
      L: o => o === undefined,
      LB: (x0,x1,x2) => new Uint8Array(x0,x1,x2),
      LC: (x0,x1,x2,x3) => x0.setProperty(x1,x2,x3),
      LD: (x0,x1,x2) => x0.setAttribute(x1,x2),
      LE: (o, i) => o[i],
      LF: (x0,x1) => x0[x1],
      LG: x0 => x0.headers,
      LH: (x0,x1) => { x0.tabIndex = x1 },
      LI: x0 => x0.wasmMemory,
      LJ: x0 => x0.close(),
      LK: (x0,x1) => x0.getContext(x1),
      LL: x0 => x0.factorId,
      LM: x0 => x0.user,
      LN: (x0,x1) => { x0.currentTime = x1 },
      M: o => String(o),
      MB: (x0,x1,x2) => new DataView(x0,x1,x2),
      MC: x0 => x0.style,
      MD: (x0,x1) => x0.closest(x1),
      ME: o => o.length,
      MF: x0 => x0.index,
      MG: x0 => x0.signal,
      MH: (x0,x1) => { x0.action = x1 },
      MI: () => globalThis.window._flutter_skwasmInstance,
      MJ: (wasmFunction,f) => finalizeWrapper(f, function() { return wasmFunction(f,arguments.length) }),
      MK: (x0,x1) => { x0.height = x1 },
      ML: x0 => x0.displayName,
      MM: x0 => globalThis.firebase_auth.OAuthProvider.credentialFromResult(x0),
      MN: (x0,x1) => { x0.value = x1 },
      N: (c) =>
      queueMicrotask(() => dartInstance.exports.$invokeCallback(c)),
      NB: (o, p) => o[p],
      NC: x0 => x0.debugShowSemanticsNodes,
      ND: (ms, c) =>
      setTimeout(() => dartInstance.exports.$invokeCallback(c),ms),
      NE: o => {
        if (o === undefined) return 1;
        var type = typeof o;
        if (type === 'boolean') return 2;
        if (type === 'number') return 3;
        if (type === 'string') return 4;
        if (o instanceof Array) return 5;
        if (ArrayBuffer.isView(o)) {
          if (o instanceof Int8Array) return 6;
          if (o instanceof Uint8Array) return 7;
          if (o instanceof Uint8ClampedArray) return 8;
          if (o instanceof Int16Array) return 9;
          if (o instanceof Uint16Array) return 10;
          if (o instanceof Int32Array) return 11;
          if (o instanceof Uint32Array) return 12;
          if (o instanceof Float32Array) return 13;
          if (o instanceof Float64Array) return 14;
          if (o instanceof DataView) return 15;
        }
        if (o instanceof ArrayBuffer) return 16;
        // Feature check for `SharedArrayBuffer` before doing a type-check.
        if (globalThis.SharedArrayBuffer !== undefined &&
            o instanceof SharedArrayBuffer) {
            return 17;
        }
        if (o instanceof Promise) return 18;
        return 19;
      },
      NF: x0 => x0.pop(),
      NG: Function.prototype.call.bind(DataView.prototype.getBigInt64),
      NH: (x0,x1) => { x0.method = x1 },
      NI: () => new TextDecoder(),
      NJ: (wasmFunction,f) => finalizeWrapper(f, function() { return wasmFunction(f,arguments.length) }),
      NK: (x0,x1) => { x0.width = x1 },
      NL: x0 => x0.hints,
      NM: x0 => x0.username,
      NN: x0 => x0.gain,
      O: (x0,x1) => x0.didCreateEngineInitializer(x1),
      OB: (o) => new DataView(o.buffer, o.byteOffset, o.byteLength),
      OC: o => o,
      OD: (handle) => clearTimeout(handle),
      OE: x0 => x0.language,
      OF: x0 => x0.flags,
      OG: Function.prototype.call.bind(DataView.prototype.setBigInt64),
      OH: (x0,x1) => { x0.noValidate = x1 },
      OI: (map, o) => map.get(o),
      OJ: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      OK: (x0,x1) => x0.transferFromImageBitmap(x1),
      OL: x0 => x0.tenantId,
      OM: x0 => x0.providerId,
      ON: x0 => x0.resume(),
      P: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      PB: Function.prototype.call.bind(Object.getOwnPropertyDescriptor(DataView.prototype, 'byteLength').get),
      PC: o => {
        if (o === undefined || o === null) return 0;
        if (typeof o === 'boolean') return 1;
        return 2;
      },
      PD: x0 => x0.maxTouchPoints,
      PE: (x0,x1,x2,x3) => x0.register(x1,x2,x3),
      PF: (a, s) => a.join(s),
      PG: (o, start, length) => new BigInt64Array(o.buffer, o.byteOffset + start, length),
      PH: x0 => x0.click(),
      PI: x0 => x0.debugSkipFontRetryDelay,
      PJ: (wasmFunction,f) => finalizeWrapper(f, function() { return wasmFunction(f,arguments.length) }),
      PK: x0 => x0.rasterEndMilliseconds,
      PL: x0 => x0.phoneNumber,
      PM: x0 => x0.profile,
      PN: x0 => x0.play(),
      Q: (wasmFunction,f) => finalizeWrapper(f, function() { return wasmFunction(f,arguments.length) }),
      QB: o => o.byteOffset,
      QC: (x0,x1) => x0.warn(x1),
      QD: x0 => x0.platform,
      QE: () => globalThis.window.FinalizationRegistry,
      QF: (x0,x1) => x0.error(x1),
      QG: (x0,x1,x2,x3) => x0.pushState(x1,x2,x3),
      QH: (x0,x1) => x0.getElementsByClassName(x1),
      QI: (x0,x1,x2) => x0.set(x1,x2),
      QJ: (wasmFunction,f) => finalizeWrapper(f, function() { return wasmFunction(f,arguments.length) }),
      QK: x0 => x0.rasterStartMilliseconds,
      QL: x0 => x0.email,
      QM: x0 => x0.isNewUser,
      QN: x0 => x0.state,
      R: (x0,x1) => ({initializeEngine: x0,autoStart: x1}),
      RB: o => o.buffer,
      RC: x0 => x0.console,
      RD: s => new Date(s * 1000).getTimezoneOffset() * 60,
      RE: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      RF: () => globalThis.console,
      RG: x0 => x0.history,
      RH: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const setValue = dartInstance.exports.$wasmF32ArraySet;
        for (let i = 0; i < length; i++) {
          setValue(wasmArray, wasmArrayOffset + i, jsArray[jsArrayOffset + i]);
        }
      },
      RI: x0 => x0.fontFallbackBaseUrl,
      RJ: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      RK: x0 => x0.imageBitmaps,
      RL: (x0,x1) => globalThis.firebase_auth.getMultiFactorResolver(x0,x1),
      RM: x0 => globalThis.firebase_auth.getAdditionalUserInfo(x0),
      RN: () => new AudioContext(),
      S: (wasmFunction,f) => finalizeWrapper(f, function(x0,x1) { return wasmFunction(f,arguments.length,x0,x1) }),
      SB: Function.prototype.call.bind(DataView.prototype.getUint8),
      SC: () => globalThis.window,
      SD: Date.now,
      SE: x0 => new window.FinalizationRegistry(x0),
      SF: s => s.trimRight(),
      SG: x0 => x0.search,
      SH: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const setValue = dartInstance.exports.$wasmF64ArraySet;
        for (let i = 0; i < length; i++) {
          setValue(wasmArray, wasmArrayOffset + i, jsArray[jsArrayOffset + i]);
        }
      },
      SI: (handle) => clearInterval(handle),
      SJ: (o, t) => typeof o === t,
      SK: x0 => x0.canvasKitMaximumSurfaces,
      SL: x0 => x0.customData,
      SM: (x0,x1) => globalThis.firebase_auth.signInWithPopup(x0,x1),
      SN: (x0,x1) => x0.createMediaElementSource(x1),
      T: x0 => new Promise(x0),
      TB: (b, o) => new DataView(b, o),
      TC: (o, c) => o instanceof c,
      TD: (x0,x1) => x0.contains(x1),
      TE: (x0,x1) => x0.unregister(x1),
      TF: x0 => x0.blur(),
      TG: x0 => x0.location,
      TH: (x0,x1) => x0.dispatchEvent(x1),
      TI: (ms, c) =>
      setInterval(() => dartInstance.exports.$invokeCallback(c), ms),
      TJ: x0 => x0.call(),
      TK: x0 => x0.hostElement,
      TL: x0 => x0.message,
      TM: (x0,x1) => x0.setCustomParameters(x1),
      TN: x0 => x0.createGain(),
      U: (x0,x1,x2) => x0.call(x1,x2),
      UB: (b, o, l) => new DataView(b, o, l),
      UC: (x0,x1) => x0.exec(x1),
      UD: (decoder, codeUnits) => decoder.decode(codeUnits),
      UE: x0 => x0.preventDefault(),
      UF: x0 => x0.button,
      UG: x0 => x0.pathname,
      UH: (x0,x1) => x0.createEvent(x1),
      UI: () => Date.now(),
      UJ: (o, p, v) => o[p] = v,
      UK: x0 => x0.location,
      UL: x0 => x0.code,
      UM: (x0,x1) => x0.addScope(x1),
      UN: x0 => x0.createStereoPanner(),
      V: (constructor, args) => {
        const factoryFunction = constructor.bind.apply(
            constructor, [null, ...args]);
        return new factoryFunction();
      },
      VB: Function.prototype.call.bind(DataView.prototype.getFloat64),
      VC: x0 => x0.length,
      VD: () => new TextDecoder("utf-8", {fatal: true}),
      VE: x0 => x0.parent,
      VF: (x0,x1) => x0.prepend(x1),
      VG: (x0,x1,x2,x3) => x0.replaceState(x1,x2,x3),
      VH: (x0,x1,x2,x3) => x0.initEvent(x1,x2,x3),
      VI: (a, i) => a.splice(i, 1),
      VJ: x0 => x0.close(),
      VK: (x0,x1) => x0.getModifierState(x1),
      VL: x0 => x0.idToken,
      VM: () => new firebase_auth.GoogleAuthProvider(),
      VN: (x0,x1) => x0.connect(x1),
      W: x0 => new Array(x0),
      WB: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Float64Array) return 1;
        return 2;
      },
      WC: (x0,x1) => { x0.lastIndex = x1 },
      WD: () => new TextDecoder("utf-8", {fatal: false}),
      WE: x0 => x0.timeStamp,
      WF: x0 => x0.parentElement,
      WG: o => {
        const proto = Object.getPrototypeOf(o);
        return proto === Object.prototype || proto === null;
      },
      WH: x0 => x0.readText(),
      WI: a => a.pop(),
      WJ: x0 => new WebSocket(x0),
      WK: x0 => x0.metaKey,
      WL: x0 => x0.secret,
      WM: x0 => x0.tenantId,
      WN: x0 => x0.load(),
      X: o => [o],
      XB: Function.prototype.call.bind(DataView.prototype.setFloat64),
      XC: (s, m) => {
        try {
          return new RegExp(s, m);
        } catch (e) {
          return String(e);
        }
      },
      XD: (a, i, v) => a[i] = v,
      XE: (x0,x1) => x0.hasAttribute(x1),
      XF: x0 => x0.innerHeight,
      XG: o => Object.keys(o),
      XH: x0 => x0.clipboard,
      XI: x0 => new WeakRef(x0),
      XJ: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      XK: x0 => x0.altKey,
      XL: x0 => x0.accessToken,
      XM: x0 => x0.signOut(),
      XN: x0 => x0.destination,
      Y: (o0, o1) => [o0, o1],
      YB: (t, s) => t.set(s),
      YC: o => o instanceof RegExp,
      YD: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const setValue = dartInstance.exports.$wasmI8ArraySet;
        for (let i = 0; i < length; i++) {
          setValue(wasmArray, wasmArrayOffset + i, jsArray[jsArrayOffset + i]);
        }
      },
      YE: x0 => x0.type,
      YF: x0 => x0.innerWidth,
      YG: x0 => x0.state,
      YH: (x0,x1) => x0.writeText(x1),
      YI: x0 => x0.deref(),
      YJ: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      YK: x0 => x0.ctrlKey,
      YL: x0 => x0.signInMethod,
      YM: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      YN: x0 => x0.code,
      Z: (o0, o1, o2) => [o0, o1, o2],
      ZB: Function.prototype.call.bind(DataView.prototype.setFloat32),
      ZC: (string, times) => string.repeat(times),
      ZD: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const setValue = dartInstance.exports.$wasmI16ArraySet;
        for (let i = 0; i < length; i++) {
          setValue(wasmArray, wasmArrayOffset + i, jsArray[jsArrayOffset + i]);
        }
      },
      ZE: (x0,x1) => x0.getModifierState(x1),
      ZF: x0 => x0.height,
      ZG: x0 => x0.hash,
      ZH: x0 => x0.unlock(),
      ZI: () => globalThis.WeakRef,
      ZJ: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      ZK: x0 => x0.isComposing,
      ZL: x0 => x0.providerId,
      ZM: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      ZN: x0 => x0.message,
      a: (o0, o1, o2, o3) => [o0, o1, o2, o3],
      aB: Function.prototype.call.bind(DataView.prototype.getFloat32),
      aC: x0 => x0.dotAll,
      aD: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const setValue = dartInstance.exports.$wasmI32ArraySet;
        for (let i = 0; i < length; i++) {
          setValue(wasmArray, wasmArrayOffset + i, jsArray[jsArrayOffset + i]);
        }
      },
      aE: x0 => x0.buttons,
      aF: x0 => x0.width,
      aG: x0 => x0.state,
      aH: (x0,x1) => x0.lock(x1),
      aI: (o, offsetInBytes, lengthInBytes) => {
        var dst = new ArrayBuffer(lengthInBytes);
        new Uint8Array(dst).set(new Uint8Array(o, offsetInBytes, lengthInBytes));
        return new DataView(dst);
      },
      aJ: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      aK: x0 => x0.code,
      aL: x0 => x0.message,
      aM: x0 => x0.hostname,
      aN: x0 => x0.error,
      b: (x0,x1,x2) => { x0[x1] = x2 },
      bB: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Float32Array) return 1;
        return 2;
      },
      bC: x0 => x0.unicode,
      bD: (s) => +s,
      bE: x0 => x0.ctrlKey,
      bF: x0 => x0.clientHeight,
      bG: (x0,x1) => x0.go(x1),
      bH: x0 => x0.orientation,
      bI: (a, s, e) => a.slice(s, e),
      bJ: (x0,x1) => { x0.onmessage = x1 },
      bK: x0 => x0.repeat,
      bL: x0 => x0.code,
      bM: x0 => x0.name,
      bN: x0 => x0.duration,
      c: o => o,
      cB: Function.prototype.call.bind(DataView.prototype.getUint32),
      cC: x0 => x0.ignoreCase,
      cD: s => {
        if (!/^\s*[+-]?(?:Infinity|NaN|(?:\.\d+|\d+(?:\.\d*)?)(?:[eE][+-]?\d+)?)\s*$/.test(s)) {
          return NaN;
        }
        return parseFloat(s);
      },
      cE: x0 => x0.getBoundingClientRect(),
      cF: x0 => x0.clientWidth,
      cG: (x0,x1) => x0.querySelectorAll(x1),
      cH: (x0,x1) => x0.querySelector(x1),
      cI: x0 => x0.close(),
      cJ: x0 => x0.data,
      cK: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      cL: x0 => x0.name,
      cM: x0 => x0.sessionStorage,
      cN: (x0,x1,x2,x3) => x0.addEventListener(x1,x2,x3),
      d: (o, p) => o[p],
      dB: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Uint32Array) return 1;
        return 2;
      },
      dC: x0 => x0.multiline,
      dD: s => s.trim(),
      dE: x0 => x0.y,
      dF: x0 => x0.isConnected,
      dG: (d, digits) => d.toFixed(digits),
      dH: (x0,x1) => { x0.title = x1 },
      dI: x0 => x0.height,
      dJ: (x0,x1) => { x0.onclose = x1 },
      dK: (x0,x1) => x0.getItem(x1),
      dL: (x0,x1) => x0.getIdToken(x1),
      dM: (x0,x1,x2) => globalThis.firebase_core.registerVersion(x0,x1,x2),
      dN: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      e: () => globalThis,
      eB: Function.prototype.call.bind(DataView.prototype.getInt32),
      eC: (string, token) => string.split(token),
      eD: x0 => x0.classList,
      eE: x0 => x0.x,
      eF: x0 => x0.head,
      eG: x0 => x0.maxHeight,
      eH: (x0,x1) => x0.vibrate(x1),
      eI: x0 => x0.width,
      eJ: (x0,x1) => { x0.onerror = x1 },
      eK: x0 => x0.localStorage,
      eL: x0 => x0.delete(),
      eM: x0 => x0.measurementId,
      eN: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      f: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      fB: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Int32Array) return 1;
        return 2;
      },
      fC: o => o instanceof Array,
      fD: x0 => x0.relatedTarget,
      fE: x0 => x0.top,
      fF: (x0,x1) => { x0.content = x1 },
      fG: x0 => x0.maxWidth,
      fH: x0 => x0.arrayBuffer(),
      fI: (x0,x1,x2,x3,x4,x5) => x0.createImageBitmap(x1,x2,x3,x4,x5),
      fJ: (x0,x1) => { x0.onopen = x1 },
      fK: (x0,x1) => x0.key(x1),
      fL: x0 => x0.providerId,
      fM: x0 => x0.appId,
      fN: (x0,x1) => { x0.playbackRate = x1 },
      g: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      gB: o => o instanceof Uint16Array,
      gC: (a, i) => a[i],
      gD: x0 => x0.hasFocus(),
      gE: x0 => x0.left,
      gF: (x0,x1) => { x0.name = x1 },
      gG: x0 => x0.minHeight,
      gH: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof ArrayBuffer) return 1;
        if (globalThis.SharedArrayBuffer !== undefined &&
            o instanceof SharedArrayBuffer) {
          return 2;
        }
        return 3;
      },
      gI: (x0,x1) => x0.createImageBitmap(x1),
      gJ: (wasmFunction,f) => finalizeWrapper(f, function() { return wasmFunction(f,arguments.length) }),
      gK: x0 => x0.length,
      gL: x0 => x0.uid,
      gM: x0 => x0.messagingSenderId,
      gN: (x0,x1) => { x0.crossOrigin = x1 },
      h: (x0,x1) => ({addView: x0,removeView: x1}),
      hB: Function.prototype.call.bind(DataView.prototype.getUint16),
      hC: a => a.length,
      hD: x0 => x0.shiftKey,
      hE: x0 => x0.scrollTop,
      hF: (x0,x1) => x0.removeChild(x1),
      hG: x0 => x0.minWidth,
      hH: x0 => x0.status,
      hI: x0 => new Blob(x0),
      hJ: (wasmFunction,f) => finalizeWrapper(f, function() { return wasmFunction(f,arguments.length) }),
      hK: (x0,x1,x2) => x0.setItem(x1,x2),
      hL: x0 => x0.providerData,
      hM: x0 => x0.authDomain,
      hN: (x0,x1) => { x0.preload = x1 },
      i: (l, r) => l === r,
      iB: o => o instanceof Int16Array,
      iC: (x0,x1) => x0.test(x1),
      iD: x0 => x0.body,
      iE: x0 => x0.offsetTop,
      iF: x0 => x0.firstChild,
      iG: (x0,x1) => x0.removeProperty(x1),
      iH: (x0,x1) => x0.fetch(x1),
      iI: x0 => x0.close(),
      iJ: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      iK: (x0,x1) => x0.querySelector(x1),
      iL: x0 => x0.tenantId,
      iM: x0 => x0.projectId,
      iN: x0 => x0.extraAssets,
      j: x0 => x0.random(),
      jB: Function.prototype.call.bind(DataView.prototype.getInt16),
      jC: x0 => x0.userAgent,
      jD: x0 => x0.visibilityState,
      jE: x0 => x0.scrollLeft,
      jF: x0 => x0.viewConstraints,
      jG: (x0,x1) => x0.add(x1),
      jH: x0 => x0.content,
      jI: x0 => x0.naturalHeight,
      jJ: x0 => x0.exitFullscreen(),
      jK: (x0,x1) => x0.getAttribute(x1),
      jL: x0 => x0.refreshToken,
      jM: (x0,x1,x2,x3,x4,x5,x6,x7) => ({apiKey: x0,authDomain: x1,databaseURL: x2,projectId: x3,storageBucket: x4,messagingSenderId: x5,measurementId: x6,appId: x7}),
      jN: x0 => x0.fontManifest,
      k: o => o,
      kB: o => o instanceof Uint8ClampedArray,
      kC: x0 => x0.navigator,
      kD: (x0,x1,x2) => x0.removeEventListener(x1,x2),
      kE: x0 => x0.offsetLeft,
      kF: x0 => x0.hostElement,
      kG: x0 => x0.data,
      kH: x0 => x0.document,
      kI: x0 => x0.naturalWidth,
      kJ: x0 => x0.requestFullscreen(),
      kK: (x0,x1) => x0.debug(x1),
      kL: x0 => x0.photoURL,
      kM: (x0,x1) => globalThis.firebase_core.initializeApp(x0,x1),
      kN: x0 => x0.assetManifest,
      l: o => {
        if (o === undefined || o === null) return 0;
        if (typeof o === 'number') return 1;
        return 2;
      },
      lB: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Uint8Array) return 1;
        return 2;
      },
      lC: Function.prototype.call.bind(String.prototype.toLowerCase),
      lD: x0 => x0.disconnect(),
      lE: x0 => x0.offsetParent,
      lF: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      lG: (x0,x1) => x0.removeAttribute(x1),
      lH: (x0,x1) => x0.getRandomValues(x1),
      lI: (x0,x1) => { x0.src = x1 },
      lJ: x0 => x0.documentElement,
      lK: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      lL: x0 => x0.phoneNumber,
      lM: x0 => globalThis.firebase_core.initializeApp(x0),
      lN: x0 => x0.buildConfig,
      m: () => globalThis.Math,
      mB: Function.prototype.call.bind(DataView.prototype.setInt32),
      mC: Object.is,
      mD: x0 => new Intl.Locale(x0),
      mE: x0 => x0.offsetY,
      mF: x0 => ({runApp: x0}),
      mG: (x0,x1) => { x0.value = x1 },
      mH: () => globalThis.crypto,
      mI: x0 => x0.displayHeight,
      mJ: () => globalThis.document,
      mK: x0 => ({createScriptURL: x0}),
      mL: x0 => x0.lastSignInTime,
      mM: x0 => x0.storageBucket,
      mN: x0 => x0.length,
      n: (x0,x1,x2,x3) => x0.addEventListener(x1,x2,x3),
      nB: Function.prototype.call.bind(DataView.prototype.setUint32),
      nC: x0 => x0.vendor,
      nD: x0 => x0.region,
      nE: x0 => x0.offsetX,
      nF: () => Date.now(),
      nG: (x0,x1) => { x0.value = x1 },
      nH: l => new DataView(new ArrayBuffer(l)),
      nI: x0 => x0.displayWidth,
      nJ: x0 => x0.fullscreenElement,
      nK: (x0,x1,x2) => x0.createPolicy(x1,x2),
      nL: x0 => x0.creationTime,
      nM: x0 => x0.databaseURL,
      nN: x0 => x0.getReader(),
      o: b => !!b,
      oB: Function.prototype.call.bind(DataView.prototype.setInt16),
      oC: (x0,x1) => x0.createTextNode(x1),
      oD: x0 => x0.script,
      oE: (o, p, r) => o.replace(p, () => r),
      oF: () => typeof dartUseDateNowForTicks !== "undefined",
      oG: x0 => x0.value,
      oH: (map, o, v) => map.set(o, v),
      oI: x0 => x0.duration,
      oJ: x0 => x0.fullscreenEnabled,
      oK: (x0,x1) => x0.createScriptURL(x1),
      oL: x0 => x0.metadata,
      oM: x0 => x0.apiKey,
      oN: x0 => x0.value,
      p: () => globalThis.document,
      pB: Function.prototype.call.bind(DataView.prototype.setUint16),
      pC: (x0,x1) => { x0.id = x1 },
      pD: x0 => x0.language,
      pE: (o, p, r) => o.replaceAll(p, () => r),
      pF: () => 1000 * performance.now(),
      pG: x0 => x0.selectionDirection,
      pH: () => new WeakMap(),
      pI: (x0,x1) => ({frameIndex: x0,completeFramesOnly: x1}),
      pJ: (x0,x1,x2) => x0.insertBefore(x1,x2),
      pK: (x0,x1) => x0.appendChild(x1),
      pL: x0 => x0.isAnonymous,
      pM: x0 => x0.options,
      pN: x0 => x0.done,
      q: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      qB: Function.prototype.call.bind(DataView.prototype.setUint8),
      qC: (x0,x1) => { x0.nonce = x1 },
      qD: x0 => x0.languages,
      qE: x0 => x0.deltaMode,
      qF: (x0,x1) => x0.requestAnimationFrame(x1),
      qG: x0 => x0.selectionStart,
      qH: x0 => new Uint8Array(x0),
      qI: (x0,x1) => x0.decode(x1),
      qJ: x0 => x0.id,
      qK: (x0,x1) => { x0.nonce = x1 },
      qL: x0 => x0.emailVerified,
      qM: () => globalThis.firebase_core.SDK_VERSION,
      qN: x0 => x0.read(),
      r: (x0,x1) => x0.focus(x1),
      rB: Function.prototype.call.bind(DataView.prototype.setInt8),
      rC: x0 => x0.nonce,
      rD: (x0,x1) => x0.observe(x1),
      rE: x0 => x0.deltaY,
      rF: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      rG: x0 => x0.selectionEnd,
      rH: (x0,x1,x2) => x0.slice(x1,x2),
      rI: x0 => x0.image,
      rJ: x0 => x0.offsetHeight,
      rK: (x0,x1) => x0.querySelectorAll(x1),
      rL: x0 => x0.email,
      rM: (wasmFunction,f) => finalizeWrapper(f, function(x0,x1) { return wasmFunction(f,arguments.length,x0,x1) }),
      rN: x0 => x0.body,
      s: () => ({}),
      sB: Function.prototype.call.bind(DataView.prototype.getInt8),
      sC: () => globalThis.window.flutterConfiguration,
      sD: (wasmFunction,f) => finalizeWrapper(f, function(x0,x1) { return wasmFunction(f,arguments.length,x0,x1) }),
      sE: x0 => x0.deltaX,
      sF: x0 => x0.now(),
      sG: x0 => x0.value,
      sH: (x0,x1) => x0.decode(x1),
      sI: x0 => x0.close(),
      sJ: x0 => x0.offsetWidth,
      sK: (x0,x1) => x0.item(x1),
      sL: x0 => x0.displayName,
      sM: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      sN: (x0,x1) => new OffscreenCanvas(x0,x1),
      t: (o, p, v) => o[p] = v,
      tB: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Int8Array) return 1;
        return 2;
      },
      tC: (x0,x1) => x0.attachShadow(x1),
      tD: x0 => new ResizeObserver(x0),
      tE: x0 => x0.wheelDeltaY,
      tF: x0 => x0.performance,
      tG: x0 => x0.selectionDirection,
      tH: (x0,x1) => x0.adoptText(x1),
      tI: (x0,x1,x2,x3,x4) => ({type: x0,data: x1,premultiplyAlpha: x2,colorSpaceConversion: x3,preferAnimation: x4}),
      tJ: x0 => x0.stopPropagation(),
      tK: x0 => x0.nonce,
      tL: x0 => globalThis.firebase_auth.multiFactor(x0),
      tM: (x0,x1) => ({createScript: x0,createScriptURL: x1}),
      tN: x0 => x0.assetBase,
      u: () => [],
      uB: (o, start, length) => new Float64Array(o.buffer, o.byteOffset + start, length),
      uC: (x0,x1) => x0.createElement(x1),
      uD: (x0,x1) => x0.getPropertyValue(x1),
      uE: x0 => x0.wheelDeltaX,
      uF: x0 => x0.abort(),
      uG: x0 => x0.selectionStart,
      uH: x0 => x0.first(),
      uI: x0 => new window.ImageDecoder(x0),
      uJ: x0 => x0.disabled,
      uK: x0 => x0.length,
      uL: x0 => x0.toJSON(),
      uM: (x0,x1) => x0.createScriptURL(x1),
      uN: x0 => x0.loader,
      v: (a, i) => a.push(i),
      vB: (o, start, length) => new Float32Array(o.buffer, o.byteOffset + start, length),
      vC: x0 => x0.scale,
      vD: x0 => globalThis.parseFloat(x0),
      vE: x0 => x0.bottom,
      vF: () => new AbortController(),
      vG: x0 => x0.selectionEnd,
      vH: x0 => x0.next(),
      vI: x0 => x0.name,
      vJ: (x0,x1) => { x0.min = x1 },
      vK: x0 => x0.document,
      vL: x0 => x0.currentUser,
      vM: (x0,x1,x2) => x0.createScript(x1,x2),
      vN: () => globalThis._flutter,
      w: x0 => new Int8Array(x0),
      wB: (o, start, length) => new Uint32Array(o.buffer, o.byteOffset + start, length),
      wC: x0 => x0.visualViewport,
      wD: (x0,x1) => x0.getComputedStyle(x1),
      wE: x0 => x0.right,
      wF: (x0,x1,x2,x3,x4,x5) => ({method: x0,headers: x1,body: x2,credentials: x3,redirect: x4,signal: x5}),
      wG: (x0,x1) => { x0.name = x1 },
      wH: x0 => x0.current(),
      wI: x0 => x0.repetitionCount,
      wJ: (x0,x1) => { x0.max = x1 },
      wK: (x0,x1) => { x0.src = x1 },
      wL: (x0,x1,x2) => ({errorMap: x0,persistence: x1,popupRedirectResolver: x2}),
      wM: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      x: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const getValue = dartInstance.exports.$wasmI8ArrayGet;
        for (let i = 0; i < length; i++) {
          jsArray[jsArrayOffset + i] = getValue(wasmArray, wasmArrayOffset + i);
        }
      },
      xB: (o, start, length) => new Int32Array(o.buffer, o.byteOffset + start, length),
      xC: x0 => x0.devicePixelRatio,
      xD: x0 => x0.documentElement,
      xE: x0 => x0.clientY,
      xF: (x0,x1) => globalThis.fetch(x0,x1),
      xG: (x0,x1) => { x0.placeholder = x1 },
      xH: (x0,x1) => new Intl.v8BreakIterator(x0,x1),
      xI: x0 => x0.frameCount,
      xJ: (x0,x1) => { x0.disabled = x1 },
      xK: (x0,x1) => { x0.defer = x1 },
      xL: (x0,x1) => globalThis.firebase_auth.initializeAuth(x0,x1),
      xM: (o, p) => delete o[p],
      y: x0 => new Uint8Array(x0),
      yB: (o, start, length) => new Uint16Array(o.buffer, o.byteOffset + start, length),
      yC: x0 => x0.height,
      yD: x0 => x0.computedStyleMap(),
      yE: x0 => x0.clientX,
      yF: (x0,x1) => x0.get(x1),
      yG: (x0,x1) => { x0.autocomplete = x1 },
      yH: x0 => x0.v8BreakIterator,
      yI: x0 => x0.selectedTrack,
      yJ: (x0,x1) => { x0.scrollLeft = x1 },
      yK: x0 => x0.trustedTypes,
      yL: () => globalThis.firebase_auth.browserPopupRedirectResolver,
      yM: (x0,x1) => { x0.text = x1 },
      z: x0 => new Uint8ClampedArray(x0),
      zB: (o, start, length) => new Int16Array(o.buffer, o.byteOffset + start, length),
      zC: x0 => x0.width,
      zD: (x0,x1) => x0.get(x1),
      zE: x0 => x0.changedTouches,
      zF: (wasmFunction,f) => finalizeWrapper(f, function(x0,x1,x2) { return wasmFunction(f,arguments.length,x0,x1,x2) }),
      zG: (x0,x1) => { x0.type = x1 },
      zH: () => globalThis.Intl,
      zI: x0 => x0.completed,
      zJ: (x0,x1) => { x0.spellcheck = x1 },
      zK: () => globalThis.console,
      zL: () => globalThis.firebase_auth.debugErrorMap,
      zM: (x0,x1) => { x0.text = x1 },

    };

    const baseImports = {
      _: dart2wasm,
      Math: Math,
      Date: Date,
      Object: Object,
      Array: Array,
      Reflect: Reflect,
      WebAssembly: {
        JSTag: WebAssembly.JSTag,
      },
      "": new Proxy({}, { get(_, prop) { return prop; } }),

    };

    

    dartInstance = await WebAssembly.instantiate(this.module, {
      ...baseImports,
      ...additionalImports,
      
    });

    return new InstantiatedApp(this, dartInstance);
  }
}

class InstantiatedApp {
  constructor(compiledApp, instantiatedModule) {
    this.compiledApp = compiledApp;
    this.instantiatedModule = instantiatedModule;
  }

  // Call the main function with the given arguments.
  invokeMain(...args) {
    this.instantiatedModule.exports.$invokeMain(args);
  }
}
