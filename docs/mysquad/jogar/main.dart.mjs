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
      AE: (x0,x1) => x0.get(x1),
      AF: x0 => x0.changedTouches,
      AG: x0 => x0.read(),
      AH: (x0,x1) => x0.decode(x1),
      AI: (x0,x1) => x0.add(x1),
      AJ: x0 => x0.offsetWidth,
      AK: x0 => x0.displayHeight,
      AL: (wasmFunction,f) => finalizeWrapper(f, function() { return wasmFunction(f,arguments.length) }),
      AM: x0 => x0.head,
      AN: x0 => x0.click(),
      AO: x0 => x0.extraAssets,
      B: s => printToConsole(s),
      BB: x0 => new Uint16Array(x0),
      BC: (o, start, length) => new Uint8Array(o.buffer, o.byteOffset + start, length),
      BD: o => {
        if (o === null || o === undefined) return 0;
        if (typeof(o) === 'string') return 1;
        return 2;
      },
      BE: (o, p) => p in o,
      BF: x0 => x0.key,
      BG: x0 => x0.value,
      BH: (x0,x1) => x0.adoptText(x1),
      BI: x0 => x0.data,
      BJ: x0 => x0.stopPropagation(),
      BK: x0 => x0.displayWidth,
      BL: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      BM: (x0,x1) => { x0.crossOrigin = x1 },
      BN: x0 => globalThis.URL.revokeObjectURL(x0),
      BO: x0 => x0.fontManifest,
      C: Function.prototype.call.bind(Number.prototype.toString),
      CB: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const getValue = dartInstance.exports.$wasmI16ArrayGet;
        for (let i = 0; i < length; i++) {
          jsArray[jsArrayOffset + i] = getValue(wasmArray, wasmArrayOffset + i);
        }
      },
      CC: (o, start, length) => new Int8Array(o.buffer, o.byteOffset + start, length),
      CD: x0 => x0.tabIndex,
      CE: (x0,x1) => { x0.textContent = x1 },
      CF: x0 => x0.identifier,
      CG: x0 => x0.done,
      CH: x0 => x0.first(),
      CI: (x0,x1) => x0.removeAttribute(x1),
      CJ: x0 => x0.disabled,
      CK: x0 => x0.duration,
      CL: (o, p, v) => o[p] = v,
      CM: (x0,x1) => { x0.src = x1 },
      CN: (x0,x1) => { x0.download = x1 },
      CO: x0 => x0.assetManifest,
      D: Function.prototype.call.bind(BigInt.prototype.toString),
      DB: x0 => new Int32Array(x0),
      DC: (x0,x1) => x0.querySelector(x1),
      DD: (x0,x1) => x0.contains(x1),
      DE: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      DF: x0 => x0.touches,
      DG: x0 => x0.body,
      DH: x0 => x0.next(),
      DI: (x0,x1) => { x0.value = x1 },
      DJ: (x0,x1) => { x0.min = x1 },
      DK: (x0,x1) => ({frameIndex: x0,completeFramesOnly: x1}),
      DL: Function.prototype.call.bind(DataView.prototype.getBigUint64),
      DM: (x0,x1) => { x0.async = x1 },
      DN: (x0,x1) => { x0.target = x1 },
      DO: x0 => x0.buildConfig,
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
      EE: x0 => x0.matches,
      EF: x0 => x0.pressure,
      EG: x0 => x0.headers,
      EH: x0 => x0.current(),
      EI: (x0,x1) => { x0.value = x1 },
      EJ: (x0,x1) => { x0.max = x1 },
      EK: (x0,x1) => x0.decode(x1),
      EL: () => new FileReader(),
      EM: (x0,x1) => x0.getRandomValues(x1),
      EN: (x0,x1) => { x0.href = x1 },
      EO: x0 => x0.length,
      F: () => new Error().stack,
      FB: x0 => new Uint32Array(x0),
      FC: x0 => x0.length,
      FD: x0 => x0.parentNode,
      FE: (x0,x1) => x0.matchMedia(x1),
      FF: x0 => x0.tiltY,
      FG: x0 => x0.signal,
      FH: (x0,x1) => new Intl.v8BreakIterator(x0,x1),
      FI: x0 => x0.value,
      FJ: (x0,x1) => { x0.disabled = x1 },
      FK: x0 => x0.image,
      FL: (x0,x1) => x0.readAsArrayBuffer(x1),
      FM: () => globalThis.crypto,
      FN: (x0,x1,x2) => x0.addEventListener(x1,x2),
      FO: x0 => x0.getReader(),
      G: s => JSON.stringify(s),
      GB: x0 => new Float32Array(x0),
      GC: (x0,x1) => x0.querySelectorAll(x1),
      GD: x0 => x0.tagName,
      GE: x0 => x0.matches,
      GF: x0 => x0.tiltX,
      GG: () => {
        return typeof process != "undefined" &&
               Object.prototype.toString.call(process) == "[object process]" &&
               process.platform == "win32"
      },
      GH: x0 => x0.v8BreakIterator,
      GI: x0 => x0.selectionDirection,
      GJ: (x0,x1) => { x0.scrollLeft = x1 },
      GK: x0 => x0.close(),
      GL: x0 => x0.result,
      GM: l => new DataView(new ArrayBuffer(l)),
      GN: (x0,x1) => x0.removeChild(x1),
      GO: x0 => x0.value,
      H: Function.prototype.call.bind(Number.prototype.toString),
      HB: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const getValue = dartInstance.exports.$wasmF32ArrayGet;
        for (let i = 0; i < length; i++) {
          jsArray[jsArrayOffset + i] = getValue(wasmArray, wasmArrayOffset + i);
        }
      },
      HC: (x0,x1) => x0.getAttribute(x1),
      HD: x0 => x0.target,
      HE: o => typeof o === 'function' && o[jsWrappedDartFunctionSymbol] === true,
      HF: x0 => x0.pointerType,
      HG: () => {
        // On browsers return `globalThis.location.href`
        if (globalThis.location != null) {
          return globalThis.location.href;
        }
        return null;
      },
      HH: () => globalThis.Intl,
      HI: x0 => x0.selectionStart,
      HJ: (x0,x1) => { x0.spellcheck = x1 },
      HK: (x0,x1,x2,x3,x4) => ({type: x0,data: x1,premultiplyAlpha: x2,colorSpaceConversion: x3,preferAnimation: x4}),
      HL: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      HM: x0 => x0.disconnect(),
      HN: x0 => x0.firstChild,
      HO: x0 => x0.done,
      I: Function.prototype.call.bind(String.prototype.indexOf),
      IB: x0 => new Float64Array(x0),
      IC: x0 => x0.remove(),
      ID: x0 => x0.clientY,
      IE: f => f.dartFunction,
      IF: x0 => x0.pointerId,
      IG: (a, b) => a == b ? 0 : (a > b ? 1 : -1),
      IH: (x0,x1) => x0.segment(x1),
      II: x0 => x0.selectionEnd,
      IJ: (x0,x1) => { x0.disabled = x1 },
      IK: x0 => new window.ImageDecoder(x0),
      IL: (x0,x1,x2,x3) => x0.addEventListener(x1,x2,x3),
      IM: x0 => x0.canvasKitMaximumSurfaces,
      IN: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      IO: x0 => x0.read(),
      J: (s, p, i) => s.lastIndexOf(p, i),
      JB: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const getValue = dartInstance.exports.$wasmF64ArrayGet;
        for (let i = 0; i < length; i++) {
          jsArray[jsArrayOffset + i] = getValue(wasmArray, wasmArrayOffset + i);
        }
      },
      JC: (x0,x1) => x0.appendChild(x1),
      JD: x0 => x0.clientX,
      JE: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      JF: x0 => x0.getCoalescedEvents(),
      JG: (x0,x1,x2) => x0.transaction(x1,x2),
      JH: x0 => x0.index,
      JI: x0 => x0.value,
      JJ: (a, i) => a.splice(i, 1),
      JK: x0 => x0.name,
      JL: (x0,x1,x2,x3) => x0.removeEventListener(x1,x2,x3),
      JM: x0 => x0.nextSibling,
      JN: (x0,x1) => x0.item(x1),
      JO: x0 => x0.body,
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
      KE: (wasmFunction,f) => finalizeWrapper(f, function(x0,x1) { return wasmFunction(f,arguments.length,x0,x1) }),
      KF: s => s.trimLeft(),
      KG: (x0,x1) => x0.objectStore(x1),
      KH: x0 => x0.next(),
      KI: x0 => x0.selectionDirection,
      KJ: a => a.pop(),
      KK: x0 => x0.repetitionCount,
      KL: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      KM: (x0,x1) => x0.debug(x1),
      KN: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      KO: x0 => x0.assetBase,
      L: o => o === undefined,
      LB: (x0,x1,x2) => new Uint8Array(x0,x1,x2),
      LC: (x0,x1,x2,x3) => x0.setProperty(x1,x2,x3),
      LD: (x0,x1,x2) => x0.setAttribute(x1,x2),
      LE: (p, s, f) => p.then(s, (e) => f(e, e === undefined)),
      LF: (x0,x1) => x0[x1],
      LG: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      LH: x0 => x0.value,
      LI: x0 => x0.selectionStart,
      LJ: (x0,x1) => { x0.innerHTML = x1 },
      LK: x0 => x0.frameCount,
      LL: () => new XMLHttpRequest(),
      LM: x0 => x0.hostElement,
      LN: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      LO: x0 => x0.loader,
      M: o => String(o),
      MB: (x0,x1,x2) => new DataView(x0,x1,x2),
      MC: x0 => x0.style,
      MD: (x0,x1) => x0.closest(x1),
      ME: (o, i) => o[i],
      MF: x0 => x0.index,
      MG: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      MH: x0 => x0.done,
      MI: x0 => x0.selectionEnd,
      MJ: (x0,x1) => { x0.pointerEvents = x1 },
      MK: x0 => x0.selectedTrack,
      ML: (x0,x1,x2,x3) => x0.open(x1,x2,x3),
      MM: x0 => x0.location,
      MN: x0 => x0.name,
      MO: () => globalThis._flutter,
      N: (c) =>
      queueMicrotask(() => dartInstance.exports.$invokeCallback(c)),
      NB: (o, p) => o[p],
      NC: x0 => x0.debugShowSemanticsNodes,
      ND: (ms, c) =>
      setTimeout(() => dartInstance.exports.$invokeCallback(c),ms),
      NE: o => o.length,
      NF: s => s.toUpperCase(),
      NG: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      NH: (o, m, a) => o[m].apply(o, a),
      NI: (x0,x1) => { x0.name = x1 },
      NJ: x0 => x0.style,
      NK: x0 => x0.completed,
      NL: x0 => x0.send(),
      NM: (x0,x1) => x0.getModifierState(x1),
      NN: x0 => x0.size,
      O: (x0,x1) => x0.didCreateEngineInitializer(x1),
      OB: (o) => new DataView(o.buffer, o.byteOffset, o.byteLength),
      OC: o => o,
      OD: (handle) => clearTimeout(handle),
      OE: o => {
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
      OF: x0 => x0.pop(),
      OG: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      OH: x0 => x0.iterator,
      OI: (x0,x1) => { x0.placeholder = x1 },
      OJ: x0 => x0.firstElementChild,
      OK: x0 => x0.ready,
      OL: x0 => x0.type,
      OM: x0 => x0.metaKey,
      ON: x0 => x0.parentNode,
      P: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      PB: Function.prototype.call.bind(Object.getOwnPropertyDescriptor(DataView.prototype, 'byteLength').get),
      PC: o => {
        if (o === undefined || o === null) return 0;
        if (typeof o === 'boolean') return 1;
        return 2;
      },
      PD: x0 => x0.maxTouchPoints,
      PE: x0 => x0.language,
      PF: x0 => x0.flags,
      PG: (x0,x1) => { x0.onabort = x1 },
      PH: () => globalThis.Symbol,
      PI: (x0,x1) => { x0.autocomplete = x1 },
      PJ: x0 => new WeakRef(x0),
      PK: x0 => x0.tracks,
      PL: x0 => x0.response,
      PM: x0 => x0.altKey,
      PN: x0 => x0.length,
      Q: (wasmFunction,f) => finalizeWrapper(f, function() { return wasmFunction(f,arguments.length) }),
      QB: o => o.byteOffset,
      QC: (x0,x1) => x0.warn(x1),
      QD: x0 => x0.platform,
      QE: (x0,x1,x2,x3) => x0.register(x1,x2,x3),
      QF: (a, s) => a.join(s),
      QG: x0 => x0.message,
      QH: (x0,x1) => new Intl.Segmenter(x0,x1),
      QI: (x0,x1) => { x0.type = x1 },
      QJ: x0 => x0.deref(),
      QK: () => globalThis.window.ImageDecoder,
      QL: (x0,x1) => { x0.responseType = x1 },
      QM: x0 => x0.ctrlKey,
      QN: x0 => x0.files,
      R: (x0,x1) => ({initializeEngine: x0,autoStart: x1}),
      RB: o => o.buffer,
      RC: x0 => x0.console,
      RD: s => new Date(s * 1000).getTimezoneOffset() * 60,
      RE: () => globalThis.window.FinalizationRegistry,
      RF: (x0,x1) => x0.error(x1),
      RG: x0 => x0.error,
      RH: x0 => x0.Segmenter,
      RI: (x0,x1) => { x0.name = x1 },
      RJ: () => globalThis.WeakRef,
      RK: (o, offsetInBytes, lengthInBytes) => {
        var dst = new ArrayBuffer(lengthInBytes);
        new Uint8Array(dst).set(new Uint8Array(o, offsetInBytes, lengthInBytes));
        return new DataView(dst);
      },
      RL: x0 => x0.vendor,
      RM: x0 => x0.isComposing,
      RN: (x0,x1,x2) => x0.removeEventListener(x1,x2),
      S: (wasmFunction,f) => finalizeWrapper(f, function(x0,x1) { return wasmFunction(f,arguments.length,x0,x1) }),
      SB: Function.prototype.call.bind(DataView.prototype.getUint8),
      SC: () => globalThis.window,
      SD: Date.now,
      SE: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      SF: () => globalThis.console,
      SG: (x0,x1) => { x0.onerror = x1 },
      SH: x0 => x0.buffer,
      SI: (x0,x1) => { x0.placeholder = x1 },
      SJ: (x0,x1) => x0.createElement(x1),
      SK: (a, s, e) => a.slice(s, e),
      SL: x0 => x0.navigator,
      SM: x0 => x0.code,
      SN: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      T: x0 => new Promise(x0),
      TB: (b, o) => new DataView(b, o),
      TC: (o, c) => o instanceof c,
      TD: (x0,x1) => x0.contains(x1),
      TE: x0 => new window.FinalizationRegistry(x0),
      TF: s => s.trimRight(),
      TG: (x0,x1) => { x0.oncomplete = x1 },
      TH: x0 => x0.wasmMemory,
      TI: (x0,x1) => { x0.scrollTop = x1 },
      TJ: (x0,x1) => x0.append(x1),
      TK: x0 => x0.abort(),
      TL: x0 => new Blob(x0),
      TM: x0 => x0.repeat,
      TN: x0 => x0.target,
      U: (x0,x1,x2) => x0.call(x1,x2),
      UB: (b, o, l) => new DataView(b, o, l),
      UC: (x0,x1) => x0.exec(x1),
      UD: (decoder, codeUnits) => decoder.decode(codeUnits),
      UE: (x0,x1) => x0.unregister(x1),
      UF: x0 => x0.blur(),
      UG: (x0,x1) => { x0.onsuccess = x1 },
      UH: () => globalThis.window._flutter_skwasmInstance,
      UI: (x0,x1,x2) => x0.setSelectionRange(x1,x2),
      UJ: (x0,x1,x2) => x0.insertRule(x1,x2),
      UK: (a, l) => a.length = l,
      UL: x0 => globalThis.fetch(x0),
      UM: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      UN: (x0,x1) => { x0.display = x1 },
      V: (constructor, args) => {
        const factoryFunction = constructor.bind.apply(
            constructor, [null, ...args]);
        return new factoryFunction();
      },
      VB: Function.prototype.call.bind(DataView.prototype.getFloat64),
      VC: x0 => x0.length,
      VD: () => new TextDecoder("utf-8", {fatal: true}),
      VE: x0 => x0.preventDefault(),
      VF: x0 => x0.button,
      VG: x0 => x0.result,
      VH: () => new TextDecoder(),
      VI: (x0,x1,x2) => x0.setSelectionRange(x1,x2),
      VJ: (x0,x1) => x0.add(x1),
      VK: x0 => x0.reload(),
      VL: x0 => x0.arrayBuffer(),
      VM: (x0,x1) => x0.querySelector(x1),
      VN: (x0,x1) => { x0.accept = x1 },
      W: x0 => new Array(x0),
      WB: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Float64Array) return 1;
        return 2;
      },
      WC: (x0,x1) => { x0.lastIndex = x1 },
      WD: () => new TextDecoder("utf-8", {fatal: false}),
      WE: x0 => x0.parent,
      WF: (x0,x1) => x0.prepend(x1),
      WG: (x0,x1,x2) => x0.put(x1,x2),
      WH: (map, o) => map.get(o),
      WI: s => {
        if (/[[\]{}()*+?.\\^$|]/.test(s)) {
            s = s.replace(/[[\]{}()*+?.\\^$|]/g, '\\$&');
        }
        return s;
      },
      WJ: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      WK: x0 => x0.location,
      WL: (x0,x1,x2,x3) => x0.putImageData(x1,x2,x3),
      WM: (x0,x1) => x0.getAttribute(x1),
      WN: (x0,x1) => { x0.multiple = x1 },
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
      XE: x0 => x0.timeStamp,
      XF: x0 => x0.parentElement,
      XG: (x0,x1,x2) => x0.open(x1,x2),
      XH: (d, digits) => d.toFixed(digits),
      XI: x0 => x0.keyCode,
      XJ: (x0,x1,x2) => x0.addEventListener(x1,x2),
      XK: (x0,x1) => x0.delete(x1),
      XL: x0 => x0.arrayBuffer(),
      XM: (x0,x1) => x0.debug(x1),
      XN: (x0,x1) => { x0.draggable = x1 },
      Y: (o0, o1) => [o0, o1],
      YB: (t, s) => t.set(s),
      YC: o => o instanceof RegExp,
      YD: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const setValue = dartInstance.exports.$wasmI8ArraySet;
        for (let i = 0; i < length; i++) {
          setValue(wasmArray, wasmArrayOffset + i, jsArray[jsArrayOffset + i]);
        }
      },
      YE: (x0,x1) => x0.hasAttribute(x1),
      YF: x0 => x0.innerHeight,
      YG: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      YH: x0 => x0.maxHeight,
      YI: (x0,x1) => x0.scrollIntoView(x1),
      YJ: x0 => x0.preventDefault(),
      YK: x0 => x0.exitFullscreen(),
      YL: (x0,x1) => x0.transferFromImageBitmap(x1),
      YM: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      YN: (x0,x1) => { x0.type = x1 },
      Z: (o0, o1, o2) => [o0, o1, o2],
      ZB: Function.prototype.call.bind(DataView.prototype.setFloat32),
      ZC: (string, times) => string.repeat(times),
      ZD: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const setValue = dartInstance.exports.$wasmI16ArraySet;
        for (let i = 0; i < length; i++) {
          setValue(wasmArray, wasmArrayOffset + i, jsArray[jsArrayOffset + i]);
        }
      },
      ZE: x0 => x0.type,
      ZF: x0 => x0.innerWidth,
      ZG: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      ZH: x0 => x0.maxWidth,
      ZI: x0 => x0.multiViewEnabled,
      ZJ: x0 => x0.createRange(),
      ZK: x0 => x0.requestFullscreen(),
      ZL: x0 => x0.rasterEndMilliseconds,
      ZM: x0 => ({createScriptURL: x0}),
      ZN: x0 => x0.close(),
      a: (o0, o1, o2, o3) => [o0, o1, o2, o3],
      aB: Function.prototype.call.bind(DataView.prototype.getFloat32),
      aC: x0 => x0.dotAll,
      aD: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const setValue = dartInstance.exports.$wasmI32ArraySet;
        for (let i = 0; i < length; i++) {
          setValue(wasmArray, wasmArrayOffset + i, jsArray[jsArrayOffset + i]);
        }
      },
      aE: (x0,x1) => x0.getModifierState(x1),
      aF: x0 => x0.height,
      aG: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      aH: x0 => x0.minHeight,
      aI: (x0,x1) => x0.replaceWith(x1),
      aJ: (x0,x1) => x0.selectNode(x1),
      aK: x0 => x0.documentElement,
      aL: x0 => x0.rasterStartMilliseconds,
      aM: (x0,x1,x2) => x0.createPolicy(x1,x2),
      aN: x0 => x0.disconnect(),
      b: (x0,x1,x2) => { x0[x1] = x2 },
      bB: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Float32Array) return 1;
        return 2;
      },
      bC: x0 => x0.unicode,
      bD: (s) => +s,
      bE: x0 => x0.buttons,
      bF: x0 => x0.width,
      bG: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      bH: x0 => x0.minWidth,
      bI: (x0,x1) => { x0.className = x1 },
      bJ: x0 => x0.getSelection(),
      bK: () => globalThis.document,
      bL: x0 => x0.imageBitmaps,
      bM: (x0,x1) => x0.createScriptURL(x1),
      bN: x0 => x0.remove(),
      c: o => o,
      cB: Function.prototype.call.bind(DataView.prototype.getUint32),
      cC: x0 => x0.ignoreCase,
      cD: s => {
        if (!/^\s*[+-]?(?:Infinity|NaN|(?:\.\d+|\d+(?:\.\d*)?)(?:[eE][+-]?\d+)?)\s*$/.test(s)) {
          return NaN;
        }
        return parseFloat(s);
      },
      cE: x0 => x0.ctrlKey,
      cF: x0 => x0.clientHeight,
      cG: (x0,x1) => { x0.onblocked = x1 },
      cH: x0 => x0.debugSkipFontRetryDelay,
      cI: (x0,x1) => { x0.tabIndex = x1 },
      cJ: x0 => x0.removeAllRanges(),
      cK: x0 => x0.fullscreenElement,
      cL: (x0,x1) => { x0.height = x1 },
      cM: (x0,x1) => x0.appendChild(x1),
      cN: (x0,x1) => { x0.src = x1 },
      d: (o, p) => o[p],
      dB: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Uint32Array) return 1;
        return 2;
      },
      dC: x0 => x0.multiline,
      dD: s => s.trim(),
      dE: x0 => x0.getBoundingClientRect(),
      dF: x0 => x0.clientWidth,
      dG: (x0,x1) => { x0.onerror = x1 },
      dH: x0 => x0.status,
      dI: (x0,x1) => { x0.action = x1 },
      dJ: (x0,x1) => x0.addRange(x1),
      dK: x0 => x0.fullscreenEnabled,
      dL: (x0,x1) => { x0.width = x1 },
      dM: (x0,x1) => { x0.nonce = x1 },
      dN: x0 => x0.pause(),
      e: () => globalThis,
      eB: Function.prototype.call.bind(DataView.prototype.getInt32),
      eC: (string, token) => string.split(token),
      eD: x0 => x0.classList,
      eE: x0 => x0.y,
      eF: x0 => x0.isConnected,
      eG: (x0,x1) => { x0.onupgradeneeded = x1 },
      eH: (x0,x1,x2) => x0.set(x1,x2),
      eI: (x0,x1) => { x0.method = x1 },
      eJ: () => globalThis.window,
      eK: (x0,x1) => { x0.href = x1 },
      eL: x0 => x0.convertToBlob(),
      eM: (x0,x1) => x0.querySelectorAll(x1),
      eN: x0 => x0.currentTime,
      f: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      fB: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Int32Array) return 1;
        return 2;
      },
      fC: o => o instanceof Array,
      fD: x0 => x0.relatedTarget,
      fE: x0 => x0.x,
      fF: x0 => x0.head,
      fG: (x0,x1) => x0.createObjectStore(x1),
      fH: x0 => x0.arrayBuffer(),
      fI: (x0,x1) => { x0.noValidate = x1 },
      fJ: (x0,x1) => { x0.innerText = x1 },
      fK: x0 => x0.close(),
      fL: (x0,x1,x2) => new ImageData(x0,x1,x2),
      fM: x0 => x0.nonce,
      fN: (x0,x1) => { x0.currentTime = x1 },
      g: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      gB: o => o instanceof Uint16Array,
      gC: (a, i) => a[i],
      gD: x0 => x0.hasFocus(),
      gE: x0 => x0.top,
      gF: (x0,x1) => { x0.content = x1 },
      gG: x0 => x0.indexedDB,
      gH: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof ArrayBuffer) return 1;
        if (globalThis.SharedArrayBuffer !== undefined &&
            o instanceof SharedArrayBuffer) {
          return 2;
        }
        return 3;
      },
      gI: x0 => x0.click(),
      gJ: x0 => x0.offsetY,
      gK: (x0,x1,x2) => x0.open(x1,x2),
      gL: (x0,x1) => x0.getContext(x1),
      gM: x0 => x0.document,
      gN: (x0,x1) => { x0.value = x1 },
      h: (x0,x1) => ({addView: x0,removeView: x1}),
      hB: Function.prototype.call.bind(DataView.prototype.getUint16),
      hC: a => a.length,
      hD: x0 => x0.shiftKey,
      hE: x0 => x0.left,
      hF: (x0,x1) => { x0.name = x1 },
      hG: () => globalThis.window,
      hH: (x0,x1) => x0.fetch(x1),
      hI: (x0,x1) => x0.getElementsByClassName(x1),
      hJ: x0 => x0.offsetX,
      hK: (x0,x1) => x0.renderButton(x1),
      hL: (x0,x1) => new OffscreenCanvas(x0,x1),
      hM: (x0,x1) => { x0.src = x1 },
      hN: x0 => x0.gain,
      i: (l, r) => l === r,
      iB: o => o instanceof Int16Array,
      iC: (x0,x1) => x0.test(x1),
      iD: x0 => x0.body,
      iE: x0 => x0.scrollTop,
      iF: (x0,x1) => x0.removeChild(x1),
      iG: (map, o, v) => map.set(o, v),
      iH: x0 => x0.fontFallbackBaseUrl,
      iI: (x0,x1) => x0.dispatchEvent(x1),
      iJ: x0 => x0.button,
      iK: (x0,x1,x2) => x0.renderButton(x1,x2),
      iL: x0 => x0.allocationSize(),
      iM: (x0,x1) => { x0.defer = x1 },
      iN: (x0,x1) => { x0.loop = x1 },
      j: x0 => x0.random(),
      jB: Function.prototype.call.bind(DataView.prototype.getInt16),
      jC: x0 => x0.userAgent,
      jD: x0 => x0.visibilityState,
      jE: x0 => x0.offsetTop,
      jF: x0 => x0.firstChild,
      jG: () => new WeakMap(),
      jH: (handle) => clearInterval(handle),
      jI: (x0,x1) => x0.createEvent(x1),
      jJ: x0 => x0.classList,
      jK: (x0,x1,x2,x3,x4,x5,x6,x7,x8) => ({type: x0,theme: x1,size: x2,text: x3,shape: x4,logo_alignment: x5,width: x6,locale: x7,click_listener: x8}),
      jL: (x0,x1) => x0.copyTo(x1),
      jM: x0 => x0.trustedTypes,
      jN: x0 => x0.resume(),
      k: o => o,
      kB: o => o instanceof Uint8ClampedArray,
      kC: x0 => x0.navigator,
      kD: (x0,x1,x2) => x0.removeEventListener(x1,x2),
      kE: x0 => x0.scrollLeft,
      kF: x0 => x0.viewConstraints,
      kG: () => Date.now(),
      kH: (ms, c) =>
      setInterval(() => dartInstance.exports.$invokeCallback(c), ms),
      kI: (x0,x1,x2,x3) => x0.initEvent(x1,x2,x3),
      kJ: (x0,x1) => { x0.height = x1 },
      kK: () => globalThis.google.accounts.id,
      kL: (x0,x1) => { x0.height = x1 },
      kM: () => globalThis.console,
      kN: x0 => x0.play(),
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
      lD: (a, l) => a.length = l,
      lE: x0 => x0.offsetLeft,
      lF: x0 => x0.hostElement,
      lG: () => typeof dartUseDateNowForTicks !== "undefined",
      lH: () => Date.now(),
      lI: x0 => x0.readText(),
      lJ: (x0,x1) => { x0.width = x1 },
      lK: (wasmFunction,f) => finalizeWrapper(f, function(x0,x1) { return wasmFunction(f,arguments.length,x0,x1) }),
      lL: (x0,x1) => { x0.width = x1 },
      lM: x0 => x0.trustedTypes,
      lN: x0 => x0.state,
      m: () => globalThis.Math,
      mB: Function.prototype.call.bind(DataView.prototype.setInt32),
      mC: Object.is,
      mD: x0 => x0.disconnect(),
      mE: x0 => x0.offsetParent,
      mF: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      mG: () => 1000 * performance.now(),
      mH: (x0,x1,x2,x3) => x0.pushState(x1,x2,x3),
      mI: x0 => x0.clipboard,
      mJ: x0 => x0.style,
      mK: x0 => new MutationObserver(x0),
      mL: (x0,x1) => x0.toDataURL(x1),
      mM: (wasmFunction,f) => finalizeWrapper(f, function() { return wasmFunction(f,arguments.length) }),
      mN: () => new AudioContext(),
      n: (x0,x1,x2,x3) => x0.addEventListener(x1,x2,x3),
      nB: Function.prototype.call.bind(DataView.prototype.setUint32),
      nC: x0 => x0.vendor,
      nD: x0 => new Intl.Locale(x0),
      nE: x0 => x0.offsetY,
      nF: x0 => ({runApp: x0}),
      nG: (o, t) => typeof o === t,
      nH: x0 => x0.history,
      nI: (x0,x1) => x0.writeText(x1),
      nJ: x0 => x0.sheet,
      nK: x0 => ({childList: x0}),
      nL: (x0,x1,x2,x3) => x0.drawImage(x1,x2,x3),
      nM: x0 => { globalThis.onGoogleLibraryLoad = x0 },
      nN: (x0,x1) => x0.createMediaElementSource(x1),
      o: b => !!b,
      oB: Function.prototype.call.bind(DataView.prototype.setInt16),
      oC: (x0,x1) => x0.createTextNode(x1),
      oD: x0 => x0.region,
      oE: x0 => x0.offsetX,
      oF: () => new AbortController(),
      oG: (x0,x1) => x0.get(x1),
      oH: x0 => x0.search,
      oI: x0 => x0.unlock(),
      oJ: x0 => x0.head,
      oK: (x0,x1,x2) => x0.observe(x1,x2),
      oL: (x0,x1,x2,x3,x4,x5,x6,x7,x8,x9) => x0.drawImage(x1,x2,x3,x4,x5,x6,x7,x8,x9),
      oM: (x0,x1) => { x0.id = x1 },
      oN: x0 => x0.createGain(),
      p: () => globalThis.document,
      pB: Function.prototype.call.bind(DataView.prototype.setUint16),
      pC: (x0,x1) => { x0.id = x1 },
      pD: x0 => x0.script,
      pE: (o, p, r) => o.replace(p, () => r),
      pF: (x0,x1,x2,x3,x4,x5) => ({method: x0,headers: x1,body: x2,credentials: x3,redirect: x4,signal: x5}),
      pG: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const setValue = dartInstance.exports.$wasmF32ArraySet;
        for (let i = 0; i < length; i++) {
          setValue(wasmArray, wasmArrayOffset + i, jsArray[jsArrayOffset + i]);
        }
      },
      pH: x0 => x0.location,
      pI: (x0,x1) => x0.lock(x1),
      pJ: () => globalThis.document,
      pK: (wasmFunction,f) => finalizeWrapper(f, function(x0,x1) { return wasmFunction(f,arguments.length,x0,x1) }),
      pL: (x0,x1) => x0.getContext(x1),
      pM: x0 => x0.disableAutoSelect(),
      pN: x0 => x0.createStereoPanner(),
      q: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      qB: Function.prototype.call.bind(DataView.prototype.setUint8),
      qC: (x0,x1) => { x0.nonce = x1 },
      qD: x0 => x0.language,
      qE: (o, p, r) => o.replaceAll(p, () => r),
      qF: (x0,x1) => globalThis.fetch(x0,x1),
      qG: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const setValue = dartInstance.exports.$wasmF64ArraySet;
        for (let i = 0; i < length; i++) {
          setValue(wasmArray, wasmArrayOffset + i, jsArray[jsArrayOffset + i]);
        }
      },
      qH: x0 => x0.pathname,
      qI: x0 => x0.orientation,
      qJ: x0 => x0.close(),
      qK: x0 => new ResizeObserver(x0),
      qL: x0 => x0.format,
      qM: (x0,x1) => x0.initialize(x1),
      qN: (x0,x1) => x0.connect(x1),
      r: (x0,x1) => x0.focus(x1),
      rB: Function.prototype.call.bind(DataView.prototype.setInt8),
      rC: x0 => x0.nonce,
      rD: x0 => x0.languages,
      rE: x0 => x0.deltaMode,
      rF: (x0,x1) => x0.get(x1),
      rG: Function.prototype.call.bind(DataView.prototype.getBigInt64),
      rH: (x0,x1,x2,x3) => x0.replaceState(x1,x2,x3),
      rI: (x0,x1) => x0.querySelector(x1),
      rJ: x0 => x0.height,
      rK: (x0,x1) => x0.observe(x1),
      rL: (x0,x1,x2,x3,x4) => x0.getImageData(x1,x2,x3,x4),
      rM: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      rN: x0 => x0.load(),
      s: () => ({}),
      sB: Function.prototype.call.bind(DataView.prototype.getInt8),
      sC: () => globalThis.window.flutterConfiguration,
      sD: (x0,x1) => x0.observe(x1),
      sE: x0 => x0.deltaY,
      sF: (wasmFunction,f) => finalizeWrapper(f, function(x0,x1,x2) { return wasmFunction(f,arguments.length,x0,x1,x2) }),
      sG: Function.prototype.call.bind(DataView.prototype.setBigInt64),
      sH: o => {
        const proto = Object.getPrototypeOf(o);
        return proto === Object.prototype || proto === null;
      },
      sI: (x0,x1) => { x0.title = x1 },
      sJ: x0 => x0.width,
      sK: x0 => x0.disconnect(),
      sL: x0 => x0.data,
      sM: (x0,x1,x2,x3,x4,x5,x6,x7,x8,x9,x10,x11,x12,x13,x14,x15,x16) => ({client_id: x0,auto_select: x1,callback: x2,login_uri: x3,native_callback: x4,cancel_on_tap_outside: x5,prompt_parent_id: x6,nonce: x7,context: x8,state_cookie_domain: x9,ux_mode: x10,allowed_parent_origin: x11,intermediate_iframe_close_callback: x12,itp_support: x13,login_hint: x14,hd: x15,use_fedcm_for_prompt: x16}),
      sN: x0 => x0.destination,
      t: (o, p, v) => o[p] = v,
      tB: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Int8Array) return 1;
        return 2;
      },
      tC: (x0,x1) => x0.attachShadow(x1),
      tD: (wasmFunction,f) => finalizeWrapper(f, function(x0,x1) { return wasmFunction(f,arguments.length,x0,x1) }),
      tE: x0 => x0.deltaX,
      tF: (x0,x1) => x0.forEach(x1),
      tG: (o, start, length) => new BigInt64Array(o.buffer, o.byteOffset + start, length),
      tH: o => Object.keys(o),
      tI: (x0,x1) => x0.vibrate(x1),
      tJ: (x0,x1,x2,x3,x4,x5) => x0.createImageBitmap(x1,x2,x3,x4,x5),
      tK: x0 => x0.height,
      tL: (o, p) => p in o,
      tM: x0 => x0.error,
      tN: x0 => x0.code,
      u: () => [],
      uB: (o, start, length) => new Float64Array(o.buffer, o.byteOffset + start, length),
      uC: (x0,x1) => x0.createElement(x1),
      uD: x0 => new ResizeObserver(x0),
      uE: x0 => x0.wheelDeltaY,
      uF: x0 => x0.name,
      uG: (x0,x1) => x0.requestAnimationFrame(x1),
      uH: x0 => x0.state,
      uI: x0 => x0.content,
      uJ: (x0,x1) => x0.createImageBitmap(x1),
      uK: x0 => x0.width,
      uL: x0 => x0.groups,
      uM: x0 => x0.credential,
      uN: x0 => x0.message,
      v: (a, i) => a.push(i),
      vB: (o, start, length) => new Float32Array(o.buffer, o.byteOffset + start, length),
      vC: x0 => x0.scale,
      vD: (x0,x1) => x0.getPropertyValue(x1),
      vE: x0 => x0.wheelDeltaX,
      vF: x0 => x0.statusText,
      vG: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      vH: x0 => x0.hash,
      vI: x0 => x0.document,
      vJ: x0 => new Blob(x0),
      vK: x0 => x0.contentRect,
      vL: (x0,x1) => x0.createElement(x1),
      vM: () => globalThis.removeSplashFromWeb(),
      vN: x0 => x0.error,
      w: x0 => new Int8Array(x0),
      wB: (o, start, length) => new Uint32Array(o.buffer, o.byteOffset + start, length),
      wC: x0 => x0.visualViewport,
      wD: x0 => globalThis.parseFloat(x0),
      wE: x0 => x0.bottom,
      wF: x0 => x0.url,
      wG: x0 => x0.now(),
      wH: x0 => x0.state,
      wI: (a, i) => a.splice(i, 1)[0],
      wJ: x0 => x0.close(),
      wK: (x0,x1) => x0.item(x1),
      wL: (x0,x1,x2) => x0.setAttribute(x1,x2),
      wM: x0 => x0.body,
      wN: x0 => x0.duration,
      x: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const getValue = dartInstance.exports.$wasmI8ArrayGet;
        for (let i = 0; i < length; i++) {
          jsArray[jsArrayOffset + i] = getValue(wasmArray, wasmArrayOffset + i);
        }
      },
      xB: (o, start, length) => new Int32Array(o.buffer, o.byteOffset + start, length),
      xC: x0 => x0.devicePixelRatio,
      xD: (x0,x1) => x0.getComputedStyle(x1),
      xE: x0 => x0.right,
      xF: x0 => x0.status,
      xG: x0 => x0.performance,
      xH: (x0,x1) => x0.go(x1),
      xI: (x0,x1,x2) => x0.insertBefore(x1,x2),
      xJ: x0 => x0.naturalHeight,
      xK: x0 => x0.length,
      xL: (x0,x1) => x0.append(x1),
      xM: x0 => ({type: x0}),
      xN: (x0,x1) => { x0.playbackRate = x1 },
      y: x0 => new Uint8Array(x0),
      yB: (o, start, length) => new Uint16Array(o.buffer, o.byteOffset + start, length),
      yC: x0 => x0.height,
      yD: x0 => x0.documentElement,
      yE: x0 => x0.clientY,
      yF: x0 => x0.cancel(),
      yG: x0 => new Uint8Array(x0),
      yH: (x0,x1) => x0.querySelectorAll(x1),
      yI: x0 => x0.id,
      yJ: x0 => x0.naturalWidth,
      yK: x0 => x0.addedNodes,
      yL: () => new Array(),
      yM: (x0,x1) => new Blob(x0,x1),
      yN: (x0,x1) => { x0.crossOrigin = x1 },
      z: x0 => new Uint8ClampedArray(x0),
      zB: (o, start, length) => new Int16Array(o.buffer, o.byteOffset + start, length),
      zC: x0 => x0.width,
      zD: x0 => x0.computedStyleMap(),
      zE: x0 => x0.clientX,
      zF: x0 => x0.getReader(),
      zG: (x0,x1,x2) => x0.slice(x1,x2),
      zH: (x0,x1) => x0.removeProperty(x1),
      zI: x0 => x0.offsetHeight,
      zJ: (x0,x1) => { x0.src = x1 },
      zK: (wasmFunction,f) => finalizeWrapper(f, function() { return wasmFunction(f,arguments.length) }),
      zL: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      zM: x0 => globalThis.URL.createObjectURL(x0),
      zN: (x0,x1) => { x0.preload = x1 },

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
