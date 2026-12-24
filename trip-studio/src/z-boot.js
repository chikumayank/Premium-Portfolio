/* ---------- boot ---------- */
(async()=>{renderNav();await (document.fonts?.ready||Promise.resolve());await loadSample();go(location.hash.slice(1)||'home');if(typeof cloudBoot==='function')cloudBoot()})();
