//! Tells Zed how to start the language server of Carla, which is a command of the compiler:
//! `carla lsp`. The colors are in `tree-sitter/` and `languages/`.

use zed_extension_api::{
    self as zed, settings::LspSettings, Command, LanguageServerId, Os, Result, Worktree,
};

struct Carla;

fn var(env: &[(String, String)], name: &str) -> Option<String> {
    let (_, value) = env.iter().find(|(key, _)| key == name)?;
    (!value.is_empty()).then(|| value.clone())
}

impl zed::Extension for Carla {
    fn new() -> Self {
        Self
    }

    /// The first of these: `lsp.carla.binary.path` of the settings, the `PATH` and `~/.carla/bin`.
    fn language_server_command(&mut self, id: &LanguageServerId, worktree: &Worktree) -> Result<Command> {
        let binary = LspSettings::for_worktree(id.as_ref(), worktree).ok().and_then(|s| s.binary);
        let (path, args, extra) = match binary {
            Some(b) => (b.path, b.arguments, b.env),
            None => (None, None, None),
        };

        let mut env = worktree.shell_env();
        let home = var(&env, "HOME").or_else(|| var(&env, "USERPROFILE"));
        let bin = home.map(|home| format!("{home}/.carla/bin"));
        let os = zed::current_platform().0;

        let command = path
            .or_else(|| worktree.which("carla"))
            .or_else(|| {
                let name = if matches!(os, Os::Windows) { "carla.exe" } else { "carla" };
                bin.as_ref().map(|bin| format!("{bin}/{name}"))
            })
            .ok_or("Carla wasn't found. Install it from https://carla-lang.vercel.app/downloads")?;

        // the compiler needs its libraries, and Zed may not have been opened from a terminal
        if let Some(bin) = bin {
            let (name, separator) = match os {
                Os::Windows => ("PATH", ";"),
                Os::Mac => ("DYLD_LIBRARY_PATH", ":"),
                Os::Linux => ("LD_LIBRARY_PATH", ":"),
            };
            let value = match var(&env, name) {
                Some(old) => format!("{bin}{separator}{old}"),
                None => bin,
            };
            env.retain(|(key, _)| key != name);
            env.push((name.into(), value));
        }
        for (key, value) in extra.into_iter().flatten() {
            env.retain(|(k, _)| *k != key);
            env.push((key, value));
        }

        Ok(Command { command, args: args.unwrap_or_else(|| vec!["lsp".into()]), env })
    }
}

zed::register_extension!(Carla);
