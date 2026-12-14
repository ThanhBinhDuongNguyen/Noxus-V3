@echo off
setlocal DisableDelayedExpansion
cd /d "%~dp0"
set "ASPNETCORE_ENVIRONMENT=Development"
set "DOTNET_ENVIRONMENT=Development"
set "DemoData__Enabled=true"
if not defined DataPath if exist "%~dp0server\data\nexus-oms.db" set "DataPath=%~dp0server\data\nexus-oms.db"
dotnet run --project "backend" --no-launch-profile --urls http://localhost:5080
if errorlevel 1 pause
