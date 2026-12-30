/** Give every page of this browser all six yards in Endless, as after enough shifts. */
export function openYards(browser) {
  const plain = browser.newPage.bind(browser);
  browser.newPage = async (options) => {
    const tab = await plain(options);
    await tab.addInitScript(() => {
      if (!localStorage.getItem('switchyard.endless')) localStorage.setItem('switchyard.endless', 'hairpin,flyover,tunnel,points,corners,roads');
    });
    return tab;
  };
  return browser;
}
