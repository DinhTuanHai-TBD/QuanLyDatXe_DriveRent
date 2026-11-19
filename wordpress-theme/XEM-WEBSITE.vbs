Set WshShell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
currentDir = fso.GetParentFolderName(WScript.ScriptFullName)
indexPath = currentDir & "\index.html"
WshShell.Run """" & indexPath & """", 1, False
