---
section: migration
order: 7
title: 从 v3 迁移
description: v4 的行为变更，以及 v3 字段与 v4 字段的对照。
---

v3 将于 :guide-sunset 停用。停用前，v3 仍可正常调用，但不再新增内容。v3 的每个响应均携带 `Deprecation` 与 `Sunset` 响应头，后者的值即停用时间。

令牌的取得方式、受众与 scope 均保持不变，现有应用无需重新注册，用户无需重新授权。条目编号同样不变，已保存的编号可继续使用。迁移时，将请求地址中的 `/v3/` 替换为 `/v4/`，并按本页调整字段。

## 行为变更

- **空值**：无记录的字段一律为 `null` 或空数组。v3 以空字符串、`0` 或 `false` 代替，v4 不再如此处理。
- **日期**：仅包含已知的部分，如 `2016`、`2016-07`、`2016-07-29`，不再补为 1 月 1 日。
- **职位与类型代码**：直接返回原始代码，不再映射为旧枚举。v3 中因无法映射而为空的字段，在 v4 中均有值。
- **无对应条目的名字**：署名中包含无对应条目的人物与厂商，其 `person_id` 与 `producer_id` 均为 `null`。
- **剧透**：超出所选级别的内容不予返回。v3 会返回此类内容，仅以字段标记。
- **不可见的角色**：未持有 `catalog:full` 时，仅在 NSFW 或乙女向作品中登场的角色视为不存在。
- **已合并的条目**：返回 404 `WIKI_RESOURCE_MERGED`，合并后的编号位于 `error.details.merged_into`。
- **机器翻译的简介**：正文不再包含「（机器翻译）」字样，由 `intro.chinese_machine_translated` 标明。
- **条目更新时间**：以 `revised_at` 为准，该值仅在条目内容改动时变化。

## Galgame

| v3                                                 | v4                                                                         |
| -------------------------------------------------- | -------------------------------------------------------------------------- |
| `origin_title`、`trans_title`、`en_title`          | `title.original`、`title.chinese`、`title.english`                         |
| `origin_intro`、`trans_intro`                      | `intro.original`、`intro.chinese`                                          |
| `release_date`、`release_date_precision`           | `release.date`、`release.precision`                                        |
| `release_date_tbd`、`dev_status`、`release_status` | `release.status`                                                           |
| `developer`                                        | `developers`                                                               |
| `adv_type`、`homepage`、`origin_lang`、`images`    | `genre`、`website`、`original_language`、`screenshots`                     |
| `prices`、`steam_apps`、`external_links` 中的商店  | [版本](/developers/api/v4/catalog.galgame.releases) 的 `price` 与 `stores` |
| `external_source.vndb`、`external_source.bangumi`  | `external_ids`                                                             |
| `rating.total`、`rating.score`、`rating.count`     | `rating.count`、`rating.average`、`rating.distribution`                    |
| `updated_at`                                       | `revised_at`                                                               |
| `en_intro`、`engine`、`release_date_tbd_note`      | 已移除，在 v3 中始终为空                                                   |

开发商、厂商与制作人员三个端点合并为 [署名](/developers/api/v4/catalog.galgame.credits)。v3 的 `role` 对应 v4 的 `code`，v4 的 `role` 为职位的原文。角色端点的 `role` 与 `actors` 分别更名为 `cast_role` 与 `voices`。

## 轻小说与漫画

| v3                                                              | v4                                                                                        |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `name`、`name_cn`、`other_names`                                | `title.original`、`title.chinese`、`aliases`                                              |
| `summary`、`summary_cn`                                         | `intro.original`、`intro.chinese`                                                         |
| `novel_status`、`serial_status`、`publication_status`           | `publication_status`                                                                      |
| `publication_date`、`publication_date_precision`                | `start.date`、`start.precision`                                                           |
| `total_volumes`                                                 | `volume_count`                                                                            |
| 漫画的 `isbn`、`pages`、`price_amount`、`editions`              | [单行本](/developers/api/v4/catalog.manga.volumes) 的 `isbn`、`pages`、`price`、`edition` |
| 漫画的 `origin_country`、`reading_mode`、`publication_end_date` | 已移除                                                                                    |

人物与厂商端点合并为 [轻小说的署名](/developers/api/v4/catalog.light-novel.credits) 与 [漫画的署名](/developers/api/v4/catalog.manga.credits)。单卷的 `volume_number` 更名为 `number`，其值采用原文，不一定为整数；排序请使用 `position`。

## 角色、人物与厂商

| v3                                      | v4                                                                 |
| --------------------------------------- | ------------------------------------------------------------------ |
| `name`、`trans_name`                    | `name.original`、`name.chinese`                                    |
| `intro`、`trans_intro`、`en_intro`      | `intro.original`、`intro.chinese`、`intro.english`                 |
| `birthday_month`、`birthday_day`        | `birthday.month`、`birthday.day`                                   |
| `bust`、`waist`、`hips`、`cup`          | `measurements` 中的同名字段                                        |
| `age`、`height`、`weight`、`gender`     | 改为对象，`text` 为原始记录，`value` 或 `code` 为解析结果          |
| 角色的 `appearances`                    | [角色的登场作品](/developers/api/v4/catalog.character.appearances) |
| 厂商的 `established`、`logo`、`website` | `founded`、`image`、`websites`                                     |
| `en_name`、`labels`、厂商的 `country`   | 已移除，在 v3 中始终为空。厂商所在地以 `location` 为准             |

## 搜索

各项结果按条目类型返回相应的摘要，不再统一为 `title`、`subtitle` 与 `cover`。`types` 的取值改为大写，如 `GALGAME`，并新增 `LIGHT_NOVEL_VOLUME`。

以搜索匹配 VNDB 编号、Bangumi 编号、商店编号或 ISBN 的应用，请改用 [按外部编号查询条目](/developers/api/v4/catalog.lookup)。

## 快照与变更流

游标与 v3 通用，可继续使用。快照的每一行在详情之外，另含版本、单卷、署名、角色与相关作品，导入后无需逐条请求。

| v3              | v4            |
| --------------- | ------------- |
| `resource_type` | `type`        |
| `merged_to_id`  | `merged_into` |
| `parent_id`     | `series_id`   |

变更流不再包含标签与漫画章节的事件。标签的改动仍会产生相应作品的 `UPSERT` 事件。

## 用户

| v3                                                          | v4                                                                           |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `/user/me`                                                  | `/me`                                                                        |
| `/user/me/rates`                                            | `/me/records`                                                                |
| `/user/me/collections`                                      | `/me/collections`                                                            |
| `head_cover`                                                | `header_image`                                                               |
| `rate`                                                      | `score`                                                                      |
| `rate_scenario` 等分项                                      | `scores.scenario` 等                                                         |
| `rate_content`、`is_spoiler`、`like_count`、`dislike_count` | `review.text`、`review.spoiler`、`review.like_count`、`review.dislike_count` |
| `item_count`                                                | `item_counts`，按作品类型分别统计                                            |

- 保存状态与评分的请求方法由 `PUT` 改为 `PATCH`，规则不变：未出现的字段保持原值，传入 `null` 则清空。
- 收藏与取消收藏返回 204，不含响应体。
- 收藏夹仅返回 Galgame、轻小说与漫画，不再返回文章与图文。
