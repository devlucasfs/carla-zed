(identifier) @variable
(section "@" @punctuation.special name: (identifier) @type)
(field key: (identifier) @property)
(call function: (identifier) @function)
(arguments (identifier) @variable.special)
(string) @string
(escape) @string.escape
(placeholder) @string.special
(number) @number
(boolean) @boolean
(nil) @constant.builtin
(comment) @comment
["(" ")" "[" "]" "{" "}"] @punctuation.bracket
["," ":"] @punctuation.delimiter
