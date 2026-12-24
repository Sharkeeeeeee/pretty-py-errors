import type { Locale } from "./i18n";

export type Checker = "pyright" | "mypy";

type Text = Record<Locale, string>;

interface RuleInfo {
  title: Text;
  hint?: Text;
}

// ------------------------------------------------------------------ titles

const T = {
  argType: { en: "Argument type mismatch", "zh-TW": "引數型別不符", "zh-CN": "实参类型不匹配", ja: "引数の型が一致しません", ko: "인수 형식 불일치" },
  assignType: { en: "Assignment type mismatch", "zh-TW": "賦值型別不符", "zh-CN": "赋值类型不匹配", ja: "代入の型が一致しません", ko: "할당 형식 불일치" },
  returnType: { en: "Return type mismatch", "zh-TW": "回傳型別不符", "zh-CN": "返回类型不匹配", ja: "戻り値の型が一致しません", ko: "반환 형식 불일치" },
  unknownAttr: { en: "Unknown attribute", "zh-TW": "屬性不存在", "zh-CN": "属性不存在", ja: "存在しない属性", ko: "알 수 없는 특성" },
  maybeNone: { en: "Value may be None", "zh-TW": "值可能是 None", "zh-CN": "值可能为 None", ja: "値が None の可能性があります", ko: "값이 None일 수 있음" },
  badCall: { en: "Bad call", "zh-TW": "呼叫方式錯誤", "zh-CN": "调用方式错误", ja: "呼び出しが正しくありません", ko: "잘못된 호출" },
  badIndex: { en: "Bad index", "zh-TW": "索引錯誤", "zh-CN": "索引错误", ja: "インデックスが正しくありません", ko: "잘못된 인덱스" },
  importNotFound: { en: "Import not found", "zh-TW": "找不到匯入的模組", "zh-CN": "找不到导入的模块", ja: "インポートが見つかりません", ko: "가져오기를 찾을 수 없음" },
  stubOnly: { en: "Stub found, package missing", "zh-TW": "有型別存根但沒安裝套件", "zh-CN": "有类型存根但未安装包", ja: "スタブはあるがパッケージがありません", ko: "스텁은 있지만 패키지가 없음" },
  missingStubs: { en: "Missing type stubs", "zh-TW": "缺少型別存根", "zh-CN": "缺少类型存根", ja: "型スタブがありません", ko: "형식 스텁 없음" },
  undefinedName: { en: "Undefined name", "zh-TW": "名稱未定義", "zh-CN": "名称未定义", ja: "未定義の名前", ko: "정의되지 않은 이름" },
  unbound: { en: "Possibly unbound", "zh-TW": "可能未賦值", "zh-CN": "可能未赋值", ja: "未代入の可能性", ko: "할당되지 않았을 수 있음" },
  override: { en: "Incompatible override", "zh-TW": "覆寫不相容", "zh-CN": "重写不兼容", ja: "互換性のないオーバーライド", ko: "호환되지 않는 재정의" },
  abstract: { en: "Abstract class", "zh-TW": "抽象類別", "zh-CN": "抽象类", ja: "抽象クラス", ko: "추상 클래스" },
  redeclaration: { en: "Redeclaration", "zh-TW": "重複宣告", "zh-CN": "重复声明", ja: "再宣言", ko: "재선언" },
  keyMissing: { en: "Key may be missing", "zh-TW": "鍵可能不存在", "zh-CN": "键可能不存在", ja: "キーが存在しない可能性があります", ko: "키가 없을 수 있음" },
  privateImport: { en: "Private import", "zh-TW": "使用了非公開的匯入", "zh-CN": "使用了非公开的导入", ja: "非公開のインポート", ko: "비공개 가져오기" },
  unusedVar: { en: "Unused variable", "zh-TW": "未使用的變數", "zh-CN": "未使用的变量", ja: "未使用の変数", ko: "사용되지 않는 변수" },
  unusedImport: { en: "Unused import", "zh-TW": "未使用的匯入", "zh-CN": "未使用的导入", ja: "未使用のインポート", ko: "사용되지 않는 가져오기" },
  typeIssue: { en: "Type issue", "zh-TW": "型別問題", "zh-CN": "类型问题", ja: "型の問題", ko: "형식 문제" },
  unionAttr: { en: "Attribute missing on part of a union", "zh-TW": "聯集中有型別沒有這個屬性", "zh-CN": "联合类型中有成员没有该属性", ja: "Union の一部に属性がありません", ko: "유니온 일부에 특성이 없음" },
  untyped: { en: "Package has no type hints", "zh-TW": "套件沒有型別資訊", "zh-CN": "包没有类型信息", ja: "パッケージに型情報がありません", ko: "패키지에 형식 정보가 없음" },
  operator: { en: "Unsupported operation", "zh-TW": "不支援的運算", "zh-CN": "不支持的运算", ja: "サポートされていない演算", ko: "지원되지 않는 연산" },
  typedDictItem: { en: "TypedDict item mismatch", "zh-TW": "TypedDict 欄位型別不符", "zh-CN": "TypedDict 项类型不匹配", ja: "TypedDict の項目の型が一致しません", ko: "TypedDict 항목 형식 불일치" },
  listItem: { en: "List item mismatch", "zh-TW": "串列元素型別不符", "zh-CN": "列表项类型不匹配", ja: "リスト要素の型が一致しません", ko: "리스트 항목 형식 불일치" },
  dictItem: { en: "Dict item mismatch", "zh-TW": "字典項目型別不符", "zh-CN": "字典项类型不匹配", ja: "辞書項目の型が一致しません", ko: "딕셔너리 항목 형식 불일치" },
  needsAnnotation: { en: "Needs a type annotation", "zh-TW": "需要型別註記", "zh-CN": "需要类型注解", ja: "型注釈が必要です", ko: "형식 주석 필요" },
  missingReturn: { en: "Missing return", "zh-TW": "缺少 return", "zh-CN": "缺少 return", ja: "return がありません", ko: "return 누락" },
  invalidType: { en: "Invalid type annotation", "zh-TW": "無效的型別註記", "zh-CN": "无效的类型注解", ja: "無効な型注釈", ko: "잘못된 형식 주석" },
  typeArg: { en: "Missing type arguments", "zh-TW": "缺少型別引數", "zh-CN": "缺少类型参数", ja: "型引数がありません", ko: "형식 인수 누락" },
  unusedCoroutine: { en: "Coroutine not awaited", "zh-TW": "協程沒有 await", "zh-CN": "协程没有 await", ja: "コルーチンが await されていません", ko: "코루틴이 await되지 않음" },
  unusedExpression: { en: "Expression has no effect", "zh-TW": "運算式沒有作用", "zh-CN": "表达式没有作用", ja: "式に効果がありません", ko: "식이 아무 효과가 없음" },
  overloadProblem: { en: "Overload problem", "zh-TW": "overload 宣告有問題", "zh-CN": "overload 声明有问题", ja: "オーバーロードに問題があります", ko: "오버로드 문제" },
  noOverload: { en: "No matching overload", "zh-TW": "沒有符合的 overload", "zh-CN": "没有匹配的 overload", ja: "一致するオーバーロードがありません", ko: "일치하는 오버로드 없음" },
  unhashable: { en: "Unhashable value", "zh-TW": "值無法雜湊", "zh-CN": "值不可哈希", ja: "ハッシュ化できない値", ko: "해시할 수 없는 값" },
  unusedIgnore: { en: "Unused type: ignore", "zh-TW": "多餘的 type: ignore", "zh-CN": "多余的 type: ignore", ja: "不要な type: ignore", ko: "불필요한 type: ignore" },
  anyReturn: { en: "Returning Any", "zh-TW": "回傳了 Any", "zh-CN": "返回了 Any", ja: "Any を返しています", ko: "Any를 반환함" },
  unreachable: { en: "Unreachable code", "zh-TW": "無法執行到的程式碼", "zh-CN": "无法执行到的代码", ja: "到達不能なコード", ko: "도달할 수 없는 코드" },
  truthyBool: { en: "Always-true condition", "zh-TW": "條件永遠為真", "zh-CN": "条件永远为真", ja: "常に真になる条件", ko: "항상 참인 조건" },
  funcReturnsValue: { en: "Function returns nothing", "zh-TW": "函式沒有回傳值", "zh-CN": "函数没有返回值", ja: "関数は値を返しません", ko: "함수가 값을 반환하지 않음" },
  untypedDef: { en: "Missing annotations", "zh-TW": "缺少型別註記", "zh-CN": "缺少类型注解", ja: "型注釈がありません", ko: "형식 주석 누락" },
  untypedCall: { en: "Call to untyped function", "zh-TW": "呼叫了沒有型別註記的函式", "zh-CN": "调用了没有类型注解的函数", ja: "型注釈のない関数の呼び出し", ko: "형식 주석 없는 함수 호출" },
  comparisonOverlap: { en: "Comparison never true", "zh-TW": "比較永遠不成立", "zh-CN": "比较永远不成立", ja: "比較が成立することはありません", ko: "비교가 절대 참이 되지 않음" },
  strBytes: { en: "str / bytes mix-up", "zh-TW": "str 與 bytes 混用", "zh-CN": "str 与 bytes 混用", ja: "str と bytes の混用", ko: "str과 bytes 혼용" },
  usedBeforeDef: { en: "Used before definition", "zh-TW": "在定義前使用", "zh-CN": "在定义前使用", ja: "定義前に使用されています", ko: "정의 전에 사용됨" },
  emptyBody: { en: "Empty function body", "zh-TW": "函式本體是空的", "zh-CN": "函数体为空", ja: "関数本体が空です", ko: "함수 본문이 비어 있음" },
  selfCls: { en: "Wrong self / cls name", "zh-TW": "self / cls 參數名稱不對", "zh-CN": "self / cls 参数名称不对", ja: "self / cls の名前が正しくありません", ko: "self / cls 이름이 잘못됨" },
  escapeSeq: { en: "Invalid escape sequence", "zh-TW": "無效的跳脫序列", "zh-CN": "无效的转义序列", ja: "無効なエスケープシーケンス", ko: "잘못된 이스케이프 시퀀스" },
  dunderAll: { en: "Bad __all__ entry", "zh-TW": "__all__ 項目有誤", "zh-CN": "__all__ 条目有误", ja: "__all__ の項目が正しくありません", ko: "__all__ 항목 오류" },
} satisfies Record<string, Text>;

// ------------------------------------------------------------------- hints

const H = {
  argType: {
    en: "The value you pass doesn't match the parameter's annotation. Read the indented lines from the bottom up: the deepest one is the actual conflict.",
    "zh-TW": "傳入的值和參數的型別註記不符。從最下面那行往上讀：縮排最深的那行才是真正衝突的地方。",
    "zh-CN": "传入的值与形参的类型注解不匹配。从最下面一行往上读：缩进最深的那一行才是真正冲突的地方。",
    ja: "渡した値がパラメーターの型注釈と一致しません。インデントの一番深い行から上に読んでください。そこが実際の衝突箇所です。",
    ko: "전달한 값이 매개변수의 형식 주석과 맞지 않습니다. 가장 깊게 들여쓴 줄부터 위로 읽으세요. 그 줄이 실제 충돌 지점입니다.",
  },
  assignType: {
    en: "The value doesn't match the variable's declared type. Fix the value, or widen the annotation (e.g. `int | None`).",
    "zh-TW": "賦予的值和變數宣告的型別不符。修正這個值，或放寬型別註記（例如 `int | None`）。",
    "zh-CN": "赋予的值与变量声明的类型不匹配。修正这个值，或放宽类型注解（例如 `int | None`）。",
    ja: "値が変数の宣言された型と一致しません。値を修正するか、型注釈を広げてください（例: `int | None`）。",
    ko: "값이 변수의 선언된 형식과 맞지 않습니다. 값을 고치거나 형식 주석을 넓히세요(예: `int | None`).",
  },
  returnType: {
    en: "What the function returns doesn't match its `-> ...` annotation.",
    "zh-TW": "函式實際回傳的值和 `-> ...` 註記的型別不符。",
    "zh-CN": "函数实际返回的值与 `-> ...` 注解的类型不匹配。",
    ja: "関数が返す値が `-> ...` の型注釈と一致しません。",
    ko: "함수가 반환하는 값이 `-> ...` 주석과 맞지 않습니다.",
  },
  unknownAttr: {
    en: "Check for a typo, or whether the object could be a different type (often `None`) at this point.",
    "zh-TW": "檢查是否拼錯，或這個物件在這裡可能是別的型別（常見是 `None`）。",
    "zh-CN": "检查是否拼写错误，或者该对象在这里可能是别的类型（常见的是 `None`）。",
    ja: "タイプミスがないか、またはこの時点でオブジェクトが別の型（多くは `None`）になり得ないか確認してください。",
    ko: "오타가 없는지, 또는 이 시점에 객체가 다른 형식(주로 `None`)일 수 있는지 확인하세요.",
  },
  noneGuard: {
    en: "Guard it first: `if x is not None:` (or `assert x is not None`).",
    "zh-TW": "先排除 None：`if x is not None:`（或 `assert x is not None`）。",
    "zh-CN": "先排除 None：`if x is not None:`（或 `assert x is not None`）。",
    ja: "先に `if x is not None:`（または `assert x is not None`）で None を除外してください。",
    ko: "먼저 `if x is not None:`(또는 `assert x is not None`)로 None을 걸러내세요.",
  },
  badCall: {
    en: "The number or names of the arguments don't match the function's signature.",
    "zh-TW": "引數的數量或名稱和函式簽章對不上。",
    "zh-CN": "实参的数量或名称与函数签名不匹配。",
    ja: "引数の数または名前が関数のシグネチャと一致しません。",
    ko: "인수의 개수나 이름이 함수 시그니처와 맞지 않습니다.",
  },
  importNotFound: {
    en: "Install the package in the interpreter VS Code is using, or select the right interpreter (Python: Select Interpreter).",
    "zh-TW": "在 VS Code 目前使用的直譯器裡安裝這個套件，或切換到正確的直譯器（Python: Select Interpreter）。",
    "zh-CN": "在 VS Code 当前使用的解释器中安装这个包，或切换到正确的解释器（Python: Select Interpreter）。",
    ja: "VS Code が使用しているインタープリターにパッケージをインストールするか、正しいインタープリターを選択してください（Python: Select Interpreter）。",
    ko: "VS Code가 사용하는 인터프리터에 패키지를 설치하거나 올바른 인터프리터를 선택하세요(Python: Select Interpreter).",
  },
  mypyImport: {
    en: "Install the package in the environment mypy runs in.",
    "zh-TW": "在 mypy 執行的環境中安裝這個套件。",
    "zh-CN": "在 mypy 运行的环境中安装这个包。",
    ja: "mypy を実行している環境にパッケージをインストールしてください。",
    ko: "mypy가 실행되는 환경에 패키지를 설치하세요.",
  },
  stubOnly: {
    en: "Install the package itself, not only its stubs.",
    "zh-TW": "要安裝套件本身，而不只是型別存根。",
    "zh-CN": "要安装包本身，而不只是类型存根。",
    ja: "スタブだけでなく、パッケージ本体をインストールしてください。",
    ko: "스텁뿐 아니라 패키지 자체를 설치하세요.",
  },
  undefinedName: {
    en: "Typo, missing import, or used before it's defined.",
    "zh-TW": "可能是拼錯、忘了 import，或在定義之前就使用。",
    "zh-CN": "可能是拼写错误、忘了 import，或在定义之前就使用。",
    ja: "タイプミス、import 漏れ、または定義前の使用が考えられます。",
    ko: "오타, import 누락, 또는 정의되기 전에 사용했을 수 있습니다.",
  },
  unbound: {
    en: "Give the variable a value before the `if` / `try` / loop so every path defines it.",
    "zh-TW": "在 `if` / `try` / 迴圈之前先給變數一個值，讓每條路徑都有定義。",
    "zh-CN": "在 `if` / `try` / 循环之前先给变量一个值，让每条路径都有定义。",
    ja: "`if` / `try` / ループの前に変数へ値を代入し、すべての経路で定義されるようにしてください。",
    ko: "`if` / `try` / 반복문 앞에서 변수에 값을 할당해 모든 경로에서 정의되게 하세요.",
  },
  override: {
    en: "A subclass method must accept at least what the parent accepts and return something compatible.",
    "zh-TW": "子類別的方法至少要接受父類別能接受的參數，回傳的型別也要相容。",
    "zh-CN": "子类的方法至少要接受父类能接受的参数，返回的类型也要兼容。",
    ja: "サブクラスのメソッドは、少なくとも親クラスと同じ引数を受け取り、互換性のある型を返す必要があります。",
    ko: "하위 클래스 메서드는 최소한 부모가 받는 인수를 받고 호환되는 형식을 반환해야 합니다.",
  },
  unionAttr: {
    en: "Usually one member is `None`. Narrow it with `if x is not None:` first.",
    "zh-TW": "通常是聯集中有 `None`。先用 `if x is not None:` 縮小型別。",
    "zh-CN": "通常是联合类型中有 `None`。先用 `if x is not None:` 收窄类型。",
    ja: "多くの場合、Union の一部が `None` です。先に `if x is not None:` で絞り込んでください。",
    ko: "보통 유니온 중 하나가 `None`입니다. 먼저 `if x is not None:`로 좁히세요.",
  },
  untyped: {
    en: "Install its stubs (often `types-<package>`), or ignore it in your mypy config.",
    "zh-TW": "安裝它的型別存根（通常叫 `types-<套件名>`），或在 mypy 設定中忽略它。",
    "zh-CN": "安装它的类型存根（通常叫 `types-<包名>`），或在 mypy 配置中忽略它。",
    ja: "スタブ（多くは `types-<パッケージ名>`）をインストールするか、mypy の設定で無視してください。",
    ko: "스텁(보통 `types-<패키지명>`)을 설치하거나 mypy 설정에서 무시하세요.",
  },
  invariant: {
    en: "`list` and `dict` are invariant: a `list[int]` is not a `list[int | str]`, even though every `int` is an `int | str`. If the function only reads the argument, annotate it with `Sequence[...]` / `Mapping[...]` instead.",
    "zh-TW": "`list` 和 `dict` 是不變的 (invariant)：`list[int]` 不算是 `list[int | str]`，即使每個 `int` 都是 `int | str`。如果函式只會讀取這個參數，改用 `Sequence[...]` / `Mapping[...]` 標註就好。",
    "zh-CN": "`list` 和 `dict` 是不变的 (invariant)：`list[int]` 不算是 `list[int | str]`，即使每个 `int` 都是 `int | str`。如果函数只读取这个参数，改用 `Sequence[...]` / `Mapping[...]` 注解即可。",
    ja: "`list` と `dict` は不変 (invariant) です。すべての `int` は `int | str` ですが、`list[int]` は `list[int | str]` ではありません。関数が引数を読むだけなら、`Sequence[...]` / `Mapping[...]` で注釈してください。",
    ko: "`list`와 `dict`는 불변(invariant)입니다. 모든 `int`가 `int | str`이어도 `list[int]`는 `list[int | str]`가 아닙니다. 함수가 인수를 읽기만 한다면 `Sequence[...]` / `Mapping[...]`로 주석하세요.",
  },
  maybeNone: {
    en: "Something here can be `None`. Narrow it first with `if x is not None:`.",
    "zh-TW": "這裡有值可能是 `None`。先用 `if x is not None:` 排除它。",
    "zh-CN": "这里有值可能为 `None`。先用 `if x is not None:` 排除它。",
    ja: "ここには `None` になり得る値があります。先に `if x is not None:` で絞り込んでください。",
    ko: "여기에 `None`일 수 있는 값이 있습니다. 먼저 `if x is not None:`로 좁히세요.",
  },
  operator: {
    en: "The operator isn't defined for these operand types. Check the type on each side first, and whether one of them can be `None`.",
    "zh-TW": "這個運算子不支援這兩種運算元型別。先檢查兩邊的型別，以及其中一邊是否可能是 `None`。",
    "zh-CN": "这个运算符不支持这两种操作数类型。先检查两边的类型，以及其中一边是否可能为 `None`。",
    ja: "この演算子は、これらのオペランドの型には使えません。両辺の型と、どちらかが `None` になり得ないかを確認してください。",
    ko: "이 연산자는 해당 피연산자 형식에 사용할 수 없습니다. 양쪽 형식과 한쪽이 `None`일 수 있는지 먼저 확인하세요.",
  },
  invalidType: {
    en: "This expression can't be used as a type. Use a class, `X | Y`, `Optional[X]` or `Callable[...]`, not a variable or a function call.",
    "zh-TW": "這個運算式不能當作型別使用。請用類別、`X | Y`、`Optional[X]` 或 `Callable[...]`，不要用變數或函式呼叫。",
    "zh-CN": "这个表达式不能用作类型。请用类、`X | Y`、`Optional[X]` 或 `Callable[...]`，不要用变量或函数调用。",
    ja: "この式は型として使えません。変数や関数呼び出しではなく、クラス、`X | Y`、`Optional[X]`、`Callable[...]` を使ってください。",
    ko: "이 식은 형식으로 사용할 수 없습니다. 변수나 함수 호출 대신 클래스, `X | Y`, `Optional[X]`, `Callable[...]`를 사용하세요.",
  },
  typeArg: {
    en: "Generic classes need their type parameters, e.g. `list[int]` instead of a bare `list`.",
    "zh-TW": "泛型類別需要填入型別參數，例如用 `list[int]` 而不是單獨的 `list`。",
    "zh-CN": "泛型类需要填入类型参数，例如用 `list[int]` 而不是单独的 `list`。",
    ja: "ジェネリッククラスには型引数が必要です。たとえば `list` だけでなく `list[int]` と書いてください。",
    ko: "제네릭 클래스에는 형식 인수가 필요합니다. 예를 들어 `list`만 쓰지 말고 `list[int]`로 쓰세요.",
  },
  unusedCoroutine: {
    en: "Put `await` before the call, otherwise the coroutine is created but never runs.",
    "zh-TW": "在呼叫前面加上 `await`，否則協程只會被建立，不會真的執行。",
    "zh-CN": "在调用前面加上 `await`，否则协程只会被创建，不会真正执行。",
    ja: "呼び出しの前に `await` を付けてください。付けないとコルーチンは作られるだけで実行されません。",
    ko: "호출 앞에 `await`를 붙이세요. 그렇지 않으면 코루틴이 만들어지기만 하고 실행되지 않습니다.",
  },
  unusedExpression: {
    en: "The value is computed and then thrown away. Assign it, use it, or delete the line.",
    "zh-TW": "這個值算出來之後就被丟掉了。把它存起來、拿去用，或刪掉這一行。",
    "zh-CN": "这个值算出来之后就被丢掉了。把它保存起来、拿去用，或删掉这一行。",
    ja: "計算した値が使われずに捨てられています。変数に代入するか、使うか、この行を削除してください。",
    ko: "계산한 값이 쓰이지 않고 버려집니다. 변수에 할당하거나 사용하거나 이 줄을 지우세요.",
  },
  overloadProblem: {
    en: "Every `@overload` signature needs a matching implementation after it, and the signatures must be compatible with it.",
    "zh-TW": "每組 `@overload` 簽章後面都要有對應的實作，而且簽章必須和實作相容。",
    "zh-CN": "每组 `@overload` 签名后面都要有对应的实现，而且签名必须和实现兼容。",
    ja: "`@overload` のシグネチャごとに、その後ろに対応する実装が必要で、シグネチャは実装と互換性がなければなりません。",
    ko: "`@overload` 시그니처마다 뒤에 대응하는 구현이 있어야 하며, 시그니처는 구현과 호환되어야 합니다.",
  },
  noOverload: {
    en: "None of the function's overloads accepts these arguments. Compare them with the overload variants listed below.",
    "zh-TW": "這個函式的所有 overload 都不接受這些引數。對照下方列出的 overload 版本。",
    "zh-CN": "这个函数的所有 overload 都不接受这些实参。对照下方列出的 overload 版本。",
    ja: "この関数のどのオーバーロードもこれらの引数を受け付けません。下に表示されているオーバーロードと見比べてください。",
    ko: "이 함수의 어떤 오버로드도 이 인수를 받지 않습니다. 아래에 나열된 오버로드와 비교해 보세요.",
  },
  unhashable: {
    en: "`list`, `dict` and `set` can't be dict keys or set members. Use a `tuple` or `frozenset` instead.",
    "zh-TW": "`list`、`dict`、`set` 不能當字典的鍵或集合的元素。改用 `tuple` 或 `frozenset`。",
    "zh-CN": "`list`、`dict`、`set` 不能当字典的键或集合的元素。改用 `tuple` 或 `frozenset`。",
    ja: "`list`、`dict`、`set` は辞書のキーや集合の要素にできません。代わりに `tuple` か `frozenset` を使ってください。",
    ko: "`list`, `dict`, `set`은 딕셔너리 키나 집합 요소로 쓸 수 없습니다. 대신 `tuple`이나 `frozenset`을 사용하세요.",
  },
  unusedIgnore: {
    en: "Nothing is being suppressed on this line any more. Remove the `# type: ignore` comment.",
    "zh-TW": "這一行已經沒有東西需要被忽略了。把 `# type: ignore` 註解刪掉。",
    "zh-CN": "这一行已经没有东西需要被忽略了。把 `# type: ignore` 注释删掉。",
    ja: "この行では抑制するものがもうありません。`# type: ignore` コメントを削除してください。",
    ko: "이 줄에서는 더 이상 억제할 오류가 없습니다. `# type: ignore` 주석을 지우세요.",
  },
  anyReturn: {
    en: "The function is annotated to return a specific type, but the value is `Any`. Annotate where the value comes from, or wrap it in a typed variable or `cast(...)`.",
    "zh-TW": "函式標註了明確的回傳型別，但實際回傳的值是 `Any`。替值的來源加上註記，或先放進有型別的變數、用 `cast(...)` 包起來。",
    "zh-CN": "函数标注了明确的返回类型，但实际返回的值是 `Any`。给值的来源加上注解，或先放进有类型的变量、用 `cast(...)` 包起来。",
    ja: "関数は具体的な戻り値の型で注釈されていますが、返す値は `Any` です。値の出どころに型注釈を付けるか、型付きの変数や `cast(...)` を経由してください。",
    ko: "함수는 구체적인 반환 형식으로 주석되어 있지만 실제 값은 `Any`입니다. 값의 출처에 주석을 달거나 형식이 있는 변수 또는 `cast(...)`를 거치세요.",
  },
  unreachable: {
    en: "The checker can prove this code never runs. Look at the condition above it.",
    "zh-TW": "檢查器能證明這段程式碼永遠不會執行。看看它上面的條件。",
    "zh-CN": "检查器能证明这段代码永远不会执行。看看它上面的条件。",
    ja: "チェッカーは、このコードが決して実行されないことを証明できます。直前の条件を確認してください。",
    ko: "검사기가 이 코드가 절대 실행되지 않음을 증명했습니다. 바로 위의 조건을 확인하세요.",
  },
  truthyBool: {
    en: "This object defines neither `__bool__` nor `__len__`, so it is always true. Compare against something explicit instead.",
    "zh-TW": "這個物件沒有定義 `__bool__` 也沒有 `__len__`，所以永遠為真。改成明確的比較。",
    "zh-CN": "这个对象既没有定义 `__bool__` 也没有 `__len__`，所以永远为真。改成明确的比较。",
    ja: "このオブジェクトには `__bool__` も `__len__` もないため、常に真になります。明示的な比較に書き換えてください。",
    ko: "이 객체에는 `__bool__`도 `__len__`도 없어 항상 참입니다. 명시적인 비교로 바꾸세요.",
  },
  funcReturnsValue: {
    en: "The function returns `None`, so there's no value to use. Check you're calling the right function, or add a `return`.",
    "zh-TW": "這個函式回傳 `None`，沒有值可以用。確認有沒有呼叫錯函式，或補上 `return`。",
    "zh-CN": "这个函数返回 `None`，没有值可以用。确认有没有调用错函数，或补上 `return`。",
    ja: "この関数は `None` を返すため、使える値がありません。呼ぶ関数が正しいか確認するか、`return` を追加してください。",
    ko: "이 함수는 `None`을 반환하므로 사용할 값이 없습니다. 올바른 함수를 호출했는지 확인하거나 `return`을 추가하세요.",
  },
  untypedDef: {
    en: "Annotate every parameter and the return type (`-> None` if nothing is returned).",
    "zh-TW": "替每個參數和回傳型別加上註記（沒有回傳值就寫 `-> None`）。",
    "zh-CN": "给每个形参和返回类型加上注解（没有返回值就写 `-> None`）。",
    ja: "すべてのパラメーターと戻り値に型注釈を付けてください（何も返さない場合は `-> None`）。",
    ko: "모든 매개변수와 반환 형식에 주석을 다세요(반환 값이 없으면 `-> None`).",
  },
  untypedCall: {
    en: "The function being called has no annotations. Annotate it, or relax `disallow_untyped_calls` for it.",
    "zh-TW": "被呼叫的函式沒有型別註記。替它加上註記，或針對它放寬 `disallow_untyped_calls`。",
    "zh-CN": "被调用的函数没有类型注解。给它加上注解，或针对它放宽 `disallow_untyped_calls`。",
    ja: "呼び出している関数に型注釈がありません。注釈を付けるか、その関数に対して `disallow_untyped_calls` を緩めてください。",
    ko: "호출하는 함수에 주석이 없습니다. 주석을 달거나 해당 함수에 대해 `disallow_untyped_calls`를 완화하세요.",
  },
  comparisonOverlap: {
    en: "The two sides have no types in common, so this comparison can never be true. Check the types on both sides.",
    "zh-TW": "兩邊沒有任何共通的型別，所以這個比較永遠不會成立。檢查兩邊的型別。",
    "zh-CN": "两边没有任何共同的类型，所以这个比较永远不会成立。检查两边的类型。",
    ja: "両辺に共通する型がないため、この比較が真になることはありません。両辺の型を確認してください。",
    ko: "양쪽에 공통된 형식이 없어 이 비교는 절대 참이 될 수 없습니다. 양쪽 형식을 확인하세요.",
  },
  strBytes: {
    en: "Formatting `bytes` as text gives `b'...'`. Call `.decode()` first.",
    "zh-TW": "把 `bytes` 直接轉成文字會得到 `b'...'`。先呼叫 `.decode()`。",
    "zh-CN": "把 `bytes` 直接转成文本会得到 `b'...'`。先调用 `.decode()`。",
    ja: "`bytes` をそのまま文字列にすると `b'...'` になります。先に `.decode()` を呼んでください。",
    ko: "`bytes`를 그대로 문자열로 만들면 `b'...'`가 됩니다. 먼저 `.decode()`를 호출하세요.",
  },
  usedBeforeDef: {
    en: "The name is used before the line that defines it. Move the definition above its first use.",
    "zh-TW": "這個名稱在定義它的那行之前就被使用了。把定義移到第一次使用之前。",
    "zh-CN": "这个名称在定义它的那一行之前就被使用了。把定义移到第一次使用之前。",
    ja: "この名前は、定義する行より前で使われています。定義を最初の使用箇所より前に移してください。",
    ko: "이 이름이 정의되는 줄보다 먼저 사용되었습니다. 정의를 처음 사용하는 곳보다 위로 옮기세요.",
  },
  emptyBody: {
    en: "Give the function a real body, or use `...` if it's a stub, a protocol or an abstract method.",
    "zh-TW": "替函式寫上實際的內容；如果是存根、Protocol 或抽象方法，就用 `...`。",
    "zh-CN": "给函数写上实际的内容；如果是存根、Protocol 或抽象方法，就用 `...`。",
    ja: "関数に実際の本体を書いてください。スタブ、Protocol、抽象メソッドなら `...` を使います。",
    ko: "함수에 실제 본문을 작성하세요. 스텁, Protocol, 추상 메서드라면 `...`를 쓰면 됩니다.",
  },
  selfCls: {
    en: "Name the first parameter `self` in instance methods and `cls` in class methods.",
    "zh-TW": "實例方法的第一個參數要叫 `self`，類別方法的要叫 `cls`。",
    "zh-CN": "实例方法的第一个形参要叫 `self`，类方法的要叫 `cls`。",
    ja: "インスタンスメソッドの第1引数は `self`、クラスメソッドは `cls` という名前にしてください。",
    ko: "인스턴스 메서드의 첫 번째 매개변수는 `self`, 클래스 메서드는 `cls`로 이름 지으세요.",
  },
  escapeSeq: {
    en: "Use a raw string (`r'...'`) or double the backslash.",
    "zh-TW": "改用原始字串（`r'...'`），或把反斜線寫成兩個。",
    "zh-CN": "改用原始字符串（`r'...'`），或把反斜杠写成两个。",
    ja: "raw 文字列（`r'...'`）を使うか、バックスラッシュを二重にしてください。",
    ko: "raw 문자열(`r'...'`)을 쓰거나 백슬래시를 두 번 쓰세요.",
  },
  dunderAll: {
    en: "Every name listed in `__all__` must exist in the module. Check for typos or a missing import.",
    "zh-TW": "`__all__` 裡列出的每個名稱都必須存在於模組中。檢查是否拼錯或漏了 import。",
    "zh-CN": "`__all__` 里列出的每个名称都必须存在于模块中。检查是否拼写错误或漏了 import。",
    ja: "`__all__` に挙げた名前はすべてモジュール内に存在する必要があります。タイプミスや import 漏れを確認してください。",
    ko: "`__all__`에 나열한 이름은 모두 모듈에 존재해야 합니다. 오타나 import 누락이 없는지 확인하세요.",
  },
} satisfies Record<string, Text>;

/** Short titles and fix hints for the rules people hit most often. */
const RULES: Record<string, RuleInfo> = {
  // Pyright / Pylance / basedpyright
  reportArgumentType: { title: T.argType, hint: H.argType },
  reportAssignmentType: { title: T.assignType, hint: H.assignType },
  reportReturnType: { title: T.returnType, hint: H.returnType },
  reportAttributeAccessIssue: { title: T.unknownAttr, hint: H.unknownAttr },
  reportOptionalMemberAccess: { title: T.maybeNone, hint: H.noneGuard },
  reportOptionalOperand: { title: T.maybeNone, hint: H.noneGuard },
  reportOptionalSubscript: { title: T.maybeNone, hint: H.noneGuard },
  reportOptionalIterable: { title: T.maybeNone, hint: H.noneGuard },
  reportOptionalCall: { title: T.maybeNone, hint: H.noneGuard },
  reportCallIssue: { title: T.badCall, hint: H.badCall },
  reportIndexIssue: { title: T.badIndex },
  reportMissingImports: { title: T.importNotFound, hint: H.importNotFound },
  reportMissingModuleSource: { title: T.stubOnly, hint: H.stubOnly },
  reportMissingTypeStubs: { title: T.missingStubs },
  reportUndefinedVariable: { title: T.undefinedName, hint: H.undefinedName },
  reportPossiblyUnbound: { title: T.unbound, hint: H.unbound },
  reportPossiblyUnboundVariable: { title: T.unbound, hint: H.unbound },
  reportIncompatibleMethodOverride: { title: T.override, hint: H.override },
  reportIncompatibleVariableOverride: { title: T.override },
  reportAbstractUsage: { title: T.abstract },
  reportRedeclaration: { title: T.redeclaration },
  reportTypedDictNotRequiredAccess: { title: T.keyMissing },
  reportPrivateImportUsage: { title: T.privateImport },
  reportUnusedVariable: { title: T.unusedVar },
  reportUnusedImport: { title: T.unusedImport },
  reportGeneralTypeIssues: { title: T.typeIssue },
  reportOperatorIssue: { title: T.operator, hint: H.operator },
  reportInvalidTypeForm: { title: T.invalidType, hint: H.invalidType },
  reportInvalidTypeArguments: { title: T.typeArg, hint: H.typeArg },
  reportUnusedCoroutine: { title: T.unusedCoroutine, hint: H.unusedCoroutine },
  reportUnusedExpression: { title: T.unusedExpression, hint: H.unusedExpression },
  reportNoOverloadImplementation: { title: T.overloadProblem, hint: H.overloadProblem },
  reportInconsistentOverload: { title: T.overloadProblem, hint: H.overloadProblem },
  reportUnhashable: { title: T.unhashable, hint: H.unhashable },
  reportOptionalContextManager: { title: T.maybeNone, hint: H.noneGuard },
  reportUnboundVariable: { title: T.unbound, hint: H.unbound },
  reportFunctionMemberAccess: { title: T.unknownAttr, hint: H.unknownAttr },
  reportSelfClsParameterName: { title: T.selfCls, hint: H.selfCls },
  reportInvalidStringEscapeSequence: { title: T.escapeSeq, hint: H.escapeSeq },
  reportUnsupportedDunderAll: { title: T.dunderAll, hint: H.dunderAll },

  // mypy
  "arg-type": { title: T.argType, hint: H.argType },
  assignment: { title: T.assignType, hint: H.assignType },
  "return-value": { title: T.returnType, hint: H.returnType },
  "attr-defined": { title: T.unknownAttr, hint: H.unknownAttr },
  "union-attr": { title: T.unionAttr, hint: H.unionAttr },
  "name-defined": { title: T.undefinedName, hint: H.undefinedName },
  "import-not-found": { title: T.importNotFound, hint: H.mypyImport },
  "import-untyped": { title: T.untyped, hint: H.untyped },
  operator: { title: T.operator },
  "call-arg": { title: T.badCall, hint: H.badCall },
  "typeddict-item": { title: T.typedDictItem },
  "list-item": { title: T.listItem },
  "dict-item": { title: T.dictItem },
  override: { title: T.override, hint: H.override },
  "var-annotated": { title: T.needsAnnotation },
  return: { title: T.missingReturn },
  index: { title: T.badIndex },
  misc: { title: T.typeIssue },
  "no-untyped-def": { title: T.untypedDef, hint: H.untypedDef },
  "no-untyped-call": { title: T.untypedCall, hint: H.untypedCall },
  "call-overload": { title: T.noOverload, hint: H.noOverload },
  "valid-type": { title: T.invalidType, hint: H.invalidType },
  "type-arg": { title: T.typeArg, hint: H.typeArg },
  "no-redef": { title: T.redeclaration },
  "unused-ignore": { title: T.unusedIgnore, hint: H.unusedIgnore },
  "no-any-return": { title: T.anyReturn, hint: H.anyReturn },
  unreachable: { title: T.unreachable, hint: H.unreachable },
  "truthy-bool": { title: T.truthyBool, hint: H.truthyBool },
  "func-returns-value": { title: T.funcReturnsValue, hint: H.funcReturnsValue },
  abstract: { title: T.abstract },
  "type-abstract": { title: T.abstract },
  "comparison-overlap": { title: T.comparisonOverlap, hint: H.comparisonOverlap },
  "str-bytes-safe": { title: T.strBytes, hint: H.strBytes },
  "used-before-def": { title: T.usedBeforeDef, hint: H.usedBeforeDef },
  "possibly-undefined": { title: T.unbound, hint: H.unbound },
  "empty-body": { title: T.emptyBody, hint: H.emptyBody },
  "unused-coroutine": { title: T.unusedCoroutine, hint: H.unusedCoroutine },
  "no-overload-impl": { title: T.overloadProblem, hint: H.overloadProblem },
  "overload-overlap": { title: T.overloadProblem },
  "has-type": { title: T.needsAnnotation },
};

const FALLBACK_TITLE: Text = { en: "Type error", "zh-TW": "型別錯誤", "zh-CN": "类型错误", ja: "型エラー", ko: "형식 오류" };

/** Own-property lookup, so names like "constructor" or "__proto__" never hit Object.prototype. */
function ruleInfo(rule: string | undefined): RuleInfo | undefined {
  return rule !== undefined && Object.hasOwn(RULES, rule) ? RULES[rule] : undefined;
}

export function ruleTitle(rule: string | undefined, locale: Locale): string {
  return ruleInfo(rule)?.title[locale] || FALLBACK_TITLE[locale];
}

/** Messages about using a value that turned out to be None. Pyright may indent nested lines with no-break spaces. */
const NONE_USED = [
  /^Object of type "None" /, // Pyright: subscript, call, iteration, `with`
  / is not a known attribute of "None"/,
  /^[^\S\n]*Operator "[^"\n]+" not supported for .*"None"/m, // may be on a nested line
  /^Item "None" of "/, // mypy
  /^"None" not callable/,
  /^Unsupported .*operand types? for .*"None"/,
];

/**
 * True when narrowing with `is not None` would fix the error. Mentioning "None" is
 * not enough: it is the wrong advice when None is the expected type (`return 1` in
 * a `-> None` function) or the only value there is (`x: int = None`).
 */
function valueMayBeNone(message: string): boolean {
  if (NONE_USED.some((pattern) => pattern.test(message))) return true;
  // An optional value was passed or assigned, and its None member is what does not fit.
  return (
    /^(?:Argument of type|Type) ".* \| None" (?:cannot be assigned|is not assignable) to /.test(message) &&
    /^[^\S\n]*(?:Type )?"None" is (?:not assignable to|incompatible with) /m.test(message)
  );
}

/** Hints triggered by what the message says, which beat the generic per-rule hint. */
const MESSAGE_HINTS: Array<[(message: string) => boolean, Text]> = [
  [(message) => message.includes("is invariant"), H.invariant],
  [(message) => message.includes("is possibly unbound"), H.unbound],
  [valueMayBeNone, H.maybeNone],
];

export function ruleHint(rule: string | undefined, locale: Locale, message = ""): string | undefined {
  for (const [matches, hint] of MESSAGE_HINTS) if (matches(message)) return hint[locale];
  return ruleInfo(rule)?.hint?.[locale];
}

export function ruleDocsUrl(rule: string | undefined, checker: Checker): string | undefined {
  if (!rule) return undefined;
  if (checker === "mypy") {
    return `https://mypy.readthedocs.io/en/stable/error_code_list.html#code-${encodeURIComponent(rule)}`;
  }
  if (/^report[A-Za-z]+$/.test(rule)) {
    return `https://microsoft.github.io/pyright/#/configuration?id=${rule}`;
  }
  return undefined;
}

export function checkerFromSource(source: string | undefined): Checker | undefined {
  const s = (source ?? "").toLowerCase();
  if (s.includes("mypy")) return "mypy";
  if (s.includes("pylance") || s.includes("pyright") || s.includes("basedpyright")) return "pyright";
  return undefined;
}
