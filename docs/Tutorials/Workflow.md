---
template: "archive.html"
section: "tutorials"
layout: "article"
title: "我的网页设计与开发工作流"
banner: "FADED / TUTORIALS / READING"
prompt: "READING MODE"
prompt_symbol: "↗"
footer: "TUTORIALS / KEEP BUILDING"
signoff: "Read slowly. Keep the useful parts."
collection: "tutorials"
order: 3
legacy: "workflow"
eyebrow: "TUTORIALS / FIELD NOTE"
summary: "每一次修改都从一个具体的不舒服开始，最后留下一个可以复用的判断。"
label: "TOOLS / FIELD NOTE"
card_label: "TOOLS / FIELD NOTE"
card_summary: "工具、提示词和一些诚实的踩坑记录。"
updated: "2026.08"
minutes: 7
---

我把网页当成一组可以反复练习的课程。每一次修改都从一个具体的不舒服开始，最后留下一个可以复用的判断。
{: .article-lead }

## Chapter 01 / 先记录问题 {#observe}

我不会一开始就改颜色或加动画，而是先写下问题：

- 导航是否仍然清楚？
- 标题和简介的层级是否一致？
- 鼠标悬停后，用户能否确认这里可以点击？
- 移动端是否还保留了页面的主要情绪？

问题越具体，修改就越容易验证。

## Chapter 02 / 结构先于装饰 {#structure}

先让 HTML 表达正确的关系，再用 CSS 给它增加性格。Tutorials 的三个入口现在都是整行链接，标题、简介和箭头属于同一个可点击区域，交互就不会只依赖一个很小的图标。

~~~css
.log-item {
  display: grid;
  text-decoration: none;
  transition: border-color .35s ease, padding-left .35s ease;
}
~~~

之后再加上珊瑚红的文字填充、轻微放大和箭头旋转。动效的任务不是炫技，而是告诉读者“这里可以继续往下走”。

## Chapter 03 / 每次留下可回看的版本 {#review}

完成一次改动后，我会检查三个尺寸：大屏看节奏，窄屏看溢出，文章页看路径。最后再把这次修改写回 Markdown，让下一次打开项目时，自己仍然知道当时为什么这样做。

!!! note "给未来自己的提示"
    好的工作流不是让每一步都完美，而是让下一步总有清楚的起点。

**关键词：** 记录、结构、交互、响应式、迭代
