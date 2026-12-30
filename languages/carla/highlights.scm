; The last pattern that matches a node wins.

(identifier) @variable

; types: the ones of the language, and the names with a capital letter
((identifier) @type
  (#match? @type "^_*[A-Z][A-Z0-9]*[a-z][A-Za-z0-9_]*$|^[A-Z]$"))
((identifier) @constant
  (#match? @constant "^_*[A-Z][A-Z0-9_]+$"))
((identifier) @type.builtin
  (#match? @type.builtin "^(u?int(8|16|32|64|128|256|512|1024|2048)?|float(16|32|64|128|256|512|1024)?|half|double|[iu]?(byte|short|word|long)|char|bool|void|c_strz|string|heap_string|generic_ptr|fn_ref)$"))

(call function: (identifier) @function)
(call function: (identifier) @type.builtin
  (#match? @type.builtin "^(string|heap_string)$"))
(("::" . (identifier) @function))

; declarations
(function name: (_) @function)
(constant name: (identifier) @constant)
(namespace name: (_) @type)
(type_alias name: (_) @type)
(concept name: (_) @type)
(symbol_alias name: (_) @function)
(macro name: (_) @function)
(type_parameters (identifier) @type)

(parameters (identifier) @variable.parameter . ",")
(parameters (identifier) @variable.parameter . ")")
(parameters (identifier) @variable.parameter . ":")

; keywords
[
  "as" "asm!" "atomic!" "break" "case" "const" "constexpr" "concept" "continue" "default" "defer"
  "else" "enum" "export" "extend" "extern" "fn" "for" "if" "let" "mut" "namespace" "ns_using" "nopanic!"
  "panic!" "repeat" "return" "set_symbol!" "switch" "syscall!" "thread!" "unfold"
  "unsafe!"
  "using" "var" "volatile!" "where" "while" "runa"
] @keyword
(self) @variable.special

; names that are only keywords in one place: `our const X`, `our ..@import("lib")`, `sizeof(T)`, `[]dyn args`.
; (`where` and `enum` are the business of the grammar)
((identifier) @keyword . [(constant) (macro) (builtin)] (#eq? @keyword "our"))
((identifier) @keyword . ".." . (builtin) (#eq? @keyword "our"))
((list) . (identifier) @keyword (#eq? @keyword "dyn"))
(call function: (identifier) @keyword (#eq? @keyword "sizeof"))

; `reg[io, 0x25, 8, ro]`
["reg" "reg_ok"] @keyword
(location . "[" . (identifier) @type.builtin)
(location . "[" . "reg" @type.builtin)
(location (identifier) @constant.builtin
  (#match? @constant.builtin "^(ro|wo|rw)$"))

; `reg[8] { 5: ro ready }` and `reg { 0x8: list .[T; 4] step 0x10 }`
(register_type . "reg" . (location (number) @number))
(register_field name: (_) @property)
(register_field ["ro" "wo" "rw" "w1c"] @constant.builtin)
(register_field "step" @keyword)

; the names of an `enum`, and `.even` where there is no value before the `.`
(enum_names name: (identifier) @constant)
(["=" "==" "!=" "case" "return" "," ":" "&&" "||" "("] . "." . (identifier) @constant)
("{" . "." . (identifier) @constant)
(arguments "(" . "." . (identifier) @constant)
(group "(" . "." . (identifier) @constant)
(register_field "=" . "." . (identifier) @constant)

; `asm!("...", in(reg) x, clobber(rdx))`
(asm_arguments (call
  function: (identifier) @keyword
  arguments: (arguments ["reg" (identifier)] @type.builtin))
  (#match? @keyword "^(in|out|inout|clobber)$"))

; Norn
(builtin) @function
["@define" "@redef" "@undef" "@if" "@elseif" "@assert" "@for" "@zip" "in" "sep"] @preproc
((builtin) @preproc
  (#match? @preproc "^@(match|else|import|outside|pragma|embed|uncert|_start)$"))
(macro_variable) @variable.special
["##" "#" "$"] @punctuation.special
(condition_operator) @keyword
(condition (identifier) @property
  (#match? @property "^(os|arch|larch|chip|libc|floats|wide|pretty)$"))

; literals
(number) @number
(boolean) @boolean
(nil) @constant.builtin
(string) @string
(lua_string) @string
(escape) @string.escape
(placeholder) @string.special
(note) @attribute
(note_value) @string
(comment) @comment

[
  "<<=" ">>=" "..=" "..." ".." ":=" "->" "++" "+=" "-=" "*=" "/=" "%=" "&=" "|=" "^=" "~=" "=="
  "!=" "<=" ">=" "<<" ">>" "&&" "||" ".*" "+" "-" "*" "/" "%" "&" "|" "^" "~" "!" "<" ">" "="
] @operator
(decrement) @operator

["(" ")" "[" "]" "{" "}"] @punctuation.bracket
["," ";" ":" "::" "."] @punctuation.delimiter
