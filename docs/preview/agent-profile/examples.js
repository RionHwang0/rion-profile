const tablist = document.querySelector('.switch');
const tabs = [...tablist.querySelectorAll('button')];
const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));

function select(index) {
  for (const [i, tab] of tabs.entries()) {
    const selected = i === index;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
    panels[i].hidden = !selected;
  }
}

tablist.setAttribute('role', 'tablist');
for (const [i, tab] of tabs.entries()) {
  tab.setAttribute('role', 'tab');
  panels[i].setAttribute('role', 'tabpanel');
  panels[i].setAttribute('aria-labelledby', tab.id);
  panels[i].removeAttribute('aria-label');
  tab.addEventListener('click', () => select(i));
  tab.addEventListener('keydown', (event) => {
    const destinations = {
      ArrowLeft: (i - 1 + tabs.length) % tabs.length,
      ArrowRight: (i + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    };
    if (!Object.hasOwn(destinations, event.key)) return;
    event.preventDefault();
    const destination = destinations[event.key];
    select(destination);
    tabs[destination].focus();
  });
}
select(0);
tablist.hidden = false;
