# 中建科工 · 场景化产教融合平台

基于 Vite + React 19 + TypeScript 的场景化产教融合平台前端。业务数据保存在浏览器 localStorage，无需后端服务即可运行。

## 开发

```bash
npm install
npm run dev
```

生产构建与预览：

```bash
npm run build
npm run preview
```

类型检查与代码检查：

```bash
npm run typecheck
npm run lint
```

Node 版本要求 `>= 20.19`。

## AI 助手

页面底部悬浮的“科工产业副驾”使用用户自填的 OpenAI 兼容 API Key：

- 助手以独立自定义元素挂载在 `body`，内部是独立 React root，不进入业务 React 树；所有页面（包括登录页）都会显示。
- 点击底部的“未配置 · 填写 API Key”，或展开面板后点击齿轮图标。
- 默认服务为 DeepSeek：`https://api.deepseek.com` + `deepseek-flash`，可改为其他 OpenAI 兼容服务。
- Key 仅保存在当前浏览器的 localStorage，不经过平台服务器，直接发送至所填模型服务。
- 服务商需允许浏览器跨域调用（CORS）。DeepSeek 已验证支持。
- 点击“保存并连接”后配置才会生效；修改未保存时发送任务会提示先保存。
- 点击“清除”会删除本机配置并停用助手。

页面内容发送给模型前会进行手机号、邮箱、证件号、密钥等敏感信息脱敏；提交审核、发布、确权等高风险操作不会被自动点击。

## 内容说明

- 企业概况、业务体系、工程案例与政策信息基于中建科工官网及公开报道整理，页面内附官方来源链接。
- 岗位、场景、课程、测评、项目、招聘与薪酬数据为演示内容，用于展示产品能力，不代表企业真实岗位设置或薪酬口径。

## 教务业务闭环

院校管理员从 `#/platform/admin/affairs/org` 进入教务服务平台：

1. 维护组织架构、专业、学生、教职工、职位，以及学期、场地、排课节次。
2. 人才培养方案按专业组织课程、场景与实践模块，设置学分、学时与开课学期；目标岗位只用于对齐培养方向，不作为排课条目。
3. 方案提交审批，审批通过后发布；方案发布后按“方案 + 学期 + 授课班级”生成教学计划，同一方案与学期只保留一个有效计划。
4. 计划条目带班级、教师与场地类型；提交审批并发布后进入排课待办。
5. 排课按节次 ID 管理，支持多班级、两节连排、班级/教师/场地冲突校验（对照草稿与最新已发布版本）、自动排课与整学期版本发布。
6. 已发布课表在班级视图、教师视图以及学生/教师「我的课表」中只读展示；学生画像继续读取学习与测评数据。

批次只是资源分组，审批由工作流决定；方案与计划在资源页和审批中心之间双向回写状态。

## 路由

使用 `HashRouter`，业务路径统一挂载在 `#/platform/*` 下，例如 `https://example.com/#/platform/industry`。

路由全部落在 `#` 之后，服务器只需要正常响应 `index.html`，**不需要配置 rewrite 回落**，静态托管或直接打开构建产物都能运行。

页面内锚点写成完整路径形式（`#/platform/industry/company#company-products`），由 `ScrollManager` 解析第二段 `#` 并滚动。不要用裸的 `href="#id"`，那会覆盖掉 hash 路由本身。

## 静态资源与部署路径

构建使用相对 base（`base: "./"`），同一份 `dist` 可整体拷贝到根目录或任意子路径（如 `/abc/`），无需改代码或重新构建。

- JS/TS 里拼接的资源地址统一用 `asset()`（`src/lib/asset.ts`），不要手写 `/` 开头的路径。
- CSS 引用的图片放在 `src/assets/`，用相对 `url()`，构建工具会算出正确地址。
- `index.html` 里的资源用相对 `./` 写法，构建时会按 base 重写。

## 目录

```text
index.html
vite.config.ts
src/
  main.tsx                 React 入口
  App.tsx                  路由与全局挂载
  pages/platform-page.tsx  平台页面入口
  components/router/       Link / Image / 滚动管理适配
  components/enterprise/   业务组件
  lib/                     状态、数据、AI 配置与运行时
  styles/                  全局与平台样式
public/                    品牌与资源图片
```
