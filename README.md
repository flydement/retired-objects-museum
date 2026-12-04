# 旧物退役博物馆 · 温柔告别馆

> **Museum of Retired Objects** — 替陪伴过你的日常器物，办一场安静的退役仪式。

纯静态多页站点（HTML + CSS + ES Modules），无需构建。线上馆址：

**https://flydement.github.io/retired-objects-museum/**

馆藏变多时不再把所有功能堆在同一条长页里。门厅、策展厅、退役仪式、馆务、单件展签各是一页，数据仍共用这一台浏览器里的本地档案。

## 页面

| 页面 | 文件 | 做什么 |
| --- | --- | --- |
| 门厅 | `index.html` | 迎接、今日镇馆、三间屋子的入口、最近三件 |
| 策展厅 | `gallery.html` | 筛选、排序、年表，每页 9 件 |
| 退役仪式 | `ceremony.html` | 留影、详签、盖章 |
| 馆务 | `archive.html` | 气色、导出与恢复备份 |
| 展签 | `exhibit.html?id=` | 一件旧物的详签、致敬、门票、修订或移出 |

策展厅的分类、搜索、排序、看法和页码写在地址栏里，可以后退，也可以把某一页分享出去。

## 文件

```text
retired-objects-museum/
├── index.html
├── gallery.html
├── ceremony.html
├── archive.html
├── exhibit.html
├── styles.css
├── catalog.js          # 线描与常设馆藏
└── js/
    ├── store.js        # 本地档案
    ├── shell.js        # 顶栏、夜间、到访
    ├── cards.js
    ├── ticket.js       # 纪念门票
    ├── home.js
    ├── gallery.js
    ├── ceremony.js
    ├── archive.js
    └── exhibit.js
```

## 本地打开

```bash
python3 -m http.server 8080
```

用 `http://127.0.0.1:8080/` 打开。ES Modules 需要通过页面地址访问，不要直接双击 HTML 文件。

## 发布

仓库 `main` 分支根目录已接通 GitHub Pages。推送到 `main` 后，馆址会自动更新。
