# 第三根火柴：星尘圣诞树 v7

录屏分析：20.5 秒视频展示螺旋引导光、由下至上凝成树形的玫瑰色细粒、环绕光带、心形树冠和深色留白。录屏中的 noel.js 是画面文字，不能据此确定其真实源码仓库。本项目没有声称找到录屏原作者。

GitHub 检索 `christmas tree particles three.js` 找到多个同类手势树项目；实际改编采用已核实 MIT 许可的 Caleb-Freya/diamond-starlight-tree：
- https://github.com/Caleb-Freya/diamond-starlight-tree/blob/main/js/config.js ：树表面/螺旋带/星云目标坐标。
- https://github.com/Caleb-Freya/diamond-starlight-tree/blob/main/js/scene.js ：树与星云间的平滑插值。
- https://github.com/Caleb-Freya/diamond-starlight-tree/blob/main/js/shaders.js ：点精灵星芒与按高度生长的透明度。

实现：js/particle-tree.js。GPU 顶点着色器在稳定树形坐标与星云坐标之间插值，带旋转和缓慢漂移；片元着色器将方形点绘成细亮星核，少量亮点带十字星芒。按高度逐渐揭示树体，避免突然出现。底部独立的扁平粒子池形成倒影感。

本幕 24 秒：约 1–6 秒生成，张掌时扩散、放松时重新聚拢；20–24 秒自动散去。颜色采用香槟金、象牙白、淡玫瑰色，背景深梅紫。桌面约 3 万粒，手机首次加载约 1.35 万粒；后续改变窗口尺寸不重建粒子缓冲。

系统减少动态效果时显示静态树形，结束淡出。WebGL 不可用时保留原绘本树图。右上摄像头、捧火点燃流程不变。
