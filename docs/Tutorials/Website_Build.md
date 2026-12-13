---
template: "archive.html"
section: "tutorials"
layout: "article"
title: "这个个人网站是怎么搭起来的"
banner: "FADED / TUTORIALS / READING"
footer: "TUTORIALS / KEEP BUILDING"
signoff: "Read slowly. Keep the useful parts."
collection: "tutorials"
order: 1
legacy: "build"
eyebrow: "TUTORIALS / BUILD LOG"
summary: "把学习、项目和生活放进同一座房间，也给下一次继续阅读留下线索。"
label: "BUILD LOG"
card_label: "BUILD LOG / 2026.08"
card_summary: "设计、文件结构与第一次部署。"
updated: "2026.08"
minutes: 8
---

想法源于看到了很多大佬做的资源网站的样例，颇受感发。但是我又是一个比较喜欢艺术的人，所以不太喜欢朴实的学习资料整理网站，所以我就把我最爱的火星也融入进去了。具体的技术栈是：Markdown 写内容，Jinja 组装页面元素，MkDocs 自动构建。
{: .article-lead }

## Chapter 01 / 先建立共同语言 {#language}

我先把网站拆成导航栏、入口页、文章页和页脚。导航栏负责回答“我在哪里”，入口页负责回答“这里有什么”，文章页才真正承载完整内容。

~~~html
<main class="archive-page">
  <p class="eyebrow">01 / NOTES</p>
  <h1>把学过的东西留下来。</h1>
  <a href="chapter.html">继续阅读</a>
</main>
~~~

这段结构很简单，但它让内容和装饰有了边界。之后调整颜色、间距或字体时，不需要重新思考整张页面。

## Chapter 02 / 让页面能够继续生长 {#growth}

入口页只展示摘要，具体的课程、章节和实验放在 Markdown 中。这样一篇文章可以独立更新，也可以被导航栏、卡片或下一篇文章重新连接起来。

我把每次搭建时遇到的错误也保留下来：路径写错、移动端溢出、一个颜色在深色模式里失效。它们不是页面的瑕疵，而是下一次少走一步弯路的地图。

!!! note "可复用的判断"
    如果一个页面只能靠作者自己解释才能看懂，说明结构还没有完成。先让标题、层级和入口把意思说清楚，再处理装饰。

## Chapter 03 / 这次留下什么

一个个人网站不需要一次完成。它更像一册会继续增厚的手账：课程是章节，项目是练习，修改记录则是页边留下的批注。

