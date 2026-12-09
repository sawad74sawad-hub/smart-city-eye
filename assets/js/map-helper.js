/**
 * Smart City Eye - مساعد الخرائط (Leaflet)
 * - طبقتان: صور الأقمار الصناعية مع أسماء الشوارع (الافتراضية) + خريطة الشوارع
 * - لا يعتمد على بلاطات openstreetmap.org المباشرة لأنها تحجب الطلبات القادمة من file://
 * - دبابيس ملونة حسب حالة البلاغ، ومفتاح ألوان (Legend)
 * يتطلب تحميل Leaflet قبله، وstore.js (للمتغير CITY).
 */
(function () {
  'use strict';

  var STATUS = {
    submitted:    { color: '#0369a1', label: 'تم الإرسال' },
    under_review: { color: '#d97706', label: 'قيد المراجعة' },
    in_progress:  { color: '#7c3aed', label: 'قيد المعالجة' },
    resolved:     { color: '#15803d', label: 'تمت المعالجة' },
    rejected:     { color: '#b91c1c', label: 'مرفوض' }
  };

  (function injectCss() {
    var css = '.sce-pin{background:none;border:none}' +
      '.sce-legend{background:#fff;padding:8px 10px;border-radius:8px;box-shadow:0 1px 6px rgba(0,0,0,.25);font:12px Tajawal,sans-serif;direction:rtl;line-height:1.9}' +
      '.sce-legend i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-left:6px;vertical-align:middle}' +
      '.sce-map-note{position:absolute;z-index:500;inset:auto 8px 8px 8px;background:#fffbeb;color:#92400e;border:1px solid #fde68a;border-radius:8px;padding:6px 10px;font:12px Tajawal,sans-serif;direction:rtl;display:none}';
    var el = document.createElement('style'); el.textContent = css; document.head.appendChild(el);
  })();

  function pin(status) {
    var c = (STATUS[status] || STATUS.submitted).color;
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="30" height="40" viewBox="0 0 30 40">' +
      '<path d="M15 39C15 39 2 24.5 2 14.5a13 13 0 0 1 26 0C28 24.5 15 39 15 39z" fill="' + c + '" stroke="#fff" stroke-width="2.5"/>' +
      '<circle cx="15" cy="14.5" r="5" fill="#fff"/></svg>';
    return L.divIcon({ className: 'sce-pin', html: svg, iconSize: [30, 40], iconAnchor: [15, 39], popupAnchor: [0, -34] });
  }

  function create(elId, center, zoom) {
    var c = center || (window.CITY && window.CITY.center) || [32.5128, 45.8182];
    var map = L.map(elId, { zoomControl: true }).setView(c, zoom || (window.CITY && window.CITY.zoom) || 13);

    var sat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      { maxZoom: 20, maxNativeZoom: 18, attribution: 'صور: Esri, Maxar, Earthstar Geographics' });
    var labels = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
      { maxZoom: 20, maxNativeZoom: 18 });
    var streets = L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
      { subdomains: 'abcd', maxZoom: 20, attribution: '&copy; مساهمو OpenStreetMap &copy; CARTO' });

    var hybrid = L.layerGroup([sat, labels]).addTo(map);
    L.control.layers({ 'صور الأقمار الصناعية': hybrid, 'خريطة الشوارع': streets }, null, { position: 'topleft' }).addTo(map);
    L.control.scale({ imperial: false, position: 'bottomleft' }).addTo(map);

    // تنبيه لطيف عند تعذر تحميل البلاطات (بدون إنترنت أو حجب)
    var box = map.getContainer(); var fails = 0, ok = 0;
    var note = document.createElement('div'); note.className = 'sce-map-note';
    note.textContent = 'تعذر تحميل الخريطة. تحقق من الاتصال بالإنترنت، ويمكنك متابعة التقديم بكتابة العنوان يدوياً.';
    box.appendChild(note);
    [sat, streets].forEach(function (l) {
      l.on('tileload', function () { ok++; note.style.display = 'none'; });
      l.on('tileerror', function () { fails++; if (!ok && fails > 3) note.style.display = 'block'; });
    });
    return map;
  }

  function addLegend(map) {
    if (map._sceLegend) return;
    var ctl = L.control({ position: 'bottomright' });
    ctl.onAdd = function () {
      var d = L.DomUtil.create('div', 'sce-legend');
      d.innerHTML = Object.keys(STATUS).map(function (k) { return '<div><i style="background:' + STATUS[k].color + '"></i>' + STATUS[k].label + '</div>'; }).join('');
      return d;
    };
    ctl.addTo(map); map._sceLegend = ctl;
  }

  function gmapsUrl(lat, lng) { return 'https://www.google.com/maps?q=' + lat + ',' + lng; }

  window.MapHelper = { create: create, pin: pin, addLegend: addLegend, gmapsUrl: gmapsUrl, STATUS: STATUS };
})();
