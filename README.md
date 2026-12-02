# Online Library 在线图书管理系统

一个前后端分离的在线图书管理系统，支持图书浏览、搜索、借阅与归还，以及管理员对图书和用户的完整增删改查。

**项目架构说明**：后端最初基于 Express + EJS 模板引擎实现了传统的服务端渲染（SSR）页面（保留在 `backend/views` 中），随后在此基础上开发了 Vue 3 单页应用（SPA）作为前端，前端通过 RESTful API 与后端通信，实现了前后端架构的平滑升级与解耦。

---

## 目录

- [功能特性](#功能特性)
- [技术栈](#技术栈)
- [项目结构](#项目结构)
- [环境要求](#环境要求)
- [快速开始](#快速开始)
- [API 接口](#api-接口)
- [角色与权限](#角色与权限)
- [开发脚本](#开发脚本)

---

## 功能特性

### 游客
- 浏览首页：高亮图书轮播 + 最新 / 热门图书标签页
- 浏览图书列表并分页
- 按关键字、分类、书架位置搜索图书

### 普通用户（user）
- 登录后查看图书详情
- 借书 / 还书
- 查看自己当前对某本书的借阅状态

### 管理员（admin）
- 图书管理：新增、编辑、删除图书，设置图书为高亮
- 用户管理：新增、编辑、删除用户，查看任意用户的借阅历史
- 查看任意图书的借阅历史，支持排序与分页

---

## 技术栈

### 前端（Vue SPA）
| 类别 | 技术 |
|---|---|
| 框架 | Vue 3（`<script setup>` 为主） |
| 构建工具 | Vite 7 |
| 路由 | Vue Router 4 |
| UI 组件 | Bootstrap 5、Oruga UI（Bootstrap 主题） |
| 图标 | `@mdi/font` |
| HTTP | 原生 `fetch` 封装（`utils/request.js`） |
| 代码规范 | ESLint + Prettier |

### 后端（Express API + SSR）
| 类别 | 技术 |
|---|---|
| 框架 | Express 5 |
| 数据库 | MongoDB（官方 `mongodb` 驱动 v6） |
| 鉴权 | JWT（`jsonwebtoken`，Bearer Token） |
| 模板引擎 | EJS（用于早期服务端页面及全局错误页） |
| 日志 | Morgan |

---

## 项目结构

项目分为 `frontend` 和 `backend` 两个独立工程，各自拥有独立的 `package.json`。

```text
.
├── frontend/                       # Vue 3 前端工程（单页应用）
│   ├── public/
│   ├── src/
│   │   ├── views/                  # 页面级组件
│   │   │   ├── indexView.vue           # 首页（轮播 + 分类标签）
│   │   │   ├── booksView.vue           # 图书列表
│   │   │   ├── searchView.vue          # 搜索页
│   │   │   ├── LoginView.vue           # 登录页
│   │   │   ├── detail.vue              # 图书详情 / 借还
│   │   │   ├── add.vue                 # 新增图书（admin）
│   │   │   ├── edit.vue                # 编辑图书（admin）
│   │   │   ├── users.vue               # 用户列表（admin）
│   │   │   ├── createUser.vue          # 新增用户（admin）
│   │   │   └── editUser.vue            # 编辑用户（admin）
│   │   ├── utils/
│   │   │   ├── auth.js                 # 当前用户读取 / 登出
│   │   │   └── request.js              # authFetch：带 token 的 fetch 封装
│   │   ├── router/
│   │   │   └── index.js                # 路由表
│   │   ├── App.vue
│   │   └── main.js                     # 应用入口
│   ├── index.html
│   ├── vite.config.js                  # 含 /api 代理配置
│   ├── jsconfig.json                   # @ 别名指向 src
│   ├── eslint.config.js
│   └── package.json
│
└── backend/                        # Express 后端工程
    ├── app.js                      # 应用入口，挂载中间件与路由
    ├── bin/
    │   └── www                     # 启动脚本（http server）
    ├── routes/
    │   ├── index.js                # 首页路由 / 图书与鉴权 API 入口
    │   ├── users.js                # 用户管理 API
    │   └── search.js               # 搜索 API
    ├── utils/
    │   └── auth.js                 # JWT 鉴权中间件 (authenticate / authorize)
    ├── views/                      # EJS 模板（传统服务端渲染页面）
    │   ├── index.ejs                   # 服务端渲染的首页
    │   ├── books.ejs                   # 服务端渲染的图书列表
    │   ├── detail.ejs                  # 服务端渲染的详情页
    │   ├── add.ejs                     # 服务端渲染的新增页
    │   ├── edit.ejs                    # 服务端渲染的编辑页
    │   └── error.ejs                   # 全局错误处理页
    ├── public/                     # 静态资源
    └── package.json
```

---

## 环境要求

- **Node.js**：`^20.19.0` 或 `>=22.12.0`（Vite 7 的要求）
- **npm**：10 及以上
- **MongoDB**：6.x 以上（本地或 MongoDB Atlas 均可）

---

## 快速开始

### 1. 准备 MongoDB

本地启动 MongoDB 服务，或使用 MongoDB Atlas 提供的连接串。默认使用：
`mongodb://localhost:27017/library`

### 2. 启动后端

```bash
cd backend
npm install
npm start
```

后端默认监听 `http://localhost:3000`。

后端需要的环境变量（建议放在 `backend/.env` 中）：

```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/library
TOKEN_SECRET=your-random-secret-here
```

### 3. 启动前端

```bash
cd frontend
npm install
npm run dev
```

前端默认运行在 `http://localhost:5173`。

### 4. 开发代理说明

前端所有接口请求使用相对路径 `/api/...`，依赖 Vite 的开发代理转发到后端。`frontend/vite.config.js` 中配置了：

```js
server: {
  proxy: {
    '/api': {
      target: 'http://localhost:3000',
      changeOrigin: true,
    },
  },
},
```

开发时**必须同时启动后端**（3000 端口），否则前端发出的 `/api` 请求会返回 404。

### 5. 首次使用

1. 打开浏览器访问 `http://localhost:5173`（Vue 前端页面），或访问 `http://localhost:3000`（早期的 EJS 渲染页面）。
2. 若数据库中尚无管理员账号，需先在后端手动插入一个 `role: 'admin'` 的用户记录（密码需为哈希值），或通过后端脚本初始化。
3. 使用管理员账号登录后，可在 **Users → Add** 页面创建其他用户。

---

## API 接口

所有接口返回 JSON。除登录外，请求头需要携带 `Authorization: Bearer <token>`。

### 鉴权
| 方法 | 路径 | 权限 | 说明 |
|---|---|---|---|
| POST | `/api/auth/login` | 公开 | 登录，成功返回 `{ token, user }` |
| POST | `/api/auth/logout` | 登录 | 登出 |

### 图书
| 方法 | 路径 | 权限 | 说明 |
|---|---|---|---|
| GET | `/api/books` | 公开 | 图书列表。Query：`page`、`limit`、`sortBy`、`sortOrder`、`keyword`、`category`、`location` |
| GET | `/api/books/:id` | 登录 | 图书详情 |
| POST | `/api/books` | admin | 新增图书 |
| PUT | `/api/books/:id` | admin | 编辑图书 |
| DELETE | `/api/books/:id` | admin | 删除图书 |
| PUT | `/api/books/:id/view` | 登录 | 浏览量 +1 |
| POST | `/api/books/:id/borrow` | user | 借书 |
| POST | `/api/books/:id/return` | user | 还书 |
| GET | `/api/books/:id/check-borrow` | 登录 | 当前用户对该书的借阅状态 |
| GET | `/api/books/:id/borrow-history` | admin | 图书借阅历史 |

### 用户
`/api/users` 路由组统一挂载了管理员权限校验。
| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/users` | 用户列表（支持分页、搜索、排序） |
| POST | `/api/users` | 新增用户 |
| GET | `/api/users/:id` | 用户详情 |
| PUT | `/api/users/:id` | 编辑用户 |
| DELETE | `/api/users/:id` | 删除用户 |
| GET | `/api/users/:id/borrow-history` | 某用户的借阅历史 |

---

## 角色与权限

| 操作 | 游客 | 普通用户(user) | 管理员(admin) |
|---|:---:|:---:|:---:|
| 浏览图书列表 / 搜索 | ✅ | ✅ | ✅ |
| 查看图书详情 | ❌ | ✅ | ✅ |
| 借书 / 还书 | ❌ | ✅ | ❌ |
| 新增 / 编辑 / 删除图书 | ❌ | ❌ | ✅ |
| 用户管理 | ❌ | ❌ | ✅ |
| 查看借阅历史 | ❌ | ❌ | ✅ |

---

## 开发脚本

### 前端
| 命令 | 说明 |
|---|---|
| `npm run dev` | 启动 Vite 开发服务器（热更新） |
| `npm run build` | 构建生产包到 `dist/` |
| `npm run preview` | 本地预览生产构建 |
| `npm run lint` | ESLint 检查 |
| `npm run format` | Prettier 格式化 |

### 后端
| 命令 | 说明 |
|---|---|
| `npm start` | 启动 Express 服务 |

---

## 构建与部署

1. 前端构建：在 `frontend` 目录执行 `npm run build`，产物位于 `frontend/dist/`。
2. 后端部署：将 `backend` 部署到 Node 环境，设置 `PORT`、`MONGODB_URI`、`TOKEN_SECRET` 等环境变量。
3. 生产环境需将前端静态文件（`dist/`）交由 Nginx 或后端静态服务托管，并将 `/api` 反向代理到后端。

---

## License

课程项目，未指定 License。
