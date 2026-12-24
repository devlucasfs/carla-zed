(identifier) @variable
(architecture name: (identifier) @type)
(path (identifier) @type)
(rule name: (identifier) @function)
(runner name: (identifier) @function)
(dependency name: (identifier) @property)
(dependency rule: (identifier) @function)
["amends" "architecture" "rule" "runner" "override" "dependencies" "when" "and" "or"] @keyword
["die" "log"] @function
["-eq" "-ne" "=>"] @operator
(variable) @variable.special
(string) @string
(command) @string.special
(escape) @string.escape
(interpolation) @variable.special
(comment) @comment
["(" ")" "{" "}"] @punctuation.bracket
"::" @punctuation.delimiter
