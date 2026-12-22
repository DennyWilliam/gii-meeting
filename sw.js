// Service worker MyWorking: menyimpan aplikasi (bukan data) supaya bisa dibuka tanpa internet.
// Data bisnis disimpan di IndexedDB oleh index.html; permintaan ke Supabase tidak disentuh di sini.
// Naikkan VERSION kalau isi folder vendor/ atau icons/ berubah.
const VERSION="mw-1";
const FILES=["./","manifest.webmanifest","icons/icon-192.png","icons/icon-512.png","icons/apple-touch-icon.png","vendor/xlsx.full.min.js","vendor/chart.umd.js"];

self.addEventListener("install",e=>{
  e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:"reload"})))).then(()=>self.skipWaiting()));
});
self.addEventListener("activate",e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("mw-")&&k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});

// Halaman: ambil versi terbaru dulu, pakai salinan kalau offline atau internet lambat (>4 detik)
async function page(e){
  const c=await caches.open(VERSION);
  const fresh=fetch(e.request).then(async r=>{if(r.ok&&!r.redirected&&r.type==="basic")await c.put("./",r.clone());return r;});
  e.waitUntil(fresh.catch(()=>{}));
  const old=await c.match("./");
  if(!old)return fresh;
  const slow=new Promise(res=>setTimeout(()=>res(old),4000));
  return Promise.race([fresh.then(r=>r.ok?r:old).catch(()=>old),slow]);
}
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=="GET"||u.origin!==location.origin)return;
  if(e.request.mode==="navigate"){
    if(u.href.split(/[?#]/)[0].replace(/index\.html$/,"")===self.registration.scope)e.respondWith(page(e));
    return;
  }
  e.respondWith(caches.open(VERSION).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)));
});
