const vscode = require('vscode');
const { exec } = require('child_process');

const decorationType = vscode.window.createTextEditorDecorationType({
    after: {
        margin: '0 0 0 1em',
        color: '#888',
        fontStyle: 'italic'
    }
});

let currentDecoration = null;

/**
 * Parse a single line of `cm blame` output
 * Expected format: "username date lineContent"
 */
function parseBlameLine(line) {
    const match = line.trim().match(/^(\S+)\s+([\d\/: ]+)\s+(.*)$/);
    if (!match) return null;

    const [, user, date, content] = match;
    return { user, date, content };
}

/**
 * Show blame info for the active line
 */
function showBlameForLine() {
    const editor = vscode.window.activeTextEditor;
    if (!editor || editor.document.uri.scheme !== 'file') return;

    const lineNumber = editor.selection.active.line;
    const filePath = editor.document.fileName;

    const cmCommand = `cm blame "${filePath}" --format="{owner} {date} {content}"`;
    exec(cmCommand, (err, stdout, stderr) => {
        if (err) {
            vscode.window.showErrorMessage(`Plastic SCM blame failed: ${stderr || err.message}`);
            return;
        }

        const lines = stdout.split(/\r?\n/);
        if (lineNumber >= lines.length) return;

        const blameInfo = parseBlameLine(lines[lineNumber]);
        if (!blameInfo) return;

        const { user, date, content } = blameInfo;

        const range = new vscode.Range(lineNumber, editor.document.lineAt(lineNumber).text.length, lineNumber, editor.document.lineAt(lineNumber).text.length);

        editor.setDecorations(decorationType, [
            {
                range: range,
                renderOptions: {
                    after: {
                        contentText: `${user} (${date})`,
                        margin: '0 0 0 1em',
                        color: '#888',
                        fontStyle: 'italic'
                    }
                }
            }
        ]);

        // Optional: show a popup as well
        vscode.window.showInformationMessage(`${user} (${date}): ${content}`);
    });
}

/**
 * Activate extension
 */
function activate(context) {
    const disposable = vscode.commands.registerCommand('plasticBlame.showLineBlame', showBlameForLine);
    context.subscriptions.push(disposable);

    vscode.window.onDidChangeTextEditorSelection(event => {
        showBlameForLine();
    });
}

function deactivate() {
    if (decorationType) decorationType.dispose();
}

module.exports = {
    activate,
    deactivate
};