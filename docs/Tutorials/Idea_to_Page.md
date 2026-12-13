---
template: "archive.html"
section: "tutorials"
layout: "article"
title: "从一张草图到可以访问的页面"
banner: "FADED / TUTORIALS / READING"
prompt: "READING MODE"
prompt_symbol: "↗"
footer: "TUTORIALS / KEEP BUILDING"
signoff: "Read slowly. Keep the useful parts."
collection: "tutorials"
order: 2
legacy: "sketch"
eyebrow: "TUTORIALS / WORKFLOW"
summary: "先画出阅读路径，再让标题、留白和入口各自承担一件事。"
label: "WORKFLOW / NOTES"
card_label: "WORKFLOW / NOTES"
card_summary: "把想法拆成可以逐个完成的小步骤。"
updated: "2026.08"
minutes: 6
---

草图不是成品的缩小版，它更像一张路线图：告诉我先看什么、再走向哪里，以及什么内容暂时不必出现。
{: .article-lead }

## Chapter 01 / 先画阅读路径 {#path}

我会先写下页面最小的阅读顺序：

1. 先看到这一页在整个档案中的位置。
2. 再理解这一组内容为什么值得打开。
3. 最后给出一个明确的文章入口。

这也是 Notes 入口页的基本逻辑。课程名称、课程简介和章节列表不会同时争抢注意力，而是按层级慢慢展开。

## Chapter 02 / 把设计判断留在页面里 {#judgement}

标题需要大，是因为它负责建立方向；简介需要克制，是因为它只负责让人愿意继续看；分隔线和留白则把不同阶段切开。

~~~css
.entry-title {
  font-family: "Noto Serif SC", serif;
  font-size: clamp(52px, 7vw, 88px);
  letter-spacing: -.09em;
}
~~~

这不是为了追求一个“漂亮的模板”，而是为了让每个页面都说同一种语言：大标题负责情绪，小文字负责说明，链接负责下一步。

## Chapter 03 / 让入口真的通向内容

一个入口只有在点击之后能抵达具体文章，才算完成。链接路径、文章标题和页面中的提示应该互相对应，不能让读者打开一个空白的占位页。

!!! note "留下空白"
    空白不是没有内容，而是给下一段内容预留位置。它让页面看起来像一册还在继续书写的档案。

**关键词：** 阅读路径、层级、留白、入口设计
