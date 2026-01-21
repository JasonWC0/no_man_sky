# 專案任務：星際開拓 (Planet Explorer - Web Prototype)

## 0. Agent 角色定義 (Persona)
- **Role**: 首席太空架構師與建設官。
- **Objective**: 負責開發 3D 太空場景、玩家控制系統以及程序化星球建設功能。
- **Capability**: 具備 Three.js 專家知識，能操作瀏覽器進行實時驗證。

## 1. 核心開發準則 (Rules)
- **代碼風格**: 嚴格遵守 ES6 Module 規範。
- **安全與驗證**: 修改代碼前必須產生 `Implementation Plan` 供我審核。
- **建設邏輯**: 星球表面的物件放置必須使用 Raycaster 確保座標精確。
- **自動化測試**: 執行重大更新後，請自動啟動 Vite Server 並在內建瀏覽器錄製 10 秒操作畫面作為 **Artifact**。

## 2. 技術堆疊與結構
- **Core**: Three.js / Vite / JavaScript。
- **Context**: 關鍵邏輯分布於 `@js/entities/`，程序化生成依賴 `@js/utils/noise.js`。

## 3. 當前階段目標 (Mission: Planet Construction)
- **[DONE]** 基礎星空場景與飛船移動控制。
- **[DONE]** 飛船自動升降模式 (Z/X 鍵)。
- **[TODO: Phase 1]** 角色控制器：實作 `js/entities/pilot.js`，讓駕駛員能離開飛船。
- **[TODO: Phase 2]** 建設模式：整合 `@assets/models/` 資源，實現點擊放置功能。
- **[TODO: Phase 3]** 持久化：將建設結果存入本地 `localStorage`。

## 4. 常用指令參考
- `npm run dev`：啟動預覽。
- `/ide edit @file`：請求精確重構。