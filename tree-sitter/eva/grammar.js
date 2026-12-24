/** Eva, the configuration language of `target.eva`. */
module.exports = grammar({
  name: 'eva',
  extras: $ => [/\s/, $.comment],
  word: $ => $.identifier,

  rules: {
    source_file: $ => seq(repeat($.field), repeat($.section)),

    // what comes before the first `@name` is of the namespace `root`
    section: $ => seq('@', field('name', $.identifier), repeat($.field)),
    field: $ => seq(field('key', choice($.identifier, $.computed_key)), ':', field('value', $._value)),
    computed_key: $ => seq('[', $._value, ']'),

    _value: $ => choice($.string, $.number, $.boolean, $.nil, $.list, $.map, $.call, $.identifier),
    list: $ => seq('[', optional(seq($._value, repeat(seq(',', $._value)), optional(','))), ']'),
    map: $ => seq('{', repeat(seq($.field, optional(','))), '}'),
    call: $ => seq(field('function', $.identifier), $.arguments),
    arguments: $ => seq('(', optional(seq($._value, repeat(seq(',', $._value)), optional(','))), ')'),

    comment: _ => token(/'[^\n]*/),
    identifier: _ => /[A-Za-z_][A-Za-z0-9_-]*/,
    number: _ => /-?[0-9]+(\.[0-9]+)?([eE][+-]?[0-9]+)?/,
    boolean: _ => choice('true', 'false'),
    nil: _ => 'nil',

    string: $ => seq('"', repeat(choice($.string_content, $.escape, $.placeholder)), token.immediate('"')),
    string_content: _ => token.immediate(prec(1, /[^"\\{}]+|\{|\}/)),
    escape: _ => token.immediate(/\\./),
    placeholder: _ => token.immediate(prec(2, '{}')),
  },
});
