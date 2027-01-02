/* Cairo CS Planet router 2026-12-31: real paths over the existing hash app.
   Converts /playlists, /playlist/<id>, /videos, /video/<id>,
   /video/<id>/transcript, /doctors, /doctor/<name>, /material, /contact
   to the internal hash the app already understands, and keeps the visible
   path canonical when the hash changes. Old hash links keep working. */
(function () {
  var TAB_PATH = { subjects: '/subjects', playlists: '/playlists', videos: '/videos', doctors: '/doctors', material: '/material', contact: '/contact' };
  function hashForPath(p) {
    var m;
    if (p === '/' || p === '/index.html') return '';
    if (p === '/subjects') return '#tab-subjects';
    if (p === '/playlists') return '#tab-playlists';
    if (p === '/videos') return '#tab-videos';
    if (p === '/doctors') return '#tab-doctors';
    if (p === '/material') return '#tab-material';
    if (p === '/contact') return '#tab-contact';
    if ((m = p.match(/^\/subject\/(.+)$/))) return '#material-subject=' + m[1];
    if ((m = p.match(/^\/playlist\/(.+)$/))) return '#subject=' + m[1];
    if ((m = p.match(/^\/video\/([\w-]+)\/transcript$/))) return '#transcript=' + m[1];
    if ((m = p.match(/^\/video\/([\w-]+)$/))) return '#video=' + m[1];
    if ((m = p.match(/^\/doctor\/(.+)$/))) return '#doctor=' + m[1];
    return null;
  }
  function pathForHash(h) {
    var m;
    if (!h || h === '#') return '/';
    if ((m = h.match(/^#tab-(subjects|playlists|videos|doctors|material|contact)$/))) return TAB_PATH[m[1]];
    if ((m = h.match(/^#material-subject=(.+)$/))) return '/subject/' + m[1];
    if ((m = h.match(/^#subject=(.+)$/))) return '/playlist/' + m[1];
    if ((m = h.match(/^#video=([\w-]+)(?:@.+)?$/))) return '/video/' + m[1];
    if ((m = h.match(/^#transcript=([\w-]+)$/))) return '/video/' + m[1] + '/transcript';
    if ((m = h.match(/^#doctor=(.+)$/))) return '/doctor/' + m[1];
    return null;
  }
  // entry via a real path: seed the internal hash before the app boots
  if (!location.hash) {
    var h = hashForPath(location.pathname);
    if (h) try{history.replaceState(null, '', location.pathname + h);}catch(_){}
  }
  // keep visible path canonical as the app navigates by hash
  function sync() {
    /* a clean detail/tab path with no hash is already canonical; the delayed
       popstate sync must not bounce it back to '/' */
    if (!location.hash && hashForPath(location.pathname)) return;
    var p = pathForHash(location.hash);
    if (p && p !== location.pathname) {
      try{history.replaceState(null, '', p);}catch(_){}
    }
  }
  window.addEventListener('hashchange', sync);
  window.addEventListener('popstate', function () { setTimeout(sync, 0); });
  document.addEventListener('DOMContentLoaded', function () {
    sync();
  });
})();
