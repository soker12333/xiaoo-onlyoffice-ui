# XiaoO ONLYOFFICE UI · 2026-12-03.2-base

此次增量修复 2026-12-03.1 图片属性环绕选择器，按视口定位弹出菜单，原生图库在窗口可见时完成布局，当前方式在标题旁显示。

这是第 26 批的本地对应源码候选。原源码标签为 `2026-12-03.2`，网页和镜像协商版本仍为 `2026-12-02.4`。与 2026-12-02.4 相比，改动集中在 Word 精简工具栏与其原生按钮图标、页面菜单布局、表格大小弹窗的 CSS 作用域、字体/段落弹窗的数值显示与占位按钮、简体中文缩放词条，以及对象属性在菜单中的入口。宿主语言与拼写默认值沿用网页配置。打开既有文档时保留原文档语言。

**构建新版最终层**。固定直接父镜像为上一版本的本地镜像 ID `sha256:ed3d8ccd24b76b1a2471b0a961310e4f95437ba6c7ed221363b5eb326f14849c`，构建只读取该层的已核对简体中文语言包。以下命令在对应源码检出执行，输出目录必须是新目录。构建上下文含 4 个改动资源、逐份 gzip、更新的 manifest 和独立缓存标记。源码归档 SHA-256 写入镜像 manifest，分发时使用同一份归档。

```sh
git archive --format=tar be9b074a8481990180edfdd5f4809773b187569e | gzip -n -9 > ../oo-2026-12-03.2.tar.gz
python3 build/prepare-fast26.py ../parent-zh.json ../fast26-context ../oo-2026-12-03.2.tar.gz
DOCKER_BUILDKIT=0 docker build --pull=false --network=none -t xiaoo-oo-ds-candidate:fast26-20261203.2 ../fast26-context
```

`parent-zh.json` 位于父镜像的 `/var/www/onlyoffice/documentserver/web-apps/apps/documenteditor/main/locale/zh.json`。脚本核对其 SHA-256。上一版本最终层的构建请检出旧标签。父层补件见下方。

## 上一版本 2026-12-02.4 的构建记录


小O 基于 ONLYOFFICE Document Server 社区版 9.4.0-129 的编辑器修改。包含 Word 精简菜单与原生单行按钮条、编辑器入口、页面设置、剪贴板和 SDK 补丁。此版本为对应源码复核候选。最终层的全部构建输入已经恢复，本次另核验了下文三项父层输入。

XiaoO editor modifications for ONLYOFFICE Document Server Community Edition 9.4.0-129. This candidate contains the compact menu, single-row Word toolbar, editor entry points, page layout, clipboard and SDK patches. The final layer inputs have been verified. The three supplementary inputs are documented below.

| 镜像 / Image | 固定标识 / Recorded digest |
|---|---|
| onlyoffice/documentserver, 9.4.0-129 | sha256:e3da62a847b9a5d51a11f73cfea1d9c13c3be3809614490d4edddcf01dcf919b |
| repack-20261202-final (direct parent) | sha256:0669d0181df2313ec5512a6f08f19b527bf7ad2bedd914d354d7b305f68bc68d |
| xiaoo-oo-ds-candidate:repack-20261202-final2 | sha256:ed3d8ccd24b76b1a2471b0a961310e4f95437ba6c7ed221363b5eb326f14849c |

最后一项来自打包时的本地镜像记录。The final digest is the recorded local build identity. The manifest also records individual files. Image creation timestamps can affect a rebuild's digest.

## 上游 / Upstream

[DocumentServer](https://github.com/ONLYOFFICE/DocumentServer/tree/v9.4.0) · [web-apps](https://github.com/ONLYOFFICE/web-apps/tree/1993a6d89731af0fcb5129ebf0ee380076fea5a9) · [sdkjs](https://github.com/ONLYOFFICE/sdkjs/tree/75b53d504bfd81bfa35d59bb57dd9e56f7c9235d). 七个上游归档的提交、下载地址及 SHA-256 见 [固定清单 / pinned source archives](tools/onlyoffice-community-release/source-materials.json)。参见 [许可 / license and upstream terms](LICENSE) 和 [修改声明 / attribution](NOTICE)。

## 构建 / Build

在仓库根目录运行。Run from the repository root. Python 3 prepares and verifies the final Dockerfile and all five files copied into the image. With the exact parent already available locally, use the classic Docker builder used for this release. 输出目录必须尚不存在；须先在本地具备上表指定的父镜像，才能执行第二行。

```sh
python3 build/prepare-final.py ../final2-context
DOCKER_BUILDKIT=0 docker build --network=none --pull=false -t xiaoo-onlyoffice-ui:2026-12-02.4 ../final2-context
```

原版 Word CSS 从上述版本生成的 web-apps/apps/documenteditor/main/resources/css/app.css 取得。构建器同时校验原版与增量的摘要。Supply the upstream Word stylesheet from the pinned version and choose a new output directory.

```sh
node ops/onlyoffice/single-row-toolbar/build.mjs --source /path/to/word/app.css --output ../word-css
```

在独立的新检出中，运行 `bash build/compile-components.sh` 下载固定归档、应用补丁并调用前端和 Word SDK 的构建入口。原构建使用 Node 24.18.0、npm 11.16.0 和 Python 3.12.3。Run this component build in a fresh checkout with network access for the upstream archives and npm dependencies. The original build also used a prepared cache of image tools.

## 底层构建材料已补齐 / Base-layer inputs

源码补件标签 `2026-12-03.2-base` 对应原标签 `2026-12-03.2` 的镜像 `sha256:ba82b28f248a876c54d0aec55c6fe17d083cb9d2361dcc7ad206b340243c41fe`。镜像及握手版本沿用原记录。

1. Word 中文字体别名补丁应用于 `sdkjs/word/sdk-all.js`，配套 fontconfig 映射挂载在 `/etc/fonts/local.conf`。
2. 静态压缩启动脚本安装于 `/usr/bin/documentserver-static-gzip.sh`。
3. Word 缓存构建使用的服务端 AllFonts 索引、208 个字体路径和生成命令已收录。镜像构建时临时安装到 `server/FileConverter/bin/AllFonts.js`。字体文件由复现方按许可取得。

逐项来源、应用命令和摘要见 [base-layer](base-layer/README.md)。全父链独立重建和上游依赖许可清点仍待复核。

快修镜像 manifest 记录的原始构建源码归档 SHA-256 为 `b2f77b503c8bf2e7af5540f3259490655a69b02d2fedbacb7c0d047320cee274`，上方命令固定原始构建提交。其后的原标签提交仅校正 README；补件归档也有独立摘要。
