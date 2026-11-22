# OPPO 相机（PLG110 / ColorOS 16）：普通照片模式 vs 大师模式 差异分析

研究对象：`com.oplus.camera`（/product/app/OplusCamera/OplusCamera.apk，jadx 反编译）。
所有 file:line 相对于 `oplus_camera_jadx/sources/`（资源在 `oplus_camera_jadx_res/resources/`）。

## 0. 模式标识

| | 普通照片 | 大师模式 |
|---|---|---|
| UI 名称 | 照片 PHOTO | 大师 MASTER |
| 内部模式名 | `common` / `"photo_mode"` | `professional` / `"professional_mode"` |
| 模式 id | 0 | 4 |
| 视频对应 | video (6) | `master_video_mode` / `master_video_log_mode` |

- 枚举：`com/oplus/ocs/camera/CameraUnitClient.java:88,95`；模式类 `gj/s.java`（日志标签 "HSProfessionalCapMode"）。
- 资源证据：`res/values/arrays.xml` `camera_setting_mag_handle_change_mode_values` 中「大师」条目值即 `professional`。
- 入口门控：`CameraEntry.java:271`（需 `i0.L()`，即 `com.oplus.feature.master.mode.version > 1.0`）+ `com.oplus.feature.professional.mode.support`（`gj/s.java:166`、`jm/c.java:421`）。门控来自项目 feature / vendor tag 配置（`CameraConfig.java:413-486`），可被本地 `override_config_data` 覆盖，未发现云端开关。

## 1. 拍摄管线核心差异

### 输出格式
- 普通：JPEG/HEIF，自动管线。
- 大师：可切 RAW 三档 — `raw` / `hq_raw`（HQ RAW，`com.oplus.feature.master.hq.raw.support`）/ `super_raw`（`BaseMode.java:1702-1712`）。DNG 由 APS/HAL 侧编码后直接落盘（`hk/c.java:176-192`，`hk/r.java` 写 `image/x-adobe-dng`），不使用系统 DngCreator。

### AI/美颜/HDR 旁路
- HDR：大师模式下系统 HDR vendor key 强制关闭（`BaseMode.java:9057-9058`：`!"professional".equals(mode)` 才开预览 HDR；`com.oplus.capture.hdr.support` 同样置 false），改由哈苏 "master HDR" 接管（`ej/m3.java:455 isMasterHdrOn()`）。
- 美颜：`FACE_BEAUTY_ENABLE` 只在普通/人像路径生效（`BaseMode.java:9172-9175`）；大师模式菜单不暴露。
- AI 场景增强/柔光：`xc/n.java:2016` 仅 portrait/common/night 打开，professional 明确排除；`gj/j.java:372` 不支持自动夜景场景。
- `assets/algo_switch_config` 中只有 common/portrait/night/sticker 等模式的算法开关条目，无 master/professional —— 佐证大师模式不走美颜/炫彩/滤镜算法链。

### 手动参数（Camera2 API）
- 快门：`CONTROL_AE_MODE=OFF` + `SENSOR_EXPOSURE_TIME`（`BaseMode.java:2683-2694`）。
- ISO：`SENSOR_SENSITIVITY`，超上限时 `CONTROL_POST_RAW_SENSITIVITY_BOOST` 补偿（`BaseMode.java:7158-7176`）。
- 手动对焦：`LENS_FOCUS_DISTANCE`（`gj/o1.java:340`）。
- 手动白平衡：不用标准 `COLOR_CORRECTION_GAINS`，走 vendor 参数 `CustomManualParamKeys.KEY_WHITE_BALANCE/KEY_COLOR_TONE/KEY_ISO/KEY_FOCUS/KEY_EV/KEY_SHUTTER`（`BaseMode.java:2333-2368`，仅 professional/masterVideo/night 填充）。
- 拍照保护：手动曝光未收敛时阻止拍照（`BaseMode.java:4660-4662` "ExposureTime not match"）。

### 哈苏色彩体系（大师独有）
- 经典光学质感/哈苏原生胶片：7 款胶片 + 2 款 CCD（`master_mode_original_film_dialog_*` 资源）。
- 色彩调节键：冷暖 / 对比度 / 青品 / 饱和度 / 锐度 / 暗角 / 柔光 / 滤镜强度（`BaseMode.java:3039,3239,3425,4826,4897` 等）。

## 2. 专属设置键（OptionKey.java）

- `pref_professional_{iso,whitebalance,exposure_time,exposure_compensation,focus_mode}_key`（:308-312）
- RAW：`pref_raw_key` / `pref_raw_control_key` / `pref_super_raw_control_key`
- 辅助：`pref_pro_histogram_key`（直方图）、`pref_focus_peaking_key`（峰值对焦）、水平仪、`com.oplus.luxpriority`（Lux 优先）
- 预设体系：`key_master_mode_custom_preset_ids/_name/current_preset_index` 等（`z6/f.java:393-411`），支持识图导入预设
- 参数保留：`pref_preserve_pro_mode_key`（曝光/效果/Log/直方图/对焦辅助可保留）

## 3. 大师模式专属辅助功能

| 功能 | 证据 |
|---|---|
| 直方图（GPU） | `sj/e.java:961,1129`；`pref_pro_histogram_key` |
| 峰值对焦（专属 preview_edge_filter 算法） | `gj/s.java:892`、`gj/k1.java:623`、着色器 `focus_peaking_texture_fragment_shader` |
| 水平仪 | `GradienterAssistView`（`j6/r6.java:72`） |
| 焦距级变焦（独立 zoom 表 `com.oplus.available.pro.wide.zoomvalues`） | `mi/d.java:315,352`、`BaseMode.java:9159` |
| Lux 优先 | vendor key `com.oplus.luxpriority`（`j8/s.java:572`） |
| 长焦镜头自适应 | 设置 `pref_master_mode_tele_adaption` |
| 斑马纹 | **未实现**（全库无 zebra 命中） |

## 4. 一句话总结

普通照片模式 = 全自动（AE/AWB + APS 侧 AI 场景/美颜/HDR/超分）出 JPEG；大师模式 = 同一 BaseMode 框架但旁路 AI 增强链，换成哈苏色彩管线（master HDR/胶片模拟/色调微调），开放 RAW(DNG)、手动 ISO/快门/EV/WB/对焦（标准 Camera2 key + vendor 参数），并叠加峰值对焦、直方图、水平仪、Lux 优先、焦距级变焦和自定义预设等专业辅助。
