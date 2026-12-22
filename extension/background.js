const HOST = 'com.downloadyt.host';

chrome.runtime.onConnect.addListener((page) => {
  let pageOpen = true;
  page.onDisconnect.addListener(() => {
    pageOpen = false;
  });

  const send = (message) => {
    if (pageOpen) page.postMessage(message);
  };

  page.onMessage.addListener((request) => {
    // The native port outlives the page port, so closing the tab does not cancel a download.
    const native = chrome.runtime.connectNative(HOST);
    native.onMessage.addListener(send);
    native.onDisconnect.addListener(() => {
      send({ type: 'closed', error: chrome.runtime.lastError?.message });
    });
    native.postMessage(request);
  });
});
