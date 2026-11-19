@echo off
setlocal
cd /d "%~dp0"
title DriveRent - Khoi Chay Website

echo ================================================================
echo        DRIVERENT - THUE XE MAY & O TO TU LAI NHA TRANG
echo ================================================================
echo.
echo Website dang duoc khoi dong tren trinh duyet mac dinh...
echo.
echo [Luu y] Vui long giu nguyen cua so nay trong khi xem web.
echo        (Khi xem xong, ban chi can dong cua so nay lai).
echo ================================================================
echo.

C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$port = 8080; while ($port -le 8120) { try { $listener = New-Object System.Net.HttpListener; $listener.Prefixes.Add(\"http://localhost:$port/\"); $listener.Start(); break; } catch { $port++; } } Write-Host \"Website dang mo tai: http://localhost:$port/\"; Start-Process \"http://localhost:$port/\"; while ($listener.IsListening) { try { $ctx = $listener.GetContext(); $rel = $ctx.Request.Url.LocalPath.TrimStart('/'); if ([string]::IsNullOrWhiteSpace($rel)) { $rel = 'index.html'; } $rel = [System.Uri]::UnescapeDataString($rel); $path = Join-Path (Get-Location) $rel; if (-not (Test-Path $path -PathType Leaf)) { $path = Join-Path (Get-Location) 'index.html'; } if (Test-Path $path -PathType Leaf) { $bytes = [System.IO.File]::ReadAllBytes($path); $ext = [System.IO.Path]::GetExtension($path).ToLower(); $mime = switch ($ext) { '.html' { 'text/html; charset=utf-8' } '.js' { 'application/javascript; charset=utf-8' } '.css' { 'text/css; charset=utf-8' } '.png' { 'image/png' } '.jpg' { 'image/jpeg' } '.jpeg' { 'image/jpeg' } '.webp' { 'image/webp' } '.svg' { 'image/svg+xml' } '.ico' { 'image/x-icon' } '.json' { 'application/json; charset=utf-8' } default { 'application/octet-stream' } }; $ctx.Response.ContentType = $mime; $ctx.Response.ContentLength64 = $bytes.Length; $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length); $ctx.Response.Close(); } else { $ctx.Response.StatusCode = 404; $ctx.Response.Close(); } } catch {} }"