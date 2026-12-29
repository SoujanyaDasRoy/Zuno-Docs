// The home page runs this before anything is drawn. It is a file of its own because public/_headers allows no scripts inside a page.

// The app used to live at this address. A link from then, such as /#/doc/night, still opens its document.
if (location.hash.startsWith('#/')) location.replace('app/' + location.hash);
// Someone who has Zuno in this browser comes to open it, not to start.
try {
  for (const name of ['started', 'account']) document.documentElement.classList.toggle('has-' + name, !!JSON.parse(localStorage.getItem('zuno.' + name)));
} catch {}
