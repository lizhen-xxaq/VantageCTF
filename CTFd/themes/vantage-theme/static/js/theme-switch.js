/**
 * CTF · 主题模块
 * localStorage: vantage-theme = "dark" | "light"
 *
 * 换色动画：
 * - 支持 View Transitions：真实页面圆形扩散 / 收缩（非纯色遮罩）
 *   深→浅：新帧从点击点扩开
 *   浅→深：旧帧收回到点击点
 * - 不支持 VT：有色涟漪圆 + 延时换主题
 */
(function (global) {
  "use strict";

  var KEY = "vantage-theme";
  var BTN_ID = "vantage-theme-toggle";
  var BG = { dark: "#0a0e17", light: "#f4f5f7" };
  var DUR = 550;
  var switching = false;

  function normalize(v) {
    if (v === "light" || v === "white") return "light";
    return "dark";
  }

  function read() {
    try {
      return normalize(localStorage.getItem(KEY) || "dark");
    } catch (e) {
      return "dark";
    }
  }

  function write(theme) {
    try {
      localStorage.setItem(KEY, theme);
    } catch (e) {}
  }

  function solid(theme) {
    return BG[normalize(theme)] || BG.dark;
  }

  function apply(theme, btn) {
    theme = normalize(theme);
    var root = document.documentElement;
    var bg = solid(theme);

    root.setAttribute("data-theme", theme);
    root.setAttribute("data-bw", theme === "light" ? "white" : "black");
    root.style.backgroundColor = bg;
    root.style.colorScheme = theme === "light" ? "light" : "dark";

    if (document.body) {
      document.body.setAttribute("data-theme", theme);
      document.body.setAttribute("data-bw", theme === "light" ? "white" : "black");
      document.body.style.backgroundColor = bg;
    }

    var el = btn || document.getElementById(BTN_ID);
    if (el) {
      el.textContent = theme === "dark" ? "🌙" : "☀️";
      el.setAttribute("data-theme-val", theme);
      el.title =
        theme === "light" ? "浅色 · 点击切换深色" : "深色 · 点击切换浅色";
      el.classList.remove("btn-outline-light", "btn-sm");
    }

    try {
      global.dispatchEvent(
        new CustomEvent("xuanshu-theme-change", { detail: { theme: theme } })
      );
      global.dispatchEvent(
        new CustomEvent("vantage-theme-change", { detail: { theme: theme } })
      );
    } catch (e) {}
  }

  function maxRadius(x, y) {
    var w = global.innerWidth || 1;
    var h = global.innerHeight || 1;
    return Math.ceil(
      Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) + 12
    );
  }

  function setOrigin(x, y, r) {
    var root = document.documentElement;
    root.style.setProperty("--cx", x + "px");
    root.style.setProperty("--cy", y + "px");
    root.style.setProperty("--cr", r + "px");
  }

  function fallbackWipe(x, y, next, go) {
    var ov = document.createElement("div");
    ov.className =
      "xu-theme-wipe " + (next === "light" ? "to-light" : "to-dark");
    ov.style.left = x + "px";
    ov.style.top = y + "px";
    document.body.appendChild(ov);
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        ov.classList.add("on");
      });
    });
    setTimeout(go, 220);
    setTimeout(function () {
      try {
        ov.remove();
      } catch (e) {}
      switching = false;
      document.documentElement.classList.remove("theme-switching", "vt-rev");
    }, DUR + 80);
  }

  function toggle(ev) {
    if (switching) return;
    if (ev) {
      try {
        ev.preventDefault();
        ev.stopPropagation();
      } catch (e) {}
    }

    var cur = read();
    var next = cur === "dark" ? "light" : "dark";
    var root = document.documentElement;
    var x =
      ev && typeof ev.clientX === "number" && ev.clientX > 0
        ? ev.clientX
        : global.innerWidth / 2;
    var y =
      ev && typeof ev.clientY === "number" && ev.clientY > 0
        ? ev.clientY
        : global.innerHeight / 2;

    // 若点在按钮上但坐标为 0，用按钮中心
    if (ev && ev.currentTarget && (x < 2 || y < 2)) {
      try {
        var rect = ev.currentTarget.getBoundingClientRect();
        x = rect.left + rect.width / 2;
        y = rect.top + rect.height / 2;
      } catch (e2) {}
    }

    var r = maxRadius(x, y);
    setOrigin(x, y, r);

    function go() {
      write(next);
      apply(next);
    }

    switching = true;
    root.classList.add("theme-switching");
    root.classList.remove("vt-rev");

    // 浅→深：收缩动画（旧帧收回）
    if (next === "dark") {
      root.classList.add("vt-rev");
    }

    if (typeof document.startViewTransition === "function") {
      try {
        var transition = document.startViewTransition(function () {
          go();
        });

        function done() {
          root.classList.remove("theme-switching", "vt-rev");
          switching = false;
        }

        if (transition && transition.finished) {
          transition.finished.then(done).catch(done);
        } else {
          setTimeout(done, DUR + 50);
        }
        return;
      } catch (e) {
        /* fall through */
      }
    }

    // 无 VT / 失败：涟漪圆回退
    fallbackWipe(x, y, next, go);
  }

  function bind() {
    var btn = document.getElementById(BTN_ID);
    apply(read(), btn);
    if (btn && !btn.__xuBound) {
      btn.__xuBound = true;
      btn.addEventListener("click", toggle);
    }
  }

  apply(read());

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bind);
  } else {
    bind();
  }

  try {
    global.addEventListener("storage", function (e) {
      if (e.key === KEY && e.newValue) apply(normalize(e.newValue));
    });
  } catch (e) {}

  global.addEventListener("pageshow", function () {
    apply(read());
  });

  global.XuanshuTheme = {
    get: read,
    set: function (t) {
      write(normalize(t));
      apply(normalize(t));
    },
    toggle: toggle,
    apply: apply,
    key: KEY
  };
  global.VantageTheme = {
    current: function () {
      return read() === "light" ? "white" : "black";
    },
    set: function (t) {
      global.XuanshuTheme.set(
        t === "white" || t === "light" ? "light" : "dark"
      );
    },
    toggle: toggle,
    apply: function (t) {
      global.XuanshuTheme.set(t);
    }
  };
})(window);
