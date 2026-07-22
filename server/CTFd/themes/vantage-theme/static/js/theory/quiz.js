/**
 * 理论题 · 轻量模块
 * 分类卡 = 原生 challenge-button；答题不即时判分
 */
(function (global) {
  "use strict";

  // 与实战分类呼应，并增加政策；展示名可中英
  var CATS = ["Web", "Misc", "Crypto", "Reverse", "Pwn", "政策"];
  var CAT_LABEL = {
    Web: "【理论】Web 安全",
    Misc: "【理论】杂项取证",
    Crypto: "【理论】密码学",
    Reverse: "【理论】逆向基础",
    Pwn: "【理论】二进制",
    政策: "【理论】法规政策"
  };
  var KEY = "theory-quiz-v5";
  var state = {
    qs: [],
    cat: null,
    graded: false
  };

  function $(sel, root) {
    return (root || document).querySelector(sel);
  }
  function $$(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }

  function loadAns() {
    try {
      return JSON.parse(localStorage.getItem(KEY) || "{}");
    } catch (e) {
      return {};
    }
  }
  function saveAns(m) {
    localStorage.setItem(KEY, JSON.stringify(m));
  }

  function pool() {
    if (state.cat === "all") return state.qs.slice();
    return state.qs.filter(function (q) {
      return q.cat === state.cat;
    });
  }

  function esc(s) {
    var d = document.createElement("div");
    d.textContent = s == null ? "" : String(s);
    return d.innerHTML;
  }

  function updateStats(graded) {
    var ans = loadAns();
    var answered = 0;
    pool().forEach(function (q) {
      if (ans[q.id] !== undefined && ans[q.id] !== "" && ans[q.id] !== null) answered++;
    });
    var elA = $("#tq-ans");
    var elO = $("#tq-ok");
    var elR = $("#tq-rate");
    if (elA) elA.textContent = answered;
    if (graded && typeof graded === "object") {
      state.graded = true;
      if (elO) elO.textContent = graded.ok;
      if (elR)
        elR.textContent = graded.answered
          ? Math.round((graded.ok * 100) / graded.answered) + "%"
          : "—";
      return;
    }
    if (!state.graded) {
      if (elO) elO.textContent = "—";
      if (elR) elR.textContent = "—";
    }
  }

  function showPick() {
    state.cat = null;
    state.graded = false;
    var pick = $("#theory-pick");
    var panel = $("#theory-quiz-panel");
    var title = $("#theory-page-title");
    if (pick) pick.style.display = "";
    if (panel) panel.style.display = "none";
    if (title) title.textContent = "理论题";
    renderBoard();
  }

  function renderBoard() {
    var board = $("#theory-board");
    if (!board) return;
    board.innerHTML = "";

    function addCol(name, label, count, key) {
      var row = document.createElement("div");
      row.className = "pt-5";
      row.innerHTML =
        '<div class="category-header col-md-12 mb-3"><h3></h3></div>' +
        '<div class="category-challenges col-md-12"><div class="challenges-row col-md-12"></div></div>';
      row.querySelector("h3").textContent = name;
      var wrap = document.createElement("div");
      wrap.className = "col-md-3 d-inline-block";
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className =
        "btn btn-dark challenge-button w-100 text-truncate pt-3 pb-3 mb-2";
      btn.setAttribute("data-cat", key);
      btn.innerHTML =
        "<p>" +
        esc(label) +
        "</p><span>" +
        count +
        " 题</span>";
      btn.addEventListener("click", function () {
        startQuiz(key);
      });
      wrap.appendChild(btn);
      row.querySelector(".challenges-row").appendChild(wrap);
      board.appendChild(row);
    }

    addCol("全部", "【理论】全部分类", state.qs.length, "all");
    CATS.forEach(function (cat) {
      var n = state.qs.filter(function (q) {
        return q.cat === cat;
      }).length;
      var lab = CAT_LABEL[cat] || ("【理论】" + cat);
      if (n) addCol(cat, lab, n, cat);
    });
  }

  function startQuiz(cat) {
    state.cat = cat;
    state.graded = false;
    var pick = $("#theory-pick");
    var panel = $("#theory-quiz-panel");
    var title = $("#theory-page-title");
    var catLab = $("#tq-cat");
    if (pick) pick.style.display = "none";
    if (panel) panel.style.display = "block";
    var nice = cat === "all" ? "全部" : (CAT_LABEL[cat] || cat);
    if (title) title.textContent = cat === "all" ? "理论题" : "理论题 · " + (cat === "政策" ? "法规政策" : cat);
    if (catLab) catLab.textContent = cat === "all" ? "全部" : cat;
    renderQuiz();
  }

  function renderQuiz() {
    var list = $("#tq-list");
    if (!list) return;
    list.innerHTML = "";
    var ans = loadAns();
    pool().forEach(function (q) {
      var card = document.createElement("div");
      card.className = "tq-card";
      card.setAttribute("data-id", q.id);
      var html =
        '<div class="tq-meta">#' +
        q.id +
        " · " +
        esc(q.cat) +
        "</div>" +
        '<div class="tq-q">' +
        esc(q.q) +
        "</div>";
      q.opts.forEach(function (o, i) {
        var id = "tq_" + q.id + "_" + i;
        var ck = String(ans[q.id]) === String(i) ? " checked" : "";
        html +=
          '<label class="tq-opt" for="' +
          id +
          '"><input type="radio" name="tq' +
          q.id +
          '" id="' +
          id +
          '" value="' +
          i +
          '"' +
          ck +
          "> <b>" +
          String.fromCharCode(65 + i) +
          ".</b> " +
          esc(o) +
          "</label>";
      });
      card.innerHTML = html;
      $$("input[type=radio]", card).forEach(function (inp) {
        inp.addEventListener("change", function () {
          var m = loadAns();
          m[q.id] = +inp.value;
          saveAns(m);
          state.graded = false;
          $$(".tq-opt", card).forEach(function (el) {
            el.classList.remove("correct", "wrong");
          });
          updateStats();
        });
      });
      list.appendChild(card);
    });
    updateStats();
  }

  function grade() {
    var ans = loadAns();
    var ok = 0,
      answered = 0,
      total = 0;
    pool().forEach(function (q) {
      total++;
      var card = $('.tq-card[data-id="' + q.id + '"]');
      if (!card) return;
      var opts = $$(".tq-opt", card);
      opts.forEach(function (lab, i) {
        lab.classList.remove("correct", "wrong");
        if (i === q.ans) lab.classList.add("correct");
      });
      if (ans[q.id] !== undefined && ans[q.id] !== "") {
        answered++;
        var v = +ans[q.id];
        if (v === q.ans) ok++;
        else if (opts[v]) opts[v].classList.add("wrong");
      }
    });
    updateStats({ ok: ok, answered: answered, total: total });
    alert(
      "交卷结果\n解对 " +
        ok +
        " / 已答 " +
        answered +
        "\n本题池 " +
        total +
        " 题\n正确率 " +
        (answered ? Math.round((ok * 100) / answered) : 0) +
        "%"
    );
  }

  function reset() {
    if (!confirm("清空本分类作答？")) return;
    var m = loadAns();
    pool().forEach(function (q) {
      delete m[q.id];
    });
    saveAns(m);
    state.graded = false;
    renderQuiz();
  }

  function bind() {
    var b1 = $("#tq-back");
    var b2 = $("#tq-check");
    var b3 = $("#tq-reset");
    if (b1) b1.addEventListener("click", showPick);
    if (b2) b2.addEventListener("click", grade);
    if (b3) b3.addEventListener("click", reset);
  }

  function init(opts) {
    opts = opts || {};
    var url = opts.dataUrl || "/themes/vantage-theme/static/data/theory-mcq.json";
    bind();
    fetch(url + (url.indexOf("?") >= 0 ? "&" : "?") + "v=1", { cache: "no-store" })
      .then(function (r) {
        return r.json();
      })
      .then(function (data) {
        state.qs = Array.isArray(data) ? data : data.questions || [];
        showPick();
      })
      .catch(function (e) {
        var board = $("#theory-board");
        if (board)
          board.innerHTML =
            '<p class="text-center" style="padding:40px;opacity:.7">题库加载失败</p>';
        console.error(e);
      });
  }

  global.TheoryQuiz = { init: init };
})(window);
