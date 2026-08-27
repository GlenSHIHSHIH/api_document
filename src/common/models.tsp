import "@typespec/http";
import "@typespec/rest";

using TypeSpec.Http;
using TypeSpec.Rest;

namespace Sample.Common;

/**
 * 通用統一 API 成功回應結構
 */
model ApiResponse<T> {
  /** 狀態碼 (200 為成功) */
  @example(200)
  code: int32;

  /** 回應訊息說明 */
  @example("success")
  msg: string;

  /** 回傳資料實體 */
  data: T;
}

/**
 * 簡易操作狀態結果
 */
model StatusResult {
  /** 是否成功 */
  @example(true)
  success: boolean;

  /** 狀態提示訊息 */
  @example("操作成功")
  message: string;
}

/**
 * 通用分頁清單回傳格式
 */
model Page<T> {
  /** 總筆數 */
  @example(100)
  total: int64;

  /** 當前頁碼 (從 1 開始) */
  @example(1)
  pageNum?: int32 = 1;

  /** 每頁筆數 */
  @example(20)
  pageSize?: int32 = 20;

  /** 資料清單陣列 */
  rows: T[];
}

/**
 * 通用分頁請求參數
 */
model PageQuery {
  /** 頁碼 (從 1 開始，預設 1) */
  @query
  @minValue(1)
  @example(1)
  pageNum?: int32 = 1;

  /** 每頁筆數 (預設 20，最大 100) */
  @query
  @minValue(1)
  @maxValue(100)
  @example(20)
  pageSize?: int32 = 20;
}

/**
 * 統一錯誤回應格式
 */
@error
model ErrorResponse {
  /** 錯誤狀態碼 */
  @example(500)
  code: int32;

  /** 錯誤訊息說明 */
  @example("系統內部錯誤或驗證失敗")
  msg: string;

  /** 詳細錯誤排查資訊 (可選) */
  details?: string[];
}

/** 裝置類型列舉 (下拉選單) */
enum DeviceTypeEnum {
  mobile: "mobile",
  tablet: "tablet",
  desktop: "desktop",
}

/**
 * App 客戶端裝置與環境通用 Headers (具備預設值與下拉選單)
 */
model AppDeviceHeaders {
  /** 裝置唯一識別碼 (預設範例 UUID) */
  @header("X-Device-No")
  @example("d8e4f1a2-3b5c-4d6e-8f9a-1b2c3d4e5f6a")
  deviceNo?: string = "d8e4f1a2-3b5c-4d6e-8f9a-1b2c3d4e5f6a";

  /** 裝置型號名稱 */
  @header("X-Device-Name")
  @example("iPhone 15 Pro")
  deviceName?: string = "iPhone 15 Pro";

  /** 裝置類型 (下拉選單) */
  @header("X-Device-Type")
  @example(DeviceTypeEnum.mobile)
  deviceType?: DeviceTypeEnum = DeviceTypeEnum.mobile;

  /** 作業系統版本 */
  @header("X-OS-Version")
  @example("iOS 17.5.1")
  osVersion?: string = "iOS 17.5.1";

  /** 客戶端 App 版本號 */
  @header("X-App-Version")
  @example("100")
  appVersion?: string = "100";
}

/** 後台終端類型代碼列舉 (下拉選單) */
enum TerminalCodeEnum {
  /** 1: 總後台管理系統 */
  Admin: "1",
  /** 2: Web 網頁端 */
  Web: "2",
  /** 3: H5 行動網頁端 */
  H5: "3",
  /** 4: Android App */
  Android: "4",
  /** 5: iOS App */
  IOS: "5",
}

/**
 * 後台安全與防重放校驗 Headers (具備預設值與下拉選單)
 */
model AdminSecurityHeaders {
  /** 終端類型代碼 (下拉選單，預設 1 後台) */
  @header("d")
  @example(TerminalCodeEnum.Admin)
  deviceCode?: TerminalCodeEnum = TerminalCodeEnum.Admin;

  /** 系統構建版本號 */
  @header("v")
  @example("1.0.0")
  version?: string = "1.0.0";

  /** 請求 Unix 時間戳 (秒) */
  @header("X-Ca-Timestamp")
  @example("1724745600")
  timestamp?: string = "1724745600";

  /** 防重放雜湊摘要 (Nonce Sign) */
  @header("X-Ca-Nonce")
  @example("4d286aa2c4eed8af7c8d87c5445debc1")
  nonce?: string = "4d286aa2c4eed8af7c8d87c5445debc1";
}
