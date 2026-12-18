# Usage: . .\scripts\env.ps1   (puts the portable Node 24 first on PATH)
$repo = Split-Path -Parent $PSScriptRoot
$env:PATH = "$repo\.tools\node-v24.24.0-win-x64;$env:PATH"
