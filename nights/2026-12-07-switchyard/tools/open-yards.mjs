/** Give every page of this browser all six yards in Endless, as after enough shifts.
 *  It only answers when the game asks. A script that touches the storage of a file before the page
 *  is there can leave the page with an empty one, and the save it should have found is gone. */
export function openYards(browser) {
  const plain = browser.newPage.bind(browser);
  browser.newPage = async (options) => {
    const tab = await plain(options);
    await tab.addInitScript(() => {
      const real = Storage.prototype.getItem;
      Storage.prototype.getItem = function getItem(key) {
        return real.call(this, key) ?? (key === 'switchyard.endless' ? 'hairpin,flyover,tunnel,points,corners,roads' : null);
      };
    });
    return tab;
  };
  return browser;
}
