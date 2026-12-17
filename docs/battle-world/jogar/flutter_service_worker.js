'use strict';
const MANIFEST = 'flutter-app-manifest';
const TEMP = 'flutter-temp-cache';
const CACHE_NAME = 'flutter-app-cache';

const RESOURCES = {"version.json": "0de6d1655f74fa73d30833ca2a6f19c2",
"assets/shaders/ink_sparkle.frag": "ecc85a2e95f5e9f53123dcaf8cb9b6ce",
"assets/shaders/stretch_effect.frag": "40d68efbbf360632f614c731219e95f0",
"assets/assets/audio/musica_b.ogg": "8164b797301684ab4c7f9c17a86fd433",
"assets/assets/audio/musica_a.ogg": "f13fc889f907cb8f8c651d649354ead0",
"assets/assets/audio/cartas_b.ogg": "f17c66523214b0d06b03ce457f4bb3d0",
"assets/assets/audio/cartas_c.ogg": "d8fd387448ba43f78b87d58c35676162",
"assets/assets/audio/ataque_c.ogg": "4e49ef9e2c96d8bee1fec44939672ad9",
"assets/assets/audio/musica_c.ogg": "cde5f830145c08a410df59c7dc1b67eb",
"assets/assets/audio/ataque_b.ogg": "437de459fde7a07ede69e42948f8e051",
"assets/assets/audio/cartas_a.ogg": "5a5c3f06c0d86e66edf7f9432cf3a3b1",
"assets/assets/audio/ataque_a.ogg": "527853f4ab0dfd0d8cdd35e254ec3f2e",
"assets/assets/audio/remanejar_b.ogg": "916860279af1eff66f955b37622bcbf9",
"assets/assets/audio/remanejar_a.ogg": "872a964d60627ca98719e6ba739aa37f",
"assets/assets/audio/toque.ogg": "6f276800c659fa2d137135d8c98b824b",
"assets/assets/audio/remanejar_c.ogg": "037c3885fb8d38504bc170c61bb7755a",
"assets/assets/fonts/Rajdhani-Bold.ttf": "e47853a6babeac4f1aefd0d92b396bfd",
"assets/assets/fonts/Inter-SemiBold.ttf": "47643e6a17676722797e1da6c701576a",
"assets/assets/fonts/Orbitron-Bold.ttf": "630988fa8fa149ea2ac934bd5b60e023",
"assets/assets/fonts/Inter-Regular.ttf": "13fdb3583898ce802610f08718c06e3f",
"assets/assets/fonts/Rajdhani-Medium.ttf": "c2879e8261436f92a70753cf8784380a",
"assets/assets/fonts/Orbitron-Black.ttf": "db444882f8de4358855f40da8bcefe29",
"assets/assets/fonts/Inter-Bold.ttf": "405e792ab30c838a6e22205ac2ffac12",
"assets/assets/fonts/Rajdhani-SemiBold.ttf": "199e3623690bf2235928af1c7cc69514",
"assets/assets/maps/world.json": "d359b7e9c17e3fa2f15aecc465b72d5d",
"assets/assets/avatars/figures/comandante.svg": "42c85d9fc70a9f302739a23e0beee4cb",
"assets/assets/avatars/figures/general.svg": "f11b7820a26f8927c49db17b2da0d667",
"assets/assets/avatars/figures/soldado.svg": "be0789b69fa92dcaf4bb9601c2a89d68",
"assets/assets/avatars/figures/soldada.svg": "e48fbbb59e4eb3430727b3519ae800a4",
"assets/assets/avatars/figures/operadora.svg": "188002b03e48203613b31fb8c94f04b1",
"assets/assets/avatars/figures/boina.svg": "174e9419f27c6c3a6ebee821547ca23e",
"assets/assets/avatars/figures/tanquista.svg": "2c79cfabb22e31c88083bd89be7fb963",
"assets/assets/avatars/figures/especial.svg": "bb7443d26d17745e6614a4e826dd0cd2",
"assets/assets/avatars/figures/aviadora.svg": "993dd10225efb9bef6225c1d9da651d7",
"assets/assets/avatars/figures/piloto.svg": "119092264ef154dce3f9d576efd295ba",
"assets/assets/avatars/figures/almirante.svg": "27606d6dd90565bb41222e23f4dbd9c2",
"assets/assets/avatars/figures/atirador.svg": "632815f6c7f7a789a882633ff9752e7b",
"assets/assets/avatars/frames/sargento.svg": "1e6a3768270047d912c3d44e8d62c5a3",
"assets/assets/avatars/frames/general.svg": "24b4f62459bec25eddbb39bd1f6d7b88",
"assets/assets/avatars/frames/capitao.svg": "8d7abb0007577525fe45100217ef60a4",
"assets/assets/avatars/frames/major.svg": "98abf6e586065b01075a2fb643288d58",
"assets/assets/avatars/frames/coronel.svg": "f6a9f700e3790fcbcd08d7c51aaf812b",
"assets/assets/avatars/frames/tenente.svg": "5c01946306b9b258f458bd470cdb9835",
"assets/assets/avatars/frames/cabo.svg": "025d9bb429cc3593e8f87fbc8a96d7d3",
"assets/assets/avatars/frames/recruta.svg": "b93968daa24eda4d80afab31dbccf007",
"assets/assets/legal/privacidade_pt.md": "a632683d53eae5c080f7d7d6004dde82",
"assets/assets/legal/termos_pt.md": "c87dd4bf430b9c2faa21e3a77a459dba",
"assets/assets/brand/wordmark.svg": "fb747646fa47e785e73cbf08430e695d",
"assets/assets/brand/glic_games_negativo.png": "4b0e871c5b36754fdd831b306e1b8b2b",
"assets/assets/brand/menu_bg.jpg": "04429cdd4072227fc3090ffce42153cf",
"assets/fonts/MaterialIcons-Regular.otf": "97abe369dbd8b7cf2038e92cca59b5ae",
"assets/AssetManifest.bin.json": "b03762946ed3a12c2b05860adc28cad2",
"assets/FontManifest.json": "f024498beb06b7d41e149335908787c1",
"assets/AssetManifest.bin": "86d3e4f8b439d7c5f3e629b9cd25db48",
"assets/NOTICES": "a69a058fb692a4339dd9f3db85822135",
"flutter.js": "24bc71911b75b5f8135c949e27a2984e",
"main.dart.js": "83bd016459958a759026957131ac9e5b",
"index.html": "fa655d83bed410ecd25bd9bb86f64926",
"/": "fa655d83bed410ecd25bd9bb86f64926",
"icons/Icon-maskable-192.png": "1ea6bc44f10a490eeac890ac8b6d385a",
"icons/Icon-192.png": "1ea6bc44f10a490eeac890ac8b6d385a",
"icons/Icon-maskable-512.png": "376638ba1b4b689c05faf520972a4130",
"icons/Icon-512.png": "376638ba1b4b689c05faf520972a4130",
"favicon.png": "cb79b5a7ba2e47c1346398a29cfea367",
"flutter_bootstrap.js": "2898a5706703a27b92e82784225a2caa",
"canvaskit/skwasm_heavy.js": "740d43a6b8240ef9e23eed8c48840da4",
"canvaskit/canvaskit.js.symbols": "a3c9f77715b642d0437d9c275caba91e",
"canvaskit/canvaskit.wasm": "9b6a7830bf26959b200594729d73538e",
"canvaskit/skwasm.js.symbols": "3a4aadf4e8141f284bd524976b1d6bdc",
"canvaskit/skwasm.wasm": "7e5f3afdd3b0747a1fd4517cea239898",
"canvaskit/skwasm.js": "8060d46e9a4901ca9991edd3a26be4f0",
"canvaskit/skwasm_heavy.wasm": "b0be7910760d205ea4e011458df6ee01",
"canvaskit/skwasm_heavy.js.symbols": "0755b4fb399918388d71b59ad390b055",
"canvaskit/chromium/canvaskit.js.symbols": "e2d09f0e434bc118bf67dae526737d07",
"canvaskit/chromium/canvaskit.wasm": "a726e3f75a84fcdf495a15817c63a35d",
"canvaskit/chromium/canvaskit.js": "a80c765aaa8af8645c9fb1aae53f9abf",
"canvaskit/canvaskit.js": "8331fe38e66b3a898c4f37648aaf7ee2",
"manifest.json": "cefa03e8aab5e31715aeb46efd62b076"};
// The application shell files that are downloaded before a service worker can
// start.
const CORE = ["main.dart.js",
"index.html",
"flutter_bootstrap.js",
"assets/AssetManifest.bin.json",
"assets/FontManifest.json"];

// During install, the TEMP cache is populated with the application shell files.
self.addEventListener("install", (event) => {
  self.skipWaiting();
  return event.waitUntil(
    caches.open(TEMP).then((cache) => {
      return cache.addAll(
        CORE.map((value) => new Request(value, {'cache': 'reload'})));
    })
  );
});
// During activate, the cache is populated with the temp files downloaded in
// install. If this service worker is upgrading from one with a saved
// MANIFEST, then use this to retain unchanged resource files.
self.addEventListener("activate", function(event) {
  return event.waitUntil(async function() {
    try {
      var contentCache = await caches.open(CACHE_NAME);
      var tempCache = await caches.open(TEMP);
      var manifestCache = await caches.open(MANIFEST);
      var manifest = await manifestCache.match('manifest');
      // When there is no prior manifest, clear the entire cache.
      if (!manifest) {
        await caches.delete(CACHE_NAME);
        contentCache = await caches.open(CACHE_NAME);
        for (var request of await tempCache.keys()) {
          var response = await tempCache.match(request);
          await contentCache.put(request, response);
        }
        await caches.delete(TEMP);
        // Save the manifest to make future upgrades efficient.
        await manifestCache.put('manifest', new Response(JSON.stringify(RESOURCES)));
        // Claim client to enable caching on first launch
        self.clients.claim();
        return;
      }
      var oldManifest = await manifest.json();
      var origin = self.location.origin;
      for (var request of await contentCache.keys()) {
        var key = request.url.substring(origin.length + 1);
        if (key == "") {
          key = "/";
        }
        // If a resource from the old manifest is not in the new cache, or if
        // the MD5 sum has changed, delete it. Otherwise the resource is left
        // in the cache and can be reused by the new service worker.
        if (!RESOURCES[key] || RESOURCES[key] != oldManifest[key]) {
          await contentCache.delete(request);
        }
      }
      // Populate the cache with the app shell TEMP files, potentially overwriting
      // cache files preserved above.
      for (var request of await tempCache.keys()) {
        var response = await tempCache.match(request);
        await contentCache.put(request, response);
      }
      await caches.delete(TEMP);
      // Save the manifest to make future upgrades efficient.
      await manifestCache.put('manifest', new Response(JSON.stringify(RESOURCES)));
      // Claim client to enable caching on first launch
      self.clients.claim();
      return;
    } catch (err) {
      // On an unhandled exception the state of the cache cannot be guaranteed.
      console.error('Failed to upgrade service worker: ' + err);
      await caches.delete(CACHE_NAME);
      await caches.delete(TEMP);
      await caches.delete(MANIFEST);
    }
  }());
});
// The fetch handler redirects requests for RESOURCE files to the service
// worker cache.
self.addEventListener("fetch", (event) => {
  if (event.request.method !== 'GET') {
    return;
  }
  var origin = self.location.origin;
  var key = event.request.url.substring(origin.length + 1);
  // Redirect URLs to the index.html
  if (key.indexOf('?v=') != -1) {
    key = key.split('?v=')[0];
  }
  if (event.request.url == origin || event.request.url.startsWith(origin + '/#') || key == '') {
    key = '/';
  }
  // If the URL is not the RESOURCE list then return to signal that the
  // browser should take over.
  if (!RESOURCES[key]) {
    return;
  }
  // If the URL is the index.html, perform an online-first request.
  if (key == '/') {
    return onlineFirst(event);
  }
  event.respondWith(caches.open(CACHE_NAME)
    .then((cache) =>  {
      return cache.match(event.request).then((response) => {
        // Either respond with the cached resource, or perform a fetch and
        // lazily populate the cache only if the resource was successfully fetched.
        return response || fetch(event.request).then((response) => {
          if (response && Boolean(response.ok)) {
            cache.put(event.request, response.clone());
          }
          return response;
        });
      })
    })
  );
});
self.addEventListener('message', (event) => {
  // SkipWaiting can be used to immediately activate a waiting service worker.
  // This will also require a page refresh triggered by the main worker.
  if (event.data === 'skipWaiting') {
    self.skipWaiting();
    return;
  }
  if (event.data === 'downloadOffline') {
    downloadOffline();
    return;
  }
});
// Download offline will check the RESOURCES for all files not in the cache
// and populate them.
async function downloadOffline() {
  var resources = [];
  var contentCache = await caches.open(CACHE_NAME);
  var currentContent = {};
  for (var request of await contentCache.keys()) {
    var key = request.url.substring(origin.length + 1);
    if (key == "") {
      key = "/";
    }
    currentContent[key] = true;
  }
  for (var resourceKey of Object.keys(RESOURCES)) {
    if (!currentContent[resourceKey]) {
      resources.push(resourceKey);
    }
  }
  return contentCache.addAll(resources);
}
// Attempt to download the resource online before falling back to
// the offline cache.
function onlineFirst(event) {
  return event.respondWith(
    fetch(event.request).then((response) => {
      return caches.open(CACHE_NAME).then((cache) => {
        cache.put(event.request, response.clone());
        return response;
      });
    }).catch((error) => {
      return caches.open(CACHE_NAME).then((cache) => {
        return cache.match(event.request).then((response) => {
          if (response != null) {
            return response;
          }
          throw error;
        });
      });
    })
  );
}
