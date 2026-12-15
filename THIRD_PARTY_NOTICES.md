# Credits and third-party notices / 归属及第三方许可

## Three.js

The only bundled third-party runtime library is **Three.js r149**. Its upstream files are preserved byte-for-byte for `three.min.js` (608,081 bytes, SHA-256 `8a5f7249903b54d30f79f708699d2fed2d6a1d0741a4cd41377d1f01bb5a2271`). It remains under the MIT license, with the copyright and full notice in [three-LICENSE.txt](./three-LICENSE.txt).

- [Official r149 release](https://github.com/mrdoob/three.js/releases/tag/r149)
- [Upstream library](https://raw.githubusercontent.com/mrdoob/three.js/r149/build/three.min.js)
- [Upstream MIT license](https://raw.githubusercontent.com/mrdoob/three.js/r149/LICENSE)

浏览器及操作系统提供的 Arial、Segoe UI、微软雅黑或其他回退字体不在发布包内。游戏没有下载字体，也没有嵌入独立字体文件。

## Project code and assets / 项目代码及美术

- 自创游戏代码包括驾驶物理、相机、车库、四条赛道、计时与 AI 对手、巡游及拍照。
- 车型、仪表、徽记、车手、建筑、植物、天鹅、环境和场景纹理由代码生成；不存在外部库中的成品模型和贴图。
- 五幅大贴图是程序化结果。生成信息、种子与 PNG 的 SHA-256 见 [MATERIALS.json](./MATERIALS.json)。生成时使用的 Python 工具不在游戏运行环境内。
- 引擎、轮胎、风、水和路噪采用 Web Audio 合成。音频样本、宣传片、录音与预制音乐未打包。

## Visual and technical references / 视觉与技术参考

These links are credits for the references used, not permission to use any third-party photo or redistribute its original content.

- NUIST: [长望塔](https://zs.nuist.edu.cn/info/1018/1547.htm), [水塔公园](https://zs.nuist.edu.cn/info/1018/1546.htm), [老校门](https://zs.nuist.edu.cn/info/1018/1543.htm), [气象楼与屋顶雷达](https://auto.nuist.edu.cn/kpjd/2025/1015/c5467a290944/pagem.htm), [天鹅湖](https://hwr.nuist.edu.cn/info/1030/1314.htm), [湖岸垂柳](https://news.nuist.edu.cn/info/1006/113828.htm)
- Cornell Lab of Ornithology: [Mute Swan](https://www.allaboutbirds.org/guide/Mute_Swan/overview), visual reference only; no claim about the species at the university.
- NVIDIA GPU Gems: [water](https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-1-effective-water-simulation-physical-models) and [tree wind animation](https://developer.nvidia.com/gpugems/gpugems3/part-i-geometry/chapter-6-gpu-generated-procedural-wind-animations-trees).
- Glenn Fiedler: [Fix Your Timestep!](https://gafferongames.com/post/fix_your_timestep/), display interpolation.
- Three.js: [WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer.html) and [BufferGeometry](https://threejs.org/docs/pages/BufferGeometry.html), material setup and selective drawing.

## License boundary / 许可边界

The MIT notice for Three.js applies to Three.js only. The project’s own licensable code and procedural assets are provided under the [MIT License](./LICENSE). The project license does not include third-party logos, marks, names, photographs, or linked references. References to real places or visual influences do not grant rights to third-party marks or source imagery.
