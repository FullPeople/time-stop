# 时停模式 — Owlbear Rodeo 插件

[Owlbear Rodeo](https://www.owlbear.rodeo/) 的时停模式插件。DM 开启后，画面出现电影级黑边滤镜，玩家无法进行任何操作，方便 DM 叙事。

## 安装

```
https://fullpeople.github.io/time-stop/manifest.json
```

## 功能

- **右键空白处 / 任意物体** → "开启时停" / 再次点击关闭
- **电影黑边** — 上下两条黑色半透明遮罩缓慢淡入，营造叙事氛围
- **玩家锁定** — 时停期间玩家无法进行任何画布操作（移动角色等）
- **DM 自由** — DM 仍可正常操作地图和角色
- **中途加入** — 玩家在时停期间加入房间也会自动进入时停状态
- **无左上角图标** — 使用 `background_url` 纯后台运行

## 技术栈

- TypeScript + Vite
- @owlbear-rodeo/sdk v3.x

## 许可证

MIT
