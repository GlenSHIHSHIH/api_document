import "@typespec/http";
import "@typespec/rest";
import "../common/models.tsp";

using TypeSpec.Http;
using TypeSpec.Rest;

/**
 * Sample API — 示範 TypeSpec 基本用法
 * 包含：CRUD、分頁查詢、共用 Models、Auth Headers
 */
@service
@server("https://api.example.com/v1", "Production")
namespace Sample.Posts;

// ─────────────────────────────────────────────
// Models
// ─────────────────────────────────────────────

/** 文章狀態列舉 */
enum PostStatus {
  /** 草稿 */
  Draft: "draft",
  /** 已發布 */
  Published: "published",
  /** 已封存 */
  Archived: "archived",
}

/** 文章 */
model Post {
  /** 文章 ID */
  @example(1)
  id: int64;

  /** 標題 */
  @example("Hello TypeSpec")
  title: string;

  /** 內容 */
  @example("這是文章內容...")
  content: string;

  /** 文章狀態 */
  @example(PostStatus.Published)
  status: PostStatus;

  /** 作者 ID */
  @example(42)
  authorId: int64;

  /** 建立時間 (ISO 8601) */
  @example("2024-01-01T00:00:00Z")
  createdAt: string;

  /** 更新時間 (ISO 8601) */
  @example("2024-06-01T12:00:00Z")
  updatedAt: string;
}

/** 建立文章請求 */
model CreatePostRequest {
  /** 標題（1–200 字） */
  @minLength(1)
  @maxLength(200)
  @example("Hello TypeSpec")
  title: string;

  /** 內容 */
  @example("這是文章內容...")
  content: string;

  /** 初始狀態（預設草稿） */
  @example(PostStatus.Draft)
  status?: PostStatus = PostStatus.Draft;
}

/** 更新文章請求（所有欄位可選） */
model UpdatePostRequest {
  /** 標題 */
  @minLength(1)
  @maxLength(200)
  @example("Updated Title")
  title?: string;

  /** 內容 */
  @example("更新後的內容...")
  content?: string;

  /** 狀態 */
  @example(PostStatus.Published)
  status?: PostStatus;
}

/** 文章查詢參數 */
model PostQuery {
  ...Sample.Common.PageQuery;

  /** 依狀態篩選 */
  @query
  @example(PostStatus.Published)
  status?: PostStatus;

  /** 依作者 ID 篩選 */
  @query
  @example(42)
  authorId?: int64;
}

// ─────────────────────────────────────────────
// Routes
// ─────────────────────────────────────────────

@route("/posts")
@tag("Posts")
interface PostsInterface {
  /**
   * 取得文章列表（分頁）
   */
  @get
  @summary("取得文章列表")
  list(...PostQuery): {
    @statusCode statusCode: 200;
    @body body: Sample.Common.ApiResponse<Sample.Common.Page<Post>>;
  } | {
    @statusCode statusCode: 400 | 401 | 500;
    @body body: Sample.Common.ErrorResponse;
  };

  /**
   * 建立新文章
   */
  @post
  @summary("建立文章")
  create(@body body: CreatePostRequest): {
    @statusCode statusCode: 201;
    @body body: Sample.Common.ApiResponse<Post>;
  } | {
    @statusCode statusCode: 400 | 401 | 422 | 500;
    @body body: Sample.Common.ErrorResponse;
  };

  /**
   * 取得單一文章詳情
   */
  @get
  @route("/{id}")
  @summary("取得文章詳情")
  get(@path id: int64): {
    @statusCode statusCode: 200;
    @body body: Sample.Common.ApiResponse<Post>;
  } | {
    @statusCode statusCode: 401 | 404 | 500;
    @body body: Sample.Common.ErrorResponse;
  };

  /**
   * 更新文章（部分更新）
   */
  @patch
  @route("/{id}")
  @summary("更新文章")
  update(@path id: int64, @body body: UpdatePostRequest): {
    @statusCode statusCode: 200;
    @body body: Sample.Common.ApiResponse<Post>;
  } | {
    @statusCode statusCode: 400 | 401 | 404 | 422 | 500;
    @body body: Sample.Common.ErrorResponse;
  };

  /**
   * 刪除文章
   */
  @delete
  @route("/{id}")
  @summary("刪除文章")
  delete(@path id: int64): {
    @statusCode statusCode: 200;
    @body body: Sample.Common.ApiResponse<Sample.Common.StatusResult>;
  } | {
    @statusCode statusCode: 401 | 404 | 500;
    @body body: Sample.Common.ErrorResponse;
  };
}
