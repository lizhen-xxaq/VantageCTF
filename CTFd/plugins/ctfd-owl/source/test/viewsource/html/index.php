<?php
$flag = @file_get_contents(__DIR__ . '/flag.txt');
$flag = $flag ? trim($flag) : 'flag{missing}';
header('Content-Type: text/html; charset=utf-8');
?>
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <title>Owl Demo - View Source</title>
  <style>
    body { font-family: sans-serif; background:#0f172a; color:#e2e8f0; max-width:720px; margin:40px auto; padding:0 16px; }
    .box { background:#1e293b; border-radius:12px; padding:24px; border:1px solid #334155; }
    h1 { color:#38bdf8; }
  </style>
</head>
<body>
  <div class="box">
    <h1>H1ve Owl 动态靶机 Demo</h1>
    <p>简单 Web 题：flag 在页面源码的 HTML 注释中。</p>
    <p>右键「查看网页源代码」或按 F12，找到类似 <code>&lt;!-- flag{...} --&gt;</code> 的内容。</p>
    <p>回到 H1ve 提交 flag（每个实例不同）。</p>
  </div>
<?php echo "  <!-- " . htmlspecialchars($flag, ENT_QUOTES, 'UTF-8') . " -->\n"; ?>
</body>
</html>
