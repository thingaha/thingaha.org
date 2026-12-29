/*
 * Thingaha report charts
 * Shared Chart.js (v3) helpers for the activity_*.html report pages.
 * Each page only declares its data and calls these functions, so the
 * chart styling, accessibility labels and legends stay consistent.
 */
(function (global) {
  'use strict';

  if (!global.Chart) return;

  var PALETTE = {
    navy: '#00018A',
    gold: '#D6B10B',
    blue: '#4285f4',
    sky: '#3EB8F4',
    green: '#57c87b',
    purple: '#a682ff',
    orange: '#f3b05a',
    red: '#f07178',
    pink: '#eb7bc0',
    yellow: '#f7dc52',
    grey: '#b8bfcc',
    female: '#eb7bc0',
    male: '#4285f4'
  };

  var reduceMotion = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;

  Chart.defaults.font.family = '"Lato", system-ui, -apple-system, "Segoe UI", Arial, sans-serif';
  Chart.defaults.color = '#574804';
  Chart.defaults.plugins.legend.labels.usePointStyle = true;
  if (reduceMotion) Chart.defaults.animation = false;

  function el(id) {
    return document.getElementById(id);
  }

  function sum(values) {
    return values.reduce(function (a, b) { return a + b; }, 0);
  }

  function percent(value, total, digits) {
    if (!total) return '0%';
    var d = digits === undefined ? 1 : digits;
    return (value / total * 100).toFixed(d).replace(/\.0+$/, '') + '%';
  }

  function formatNumber(value) {
    return Number(value).toLocaleString('en-US');
  }

  /* Give the canvas a text alternative that screen readers announce. */
  function describe(canvas, title, labels, data, unit) {
    var parts = labels.map(function (label, i) {
      return label + ': ' + formatNumber(data[i]) + (unit ? ' ' + unit : '');
    });
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', title + '. ' + parts.join('; ') + '.');
  }

  /* Render a legend list (<ul>) with count and percentage for each item. */
  function legend(listId, cfg) {
    var list = el(listId);
    if (!list) return;
    var total = sum(cfg.data);
    list.innerHTML = '';
    cfg.labels.forEach(function (label, i) {
      var li = document.createElement('li');
      li.innerHTML =
        '<span class="swatch" aria-hidden="true"></span>' +
        '<span class="label"></span>' +
        '<span class="value"></span>';
      li.querySelector('.swatch').style.setProperty('--swatch', cfg.colors[i % cfg.colors.length]);
      li.querySelector('.label').textContent = label;
      li.querySelector('.value').textContent =
        cfg.data[i] + ' (' + (cfg.percentages ? cfg.percentages[i] : percent(cfg.data[i], total)) + ')';
      list.appendChild(li);
    });
  }

  /* Doughnut or pie chart, e.g. gender split or satisfaction. */
  function share(canvasId, cfg) {
    var canvas = el(canvasId);
    if (!canvas) return null;
    describe(canvas, cfg.title, cfg.labels, cfg.data, cfg.unit);
    var total = sum(cfg.data);
    var plugins = [];
    if (cfg.showValues) {
      plugins.push({
        id: 'shareLabels',
        afterDatasetsDraw: function (chart) {
          var ctx = chart.ctx;
          var meta = chart.getDatasetMeta(0);
          ctx.save();
          ctx.font = '700 12px "Lato", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          meta.data.forEach(function (arc, i) {
            var val = cfg.data[i];
            if (!val) return;
            var pos = arc.tooltipPosition();
            var text = val + ' (' + percent(val, total) + ')';
            var w = ctx.measureText(text).width + 10;
            ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
            ctx.fillRect(pos.x - w / 2, pos.y - 10, w, 20);
            ctx.fillStyle = '#321313';
            ctx.fillText(text, pos.x, pos.y);
          });
          ctx.restore();
        }
      });
    }
    return new Chart(canvas, {
      type: cfg.type || 'doughnut',
      data: {
        labels: cfg.labels,
        datasets: [{
          label: cfg.title,
          data: cfg.data,
          backgroundColor: cfg.colors,
          borderColor: '#fff',
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: cfg.showLegend !== false, position: 'bottom' },
          title: { display: !!cfg.showTitle, text: cfg.title },
          tooltip: {
            callbacks: {
              label: function (c) {
                return ' ' + c.label + ': ' + c.raw + ' (' + percent(c.raw, total) + ')';
              }
            }
          }
        }
      },
      plugins: plugins
    });
  }

  /* Horizontal bar chart, e.g. drop-out reasons or difficulties. */
  function bars(canvasId, cfg) {
    var canvas = el(canvasId);
    if (!canvas) return null;
    describe(canvas, cfg.title, cfg.labels, cfg.data, cfg.unit || 'students');
    var colors = Array.isArray(cfg.colors) ? cfg.colors : cfg.labels.map(function () { return cfg.colors; });
    var plugins = [];
    if (cfg.showValues) {
      plugins.push({
        id: 'barValueLabels',
        afterDatasetsDraw: function (chart) {
          var ctx = chart.ctx;
          var meta = chart.getDatasetMeta(0);
          ctx.save();
          ctx.font = '700 11px "Lato", sans-serif';
          ctx.fillStyle = '#321313';
          meta.data.forEach(function (bar, i) {
            var suffix = cfg.valueSuffix || '';
            var label = cfg.data[i] + suffix;
            if (cfg.valueLabels && cfg.valueLabels[i]) label = cfg.valueLabels[i];
            else if (cfg.counts && cfg.counts[i]) label += ' (' + cfg.counts[i] + ')';
            if (cfg.vertical) {
              ctx.textAlign = 'center';
              ctx.textBaseline = 'bottom';
              ctx.fillText(label, bar.x, bar.y - 4);
            } else {
              ctx.textAlign = 'left';
              ctx.textBaseline = 'middle';
              ctx.fillText(label, bar.x + 6, bar.y);
            }
          });
          ctx.restore();
        }
      });
    }
    return new Chart(canvas, {
      type: 'bar',
      data: {
        labels: cfg.labels,
        datasets: [{
          label: cfg.seriesLabel || 'Students',
          data: cfg.data,
          backgroundColor: colors,
          borderRadius: 6,
          maxBarThickness: 36
        }]
      },
      options: {
        indexAxis: cfg.vertical ? 'x' : 'y',
        responsive: true,
        maintainAspectRatio: false,
        layout: cfg.showValues ? { padding: cfg.vertical ? { top: 20 } : { right: cfg.rightPadding || 95 } } : {},
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: function (c) {
                var suffix = cfg.tooltipSuffix || cfg.valueSuffix || '';
                var extra = cfg.percentages ? ' (' + cfg.percentages[c.dataIndex] + ')' : '';
                if (cfg.counts) extra = ' (' + cfg.counts[c.dataIndex] + ')';
                return ' ' + (cfg.seriesLabel || 'Students') + ': ' + c.raw + suffix + extra;
              }
            }
          }
        },
        scales: (function () {
          var valueTicks = { stepSize: cfg.step || 1 };
          if (cfg.valueSuffix) {
            valueTicks.callback = function (v) { return v + cfg.valueSuffix; };
          } else {
            valueTicks.precision = 0;
          }
          var value = {
            beginAtZero: true,
            suggestedMax: cfg.max,
            ticks: valueTicks,
            title: { display: !!cfg.valueAxisLabel, text: cfg.valueAxisLabel }
          };
          var category = {
            grid: { display: false },
            ticks: { autoSkip: false },
            title: { display: !!cfg.categoryAxisLabel, text: cfg.categoryAxisLabel }
          };
          return cfg.vertical ? { x: category, y: value } : { x: value, y: category };
        })()
      },
      plugins: plugins
    });
  }

  /* Stacked budget chart: contributions vs expenses in MMK. */
  function budget(canvasId, cfg) {
    var canvas = el(canvasId);
    if (!canvas) return null;
    var datasets = cfg.contributions.map(function (item) {
      return { label: item.label, data: [item.amount, 0], backgroundColor: item.color, stack: 'budget' };
    }).concat(cfg.expenses.map(function (item) {
      return { label: item.label, data: [0, item.amount], backgroundColor: item.color, stack: 'budget' };
    }));
    var totals = [
      sum(cfg.contributions.map(function (i) { return i.amount; })),
      sum(cfg.expenses.map(function (i) { return i.amount; }))
    ];
    describe(canvas, 'Budget in MMK', ['Total contribution', 'Total expenses'], totals, 'MMK');
    return new Chart(canvas, {
      type: 'bar',
      data: { labels: ['Contribution', 'Expenses'], datasets: datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom', labels: { boxWidth: 10, padding: 10 } },
          tooltip: {
            filter: function (item) { return item.parsed.y > 0; },
            callbacks: {
              label: function (c) {
                return ' ' + c.dataset.label + ': MMK ' + formatNumber(c.parsed.y);
              },
              footer: function (items) {
                if (!items.length) return '';
                return 'Column total: MMK ' + formatNumber(totals[items[0].dataIndex]);
              }
            }
          }
        },
        scales: {
          x: { stacked: true, grid: { display: false } },
          y: {
            stacked: true,
            beginAtZero: true,
            ticks: {
              callback: function (value) {
                return value >= 1000000 ? (value / 1000000) + 'M' : formatNumber(value);
              }
            },
            title: { display: true, text: 'MMK' }
          }
        }
      }
    });
  }

  /* Grouped bars (vertical or horizontal) with exact value labels on every bar. */
  function groupedBars(canvasId, cfg) {
    var canvas = el(canvasId);
    if (!canvas) return null;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', cfg.title);
    var horiz = !!cfg.horizontal;
    var labelFont = (cfg.compactLabels || horiz) ? '700 10px "Lato", sans-serif' : '700 12px "Lato", sans-serif';
    var valuePlugin = {
      id: 'groupedBarLabels',
      afterDatasetsDraw: function (chart) {
        var ctx = chart.ctx;
        ctx.save();
        ctx.font = labelFont;
        ctx.fillStyle = '#321313';
        ctx.textAlign = horiz ? 'left' : 'center';
        ctx.textBaseline = horiz ? 'middle' : 'bottom';
        chart.data.datasets.forEach(function (ds, di) {
          var meta = chart.getDatasetMeta(di);
          if (meta.hidden) return;
          meta.data.forEach(function (bar, i) {
            if (cfg.hideZero && !ds.data[i]) return;
            if (horiz) {
              ctx.fillText(String(ds.data[i]), bar.x + 5, bar.y);
            } else {
              ctx.fillText(String(ds.data[i]), bar.x, bar.y - 3);
            }
          });
        });
        ctx.restore();
      }
    };
    var valueScale = {
      beginAtZero: true,
      suggestedMax: cfg.max,
      ticks: { precision: 0 },
      title: { display: true, text: cfg.yLabel || 'Students' }
    };
    var categoryScale = {
      grid: { display: false },
      ticks: { autoSkip: false }
    };
    if (!horiz && cfg.compactLabels) {
      categoryScale.ticks.maxRotation = 40;
      categoryScale.ticks.minRotation = 30;
    }
    return new Chart(canvas, {
      type: 'bar',
      data: {
        labels: cfg.labels,
        datasets: cfg.datasets.map(function (ds) {
          return {
            label: ds.label,
            data: ds.data,
            backgroundColor: ds.color,
            borderRadius: (cfg.compactLabels || horiz) ? 4 : 6,
            maxBarThickness: horiz ? 13 : (cfg.compactLabels ? 18 : 42),
            categoryPercentage: horiz ? 0.78 : (cfg.compactLabels ? 0.82 : 0.8),
            barPercentage: 0.9
          };
        })
      },
      options: {
        indexAxis: horiz ? 'y' : 'x',
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: horiz ? { right: 32 } : { top: 22 } },
        plugins: {
          legend: { position: 'bottom' },
          tooltip: {
            callbacks: {
              title: function (items) {
                if (!items.length) return '';
                var lbl = cfg.labels[items[0].dataIndex];
                return Array.isArray(lbl) ? lbl.join(' ') : lbl;
              },
              label: function (c) {
                return ' ' + c.dataset.label + ': ' + formatNumber(c.raw) + ' students';
              }
            }
          }
        },
        scales: horiz ? { x: valueScale, y: categoryScale } : { x: categoryScale, y: valueScale }
      },
      plugins: [valuePlugin]
    });
  }

  global.ThingahaCharts = {
    palette: PALETTE,
    percent: percent,
    share: share,
    bars: bars,
    budget: budget,
    legend: legend,
    groupedBars: groupedBars
  };
})(window);
