/* ============================================================
   CMS dashboard chart colours  (runs in the page's MAIN world)

   The Attendance Summary on the CMS dashboard is a Chart.js 4 canvas
   with colours fixed in its options: grey axis text, a #eef1f5 grid and
   Chart.js's default tooltip. CSS cannot reach into a canvas, so in dark
   mode the axis text and the grid nearly vanish. This script reads our
   theme tokens and writes them into the chart's options.

   It has to run in the page's own JavaScript world to see the chart
   (window.attendanceSummaryChart), so it has no access to chrome.* or to
   theme-core.js. Instead it watches <html>, where theme-core.js puts the
   lms-dark/lms-manga classes and the palette variables.
   The bar colours and the white percentage labels stay as the CMS drew
   them: they read on both backgrounds.
   ============================================================ */
(function () {
  'use strict';

  var ROOT = document.documentElement;
  var CANVAS_ID = 'attendanceSummaryCanvas';

  if (!document.getElementById(CANVAS_ID)) return;

  function token(styles, name, fallback) {
    var value = styles.getPropertyValue(name).trim();
    return value || fallback;
  }

  function currentChart() {
    var chart = window.attendanceSummaryChart;
    if (chart && chart.options) return chart;
    if (window.Chart && typeof window.Chart.getChart === 'function') {
      return window.Chart.getChart(CANVAS_ID) || null;
    }
    return null;
  }

  // The chart belongs to the CMS; if a later version reshapes its options,
  // leave it as drawn rather than throw into the page.
  function paint() {
    try {
      paintChart();
    } catch (e) {
      /* keep the CMS's own colours */
    }
  }

  function paintChart() {
    var chart = currentChart();
    if (!chart) return;

    var styles = getComputedStyle(ROOT);
    var text = token(styles, '--lms-text', '#1e293b');
    var muted = token(styles, '--lms-text-muted', '#64748b');
    var border = token(styles, '--lms-border', '#e2e8f0');
    var surface = token(styles, '--lms-surface', '#ffffff');

    var options = chart.options;
    var plugins = options.plugins || {};

    if (plugins.legend && plugins.legend.labels) {
      plugins.legend.labels.color = text;
    }

    // An opaque card in the theme's colours, like our popovers. Chart.js's
    // default is translucent black, which fades into a dark page.
    if (plugins.tooltip) {
      var tip = plugins.tooltip;
      tip.backgroundColor = surface;
      tip.borderColor = border;
      tip.borderWidth = 1;
      tip.titleColor = text;
      tip.bodyColor = text;
      tip.footerColor = muted;
    }

    var scales = options.scales || {};
    Object.keys(scales).forEach(function (key) {
      var scale = scales[key];
      if (scale.ticks) scale.ticks.color = key === 'y' ? text : muted;
      if (scale.title) scale.title.color = muted;
      if (scale.grid) scale.grid.color = border;
      if (scale.border) scale.border.color = border;
    });

    chart.update('none');
  }

  // The page rebuilds the chart through this global (it destroys the old
  // instance first), so each new chart is painted as soon as it exists.
  var render = window.renderAttendanceSummaryChart;
  if (typeof render === 'function') {
    window.renderAttendanceSummaryChart = function () {
      var result = render.apply(this, arguments);
      paint();
      return result;
    };
  }

  // Dark mode, a new palette and Anime Style all land on <html>.
  var queued = false;
  new MutationObserver(function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () {
      queued = false;
      paint();
    });
  }).observe(ROOT, { attributes: true, attributeFilter: ['class', 'style'] });

  paint();
})();
