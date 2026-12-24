// `--` starts a comment or is the decrement, with the rule of the compiler (`starts_comment` in
// src/compiler/modules.rs): it is a comment at the start of a line and after `;`, `{`, `}` and `,`,
// and also after a space, when it doesn't end the statement.
#include "tree_sitter/parser.h"

enum { COMMENT, DECREMENT };

void *tree_sitter_carla_external_scanner_create(void) { return 0; }
void tree_sitter_carla_external_scanner_destroy(void *payload) { (void)payload; }
unsigned tree_sitter_carla_external_scanner_serialize(void *payload, char *buffer) {
    (void)payload, (void)buffer;
    return 0;
}
void tree_sitter_carla_external_scanner_deserialize(void *payload, const char *buffer, unsigned length) {
    (void)payload, (void)buffer, (void)length;
}

static bool is_space(int32_t c) { return c == ' ' || c == '\t' || c == '\r' || c == '\n' || c == '\f'; }

static bool ends_statement(int32_t c) {
    switch (c) {
        case 0: case '\n': case ';': case ',': case ')': case ']': case '{': case '}': return true;
        default: return false;
    }
}

bool tree_sitter_carla_external_scanner_scan(void *payload, TSLexer *lexer, const bool *valid) {
    (void)payload;
    if (!valid[COMMENT] && !valid[DECREMENT]) return false;

    bool line_start = lexer->get_column(lexer) == 0, glued = true;
    while (is_space(lexer->lookahead)) {
        line_start |= lexer->lookahead == '\n';
        glued = false;
        lexer->advance(lexer, true);
    }
    if (lexer->lookahead != '-') return false;
    lexer->advance(lexer, false);
    if (lexer->lookahead != '-') return false;
    lexer->advance(lexer, false);
    lexer->mark_end(lexer);

    // the grammar only accepts a decrement after a value
    bool comment = line_start || !valid[DECREMENT];
    if (!comment && !glued) {
        while (lexer->lookahead == ' ' || lexer->lookahead == '\t' || lexer->lookahead == '\r') {
            lexer->advance(lexer, false);
        }
        comment = !ends_statement(lexer->lookahead);
    }
    if (!comment) {
        lexer->result_symbol = DECREMENT;
        return true;
    }
    if (!valid[COMMENT]) return false;
    while (lexer->lookahead != '\n' && !lexer->eof(lexer)) lexer->advance(lexer, false);
    lexer->mark_end(lexer);
    lexer->result_symbol = COMMENT;
    return true;
}
