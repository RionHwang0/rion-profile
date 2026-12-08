const destination = new URL("https://selfdeveloper01.com/");
destination.pathname = window.location.pathname;
destination.search = window.location.search;
destination.hash = window.location.hash;
window.location.replace(destination.href);
