/**
 * Carla, for editors.
 *
 * The macros of Norn can put any token anywhere (`int $name ## _size = fn() ...`), so this grammar
 * doesn't try to be the one of the compiler: a file is a stream of tokens with balanced brackets,
 * in which the declarations are recognized. Errors are the job of `carla lsp`.
 */
// The ones that no name can have. `where`, `our`, `dyn`, `sizeof` and `enum` are common names out of their
// place, for the compiler too: `where` is a word of `concept` and `case`, `enum` needs its `{` or `[`, and
// the others are found by what is around them, in `highlights.scm`.
const KEYWORDS = [
  'as', 'atomic!', 'break', 'continue', 'default', 'defer', 'else', 'export',
  'extern', 'fn', 'for', 'if', 'let', 'mut', 'nopanic!', 'panic!', 'repeat', 'return',
  'switch', 'syscall!', 'thread!', 'unfold', 'unsafe!', 'var', 'volatile!', 'while',
];

const OPERATORS = [
  '<<=', '>>=', '..=', '...', '..', ':=', '::', '->', '++', '+=', '-=', '*=', '/=', '%=', '&=',
  '|=', '^=', '~=', '==', '!=', '<=', '>=', '<<', '>>', '&&', '||', '##', '.*', '+', '-', '*', '/',
  '%', '&', '|', '^', '~', '!', '<', '>', '=', '#', '$', '?', '\\', '.', ',', ':',
];

module.exports = grammar({
  name: 'carla',

  // `--` starts a comment or is the decrement, by what is around it
  externals: $ => [$.comment, $.decrement],
  extras: $ => [/\s/, $.comment],
  word: $ => $.identifier,

  conflicts: $ => [[$._token, $._name], [$.register, $.register_type]],

  rules: {
    source_file: $ => repeat($._item),

    _item: $ => choice($._token, $.block, ';'),

    _token: $ => choice(
      $.function, $.extension, $.namespace, $.type_alias, $.concept, $.constant, $.symbol_alias,
      $.macro, $.macro_condition, $.macro_loop, $.compile_time, $.register,
      $.register_type, $.enum_type, $.assembly, $.case,
      $.call, $.group, $.list,
      $.string, $.note, $.number, $.boolean, $.nil, $.self,
      $.builtin, $.macro_variable, $.identifier, alias('enum', $.identifier),
      ...KEYWORDS, ...OPERATORS, 'reg', $.postfix,
    ),

    block: $ => seq('{', repeat($._item), '}'),
    group: $ => seq('(', repeat($._item), ')'),
    list: $ => seq('[', repeat($._item), ']'),

    // --------------------------------------------------------------------------- declarations

    _name: $ => choice($.identifier, $.macro_variable, alias('enum', $.identifier)),

    // `int name = fn<T: Shape>(T a) volatile! nopanic! unsafe! { ... }`: the type is in the tokens before it
    function: $ => prec.dynamic(1, prec.right(seq(
      field('name', $._name), '=', 'fn',
      optional($.type_parameters),
      field('parameters', alias($.group, $.parameters)),
      repeat(choice('volatile!', 'nopanic!', 'unsafe!')),
      optional(field('body', $.block)),
    ))),
    type_parameters: $ => seq('<', repeat(choice($.identifier, ',', ':')), '>'),

    extension: $ => seq('extend', field('type', $.extended_type), field('body', $.block)),
    extended_type: $ => prec.right(repeat1($._token)),
    namespace: $ => prec.right(seq('namespace', field('name', $._name), optional(field('body', $.block)))),
    type_alias: $ => prec.right(seq(choice('using', 'ns_using'), optional(field('name', $._name)))),
    // `concept Shape = T where (int) T.area();`: what comes after `where` is in the tokens after it
    concept: $ => prec.right(seq('concept', optional(seq(
      field('name', $._name),
      optional(seq('=', optional(seq($._name, optional(seq('::', $._name)), optional('where'))))),
    )))),
    constant: $ => prec.right(seq('const', optional(field('name', $._name)))),
    symbol_alias: $ => prec.right(seq('set_symbol!', optional(field('name', $._name)))),

    // --------------------------------------------------------------------------- Norn and Runa

    macro: $ => prec.right(seq(
      choice('@define', '@redef', '@undef'),
      optional(seq(
        field('name', $._name),
        optional(field('parameters', alias($.group, $.parameters))),
      )),
    )),

    // the words `eq`, `and`... are only keywords here, and common names anywhere else
    macro_condition: $ => prec.right(seq(
      choice('@if', '@elseif', '@assert'),
      repeat(choice(
        $.identifier, $.number, $.string, $.boolean, $.nil, $.builtin, $.macro_variable,
        alias($._condition_group, $.group),
        $.condition_operator, '::',
      )),
    )),
    _condition_group: $ => seq('(', repeat(choice(
      $.identifier, $.number, $.string, $.boolean, $.nil, $.builtin, $.macro_variable,
      alias($._condition_group, $.group), $.condition_operator, '::',
    )), ')'),
    condition_operator: _ => choice('eq', 'ne', 'lt', 'le', 'gt', 'ge', 'and', 'or', 'not'),

    macro_loop: $ => prec.right(seq(
      choice('@for', '@zip'),
      optional(seq(
        repeat1(choice($.identifier, '|', ',')),
        'in',
        repeat(choice(
          $.group, $.number, $.identifier, $.macro_variable, $.builtin, $.call, $.string,
          '..', '..=', '-', ',', '|', '::', 'sep',
        )),
      )),
    )),

    // `constexpr(runa: os == Linux)`: the condition is Lua
    compile_time: $ => prec.right(seq(
      'constexpr',
      optional(seq('(', 'runa', ':', field('condition', $.condition), ')')),
    )),
    condition: $ => repeat1($._lua),
    _lua: $ => choice(
      $.identifier, $.number, $.string, $.lua_string, $.boolean, $.nil,
      alias($._lua_group, $.group),
      alias(choice('and', 'or', 'not'), $.condition_operator),
      '==', '~=', '<=', '>=', '<', '>', '..', '.', ',', '+', '-', '*', '/', '%', '#', '::', ':',
    ),
    _lua_group: $ => seq('(', repeat($._lua), ')'),
    lua_string: _ => /'([^'\\\n]|\\.)*'/,

    // ------------------------------------------------------------------------------ expressions

    // `reg[io, 0x25, 8, 0..3]`
    register: $ => prec(1, seq(choice('reg', 'reg_ok'), alias($.list, $.location))),
    // `reg[8] { 0: ready, 4..=5: ro mode { a, b } = .a }` and `reg { 0x0: status Status, 0x8: list .[T; 4] step 4 }`.
    // Without a field inside it's what it looks like: `if reg[io, 0x25, 8] { ... }`
    register_type: $ => prec.dynamic(2, prec(1, seq(
      'reg', optional(alias($.list, $.location)),
      field('body', alias($._fields, $.fields)),
    ))),
    _fields: $ => seq('{', $.register_field, repeat(seq(',', $.register_field)), optional(','), '}'),
    register_field: $ => seq(
      $.number, optional(seq(choice('..', '..='), $.number)), ':',
      optional(field('access', choice('ro', 'wo', 'rw', 'w1c'))),
      field('name', $._name),
      repeat(choice(
        $.identifier, $.macro_variable, $.number, $.boolean, $.list, $.group,
        $.register_type, $.enum_type, alias($._enum_names, $.enum_names),
        '.', '*', '=', '-', '::', 'as', 'step',
      )),
    ),

    // `enum { none, even = 2 }`, `enum[16] { ... }`
    enum_type: $ => prec.right(1, seq(
      'enum', choice(
        seq($.list, optional(field('body', alias($._enum_names, $.enum_names)))),
        field('body', alias($._enum_names, $.enum_names)),
      ),
    )),
    _enum_names: $ => seq('{', repeat(choice(
      field('name', $._name), '=', $.number, ',', $.macro_loop, $.block, '##',
    )), '}'),

    // `case 1, 2:`, `case let code where code >= 500:`. The first word of a pattern is never the `where`
    case: $ => prec.right(seq(
      'case',
      optional(seq($._pattern, repeat(seq(',', $._pattern)), optional('where'))),
    )),
    _pattern: $ => prec.right(choice(
      seq('let', $._name),
      repeat1(choice(
        $.identifier, $.macro_variable, $.number, $.string, $.boolean, $.nil, $.self, $.builtin, $.call,
        $.group, $.list, 'as', '..', '..=', '.', '::', '.*', '-', '+', '*', '/', '%', '&', '|', '^', '<<', '>>',
      )),
    )),

    // `asm!("add {0}, {1}", inout(reg) x, in(reg) y)`
    assembly: $ => prec.right(seq('asm!', optional(alias($.group, $.asm_arguments)))),

    call: $ => prec(1, seq(field('function', $.identifier), field('arguments', alias($.group, $.arguments)))),

    // a value just before it: after `;` or `{`, `--` can only be a comment
    postfix: $ => prec(2, seq(
      choice($.identifier, $.macro_variable, $.list, $.group, $.call, $.self, $.number, '.*'),
      $.decrement,
    )),

    // ----------------------------------------------------------------------------------- tokens

    identifier: _ => /[\p{L}_][\p{L}\p{N}_]*/u,
    builtin: _ => /@[A-Za-z_][A-Za-z0-9_]*/,
    macro_variable: _ => /\$[A-Za-z_][A-Za-z0-9_]*/,

    number: _ => token(choice(
      /0[xX][0-9a-fA-F_]+/,
      /0[oO][0-7_]+/,
      /0[bB][01_]+/,
      /[0-9]+(\.[0-9]+)?([eE][+-]?[0-9]+)?/,
      /\.[0-9]+([eE][+-]?[0-9]+)?/,
    )),
    boolean: _ => choice('true', 'false'),
    nil: _ => choice('nil', 'nullptr'),
    self: _ => 'self',

    string: $ => seq('"', repeat(choice($.string_content, $.escape, $.placeholder)), token.immediate('"')),
    string_content: _ => token.immediate(prec(1, /[^"\\%]+/)),
    escape: _ => token.immediate(/\\(x[0-9a-fA-F]{2}|[^x]|x)/),
    placeholder: _ => token.immediate(/%(%|:([0-9]+|#))?/),

    note: $ => seq('`', repeat(choice($.note_key, $.note_value, $._note_other)), token.immediate('`')),
    note_key: _ => token.immediate(/[A-Za-z_][A-Za-z0-9_-]*/),
    note_value: _ => token.immediate(/"[^"`\n]*"/),
    _note_other: _ => token.immediate(/[^A-Za-z_"`\n]|"/),
  },
});
