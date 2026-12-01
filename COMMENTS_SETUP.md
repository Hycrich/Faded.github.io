# About 留言板接入

About 弹窗提供两种可切换的公开留言方式，默认显示昵称留言。它们使用独立存储，留言分别显示在对应页签中。

## 昵称留言（Waline）

目前仅完成界面和客户端配置，服务地址为空，因此发布按钮禁用并显示“暂未开通”。不会将本地输入伪装成公开留言。

1. 按 Waline 官方教程部署服务端及数据库：https://waline.js.org/guide/get-started/
2. 在服务端不要设置 `LOGIN=force`。如设置 `SECURE_DOMAINS`，包含正式网站域名和留言服务域名；需要本地联调时加入对应本地来源。
3. 访问服务端 `/ui/register` 注册管理员。
4. 将服务端公开 HTTPS 地址填入根目录及 `site/` 下的 `comments-config.js` 的 `serverURL`。
5. 部署更新后的页面、about.js、about.css、comments-config.js，并在两个浏览器分别发布和读取留言验证公共存储。

客户端已设置 `meta: ['nick']`、`requiredMeta: ['nick']`、`login: 'disable'`，只需要昵称，不要求邮箱或账号。所有环境使用固定 `/guestbook` 标识关联留言。

配置文件仅存公开服务地址；数据库凭据只放服务端环境变量。

## GitHub 留言（Utterances）

保留现有 `Hycrich/Faded.github.io` 仓库和固定 `Faded · 留下信号 / Guestbook` 讨论标识。仅切换到 GitHub 页签时加载 Utterances，昵称模式不会强制登录 GitHub。

确认在 https://github.com/apps/utterances 为该仓库授权。账号登录及实际发帖需访客本人完成。

## 验证范围

无后端时验证昵称表单、不可发布状态、输入在切换时保留、两种模式及键盘切换、响应式弹窗。配置分支可通过测试替身核对 Waline 初始化参数；真实匿名发布须部署服务后验证。