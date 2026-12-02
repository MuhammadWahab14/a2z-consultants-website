/* Google Tag Manager. Data layer is created straight away; the container loads once the page has finished loading,
   so it never competes with the hero image and CSS for bandwidth (kept as a file so the strict CSP needs no inline script). */
window.dataLayer = window.dataLayer || [];
function gtag() { dataLayer.push(arguments); }
gtag('js', new Date());
(function () {
  function loadGtm() {
    if (window.__gtmLoaded) return; window.__gtmLoaded = true;
    dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    var s = document.createElement('script');
    s.async = true; s.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-KQ8P7C3C';
    document.head.appendChild(s);
  }
  function whenIdle() { ('requestIdleCallback' in window) ? requestIdleCallback(loadGtm, { timeout: 2500 }) : setTimeout(loadGtm, 1200); }
  if (document.readyState === 'complete') whenIdle(); else addEventListener('load', whenIdle);
})();
