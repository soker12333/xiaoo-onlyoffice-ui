# XiaoO ONLYOFFICE UI · 2026-12-02.4

小O 基于 ONLYOFFICE Document Server 社区版 9.4.0-129 的编辑器修改。包含 Word 精简菜单与原生单行按钮条、编辑器入口、页面设置、剪贴板和 SDK 补丁。此版本为对应源码复核候选。最终层的全部构建输入已经恢复，独立重建完整父镜像仍缺下文所列材料。

XiaoO editor modifications for ONLYOFFICE Document Server Community Edition 9.4.0-129. This candidate contains the compact menu, single-row Word toolbar, editor entry points, page layout, clipboard and SDK patches. The final layer inputs have been verified. A clean build of the full image still requires additional parent-layer sources.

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

完整父层还需核齐中文字体别名块、自定义 static-gzip 脚本及生成 Word 缓存的 AllFonts 输入，并复核上游依赖许可与可取得性。原始 Word 样式按上游来源另行取得。当前版本不能独立从社区底座重建整镜像。For the full parent chain, the exact CJK alias block, custom static-gzip script and AllFonts cache-generation input remain outstanding. The base and intermediate Dockerfiles document the inherited layers. Upstream dependencies and redistribution terms still require review before using this candidate as the public source offer.

## 补件计划 / Pending items

以下三项底层构建材料正在整理，将于 2026-12-09 前补入本仓库：中文字体别名块、static-gzip 启动脚本、Word 缓存所用 AllFonts 输入（或等价生成配方）。补齐前，本仓库已包含我们对 ONLYOFFICE 的全部界面与 SDK 修改及最终层构建文件。如需获取上述材料，可在本仓库提交 Issue。

Three base-layer build inputs (Chinese font alias block, static-gzip start script, AllFonts inputs for the Word cache or an equivalent recipe) are being prepared and will be added before 2026-12-09. All of our UI and SDK modifications and the final-layer build files are already included. Please open an issue to request them in the meantime.
