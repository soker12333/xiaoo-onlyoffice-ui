# 构建输入与复现

两条源码线共用这组输入。以下路径中 `DS=/var/www/onlyoffice/documentserver`。在仓库根目录运行 `(cd base-layer && sha256sum -c SHA256SUMS)` 校验下载内容。

## 中文字体映射

`word-font-alias.patch` 是解包后的 Word SDK 增量，包括 3,809 字节的别名块和 GetFontFile、GetFontFileWeb 两处解析调用。历史合并记录中的块 SHA-256 为 `8fa1389b4e92a40c0ea482c5ae02ea464c24c7afba9d4eb485c0356329f0f074`。在候选 SDK 编译完成后，令 CTX 指向包含 sdkjs/word 的构建上下文，在仓库根目录执行一次：

```sh
echo "26108303b7e387133f82276ab785ba45ef3b2912fdc96b1514bb11b629f626a6  $CTX/sdkjs/word/sdk-all.js" | sha256sum -c - &&
patch --fuzz=0 -d "$CTX" -p1 < base-layer/word-font-alias.patch &&
echo "02ab0cd2f05ed34091be757636c48b9ec5d104522aae44229ab135c58f0e6fca  $CTX/sdkjs/word/sdk-all.js" | sha256sum -c -
```

输出对应镜像内 `$DS/sdkjs/word/sdk-all.js`。另附服务器 fontconfig 的 `local.conf`，部署时将它只读挂载到 `/etc/fonts/local.conf`。这是现役字体配置，由宿主字体包提供。

## 静态压缩与 Word 缓存

从仓库根目录把两个文件放入已准备好的父层构建上下文：

```sh
mkdir -p "$CTX/xo-repack"
install -m 755 base-layer/static-gzip.sh "$CTX/xo-repack/static-gzip.sh"
install -m 644 base-layer/AllFonts.server.js "$CTX/xo-repack/AllFonts.server.js"
```

[父层 Dockerfile](../build/base.Dockerfile) 安装脚本至 `/usr/bin/documentserver-static-gzip.sh`。启动流程调用它生成缺少的静态资源 gzip、启用 nginx gzip_static 并重载 nginx。

同一 Dockerfile 将服务端字体索引 COPY 为 `/tmp/xo-allfonts-server.js`，临时复制到 `$DS/server/FileConverter/bin/AllFonts.js`，在该目录以 `LD_LIBRARY_PATH="$DS/server/FileConverter/bin" ./x2t -create-js-cache` 生成缓存，随后删除两个临时文件。运行时字体包另行挂载相同字节的服务端索引。已发布的输入可直接用于该步骤。镜像内 `$DS/sdkjs/word/sdk-all.cache` 的参考 SHA-256 为 `f04708db05cbd58c5ebe24f5de10fdc7b5c3cac74d9cdab9e60b9b34e8527c6f`。

## 从字体生成索引

[font-paths.txt](font-paths.txt) 按服务端索引中的顺序列出 208 个字体文件的完整路径。索引同时包含字体家族、样式、覆盖范围和选择元数据。字体二进制均由复现方按各自许可取得，仓库仅随附索引和清单。中文目录包括思源、文楷、朱雀仿宋、文鼎楷书和 XiaoOHanSerifSupplement；latin/core 与 latin/msttcorefonts 的逐文件名称见清单，包括 Arial、Times New Roman、Courier New 和 Webdings。仓库许可不授予这些外部字体的再分发权。

等价生成命令如下。在隔离的 9.4.0-129 构建环境中，将对应版本字体按清单挂载至绝对路径，并从仓库根运行。保留目录结构和字体版本，生成到新的空目录。不同版本、额外字体或生成器的枚举顺序均可能影响编号，必须核对服务端输出摘要。

```sh
set -eu
DS=/var/www/onlyoffice/documentserver
profile=/opt/xiaoo-font-profile
out=$(mktemp -d)
mkdir "$out/images" "$out/web-fonts"
while IFS= read -r font; do test -f "$font"; done < base-layer/font-paths.txt
LD_LIBRARY_PATH="$DS/server/FileConverter/bin" "$DS/server/tools/allfontsgen" \
  --input="$profile/fonts" --input="$profile/latin/core" --input="$profile/latin/msttcorefonts" \
  --allfonts="$out/AllFonts.server.js" --allfonts-web="$out/AllFonts.web.js" \
  --images="$out/images" --selection="$out/font_selection.bin" --output-web="$out/web-fonts" \
  --use-system=false --use-system-user-fonts=false
cmp "$out/AllFonts.server.js" base-layer/AllFonts.server.js
```

本次校验使用历史构建记录、保留的镜像层和运行时文件；未重新运行字体生成器或完整镜像构建。浏览器侧字体索引另有发布处理。
