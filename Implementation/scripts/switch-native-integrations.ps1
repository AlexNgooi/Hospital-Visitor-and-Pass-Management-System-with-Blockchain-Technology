param(
    [Parameter(Mandatory = $true)]
    [string]$RuntimeRoot,
    [switch]$ApplyV13V14
)

$ErrorActionPreference = 'Stop'
# No default action: the operator must explicitly choose the reviewed migration and application switch.
if (!$ApplyV13V14) { throw 'Read MANUAL_INTEGRATIONS_DEPLOYMENT.md, then explicitly supply -ApplyV13V14. Nothing changed.' }
$source = Split-Path -Parent $PSScriptRoot
$runtime = (Resolve-Path -LiteralPath $RuntimeRoot).Path
$launcher = Join-Path $PSScriptRoot 'manual-demo.mjs'
$state = Join-Path $runtime 'tmp/manual-demo-native'
# Codex may expose multiple runtime installations; invoke one resolved executable, never an array of paths.
$nodeExecutable = (Get-Command node -CommandType Application | Select-Object -First 1).Source
$jarExecutable = (Get-Command jar -CommandType Application | Select-Object -First 1).Source
$required = @('backend/target/hsaas-backend-0.0.1-SNAPSHOT.jar', 'backend/target/manual-demo-classpath.txt', 'frontend/node_modules/vite/bin/vite.js')
foreach ($file in $required) {
    if (!(Test-Path -LiteralPath (Join-Path $source $file) -PathType Leaf)) { throw "Prepare this worktree first. Missing $file" }
}
$entries = & $jarExecutable tf (Join-Path $source $required[0])
if ($LASTEXITCODE -ne 0 -or
    'BOOT-INF/classes/db/migration/V13__blockchain_proofs.sql' -notin $entries -or
    'BOOT-INF/classes/db/migration/V14__whatsapp_notifications.sql' -notin $entries) {
    throw 'The prepared JAR must contain both V13 and V14.'
}

# This fixed native launcher reads only its dedicated schema and never adopts hsaas_db.
$version = & $nodeExecutable $launcher schema-version --runtime-root $runtime
if ($LASTEXITCODE -ne 0 -or $version -ne 'hsaas_manual_native 12 1') {
    throw 'Expected successful V12 on hsaas_manual_native. Inspect migration history; do not repair, restore or rerun this script blindly.'
}
$backupResult = & $nodeExecutable $launcher backup --runtime-root $runtime
if ($LASTEXITCODE -ne 0 -or $backupResult -notmatch '^Backup saved: (.+)$') {
    throw 'Backup failed. The existing application has not been stopped.'
}
$bundlePath = $Matches[1]
$completed = Get-Item -LiteralPath $bundlePath
$expectedParent = (Resolve-Path -LiteralPath (Join-Path $state 'backups')).Path
if (!$completed.PSIsContainer -or $completed.Parent.FullName -ne $expectedParent) { throw 'Unexpected backup location.' }
foreach ($file in @('complete.json', 'database.sql', 'keys.json')) {
    $artifact = Get-Item -LiteralPath (Join-Path $bundlePath $file)
    if ($artifact.PSIsContainer -or $artifact.Length -le 0) { throw 'Incomplete backup. The existing application has not been stopped.' }
}
$marker = Get-Content -LiteralPath (Join-Path $bundlePath 'complete.json') -Raw | ConvertFrom-Json
if ($marker.owner -ne 'hsaas-manual-native-v1') { throw 'Backup owner mismatch. The existing application has not been stopped.' }
Write-Host "Verified private backup: $bundlePath"

# Only the owned launcher can stop its children. MySQL, unrelated processes and private files remain in place.
& $nodeExecutable $launcher stop --runtime-root $runtime
if ($LASTEXITCODE -ne 0) { throw 'The existing launcher did not acknowledge stop.' }
$deadline = [DateTime]::UtcNow.AddSeconds(20)
while (Test-Path -LiteralPath (Join-Path $state 'launcher.lock')) {
    if ([DateTime]::UtcNow -ge $deadline) { throw 'The old launcher still owns the runtime. Inspect before continuing.' }
    Start-Sleep -Milliseconds 250
}
& $nodeExecutable $launcher check --runtime-root $runtime
if ($LASTEXITCODE -ne 0) { throw 'Deployment prerequisites failed after stop. Preserve the verified backup and inspect.' }

# Deliberately omit --no-migrate only here. No integration config is passed: both modules stay disabled.
Write-Host 'Starting the reviewed release with Flyway V13/V14; capture and sending remain disabled. Keep this terminal open.'
& $nodeExecutable $launcher start --runtime-root $runtime
if ($LASTEXITCODE -ne 0) { throw 'Startup/migration failed. Preserve logs, keys and backup; MySQL DDL may be partially applied. Do not automatically retry or restore.' }
