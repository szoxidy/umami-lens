# Umami Lens

Umami Lens 是一个独立的 Vue 3 + Vite + TypeScript 分析工作台，面向自托管 Umami 3.5+。它通过 Umami 官方 `/api/*` REST 接口读取统计数据，提供总览、单站详情、实时动态与站点设置。

## 特性

- 全站聚合 KPI、周期对比、站点平权卡片与站点下钻
- 原生 SVG 双线面积图与 sparkline，支持鼠标和触控十字准线
- 登录、双因素验证、会话恢复和退出登录
- 站点添加、编辑、追踪代码复制、数据重置、删除和账号密码修改
- `?demo=1` 内置六个站点和事件数据，浏览器打开即可体验完整界面
- 亮色和暗色主题，桌面导航和移动端抽屉适配
- `VITE_ALLOW_INDEX=false` 默认关闭搜索引擎索引

## 开始使用

```bash
pnpm install
copy .env.example .env
pnpm dev
```

在 `.env` 中设置 `VITE_UMAMI_URL`。开发环境使用代理或反向代理将 `/api/` 转发到你的 Umami 服务。

本地演示模式可以直接访问 `http://localhost:4173/?demo=1`。

## 检查命令

```bash
pnpm typecheck
pnpm test
pnpm build
```

## 部署

`deploy/openresty.example.conf` 提供静态资源和 `/api/` 反向代理示例。部署前请替换 `server_name`、静态资源目录和 Umami 上游地址。

## 许可

本项目使用 MIT License，详见 [LICENSE](./LICENSE)。
