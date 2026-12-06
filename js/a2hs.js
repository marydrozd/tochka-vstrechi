(function () {
    try {
        var ua = navigator.userAgent || '';
        var isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
        var isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|YaBrowser|OPiOS/.test(ua);
        var standalone = window.navigator.standalone === true ||
            (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
        var inAndroidApp = /TochkaVstrechiApp/.test(ua);
        var key = 'tochka_a2hs_hidden';
        var hidden = false;
        try { hidden = localStorage.getItem(key) === '1'; } catch (e) {}
        if (!isIOS || !isSafari || standalone || inAndroidApp || hidden) return;
        var box = document.getElementById('a2hs');
        setTimeout(function () { if (typeof currentScreen !== 'undefined' && currentScreen === 'download') return; box.classList.add('show'); }, 4000);
        document.getElementById('a2hsClose').addEventListener('click', function () {
            box.classList.remove('show');
            try { localStorage.setItem(key, '1'); } catch (e) {}
        });
    } catch (e) {}
})();
