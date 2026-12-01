/* Pre-Processing + Focus Observatory interactivity */
(function () {
  function pad3(i) {
    return String(i).padStart(3, "0");
  }

  function initFlowViewer(root) {
    var slider = root.querySelector("[data-pp-flow-slider]");
    var label = root.querySelector("[data-pp-flow-label]");
    var imgs = root.querySelectorAll("[data-pp-channel]");
    if (!slider || !imgs.length) return;

    var base = root.getAttribute("data-flow-base") || "./static/images/preprocess/flow/";
    var n = parseInt(root.getAttribute("data-n-slices") || "0", 10);
    if (!n || n < 1) return;

    slider.min = "0";
    slider.max = String(n - 1);
    slider.step = "1";

    var mid = Math.floor((n - 1) / 2);
    slider.value = String(mid);

    var channels = [];
    imgs.forEach(function (img) {
      var ch = img.getAttribute("data-pp-channel");
      if (ch) channels.push(ch);
    });

    var cache = {};
    channels.forEach(function (ch) {
      cache[ch] = new Array(n);
    });

    function srcFor(ch, i) {
      return base + ch + "/slice_" + pad3(i) + ".jpg";
    }

    function show(i) {
      i = Math.max(0, Math.min(n - 1, i | 0));
      imgs.forEach(function (img) {
        var ch = img.getAttribute("data-pp-channel");
        if (!ch) return;
        img.src = srcFor(ch, i);
      });
      if (label) {
        label.textContent = "Slice " + (i + 1) + " / " + n;
      }
    }

    function preloadAround(i) {
      for (var d = -2; d <= 2; d++) {
        var j = i + d;
        if (j < 0 || j >= n) continue;
        channels.forEach(function (ch) {
          if (cache[ch][j]) return;
          var pre = new Image();
          pre.src = srcFor(ch, j);
          cache[ch][j] = pre;
        });
      }
    }

    function warmStack() {
      for (var k = 0; k < n; k += 6) {
        channels.forEach(function (ch) {
          if (cache[ch][k]) return;
          var warm = new Image();
          warm.src = srcFor(ch, k);
          cache[ch][k] = warm;
        });
      }
    }

    slider.addEventListener("input", function () {
      var i = parseInt(slider.value, 10) || 0;
      show(i);
      preloadAround(i);
    });

    show(mid);
    preloadAround(mid);
    warmStack();
  }

  function initBeamViewer(root) {
    var slider = root.querySelector("[data-beam-slider]");
    var label = root.querySelector("[data-beam-label]");
    var img = root.querySelector("[data-beam-img]");
    if (!slider || !img) return;

    var base = root.getAttribute("data-beam-base") || "./static/images/results/ct166/beam/";
    var n = parseInt(root.getAttribute("data-n-slices") || "0", 10);
    var focusIdx = parseInt(root.getAttribute("data-focus-slice") || "0", 10);
    if (!n || n < 1) return;

    var xMm = [];
    try {
      xMm = JSON.parse(root.getAttribute("data-x-mm") || "[]");
    } catch (e) {
      xMm = [];
    }

    slider.min = "0";
    slider.max = String(n - 1);
    slider.step = "1";
    if (focusIdx < 0 || focusIdx >= n) focusIdx = Math.floor((n - 1) / 2);
    slider.value = String(focusIdx);

    var cache = new Array(n);

    function srcFor(i) {
      return base + "slice_" + pad3(i) + ".jpg";
    }

    function show(i) {
      i = Math.max(0, Math.min(n - 1, i | 0));
      img.src = srcFor(i);
      if (label) {
        var depth = xMm[i];
        var depthTxt =
          typeof depth === "number" ? depth.toFixed(1) + " mm" : "slice " + (i + 1);
        var focusTxt = i === focusIdx ? " · at focus" : "";
        label.textContent = "Depth " + depthTxt + focusTxt;
      }
    }

    function preloadAround(i) {
      for (var d = -3; d <= 3; d++) {
        var j = i + d;
        if (j < 0 || j >= n || cache[j]) continue;
        var pre = new Image();
        pre.src = srcFor(j);
        cache[j] = pre;
      }
    }

    slider.addEventListener("input", function () {
      var i = parseInt(slider.value, 10) || 0;
      show(i);
      preloadAround(i);
    });

    show(focusIdx);
    preloadAround(focusIdx);
    for (var k = 0; k < n; k += 6) {
      if (cache[k]) continue;
      var warm = new Image();
      warm.src = srcFor(k);
      cache[k] = warm;
    }
  }

  function initLensSizeStudy(root) {
    var dataEl = document.getElementById("lens-size-data");
    if (!dataEl) return;

    var data;
    try {
      data = JSON.parse(dataEl.textContent);
    } catch (e) {
      return;
    }

    var base =
      root.getAttribute("data-asset-base") ||
      "./static/images/results/lens_size/";

    var panel = root.querySelector("[data-ls-panel]");
    var label = root.querySelector("[data-ls-label]");
    var blurb = root.querySelector("[data-ls-blurb]");
    var shift = root.querySelector("[data-ls-shift]");
    var overlap = root.querySelector("[data-ls-overlap]");
    var fwhm = root.querySelector("[data-ls-fwhm]");
    var peak = root.querySelector("[data-ls-peak]");
    var triggers = root.querySelectorAll("[data-ls-id]");

    var ids = Object.keys(data).filter(function (k) {
      return k !== "default_id";
    });

    function select(id) {
      var loc = data[id];
      if (!loc) return;
      if (panel) panel.src = base + loc.panel;
      if (label) label.textContent = loc.label;
      if (blurb) blurb.textContent = loc.blurb;
      if (shift) shift.textContent = loc.focus_shift_mm.toFixed(2) + " mm";
      if (overlap)
        overlap.textContent = loc.focus_volume_overlap_pct.toFixed(1) + "%";
      if (fwhm)
        fwhm.textContent =
          loc.fwhm_y_mm.toFixed(1) + " / " + loc.fwhm_z_mm.toFixed(1) + " mm";
      if (peak) peak.textContent = loc.focus_peak_abs_Pa.toFixed(2);

      triggers.forEach(function (el) {
        var active = el.getAttribute("data-ls-id") === id;
        el.classList.toggle("is-active", active);
        if (el.getAttribute("role") === "tab") {
          el.setAttribute("aria-selected", active ? "true" : "false");
        }
      });
    }

    triggers.forEach(function (el) {
      el.addEventListener("click", function () {
        select(el.getAttribute("data-ls-id"));
      });
    });

    // Preload panels for snappy switching.
    ids.forEach(function (id) {
      var img = new Image();
      if (data[id] && data[id].panel) img.src = base + data[id].panel;
    });

    var defaultId =
      root.getAttribute("data-default-id") ||
      data.default_id ||
      (ids.length ? ids[0] : null);
    if (defaultId) select(defaultId);
  }

  function initFocusConstellation(root) {
    var dataEl = document.getElementById("fc-locations-data");
    if (!dataEl) return;
    var data;
    try {
      data = JSON.parse(dataEl.textContent);
    } catch (e) {
      return;
    }

    var base = root.getAttribute("data-asset-base") || "./static/images/results/focus_locations/";
    var panel = root.querySelector("[data-fc-panel]");
    var label = root.querySelector("[data-fc-label]");
    var blurb = root.querySelector("[data-fc-blurb]");
    var shift = root.querySelector("[data-fc-shift]");
    var overlap = root.querySelector("[data-fc-overlap]");
    var fwhm = root.querySelector("[data-fc-fwhm]");
    var peak = root.querySelector("[data-fc-peak]");
    var triggers = root.querySelectorAll("[data-fc-id]");

    function select(id) {
      var loc = data[id];
      if (!loc) return;
      if (panel) panel.src = base + loc.panel;
      if (label) label.textContent = loc.label;
      if (blurb) blurb.textContent = loc.blurb;
      if (shift) shift.textContent = loc.focus_shift_mm.toFixed(2) + " mm";
      if (overlap) overlap.textContent = loc.focus_volume_overlap_pct.toFixed(1) + "%";
      if (fwhm) fwhm.textContent = loc.fwhm_y_mm.toFixed(1) + " / " + loc.fwhm_z_mm.toFixed(1) + " mm";
      if (peak) peak.textContent = loc.focus_peak_abs_Pa.toFixed(2);

      triggers.forEach(function (el) {
        var active = el.getAttribute("data-fc-id") === id;
        el.classList.toggle("is-active", active);
        if (el.getAttribute("role") === "tab") {
          el.setAttribute("aria-selected", active ? "true" : "false");
        }
      });
    }

    triggers.forEach(function (el) {
      el.addEventListener("click", function () {
        select(el.getAttribute("data-fc-id"));
      });
    });

    // Preload panels
    Object.keys(data).forEach(function (id) {
      var img = new Image();
      img.src = base + data[id].panel;
    });

    select("shallow-center");
  }

  function initTransducerLattice(root) {
    var base =
      root.getAttribute("data-asset-base") ||
      "./static/images/results/transducer_grid/";
    var svg = root.querySelector("[data-tl-svg]");
    var beamsG = root.querySelector("[data-tl-beams]");
    var nodesG = root.querySelector("[data-tl-nodes]");
    var ghostG = root.querySelector("[data-tl-ghost]");
    var panel = root.querySelector("[data-tl-panel]");
    var label = root.querySelector("[data-tl-label]");
    var blurb = root.querySelector("[data-tl-blurb]");
    var shift = root.querySelector("[data-tl-shift]");
    var overlap = root.querySelector("[data-tl-overlap]");
    var fwhm = root.querySelector("[data-tl-fwhm]");
    var peak = root.querySelector("[data-tl-peak]");
    var count = root.querySelector("[data-tl-count]");
    var dial = root.querySelector("[data-tl-dial]");
    if (!svg || !beamsG || !nodesG || !ghostG) return;

    var focus = { x: 210, y: 298 };
    var runsById = {};
    var maxRun = null;
    var activeId = null;

    function mapPoint(norm) {
      var yn = norm[0];
      var zn = norm[1];
      var x = 48 + zn * 324;
      var y = 88 + yn * 72 + Math.pow(zn - 0.5, 2) * 18;
      return { x: x, y: y };
    }

    function clearGroup(g) {
      while (g.firstChild) g.removeChild(g.firstChild);
    }

    function svgEl(name, attrs) {
      var el = document.createElementNS("http://www.w3.org/2000/svg", name);
      Object.keys(attrs || {}).forEach(function (k) {
        el.setAttribute(k, attrs[k]);
      });
      return el;
    }

    function renderGhost() {
      clearGroup(ghostG);
      if (!maxRun) return;
      maxRun.centers_norm.forEach(function (pt) {
        var p = mapPoint(pt);
        ghostG.appendChild(
          svgEl("circle", {
            cx: p.x.toFixed(2),
            cy: p.y.toFixed(2),
            r: "2.2",
            class: "tl-ghost-node",
          })
        );
      });
    }

    function renderRun(id) {
      var run = runsById[id];
      if (!run) return;
      activeId = id;

      clearGroup(beamsG);
      clearGroup(nodesG);

      run.centers_norm.forEach(function (pt, i) {
        var p = mapPoint(pt);
        var beam = svgEl("line", {
          x1: p.x.toFixed(2),
          y1: p.y.toFixed(2),
          x2: focus.x,
          y2: focus.y,
          class: "tl-beam",
          stroke: run.color,
          "stroke-width": run.grid_n <= 2 ? "1.4" : "0.65",
          "stroke-opacity": run.grid_n <= 4 ? "0.55" : "0.28",
        });
        beam.style.animationDelay = (i * 0.018) + "s";
        beamsG.appendChild(beam);

        nodesG.appendChild(
          svgEl("circle", {
            cx: p.x.toFixed(2),
            cy: p.y.toFixed(2),
            r: run.grid_n <= 2 ? "7" : run.grid_n <= 4 ? "5" : "3.6",
            class: "tl-node is-active",
            fill: run.color,
          })
        );
      });

      if (panel) panel.src = base + run.panel;
      if (label) label.textContent = run.label;
      if (blurb) blurb.textContent = run.blurb;
      if (shift) shift.textContent = run.focus_shift_mm.toFixed(2) + " mm";
      if (overlap)
        overlap.textContent = run.focus_volume_overlap_pct.toFixed(1) + "%";
      if (fwhm)
        fwhm.textContent =
          run.fwhm_y_mm.toFixed(1) + " / " + run.fwhm_z_mm.toFixed(1) + " mm";
      if (peak) peak.textContent = run.focus_peak_abs_Pa.toFixed(2);
      if (count) count.textContent = String(run.centers_n);

      if (dial) {
        dial.querySelectorAll("[data-tl-id]").forEach(function (btn) {
          var on = btn.getAttribute("data-tl-id") === id;
          btn.classList.toggle("is-active", on);
          btn.setAttribute("aria-selected", on ? "true" : "false");
        });
      }
    }

    function buildDial(meta) {
      if (!dial) return;
      dial.innerHTML = "";
      var sizes = meta.grid_sizes || [];
      var n = sizes.length;
      sizes.forEach(function (gn, i) {
        var run = meta.runs.find(function (r) {
          return r.grid_n === gn;
        });
        if (!run) return;
        var angle = (-Math.PI / 2) + (i / Math.max(n - 1, 1)) * Math.PI;
        var rx = 50 + Math.cos(angle) * 46;
        var ry = 50 + Math.sin(angle) * 46;
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "tl-dial-node";
        btn.setAttribute("data-tl-id", run.id);
        btn.setAttribute("role", "tab");
        btn.setAttribute("aria-selected", "false");
        btn.setAttribute("title", run.label);
        btn.style.left = rx + "%";
        btn.style.top = ry + "%";
        btn.innerHTML =
          '<span class="tl-dial-glow" style="background:' +
          run.color +
          '"></span><span class="tl-dial-n">' +
          gn +
          "</span><span class=\"tl-dial-tag\">" +
          gn +
          "×" +
          gn +
          "</span>";
        btn.addEventListener("click", function () {
          renderRun(run.id);
        });
        dial.appendChild(btn);
      });
    }

    function boot(meta) {
      meta.runs.forEach(function (r) {
        runsById[r.id] = r;
        if (!maxRun || r.grid_n > maxRun.grid_n) maxRun = r;
      });
      buildDial(meta);
      renderGhost();
      meta.runs.forEach(function (r) {
        var img = new Image();
        img.src = base + r.panel;
      });
      renderRun(meta.default_id || meta.runs[0].id);
    }

    function loadMeta(cb) {
      if (window.__ACOUSTICRAFT_TG_META__) {
        cb(window.__ACOUSTICRAFT_TG_META__);
        return;
      }
      var dataEl = document.getElementById("tg-lattice-data");
      if (dataEl) {
        try {
          cb(JSON.parse(dataEl.textContent));
          return;
        } catch (e) {
          /* fall through */
        }
      }
      fetch(base + "meta.json")
        .then(function (r) {
          return r.json();
        })
        .then(cb)
        .catch(function () {
          if (blurb)
            blurb.textContent =
              "Could not load transducer lattice data.";
        });
    }

    loadMeta(boot);
  }

  function initMethodPipeline(root) {
    var stages = root.querySelectorAll("[data-mx-stage]");
    var details = root.querySelectorAll("[data-mx-detail]");
    if (!stages.length || !details.length) return;

    // Panels are display:none until selected, so MathJax cannot measure them at
    // load time. Re-typeset each panel the first time it becomes visible.
    function retypeset(el) {
      if (el.getAttribute("data-mx-typeset") === "done") return;
      var MJ = window.MathJax;
      if (!MJ || typeof MJ.typesetPromise !== "function") return;
      el.setAttribute("data-mx-typeset", "done");
      MJ.typesetPromise([el]).catch(function () {
        el.removeAttribute("data-mx-typeset");
      });
    }

    function select(id) {
      var found = null;
      details.forEach(function (d) {
        var on = d.getAttribute("data-mx-detail") === id;
        d.classList.toggle("is-shown", on);
        if (on) found = d;
      });
      if (!found) return;
      retypeset(found);
      stages.forEach(function (s) {
        var on = s.getAttribute("data-mx-stage") === id;
        s.classList.toggle("is-active", on);
        s.setAttribute("aria-selected", on ? "true" : "false");
      });
    }

    stages.forEach(function (s, i) {
      s.addEventListener("click", function () {
        select(s.getAttribute("data-mx-stage"));
      });
      s.addEventListener("keydown", function (e) {
        var step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!step) return;
        e.preventDefault();
        var next = stages[(i + step + stages.length) % stages.length];
        next.focus();
        select(next.getAttribute("data-mx-stage"));
      });
    });
  }

  // Six looping SVG figures are cheap individually but pointless off-screen, so
  // each strip only animates while it is actually in view.
  function initMethodStrips(root) {
    var strips = root.querySelectorAll("[data-mx-strip]");
    if (!strips.length) return;

    if (!("IntersectionObserver" in window)) {
      strips.forEach(function (s) { s.classList.add("is-live"); });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        e.target.classList.toggle("is-live", e.isIntersecting);
      });
    }, { threshold: 0.2 });

    strips.forEach(function (s) { io.observe(s); });
  }

  // ---------------------------------------------------------------------------
  // Printability section
  // ---------------------------------------------------------------------------

  // Values are written into the markup as readable fallbacks; this re-binds them
  // from the generated data so re-running the figure script cannot leave the
  // prose quoting stale numbers.
  function initPrintability() {
    var data = window.__ACOUSTICRAFT_PRINT__;
    if (!data) return;

    function lookup(path) {
      return path.split(".").reduce(function (node, key) {
        return node == null ? undefined : node[key];
      }, data);
    }

    document.querySelectorAll("[data-pf]").forEach(function (el) {
      var value = lookup(el.getAttribute("data-pf"));
      if (value === undefined || value === null) return;
      el.textContent =
        typeof value === "number" && Number.isInteger(value) && Math.abs(value) >= 1000
          ? value.toLocaleString("en-US")
          : String(value);
    });

    var host = document.querySelector("[data-pf-tradeoff]");
    if (!host || !Array.isArray(data.tradeoff)) return;

    var metrics = [
      { key: "overlap", label: "Target overlap", unit: "%", better: "printable" },
      { key: "peak", label: "Peak pressure", unit: "Pa", better: "unconstrained" },
      { key: "contrast", label: "Focal contrast", unit: "\u00d7", better: "unconstrained" },
    ];

    host.innerHTML = "";
    data.tradeoff.forEach(function (pair) {
      var block = document.createElement("div");
      block.className = "pf-to-block";

      var head = document.createElement("div");
      head.className = "pf-to-head";
      head.textContent = pair.label;
      block.appendChild(head);

      metrics.forEach(function (metric) {
        var a = pair.unconstrained[metric.key];
        var b = pair.printable[metric.key];
        if (typeof a !== "number" || typeof b !== "number") return;
        var span = Math.max(a, b) || 1;

        var row = document.createElement("div");
        row.className = "pf-to-row";

        var name = document.createElement("span");
        name.className = "pf-to-name";
        name.textContent = metric.label;
        row.appendChild(name);

        [
          { value: a, cls: "is-unc", tag: "off" },
          { value: b, cls: "is-pri", tag: "on" },
        ].forEach(function (side) {
          var track = document.createElement("span");
          track.className = "pf-to-track";

          var bar = document.createElement("span");
          bar.className = "pf-to-bar";

          var fill = document.createElement("span");
          fill.className = "pf-to-fill " + side.cls;
          if (metric.better === (side.tag === "on" ? "printable" : "unconstrained")) {
            fill.classList.add("is-better");
          }
          fill.style.width = (side.value / span) * 100 + "%";
          bar.appendChild(fill);
          track.appendChild(bar);

          var num = document.createElement("span");
          num.className = "pf-to-value";
          num.textContent = side.value.toFixed(metric.unit === "%" ? 1 : 2) + metric.unit;
          track.appendChild(num);

          row.appendChild(track);
        });

        block.appendChild(row);
      });

      host.appendChild(block);
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    initPrintability();
    document.querySelectorAll("[data-method-pipeline]").forEach(initMethodPipeline);
    document.querySelectorAll("[data-method-strips]").forEach(initMethodStrips);
    document.querySelectorAll("[data-pp-flow-viewer]").forEach(initFlowViewer);
    document.querySelectorAll("[data-beam-viewer]").forEach(initBeamViewer);
    document.querySelectorAll("[data-focus-constellation]").forEach(initFocusConstellation);
    document
      .querySelectorAll("[data-lens-size-study]")
      .forEach(initLensSizeStudy);
    document
      .querySelectorAll("[data-transducer-lattice]")
      .forEach(initTransducerLattice);
  });
})();
