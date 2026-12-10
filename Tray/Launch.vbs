' Starts Claude Code Parallel (server + tray icon) without a console window; the Start menu shortcut points here.
Set fileSystem = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")
shell.CurrentDirectory = fileSystem.GetParentFolderName(fileSystem.GetParentFolderName(WScript.ScriptFullName))
shell.Run "node --import tsx Tray\Main.ts", 0, False
