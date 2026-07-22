# 顶层薄壳：转发到 server/ 子模块。
# 真正的 lint/test/serve/shell 目标定义在 server/Makefile。
serve test lint shell:
	@cd server && $(MAKE) $(MAKECMDGOALS)