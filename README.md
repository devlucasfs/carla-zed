# Carla for Zed

Everything for the [Carla](https://github.com/devlucasfs/carla) language in [Zed](https://zed.dev), in one extension:

- **Colors**, outline, indentation and text objects for Carla (`.crl`), and for the files of its projects: Eva (`.eva`) and `Sake`.
- **The language server of the compiler**, `carla lsp`: errors while you type, completion, hover, signatures, go to definition, references, rename, symbols, the types of the variables and a formatter.

## Install

1. Install Carla from [carla-lang.vercel.app/downloads](https://carla-lang.vercel.app/downloads). The colors work without it.
2. In Zed, open `zed: extensions`, search for *Carla* and install it.

To use it from this repository, choose *Install Dev Extension* and this folder. Zed compiles it, so it needs Rust from `rustup`.

## Settings

It uses the `carla` of the `PATH`, or else the one in `~/.carla/bin`. For another one:

```json
{
  "lsp": {
    "carla": { "binary": { "path": "/path/to/carla", "arguments": ["lsp"] } }
  }
}
```

The colors come from the grammar, which knows a name by how it is written. The language server knows what each one really is (a parameter, a constant, a type of the language), and Zed can use both:

```json
{
  "languages": { "Carla": { "semantic_tokens": "combined" } }
}
```

The language server needs a version of Carla that has the command `carla lsp` (see `carla help`).

## Work on it

| Folder | What it has |
| --- | --- |
| `tree-sitter/` | The three grammars. After a change in a `grammar.js`, run `tree-sitter generate` and `tree-sitter test` in its folder |
| `languages/` | The settings and the queries of each language |
| `src/` | How to start the language server |

The grammar of Carla accepts any program with balanced brackets, because a macro can put any token anywhere. Finding errors is the job of the language server. The words that are only keywords in one place, such as `where`, are common names in the others.

Zed compiles the grammars from the commit in the `rev` of `extension.toml`, so a change in them takes two commits: one with the grammar, and another with the new `rev`.

## License

[BSD 2-Clause](./LICENSE)
