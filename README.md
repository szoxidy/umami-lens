# Umami Lens

Umami Lens 是一个独立的 Vue 3 + Vite 8 + TypeScript 分析工作台，面向自托管 Umami 3.5+。它通过 Umami 官方 `/api/*` REST 接口读取统计数据，提供全站总览、单站详情、实时动态与站点设置，不耦合个人域名，clone 即可对接自己的 Umami 实例。

在线演示（只读演示数据，免登录）：https://umami-lens.vercel.app/

## 界面预览

![浅色模式总览](.github/previews/overview-light.webp)

![深色模式总览](.github/previews/overview-dark.webp)

*截图来自本地演示模式（`?demo=1`），使用内置虚构示例数据。*

## 特性

- **全站聚合与平权下钻**：全站 KPI、周期对比、单站 Sparkline 卡片与完整站点详情视图
- **原生零抖动 SVG 图表**：自研双线面积图、迷你趋势线与世界地图（切站复用地图 SVG 节点），支持鼠标与触控十字准线
- **按需加载与请求收口**：时间窗量化、LRU/SWR 缓存、隐藏 Tab 懒拉、路由与演示数据分包，使用 `@lucide/vue` 图标
- **完整会话与管理**：支持登录、双因素验证、会话恢复、退出登录，以及站点增删改、追踪代码复制、数据重置与密码修改
- **零后端演示模式**：访问 `?demo=1` 即可用内置六个示例站点体验全部界面与图表交互
- **主题与隐私**：浅色 / 深色双主题（跟随系统 + 手动切换），桌面侧栏与移动端抽屉适配，`VITE_ALLOW_INDEX=false` 默认禁止搜索引擎索引

## 开始使用

需要 Node.js 22+ 与 pnpm：

```bash
pnpm install --frozen-lockfile
copy .env.example .env
pnpm dev
```

在 `.env` 中设置 `VITE_UMAMI_URL`。开发环境通过 Vite 代理将 `/api/` 转发到你的 Umami 服务；仅体验界面可直接访问 `http://localhost:4173/?demo=1`。

## 检查命令

```bash
pnpm typecheck
pnpm test
pnpm build
```

## 部署

### 一键部署公开演示站（Vercel）

仓库已提供 [vercel.json](./vercel.json)。部署公开只读演示站时，在环境变量中设置 `VITE_DEFAULT_DEMO=true` 与 `VITE_ALLOW_INDEX=true`（访客打开根路径即直接进入演示模式，点侧栏「退出演示」或访问 `?demo=0` 可回到登录页）：

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fszoxidy%2Fumami-lens&env=VITE_DEFAULT_DEMO,VITE_ALLOW_INDEX)

### 自托管（OpenResty / Nginx）

`deploy/openresty.example.conf` 提供静态资源、安全响应头、`/api/auth/login` 登录限流（`5r/m`）和 `/api/` 反向代理示例。部署前请替换 `server_name`、静态资源目录和 Umami 上游地址。自托管部署保持 `VITE_DEFAULT_DEMO=false` 与 `VITE_ALLOW_INDEX=false`，并建议在 Umami 后台启用 2FA（TOTP）。

## 许可

本项目使用 MIT License，详见 [LICENSE](./LICENSE)。
