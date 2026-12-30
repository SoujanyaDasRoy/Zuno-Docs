// The home page runs this before anything is drawn. It is a file of its own because public/_headers allows no scripts inside a page.

// The app used to live at the first address. A link from then, such as /#/doc/night, still opens its document.
if (location.hash.startsWith('#/')) location.replace('app/' + location.hash);
