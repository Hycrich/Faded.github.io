# Faded 个人网站

首页、唱片墙和场馆漫游使用静态 HTML、CSS、JavaScript 和 WebGL。MkDocs 负责生成笔记和教程，并将前端一起打包。

| 位置 | 编辑内容 |
| --- | --- |
| 根目录的 HTML | 首页、关于、博客、笔记与项目入口 |
| `assets/ui/` | 公共样式、页面交互与留言板客户端配置 |
| `docs/assets/` | 演出视频、漫游模型、渲染器和唱片详情 |
| `docs/` | Markdown 内容及 MkDocs 主题扩展 |
| `tools/` | 网站打包钩子和场馆模型导出脚本 |
| `services/waline/` | 可选留言服务的独立部署配置 |
| `.pages-build/` | 本次构建生成的完整网站 |
| `site/` | 以前的构建快照，当前发布流程直接读取源码 |

## 本地预览

在项目根目录使用 Python 虚拟环境运行以下命令。

```sh
python -m pip install -r requirements.txt
python -m mkdocs build
python -m http.server 8000 --directory .pages-build
```

打开 `http://localhost:8000/`。修改源码后重新运行构建。

## GitHub Pages

在仓库 Settings → Pages → Build and deployment 中将 Source 设为 GitHub Actions。推送到 main 后，工作流构建并发布 `.pages-build/`。默认项目网址为 <https://hycrich.github.io/Faded.github.io/>。留言服务的部署步骤见 [COMMENTS_SETUP.md](COMMENTS_SETUP.md)。
