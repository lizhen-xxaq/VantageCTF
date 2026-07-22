/* 统计图：中文 + 跟随 guardrail dark/light，浅色绝不黑底 */
function plotTheme() {
  var raw =
    document.documentElement.getAttribute("data-theme") ||
    document.documentElement.getAttribute("data-bw") ||
    (document.body && document.body.getAttribute("data-theme")) ||
    localStorage.getItem("vantage-theme") ||
    "dark";
  var ls = localStorage.getItem("vantage-theme") || "";
  var light =
    raw === "white" ||
    raw === "light" ||
    ls === "white" ||
    ls === "light";
  if (light) {
    return {
      paper: "#ffffff",
      plot: "#ffffff",
      font: "#1d2330",
      grid: "#e6e8ec",
      bar: "#3a6df0",
      axis: "#5b6573",
      light: true
    };
  }
  return {
    paper: "#11161f",
    plot: "#0a0e17",
    font: "#eef3fb",
    grid: "#222a38",
    bar: "#5b9cff",
    axis: "#8b97ab",
    light: false
  };
}

function baseLayout(extra) {
  var th = plotTheme();
  var layout = {
    paper_bgcolor: th.paper,
    plot_bgcolor: th.plot,
    font: {
      color: th.font,
      size: 13,
      family: "Segoe UI, PingFang SC, Microsoft YaHei, sans-serif"
    },
    title: { font: { color: th.font, size: 16 } },
    xaxis: {
      color: th.axis,
      gridcolor: th.grid,
      zerolinecolor: th.grid,
      linecolor: th.grid,
      tickfont: { color: th.axis },
      title: { font: { color: th.font } }
    },
    yaxis: {
      color: th.axis,
      gridcolor: th.grid,
      zerolinecolor: th.grid,
      linecolor: th.grid,
      tickfont: { color: th.axis },
      title: { font: { color: th.font } }
    },
    margin: { t: 48, r: 24, b: 64, l: 56 },
    legend: { font: { color: th.font }, bgcolor: "rgba(0,0,0,0)" },
    hoverlabel: {
      bgcolor: th.paper,
      font: { color: th.font }
    }
  };
  if (extra) {
    for (var k in extra) {
      if (k === "xaxis" || k === "yaxis") {
        layout[k] = Object.assign({}, layout[k], extra[k]);
        if (extra[k].title && typeof extra[k].title === "string") {
          layout[k].title = {
            text: extra[k].title,
            font: { color: th.font }
          };
        }
      } else if (k === "title" && typeof extra[k] === "string") {
        layout.title = {
          text: extra[k],
          font: { color: th.font, size: 16 }
        };
      } else {
        layout[k] = extra[k];
      }
    }
  }
  // 再锁一次底色，防止被 extra 冲掉
  layout.paper_bgcolor = th.paper;
  layout.plot_bgcolor = th.plot;
  return layout;
}

function plotConfig() {
  return { responsive: true, displayModeBar: false, staticPlot: false };
}

function solves_graph() {
  $.get(script_root + "/api/v1/statistics/challenges/solves", function(response) {
    var data = response.data;
    var res = $.parseJSON(JSON.stringify(data));
    var chals = [];
    var counts = [];
    var annotations = [];
    var solves = {};
    for (var c = 0; c < res.length; c++) {
      solves[res[c]["id"]] = {
        name: res[c]["name"],
        solves: res[c]["solves"]
      };
    }

    var solves_order = Object.keys(solves).sort(function(a, b) {
      return solves[b].solves - solves[a].solves;
    });

    var th = plotTheme();
    $.each(solves_order, function(key, value) {
      chals.push(solves[value].name);
      counts.push(solves[value].solves);
      annotations.push({
        x: solves[value].name,
        y: solves[value].solves,
        text: String(solves[value].solves),
        xanchor: "center",
        yanchor: "bottom",
        showarrow: false,
        font: { color: th.font }
      });
    });

    var plotData = [
      {
        type: "bar",
        x: chals,
        y: counts,
        text: counts,
        orientation: "v",
        marker: { color: th.bar }
      }
    ];

    var layout = baseLayout({
      title: "各题解题次数",
      annotations: annotations,
      xaxis: { title: "题目名称" },
      yaxis: { title: "解题次数" }
    });

    $("#solves-graph").empty();
    document.getElementById("solves-graph").fn =
      "CTFd_solves_" + new Date().toISOString().slice(0, 19);
    Plotly.newPlot("solves-graph", plotData, layout, plotConfig());
  });
}

function keys_percentage_graph() {
  $.get(script_root + "/api/v1/statistics/submissions/type", function(response) {
    var data = response.data;
    var res = $.parseJSON(JSON.stringify(data));
    var solves = res["correct"];
    var fails = res["incorrect"];
    var th = plotTheme();

    var plotData = [
      {
        values: [solves, fails],
        labels: ["正确", "错误"],
        marker: {
          colors: ["rgb(43, 180, 110)", "rgb(200, 70, 60)"]
        },
        text: ["正确", "错误"],
        hole: 0.4,
        type: "pie",
        textinfo: "label+percent",
        textfont: { color: th.font }
      }
    ];

    var layout = baseLayout({
      title: "提交正误比例"
    });

    $("#keys-pie-graph").empty();
    document.getElementById("keys-pie-graph").fn =
      "CTFd_submissions_" + new Date().toISOString().slice(0, 19);
    Plotly.newPlot("keys-pie-graph", plotData, layout, plotConfig());
  });
}

function category_breakdown_graph() {
  $.get(script_root + "/api/v1/statistics/challenges/category", function(response) {
    var data = response.data;
    var res = $.parseJSON(JSON.stringify(data));
    var th = plotTheme();

    var categories = [];
    var count = [];

    for (var category in res) {
      if (res.hasOwnProperty(category)) {
        categories.push(category);
        count.push(res[category]);
      }
    }

    for (var i = 0; i < res.length; i++) {
      categories.push(res[i].category);
      count.push(res[i].count);
    }

    var plotData = [
      {
        values: count,
        labels: categories,
        hole: 0.4,
        type: "pie",
        textinfo: "label+percent",
        textfont: { color: th.font }
      }
    ];

    var layout = baseLayout({
      title: "题目分类分布"
    });

    $("#categories-pie-graph").empty();
    document.getElementById("categories-pie-graph").fn =
      "CTFd_categories_" + new Date().toISOString().slice(0, 19);
    Plotly.newPlot("categories-pie-graph", plotData, layout, plotConfig());
  });
}

function solve_percentages_graph() {
  $.get(
    script_root + "/api/v1/statistics/challenges/solves/percentages",
    function(response) {
      var res = response.data;

      var names = [];
      var percents = [];
      var annotations = [];
      var th = plotTheme();

      for (var key in res) {
        names.push(res[key].name);
        percents.push(res[key].percentage * 100);

        annotations.push({
          x: res[key].name,
          y: res[key].percentage * 100,
          text: Math.round(res[key].percentage * 100) + "%",
          xanchor: "center",
          yanchor: "bottom",
          showarrow: false,
          font: { color: th.font }
        });
      }

      var plotData = [
        {
          type: "bar",
          x: names,
          y: percents,
          orientation: "v",
          marker: { color: th.bar }
        }
      ];

      var who = user_mode === "teams" ? "队伍" : "用户";
      var layout = baseLayout({
        title: "各题解出比例",
        xaxis: { title: "题目名称" },
        yaxis: {
          title: "解出" + who + "占比 (%)",
          range: [0, 100]
        },
        annotations: annotations
      });

      $("#solve-percentages-graph").empty();
      document.getElementById("solve-percentages-graph").fn =
        "CTFd_challenge_percentages_" + new Date().toISOString().slice(0, 19);
      Plotly.newPlot(
        "solve-percentages-graph",
        plotData,
        layout,
        plotConfig()
      );
    }
  );
}

function update() {
  solves_graph();
  keys_percentage_graph();
  category_breakdown_graph();
  solve_percentages_graph();
}

function bindThemeRedraw() {
  // 主题切换后整图重绘
  document.addEventListener("click", function(e) {
    if (e.target && (e.target.id === "vantage-theme-toggle" || e.target.closest("#vantage-theme-toggle"))) {
      setTimeout(update, 120);
      setTimeout(update, 400);
    }
  });
  // 监听 data-theme 变化
  try {
    var obs = new MutationObserver(function() {
      setTimeout(update, 80);
    });
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "data-bw"]
    });
  } catch (e) {}
}

$(function() {
  // 等主题脚本先应用
  setTimeout(update, 50);
  bindThemeRedraw();
  window.onresize = function() {
    [
      "keys-pie-graph",
      "categories-pie-graph",
      "solves-graph",
      "solve-percentages-graph"
    ].forEach(function(id) {
      var el = document.getElementById(id);
      if (el && el.data) {
        try {
          Plotly.Plots.resize(el);
        } catch (e) {}
      }
    });
  };
});

setInterval(update, 300000);

window.addEventListener('xuanshu-theme-change', function(){ if(typeof update==='function') setTimeout(update, 50); });
