/** Samar, the build language of the files `Sake`. */
module.exports = grammar({
  name: 'sake',
  extras: $ => [/\s/, $.comment],
  word: $ => $.identifier,

  rules: {
    source_file: $ => repeat($._item),
    _item: $ => choice(
      $.amends, $.architecture, $.rule, $.runner, $.override, $.platform, $.dependencies, $.when,
      $.die, $.log, $.dependency, $.command,
    ),
    block: $ => seq('{', repeat($._item), '}'),

    amends: $ => seq('amends', $.string),
    architecture: $ => seq('architecture', field('name', $.identifier)),
    rule: $ => seq('rule', field('name', $.identifier), $.block),
    runner: $ => seq('runner', field('name', $.identifier), $.block),
    override: $ => seq('override', field('path', $.path), $.block),
    platform: $ => seq(field('path', $.path), $.block),
    path: $ => prec.right(seq($.identifier, repeat(seq('::', $.identifier)))),
    dependencies: $ => seq('dependencies', $.block),
    dependency: $ => seq(field('name', choice($.identifier, $.string)), '=>', field('rule', $.identifier)),

    when: $ => seq('when', $.condition, $.block),
    condition: $ => repeat1(choice($.variable, $.string, $.identifier, '-eq', '-ne', 'and', 'or', $.group)),
    group: $ => seq('(', $.condition, ')'),

    // two strings side by side are one text
    die: $ => prec.right(seq('die', repeat1($.string))),
    log: $ => prec.right(seq('log', repeat1($.string))),

    comment: _ => token(/\/\/[^\n]*/),
    identifier: _ => /[A-Za-z_][A-Za-z0-9_]*/,
    variable: _ => /\$[A-Za-z_][A-Za-z0-9_]*/,

    string: $ => seq('"', repeat(choice($.string_content, $.escape, $.interpolation)), token.immediate('"')),
    string_content: _ => token.immediate(prec(1, /[^"\\{]+|\{/)),
    command: $ => seq('`', repeat(choice($.command_content, $.interpolation)), token.immediate('`')),
    command_content: _ => token.immediate(prec(1, /[^`{]+|\{/)),
    escape: _ => token.immediate(/\\./),
    interpolation: _ => token.immediate(prec(2, /\{(@|[A-Za-z_][A-Za-z0-9_]*(:[A-Za-z0-9_]+)?)\}/)),
  },
});
