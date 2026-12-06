# 日语教材接入与 JSON 字段说明

本文说明如何为日语学习功能新增教材。教材目录由 JSON 驱动；添加书籍不需要修改 Vue 页面或清洗脚本。

## 文件位置

```text
forest-bloom-web/public/data/japanese/library/
├── books.json                    # 教材注册表
├── books/                        # 每本教材一个词库 JSON
│   ├── redbook.json
│   ├── greenbook.json
│   └── bluebook.json
└── templates/                    # 新书模板
    ├── book.template.json
    └── deck.template.json
```

封面图片放在 `forest-bloom-web/public/` 下。注册表中的封面路径相对 `public/`；词库数据路径相对 `library/`。

## 新增教材步骤

1. 复制 `templates/book.template.json`，为新教材准备一项注册信息。
2. 复制 `templates/deck.template.json`，命名为注册表 `data` 字段指定的文件，例如 `books/my-jlpt-book.json`。
3. 将封面图片放入 `public/`，在注册信息中填写路径；如果没有图片，设置 `cover` 为 `null`，并填写封面标题、说明和淡色底色。
4. 在 `books.json` 的 `books` 数组中加入该教材注册项。`id` 要唯一，并与词库 JSON 顶层 `id` 及每条词条的 `book` 一致。
5. 词库 JSON 的 `levels` 键写等级数字字符串（如 `"1"`）；等级数组只包含确实提供的等级。每级的值为词条数组。
6. 部署时一并发布注册表、词库文件和封面图片。页面加载注册表后会自动显示教材卡片和对应等级。

## 教材注册表 `books.json`

文件顶层结构：

```json
{
  "version": 1,
  "books": [
    {
      "id": "my-jlpt-book",
      "name": "我的日语词汇书",
      "subtitle": "词汇学习",
      "cover": "images/book/my-jlpt-book.png",
      "data": "books/my-jlpt-book.json",
      "levels": [1, 2, 3]
    }
  ]
}
```

字段说明：

| 字段 | 必需 | 含义 |
| --- | --- | --- |
| `version` | 是 | 注册表格式版本，当前为 `1`。 |
| `books` | 是 | 教材注册项数组。 |
| `id` | 是 | 稳定、唯一的英文小写 ID；建议用字母、数字和连字符。写入所有关联词条的 `book` 字段，也参与进度归属。发布后不要随意改名。 |
| `name` | 是 | 教材显示名称。 |
| `subtitle` | 是 | 教材类型副标题，如“词汇学习”“语法汇总”。 |
| `cover` | 否 | 封面图片在 `public/` 下的相对路径。有图片时使用此字段；没有图片时设为 `null`。 |
| `coverTitle` | 无图时建议填写 | 文字封面的主标题，例如“緑宝書”。 |
| `coverSubtitle` | 否 | 文字封面的说明文字。 |
| `coverColor` | 否 | 文字封面的底色 HEX，例如 `#e4ead8`。 |
| `data` | 是 | 词库 JSON 相对 `library/` 的路径。 |
| `levels` | 是 | 本书实际可选的等级数字数组。页面只展示列出的等级。 |

## 词库文件

每本书一个 JSON，顶层包含版本、教材 ID 和等级数据：

```json
{
  "version": 1,
  "id": "my-jlpt-book",
  "levels": {
    "1": [
      {
        "id": "my-jlpt-book-n1-001",
        "sourceId": "source-001",
        "book": "my-jlpt-book",
        "level": "N1",
        "kind": "vocabulary",
        "term": "単語",
        "reading": "たんご",
        "writtenForms": ["単語"],
        "partOfSpeech": ["名词"],
        "sourcePartOfSpeech": [],
        "meaningZh": "单词",
        "examples": [],
        "search": {
          "meaningZh": ["单词"],
          "kana": ["たんご"],
          "written": ["単語", "たんご"]
        }
      }
    ]
  }
}
```

顶层字段：

| 字段 | 含义 |
| --- | --- |
| `version` | 词库格式版本，当前为 `1`。 |
| `id` | 必须与 `books.json` 中该书的 `id` 完全相同。 |
| `levels` | 按等级数字字符串分组的词条数组；必须与注册表 `levels` 对应。 |

## 词条字段

每条记录都使用统一结构：

| 字段 | 必需 | 含义 |
| --- | --- | --- |
| `id` | 是 | 全站唯一且长期稳定的词条 ID；学习进度按它保存。建议格式 `书籍ID-等级-序号`，例如 `my-jlpt-book-n1-001`。 |
| `sourceId` | 是 | 来源数据原始 ID；自行整理时可用空字符串，或填写自己的来源编号。 |
| `book` | 是 | 所属书籍 ID，须与注册表及词库顶层 ID 一致。 |
| `level` | 是 | 等级标签字符串，如 `N1`；须与所在 `levels` 键对应。 |
| `kind` | 是 | `vocabulary`（词汇）或 `grammar`（语法）。决定类型筛选及语法详情展示。 |
| `term` | 是 | 日文词条或语法句型。建议只放正文，不把整段解释塞进来。 |
| `reading` | 是 | 词条的完整平假名读音；没有独立读音时用空字符串。 |
| `writtenForms` | 建议填写 | 汉字、假名或其他常见书写形式数组，用于搜索；至少可包含 `term`。 |
| `partOfSpeech` | 是 | 规范词性数组，例如 `名词`、`动词`、`副词`、`语法`。无词性可用 `[]`。 |
| `sourcePartOfSpeech` | 是 | 原书词性写法数组；自行整理可用 `[]`。 |
| `meaningZh` | 是 | 中文释义或语法说明。 |
| `examples` | 是 | 例句数组；没有例句使用 `[]`。见下文。 |
| `search` | 是 | 搜索索引对象，须含 `meaningZh`、`kana`、`written` 三个字符串数组。页面不会自动从释义生成索引，建议把释义、读音、词条及书写形式都列入。 |
| `pitchAccent` | 否 | 声调标记，例如 `③`；可省略。 |
| `relatedTerms` | 否 | 关联词条或近义表达数组。 |
| `homophones` | 否 | 同音词数组。 |
| `connections` | 语法可选 | 语法接续说明数组。 |
| `explanations` | 语法可选 | 语法解释数组。 |
| `notes` | 语法可选 | 补充说明数组。 |

### 例句格式

词汇例句可以使用 `text`：

```json
{"text":"△冗談を言い合う。/互相开玩笑。"}
```

也可以把日文、中文、标签拆开，推荐这种格式：

```json
{"ja":"彼は学生です。","zh":"他是学生。","tag":"例句"}
```

语法条目同样使用 `ja`、`zh`、`tag`。`ja` 中可使用 `漢字[かな]` 或 `漢字（かな）` 标注读音，页面会显示为振假名。

## 新书检查清单

- 注册表 ID 唯一；注册项中的等级与词库 `levels` 键一致。
- 词库顶层 ID、每条记录的 `book` 都与注册表 ID 一致。
- 每条记录 ID 不重复；`level` 与所在等级一致。
- `kind` 只能是 `vocabulary` 或 `grammar`；必需数组即使无内容也写 `[]`。
- `search` 的三个子字段都存在，且都是字符串数组。
- 图片路径和数据路径大小写正确；图片文件确实位于 `public/` 下。
- 避免通过修改既有词条 ID 或书籍 ID 来重命名数据，否则浏览器中已保存的学习进度将无法匹配。
